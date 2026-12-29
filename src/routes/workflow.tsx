// @ts-nocheck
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
  findOwnDependencies,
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

  // Department (domain) is the primary source of truth for workflow steps
  const [domain, setDomain] = useState<string>("Sales");
  // Flow layer filter ("All layers", "Information Flow", "Decision Flow", "Approval Flow")
  const [layer, setLayer] = useState<string>("All layers");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Add Step Form States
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

  const rawNodes = useMemo(() => dbState?.workflow_nodes || [], [dbState?.workflow_nodes]);
  const edges = useMemo(() => dbState?.workflow_edges || [], [dbState?.workflow_edges]);

  // Local state for immediate responsiveness and fluid dragging
  const [localNodes, setLocalNodes] = useState<DbSchema["workflow_nodes"]>([]);

  // Keep localNodes in sync with server state
  useEffect(() => {
    setLocalNodes(rawNodes);
  }, [rawNodes]);

  // Sync newLayer with active layer selection when user clicks a specific flow tab
  const handleSelectLayer = (selectedLayer: string) => {
    setLayer(selectedLayer);
    setSelectedNodeId(null);
    setConnectSource(null);
    if (selectedLayer !== "All layers") {
      setNewLayer(selectedLayer as (typeof flowLayers)[number]);
    }
  };

  const handleSelectDomain = (selectedDomain: string) => {
    setDomain(selectedDomain);
    setSelectedNodeId(null);
    setConnectSource(null);
  };

  // Filter nodes strictly by currently selected Department (domain)
  const departmentNodes = useMemo(() => {
    return localNodes.filter((n) => (n.department || "Sales") === domain);
  }, [localNodes, domain]);

  // Filter department nodes by active Flow Layer
  const visibleNodes = useMemo(() => {
    return departmentNodes.filter((n) => layer === "All layers" || n.layer === layer);
  }, [departmentNodes, layer]);

  // Visible edges strictly within the current department view
  const visibleEdges = useMemo(() => {
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    return edges.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target));
  }, [edges, visibleNodes]);

  // Mutations with transactional guarantees
  const saveNodesMutation = useMutation({
    mutationFn: saveWorkflowNodes,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
    },
    onError: (err: any) => {
      toast.error(`Failed to save node coordinates: ${err?.message || "Server error"}`);
    },
  });

  const saveEdgesMutation = useMutation({
    mutationFn: saveWorkflowEdges,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Workflow path updated.");
    },
    onError: (err: any) => {
      toast.error(`Failed to save connection: ${err?.message || "Server error"}`);
    },
  });

  const addNodeMutation = useMutation({
    mutationFn: addWorkflowNode,
    onSuccess: (res) => {
      const createdNode = res?.node;
      if (createdNode) {
        // 1. Transactional immediate local state update
        setLocalNodes((prev) => {
          const exists = prev.some((n) => n.id === createdNode.id);
          if (exists) return prev;
          return [...prev, createdNode];
        });

        // 2. Immediate React Query cache update so switching views preserves it instantly
        queryClient.setQueryData(["dbState"], (old: any) => {
          if (!old) return old;
          const currentNodes = old.workflow_nodes || [];
          const exists = currentNodes.some((n: any) => n.id === createdNode.id);
          if (exists) return old;
          return {
            ...old,
            workflow_nodes: [...currentNodes, createdNode],
          };
        });

        // 3. Highlight the newly created node
        setSelectedNodeId(createdNode.id);
      }

      // 4. Background refetch to ensure durable synchronization
      queryClient.invalidateQueries({ queryKey: ["dbState"] });

      // 5. Reset input form & confirm success
      setNewLabel("");
      toast.success(
        `Process step "${createdNode?.label || newLabel}" created under ${domain} (${newLayer}).`,
      );
    },
    onError: (err: any) => {
      console.error("[WORKFLOW_ADD_ERROR]", err);
      toast.error(`Failed to create process step: ${err?.message || "Server error"}`);
    },
  });

  const deleteNodeMutation = useMutation({
    mutationFn: deleteWorkflowNode,
    onSuccess: (_, deletedId) => {
      // Immediate local state update
      setLocalNodes((prev) => prev.filter((n) => n.id !== deletedId));

      // Optimistic cache removal
      queryClient.setQueryData(["dbState"], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          workflow_nodes: (old.workflow_nodes || []).filter((n: any) => n.id !== deletedId),
          workflow_edges: (old.workflow_edges || []).filter(
            (e: any) => e.source !== deletedId && e.target !== deletedId,
          ),
        };
      });

      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setSelectedNodeId(null);
      toast.success("Process step removed.");
    },
    onError: (err: any) => {
      toast.error(`Failed to delete process step: ${err?.message || "Server error"}`);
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
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);

    // Sync updated coordinates back to database (upsert preserves all departments)
    saveNodesMutation.mutate(localNodes);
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
    const trimmed = newLabel.trim();
    if (!trimmed) {
      toast.error("Please enter a label for the process step.");
      return;
    }

    // Layout position offset based on existing department nodes
    const count = departmentNodes.length;
    const col = count % 3;
    const row = Math.floor(count / 3);
    const posX = 32 + col * 218;
    const posY = 32 + row * 164;

    addNodeMutation.mutate({
      label: trimmed,
      department: domain,
      layer: newLayer,
      x: posX,
      y: posY,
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
  const handleUpdateNodeFlag = (id: string, flag: "delay" | "duplicate" | "no-owner" | "none") => {
    const updated = localNodes.map((n) =>
      n.id === id ? { ...n, flag: flag === "none" ? undefined : flag } : n,
    );
    setLocalNodes(updated);
    queryClient.setQueryData(["dbState"], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        workflow_nodes: updated,
      };
    });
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
        {/* Department / Domain selector */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {workflowDomains.map((d) => {
              const deptNodes = localNodes.filter(
                (n) => (n.department || n.domain || "Sales") === d,
              );
              const count = deptNodes.length;
              const alertCount = deptNodes.filter((n) => n.flag && n.flag !== "none").length;
              return (
                <button
                  key={d}
                  onClick={() => handleSelectDomain(d)}
                  className={`border px-3.5 py-2 text-xs transition-colors cursor-pointer flex items-center gap-2 ${
                    domain === d
                      ? "border-accent text-foreground bg-accent/5 font-medium shadow-sm"
                      : "border-border text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                  }`}
                >
                  <span>{d}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      count > 0
                        ? "bg-accent/15 text-accent font-semibold"
                        : "bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    {count}
                  </span>
                  {alertCount > 0 && (
                    <span
                      className="size-1.5 rounded-full bg-signal-bad"
                      title={`${alertCount} active alerts`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Flow Layer selector tabs */}
          <div className="flex flex-wrap gap-2">
            {["All layers", ...flowLayers].map((l) => {
              const layerCount =
                l === "All layers"
                  ? departmentNodes.length
                  : departmentNodes.filter((n) => n.layer === l).length;
              return (
                <button
                  key={l}
                  onClick={() => handleSelectLayer(l)}
                  className={`px-3 py-1.5 font-mono text-[11px] tracking-widest uppercase transition-colors cursor-pointer flex items-center gap-1.5 ${
                    layer === l
                      ? "text-accent font-medium border-b-2 border-accent"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{l}</span>
                  <span className="text-[9px] opacity-70">({layerCount})</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Draggable Canvas */}
          <div className="space-y-4">
            <div
              ref={canvasRef}
              className="hairline-grid panel relative h-[500px] w-full touch-none overflow-hidden select-none bg-background/50 border border-border"
            >
              {/* Empty state when department/layer has 0 nodes */}
              {visibleNodes.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none pointer-events-none">
                  <div className="size-10 rounded-full border border-dashed border-border flex items-center justify-center text-muted-foreground mb-2">
                    <span className="font-mono text-xs">0</span>
                  </div>
                  <div className="text-xs font-semibold text-foreground">
                    No process steps mapped for {domain}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 max-w-xs">
                    {layer !== "All layers"
                      ? `No steps in "${layer}" layer for ${domain}.`
                      : `Use "Add Process Step" on the right to start mapping ${domain}'s workflow.`}
                  </div>
                </div>
              )}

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
                {visibleEdges.map((edge) => {
                  const sourceNode = visibleNodes.find((n) => n.id === edge.source);
                  const targetNode = visibleNodes.find((n) => n.id === edge.target);

                  if (!sourceNode || !targetNode) return null;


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

              {/* Render Nodes strictly for current department & layer */}
              {visibleNodes.map((n) => (
                <div
                  key={n.id}
                  onPointerDown={(e) => onPointerDown(e, n)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  style={{ left: n.x, top: n.y }}
                  className={`absolute w-[190px] h-[76px] cursor-grab border bg-card p-3 rounded select-none active:cursor-grabbing hover:border-accent/40 transition-shadow ${
                    n.flag && n.flag !== "none" ? flagStyle[n.flag] : "border-border"
                  } ${selectedNodeId === n.id ? "ring-1 ring-accent border-accent" : ""} ${
                    connectSource === n.id ? "ring-2 ring-accent border-accent animate-pulse" : ""
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="label-eyebrow text-[9px]">{n.layer.replace(" Flow", "")}</span>
                    {n.flag && n.flag !== "none" && (
                      <span className="size-1.5 rounded-full bg-signal-bad animate-ping" />
                    )}
                  </div>
                  <div className="mt-1 text-xs font-semibold leading-tight text-foreground truncate">
                    {n.label}
                  </div>

                  {n.flag && n.flag !== "none" && (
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
              {visibleNodes.length === 0 && (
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
                const node = localNodes.find((n) => n.id === selectedNodeId);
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
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="label-eyebrow">Department</div>
                        <div className="text-xs mt-1 text-foreground font-mono font-medium">
                          {node.department || domain}
                        </div>
                      </div>
                      <div>
                        <div className="label-eyebrow">Flow Layer</div>
                        <div className="text-xs mt-1 text-muted-foreground font-mono">
                          {node.layer}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-4">
                      <div className="label-eyebrow">Operational Flag</div>
                      <select
                        value={node.flag || "none"}
                        onChange={(e) =>
                          handleUpdateNodeFlag(
                            node.id,
                            e.target.value as "none" | "duplicate" | "no-owner" | "delay",
                          )
                        }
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
                      const signals = findOwnDependencies(node.label, undefined, dbState?.dependencies);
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
                            Key Actor: <strong>{sig.keyRoleInvolved}</strong>.{" "}
                            {sig.riskIfPersonUnavailable}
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
              <div className="panel p-5 text-center text-xs text-muted-foreground py-8">
                Click a process block in the map to inspect, edit flags, connect flows, or delete
                steps.
              </div>
            )}

            {/* Add Process Step Form - Department and Layer bound source of truth */}
            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="font-semibold text-xs uppercase tracking-wider">
                  Add Process Step
                </div>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-accent/15 text-accent border border-accent/25">
                  {domain}
                </span>
              </div>

              <div className="text-[11px] text-muted-foreground">
                Target Department: <strong className="text-foreground">{domain}</strong>
              </div>

              <form onSubmit={handleAddStepSubmit} className="space-y-3">
                <div>
                  <label htmlFor="newLabel" className="label-eyebrow">
                    Step Label Name
                  </label>
                  <input
                    id="newLabel"
                    placeholder={`e.g. ${
                      domain === "Marketing"
                        ? "Campaign brief sign-off"
                        : domain === "Finance"
                          ? "Vendor invoice reconciliation"
                          : domain === "Operations"
                            ? "Dispatch audit checklist"
                            : "Schedule review"
                    }`}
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
                    onChange={(e) => setNewFlag(e.target.value as "delay" | "duplicate" | "no-owner" | "none")}
                    className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground"
                  >
                    <option value="none">No Issues (Clear)</option>
                    <option value="duplicate">Duplicate Approval</option>
                    <option value="no-owner">No named Owner</option>
                    <option value="delay">Information Delay</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={addNodeMutation.isPending}
                  className="w-full bg-primary text-primary-foreground py-2 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-2"
                >
                  {addNodeMutation.isPending ? "Persisting step..." : `+ Create Step in ${domain}`}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Dynamic statistics row strictly calculated for currently selected department */}
        <div className="grid gap-4 md:grid-cols-3">
          {flowLayers.map((l) => {
            const count = departmentNodes.filter((n) => n.layer === l).length;
            const flagCount = departmentNodes.filter(
              (n) => n.layer === l && n.flag && n.flag !== "none",
            ).length;
            return (
              <div key={l} className="panel p-5">
                <div className="flex items-center justify-between">
                  <div className="label-eyebrow">
                    {domain} — {l}
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">{domain}</span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-3xl">{count}</span>
                  <span className="text-xs text-muted-foreground">steps</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground font-mono">
                  {flagCount > 0
                    ? `⚠️ ${flagCount} alerts active in ${domain} ${l}.`
                    : `✓ No process flags in ${domain} ${l}.`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
