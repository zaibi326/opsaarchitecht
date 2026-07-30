import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  flowLayers,
  initialNodes,
  workflowDomains,
  type WorkflowNode,
} from "@/lib/ops-data";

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
  duplicate: "border-signal-bad",
  "no-owner": "border-signal-warn",
  delay: "border-signal-warn",
};

const flagLabel: Record<string, string> = {
  duplicate: "Duplicate approval",
  "no-owner": "No owner",
  delay: "Information delay",
};

function WorkflowMapping() {
  const [domain, setDomain] = useState<string>("Sales");
  const [layer, setLayer] = useState<string>("All layers");
  const [nodes, setNodes] = useState<WorkflowNode[]>(initialNodes);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const visible = nodes.filter((n) => layer === "All layers" || n.layer === layer);

  function onPointerDown(e: React.PointerEvent, node: WorkflowNode) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      id: node.id,
      dx: e.clientX - rect.left - node.x,
      dy: e.clientY - rect.top - node.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    const x = Math.max(0, Math.min(rect.width - 190, e.clientX - rect.left - drag.dx));
    const y = Math.max(0, Math.min(rect.height - 80, e.clientY - rect.top - drag.dy));
    setNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, x, y } : n)));
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  return (
    <AppShell>
      <PageHeader
        module="Module 02 — Workflow Mapping"
        title="Map how work actually moves."
        intro="Drag any step to restructure the map. Flags are raised automatically where the flow duplicates an approval, loses an owner, or waits on information."
      />

      <div className="space-y-4 px-6 py-10 md:px-10">
        <div className="flex flex-wrap gap-2">
          {workflowDomains.map((d) => (
            <button
              key={d}
              onClick={() => setDomain(d)}
              className={`border px-4 py-2 text-xs transition-colors ${
                domain === d
                  ? "border-accent text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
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
              className={`px-3 py-1.5 font-mono text-[11px] tracking-widest uppercase transition-colors ${
                layer === l ? "text-accent" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div
          ref={canvasRef}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="hairline-grid panel relative h-[440px] w-full touch-none overflow-hidden"
        >
          {visible.map((n) => (
            <div
              key={n.id}
              onPointerDown={(e) => onPointerDown(e, n)}
              style={{ left: n.x, top: n.y }}
              className={`absolute w-[190px] cursor-grab border bg-card p-4 select-none active:cursor-grabbing ${
                n.flag ? flagStyle[n.flag] : "border-border"
              }`}
            >
              <div className="label-eyebrow">{n.layer.replace(" Flow", "")}</div>
              <div className="mt-2 text-sm font-medium">{n.label}</div>
              {n.flag && (
                <div
                  className={`mt-2 font-mono text-[10px] uppercase ${
                    n.flag === "duplicate" ? "text-signal-bad" : "text-signal-warn"
                  }`}
                >
                  {flagLabel[n.flag]}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {flowLayers.map((l) => (
            <div key={l} className="panel p-5">
              <div className="label-eyebrow">{l}</div>
              <div className="mt-3 font-mono text-2xl">
                {nodes.filter((n) => n.layer === l).length}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {l === "Approval Flow"
                  ? "Two of these approvals are duplicates of one another."
                  : l === "Decision Flow"
                    ? "Only one true decision point exists in this chain."
                    : "One information step has no assigned owner."}
              </p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}