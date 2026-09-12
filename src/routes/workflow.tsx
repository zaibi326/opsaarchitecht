import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type DbSchema } from "@/lib/db-postgres";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  getDbState,
  saveWorkflowNodes,
  saveWorkflowEdges,
  addWorkflowNode,
  deleteWorkflowNode,
} from "@/lib/api";
import { flowLayers, workflowDomains } from "@/lib/ops-data";
import {
  findResilienceSignalsForProcess,
  getDependencyTypeLabel,
} from "@/lib/outcomes-resilience/engine";
import { LifeBuoy, ArrowRight } from "lucide-react";
import { toast } from "sonner";

const TITLE = "Workflow Mapping — OpsArchitect AI";
const DESC =
  "Drag-and-drop mapping of information, decision and approval flow across every department.";

export const Route = createFileRoute("/workflow")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: WorkflowMapping,
});

const flagStyle: Record<string, string> = {
  duplicate: "border-signal-bad bg-signal-bad/5",
  "no-owner": "border-signal-warn bg-signal-warn/5",
  delay: "border-signal-warn bg-signal-warn/5",
};

const flagLabel: Record<string, string> = {
  duplicate: "Duplicate approval",
  "no-owner": "No owner",
  delay: "Information delay",
};

function WorkflowMapping() {
  const queryClient = useQueryClient();
  const [domain, setDomain] = useState<string>("Sales");
  const [layer, setLayer] = useState<string>("All layers");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Edit / Add form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newLayer, setNewLayer] = useState<(typeof flowLayers)[number]>("Information Flow");
  const [newFlag, setNewFlag] = useState<"duplicate" | "no-owner" | "delay" | "none">("none");

  // Connection states
  const [connectSource, setConnectSource] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const nodes = useMemo(() => dbState?.workflow_nodes || [], [dbState?.workflow_nodes]);
  const edges = useMemo(() => dbState?.workflow_edges || [], [dbState?.workflow_edges]);

  // Local drag coordinates during active dragging, to avoid React Query delay
  const [localNodes, setLocalNodes] = useState(nodes);

  useEffect(() => {
    if (nodes.length > 0) {
      setLocalNodes(nodes);
    }
  }, [nodes]);

  const saveNodesMutation = useMutation({
    mutationFn: saveWorkflowNodes,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
    },
    onError: () => {
      toast.error("Failed to save node coordinates.");
    },
  });

  const saveEdgesMutation = useMutation({
    mutationFn: saveWorkflowEdges,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Workflow path updated.");
    },
    onError: () => {
      toast.error("Failed to save connection.");
    },
  });

  const addNodeMutation = useMutation({
    mutationFn: addWorkflowNode,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setShowAddForm(false);
      setNewLabel("");
      toast.success("Process step added successfully.");
    },
    onError: () => {
      toast.error("Failed to create process step.");
    },
  });

  const deleteNodeMutation = useMutation({
    mutationFn: deleteWorkflowNode,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setSelectedNodeId(null);
      toast.success("Process step removed.");
    },
    onError: () => {
      toast.error("Failed to delete process step.");
    },
  });

  if (isLoading || !dbState) {
    return (
      <AppShell>
        <div className="p-10 space-y-10 animate-pulse">
          <div className="h-20 bg-muted/20 w-1/3 rounded" />
          <div className="h-96 bg-muted/20 rounded" />
        </div>
      </AppShell>
    );
  }

  // Filter nodes by layer if needed
  const visibleNodes = localNodes.filter((n) => layer === "All layers" || n.layer === layer);
  const domainNodes = visibleNodes.filter((n) => (n.domain || "Sales") === domain);

  // Dragging Handlers
  function onPointerDown(e: React.PointerEvent, node: DbSchema["workflow_nodes"][number]) {
    // If we're setting up a connection, don't drag
    if (connectSource) {
      handleSelectConnectTarget(node.id);
      return;
    }

    setSelectedNodeId(node.id);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      id: node.id,
      dx: e.clientX - rect.left - node.x,
      dy: e.clientY - rect.top - node.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;

    // Bounds check
    const x = Math.max(10, Math.min(rect.width - 200, e.clientX - rect.left - drag.dx));
    const y = Math.max(10, Math.min(rect.height - 90, e.clientY - rect.top - drag.dy));

    setLocalNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, x, y } : n)));
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const draggedId = dragRef.current.id;
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);

    // Sync back to db state
    const updatedNode = localNodes.find((n) => n.id === draggedId);
    if (updatedNode) {
      const dbNodes = nodes.map((n) =>
        n.id === draggedId ? { ...n, x: updatedNode.x, y: updatedNode.y } : n,
      );
      saveNodesMutation.mutate(dbNodes);
    }
  }

  // Edge and Path Connections CRUD
  const handleStartConnect = (id: string) => {
    setConnectSource(id);
    toast.info("Click another node to draw a connection arrow.");
  };

  const handleSelectConnectTarget = (targetId: string) => {
    if (!connectSource) return;
    if (connectSource === targetId) {
      setConnectSource(null);
      return;
    }

    // Check if edge already exists
    const edgeExists = edges.some((e) => e.source === connectSource && e.target === targetId);

    if (edgeExists) {
      // Remove it
      const updatedEdges = edges.filter(
        (e) => !(e.source === connectSource && e.target === targetId),
      );
      saveEdgesMutation.mutate(updatedEdges);
      toast.success("Connection removed.");
    } else {
      // Add it
      const newEdge = {
        id: `e-${Date.now()}`,
        source: connectSource,
        target: targetId,
      };
      saveEdgesMutation.mutate([...edges, newEdge]);
    }
    setConnectSource(null);
  };

  // Node CRUD triggers
  const handleAddStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    addNodeMutation.mutate({
      label: newLabel,
      layer: newLayer,
      x: 100,
      y: 100,
      flag: newFlag === "none" ? undefined : newFlag,
      domain,
    });
  };

  const handleDeleteNode = (id: string) => {
    if (
      confirm(
        "Are you sure you want to delete this process step? Connected links and RACI matrix assignments will also be deleted.",
      )
    ) {
      deleteNodeMutation.mutate(id);
    }
  };

  // Quick edit flag
  const handleUpdateNodeFlag = (id: string, flag: "delay" | "duplicate" | "none") => {
    const updated = nodes.map((n) =>
      n.id === id ? { ...n, flag: flag === "none" ? undefined : flag } : n,
    );
    saveNodesMutation.mutate(updated);
    toast.success("Step flag updated.");
  };

  return (
    <AppShell>
      <PageHeader
        module="Module 02 — Workflow &amp; Process Mapping"
        title="Map how work actually moves."
        intro="Drag any step to restructure the map. Set sequence connections to lay out structural flows. Flags are raised automatically where processes duplicate approvals or lose owners."
      />

      <div className="space-y-6 px-6 py-10 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {workflowDomains.map((d) => (
              <button
                key={d}
                onClick={() => {
                  setDomain(d);
                  setSelectedNodeId(null);
                  setConnectSource(null);
                }}
                className={`border px-4 py-2 text-xs transition-colors cursor-pointer ${
                  domain === d
                    ? "border-accent text-foreground bg-accent/5 font-medium"
                    : "border-border text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {["All layers", ...flowLayers].map((l) => (
              <button
                key={l}
                onClick={() => setLayer(l)}
                className={`px-3 py-1.5 font-mono text-[11px] tracking-widest uppercase transition-colors cursor-pointer ${
                  layer === l
                    ? "text-accent font-medium border-b border-accent"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Draggable Canvas */}
          <div className="space-y-4">
            <div
              ref={canvasRef}
              className="hairline-grid panel relative h-[500px] w-full touch-none overflow-hidden select-none bg-background/50 border border-border"
            >
              {/* SVG edge/path lines */}
              <svg className="absolute inset-0 pointer-events-none w-full h-full">
                <defs>
                  <marker
                    id="arrowhead"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="oklch(0.68 0.012 250)" />
                  </marker>
                </defs>
                {edges.map((edge) => {
                  const sourceNode = localNodes.find((n) => n.id === edge.source);
                  const targetNode = localNodes.find((n) => n.id === edge.target);

                  // Hide edges if the nodes are hidden by layer filter
                  if (!sourceNode || !targetNode) return null;
                  if ((sourceNode.domain || "Sales") !== domain || (targetNode.domain || "Sales") !== domain) return null;
                  if (
                    layer !== "All layers" &&
                    sourceNode.layer !== layer &&
                    targetNode.layer !== layer
                  )
                    return null;

                  // Node dimensions: width=190, height=76
                  const startX = sourceNode.x + 95;
                  const startY = sourceNode.y + 38;
                  const endX = targetNode.x + 95;
                  const endY = targetNode.y + 38;

                  // Draw a curved line to represent path
                  const midX = (startX + endX) / 2;
                  const pathD = `M ${startX} ${startY} Q ${midX} ${(startY + endY) / 2 - 20} ${endX} ${endY}`;

                  return (
                    <path
                      key={edge.id}
                      d={pathD}
                      fill="none"
                      stroke="oklch(0.29 0.014 250)"
                      strokeWidth={2}
                      markerEnd="url(#arrowhead)"
                      className="transition-all"
                    />
                  );
                })}
              </svg>

              {/* Render Nodes */}
              {domainNodes.map((n) => (
                <div
                  key={n.id}
                  onPointerDown={(e) => onPointerDown(e, n)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  style={{ left: n.x, top: n.y }}
                  className={`absolute w-[190px] h-[76px] cursor-grab border bg-card p-3 rounded select-none active:cursor-grabbing hover:border-accent/40 transition-shadow ${
                    n.flag ? flagStyle[n.flag] : "border-border"
                  } ${selectedNodeId === n.id ? "ring-1 ring-accent border-accent" : ""} ${
                    connectSource === n.id ? "ring-2 ring-accent border-accent animate-pulse" : ""
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="label-eyebrow text-[9px]">{n.layer.replace(" Flow", "")}</span>
                    {n.flag && (
                      <span className="size-1.5 rounded-full bg-signal-bad animate-ping" />
                    )}
                  </div>
                  <div className="mt-1 text-xs font-semibold leading-tight text-foreground truncate">
                    {n.label}
                  </div>

                  {n.flag && (
                    <div
                      className={`mt-1 font-mono text-[9px] uppercase font-medium truncate ${
                        n.flag === "duplicate" ? "text-signal-bad" : "text-signal-warn"
                      }`}
                    >
                      {flagLabel[n.flag]}
                    </div>
                  )}
                </div>
              ))}
              {domainNodes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-center pointer-events-none">
                  <div>
                    <div className="text-sm font-semibold text-foreground">No {domain} workflow mapped yet</div>
                    <div className="mt-1 text-xs text-muted-foreground">Create the first process step using the form.</div>
                  </div>
                </div>
              )}
            </div>

            <div className="text-xs text-muted-foreground text-center">
              💡 Drag nodes around. To connect steps, click a node in the map and use the tool on
              the right.
            </div>
          </div>

          {/* Sidebar Editor Panel */}
          <div className="space-y-4">
            {/* selected node inspector */}
            {selectedNodeId ? (
              (() => {
                const node = nodes.find((n) => n.id === selectedNodeId);
                if (!node) return null;
                return (
                  <div className="panel p-5 space-y-4">
                    <div className="flex justify-between items-center border-b border-border pb-3">
                      <div className="font-semibold text-xs uppercase tracking-wider">
                        Step Inspector
                      </div>
                      <button
                        onClick={() => setSelectedNodeId(null)}
                        className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div>
                      <div className="label-eyebrow">Step Label</div>
                      <div className="text-sm font-semibold mt-1">{node.label}</div>
                    </div>
                    <div>
                      <div className="label-eyebrow">Flow Layer</div>
                      <div className="text-xs mt-1 text-muted-foreground font-mono">
                        {node.layer}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-4">
                      <div className="label-eyebrow">Operational Flag</div>
                      <select
                        value={node.flag || "none"}
                        onChange={(e) => handleUpdateNodeFlag(node.id, e.target.value as "none" | "duplicate" | "delay")}
                        className="w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground"
                      >
                        <option value="none">No Issues (Clear)</option>
                        <option value="duplicate">Duplicate Approval</option>
                        <option value="no-owner">No named Owner</option>
                        <option value="delay">Information Delay</option>
                      </select>
                    </div>

                    {/* Cross-Architecture Dependency & Resilience Lens */}
                    {(() => {
                      const signals = findResilienceSignalsForProcess(node.label);
                      if (signals.length === 0) return null;
                      const sig = signals[0];
                      return (
                        <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-amber-300 flex items-center gap-1">
                              <LifeBuoy className="size-3 text-signal-warn" />
                              <span>{getDependencyTypeLabel(sig.dependencyType)}</span>
                            </span>
                            <Link
                              to="/resilience"
                              className="text-accent hover:underline flex items-center gap-0.5 font-mono text-[9px]"
                            >
                              <span>Resilience</span>
                              <ArrowRight className="size-2.5" />
                            </Link>
                          </div>
                          <p className="text-muted-foreground leading-tight">
                            Key Actor: <strong>{sig.keyRoleInvolved}</strong>. {sig.riskIfPersonUnavailable}
                          </p>
                        </div>
                      );
                    })()}

                    <div className="flex flex-col gap-2 pt-2">
                      <button
                        onClick={() => handleStartConnect(node.id)}
                        className={`w-full py-2 text-xs font-semibold border border-accent hover:bg-accent hover:text-accent-foreground text-accent transition-colors cursor-pointer ${
                          connectSource === node.id ? "bg-accent text-accent-foreground" : ""
                        }`}
                      >
                        {connectSource === node.id ? "Cancel Connection" : "Connect Arrow To..."}
                      </button>
                      <button
                        onClick={() => handleDeleteNode(node.id)}
                        className="w-full border border-destructive/20 hover:border-destructive text-destructive/80 hover:text-destructive py-2 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Delete Step
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="panel p-5 text-center text-xs text-muted-foreground py-10">
                Click a process block in the map to inspect, edit flag, draw connection arrow, or
                delete it.
              </div>
            )}

            {/* Add Node form */}
            <div className="panel p-5 space-y-4">
              <div className="font-semibold text-xs uppercase tracking-wider">Add Process Step</div>
              <form onSubmit={handleAddStepSubmit} className="space-y-3">
                <div>
                  <label htmlFor="newLabel" className="label-eyebrow">
                    Label Name
                  </label>
                  <input
                    id="newLabel"
                    placeholder="e.g. Schedule audit"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="newLayerSelect" className="label-eyebrow">
                    Flow Layer
                  </label>
                  <select
                    id="newLayerSelect"
                    value={newLayer}
                    onChange={(e) => setNewLayer(e.target.value as typeof newLayer)}
                    className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground"
                  >
                    {flowLayers.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="newFlagSelect" className="label-eyebrow">
                    Initial Alert Flag
                  </label>
                  <select
                    id="newFlagSelect"
                    value={newFlag}
                    onChange={(e) => setNewFlag(e.target.value as "delay" | "duplicate" | "none")}
                    className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground"
                  >
                    <option value="none">No Issues</option>
                    <option value="duplicate">Duplicate Approval</option>
                    <option value="no-owner">No named Owner</option>
                    <option value="delay">Information Delay</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={addNodeMutation.isPending}
                  className="w-full bg-primary text-primary-foreground py-2 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {addNodeMutation.isPending ? "Adding..." : "+ Create Step"}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Dynamic statistics row */}
        <div className="grid gap-4 md:grid-cols-3">
          {flowLayers.map((l) => {
            const count = nodes.filter((n) => (n.domain || "Sales") === domain && n.layer === l).length;
            const flagCount = nodes.filter((n) => (n.domain || "Sales") === domain && n.layer === l && n.flag && n.flag !== "none").length;
            return (
              <div key={l} className="panel p-5">
                <div className="label-eyebrow">{l}</div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-3xl">{count}</span>
                  <span className="text-xs text-muted-foreground">steps</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground font-mono">
                  {flagCount > 0
                    ? `⚠️ ${flagCount} alerts active in this layer.`
                    : "✓ No process flags in this layer."}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
