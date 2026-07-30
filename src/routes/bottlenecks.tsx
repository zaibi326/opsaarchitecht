import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState, toggleBottleneckResolved, addBottleneck, deleteBottleneck } from "@/lib/server-functions";
import { toast } from "sonner";

const TITLE = "Bottleneck Detection — OpsArchitect AI";
const DESC =
  "Repeated approvals, manual work, duplicate systems, shadow processes and reporting overload with root causes.";

export const Route = createFileRoute("/bottlenecks")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Bottlenecks,
});

const priorityStyle: Record<string, string> = {
  Critical: "text-signal-bad border-signal-bad bg-signal-bad/5",
  High: "text-signal-warn border-signal-warn bg-signal-warn/5",
  Medium: "text-muted-foreground border-border bg-muted/5",
};

const categories = [
  "Repeated approvals",
  "Manual work",
  "Information delays",
  "Duplicate systems",
  "Repeated meetings",
  "Disconnected teams",
  "Shadow processes",
  "Reporting overload",
];

function Bottlenecks() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);

  // Form states for custom bottleneck
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [impact, setImpact] = useState("");
  const [priority, setPriority] = useState<"Critical" | "High" | "Medium">("High");
  const [rootCause, setRootCause] = useState("");
  const [recommendation, setRecommendation] = useState("");

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const toggleResolvedMutation = useMutation({
    mutationFn: toggleBottleneckResolved,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Bottleneck status updated.");
    },
    onError: () => {
      toast.error("Failed to update bottleneck status.");
    },
  });

  const addBottleneckMutation = useMutation({
    mutationFn: addBottleneck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setShowAddForm(false);
      setTitle("");
      setImpact("");
      setRootCause("");
      setRecommendation("");
      toast.success("Custom bottleneck added.");
    },
    onError: () => {
      toast.error("Failed to add bottleneck.");
    },
  });

  const deleteBottleneckMutation = useMutation({
    mutationFn: deleteBottleneck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Bottleneck deleted.");
    },
    onError: () => {
      toast.error("Failed to delete bottleneck.");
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

  const customList = dbState.custom_bottlenecks || [];

  // --- AUTOMATED DETECTION RULES ---
  const autoBottlenecks: Array<{
    id: string;
    title: string;
    category: string;
    impact: string;
    priority: "Critical" | "High" | "Medium";
    rootCause: string;
    recommendation: string;
    isAuto: boolean;
    resolved: boolean;
  }> = [];

  // Rule 1: Duplicate approvals in workflow nodes
  const duplicateApprovals = dbState.workflow_nodes.filter((n) => n.flag === "duplicate");
  if (duplicateApprovals.length > 0) {
    autoBottlenecks.push({
      id: "auto-dup-approval",
      title: `Redundant approval points in workflow: ${duplicateApprovals.map((n) => n.label).join(", ")}`,
      category: "Repeated approvals",
      impact: "Creates friction in flow time; steps are blocked waiting for duplicate review.",
      priority: "Critical",
      rootCause: "Same scope is re-verified at sequential stages.",
      recommendation: "Consolidate into a single delegated approval with value thresholds.",
      isAuto: true,
      resolved: false, // Resolved only if user fixes workflow flags
    });
  }

  // Rule 2: Accountability gaps in RACI matrix
  const unownedSteps = dbState.ownership.filter((r) => r.issue === "no-owner");
  if (unownedSteps.length > 0) {
    autoBottlenecks.push({
      id: "auto-unowned-steps",
      title: `Unowned steps in RACI matrix: ${unownedSteps.map((s) => s.step).join(", ")}`,
      category: "Accountability gaps",
      impact: "Work is done ad-hoc; no individual ensures execution quality or standard compliance.",
      priority: "Critical",
      rootCause: "Workflow steps mapped without process/decision ownership.",
      recommendation: "Assign named operational roles as accountable owners in the Ownership Engine.",
      isAuto: true,
      resolved: false, // Resolved only if RACI is filled
    });
  }

  // Rule 3: Information delay in workflow
  const delays = dbState.workflow_nodes.filter((n) => n.flag === "delay");
  if (delays.length > 0) {
    autoBottlenecks.push({
      id: "auto-delays",
      title: `Process delays mapped: ${delays.map((n) => n.label).join(", ")}`,
      category: "Information delays",
      impact: "Process stalls; downstream tasks wait for notifications or document matching.",
      priority: "High",
      rootCause: "Event status captured on paper or manually re-keyed.",
      recommendation: "Digitize logging at the point of origin before automating reports.",
      isAuto: true,
      resolved: false,
    });
  }

  // Merge lists
  const allBottlenecks = [
    ...autoBottlenecks,
    ...customList.map((b) => ({ ...b, isAuto: false })),
  ];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addBottleneckMutation.mutate({
      title,
      category,
      impact,
      priority,
      rootCause,
      recommendation,
    });
  };

  const handleToggle = (id: string, isAuto: boolean) => {
    if (isAuto) {
      toast.info("Auto-detected bottlenecks must be resolved by fixing process maps or RACI assignments directly.");
      return;
    }
    toggleResolvedMutation.mutate(id);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this custom finding?")) {
      deleteBottleneckMutation.mutate(id);
    }
  };

  const criticalCount = allBottlenecks.filter((b) => b.priority === "Critical" && !b.resolved).length;
  const activeCount = allBottlenecks.filter((b) => !b.resolved).length;

  return (
    <AppShell>
      <PageHeader
        module="Module 04 — Bottleneck Detection"
        title="Where the operating model loses time."
        intro="Auto-detected process issues are computed dynamically from your workflow map and RACI mappings. Custom findings can be documented below. Mark findings as resolved to clear them from your recommendations roadmap."
        actions={
          <div className="flex gap-4 items-center">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="border border-border px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors cursor-pointer text-foreground"
            >
              {showAddForm ? "Cancel" : "+ Add Custom Finding"}
            </button>
            <div className="text-right">
              <div className="label-eyebrow">Active Findings</div>
              <div className="font-mono text-sm">
                {criticalCount} critical · {activeCount} total active
              </div>
            </div>
          </div>
        }
      />

      <div className="space-y-6 px-6 py-10 md:px-10">
        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="panel p-6 space-y-4 max-w-xl">
            <div className="font-semibold text-xs uppercase tracking-wider">Document Custom Operational Finding</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="btitle" className="label-eyebrow">Title / Symptom</label>
                <input
                  id="btitle"
                  placeholder="e.g. Inconsistent month-end invoicing"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground"
                  required
                />
              </div>
              <div>
                <label htmlFor="bcategory" className="label-eyebrow">Category</label>
                <select
                  id="bcategory"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bpriority" className="label-eyebrow">Priority</label>
                <select
                  id="bpriority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bimpact" className="label-eyebrow">Operational Impact</label>
                <input
                  id="bimpact"
                  placeholder="e.g. Leads to 2 days delay and 11% customer drop-off"
                  value={impact}
                  onChange={(e) => setImpact(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bcause" className="label-eyebrow">Root Cause</label>
                <textarea
                  id="bcause"
                  placeholder="Why does this happen?"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  rows={3}
                  className="mt-1.5 w-full resize-none border border-input bg-background p-3 text-xs outline-none focus:border-accent text-foreground"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="brecom" className="label-eyebrow">Remediation Recommendation</label>
                <textarea
                  id="brecom"
                  placeholder="What is the non-technical structural fix?"
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                  rows={3}
                  className="mt-1.5 w-full resize-none border border-input bg-background p-3 text-xs outline-none focus:border-accent text-foreground"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={addBottleneckMutation.isPending}
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 hover:opacity-90 transition-opacity cursor-pointer"
            >
              {addBottleneckMutation.isPending ? "Adding..." : "Add Finding"}
            </button>
          </form>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {allBottlenecks.map((b) => (
            <article
              key={b.id}
              className={`panel p-6 flex flex-col justify-between transition-all ${
                b.resolved ? "opacity-40 border-dashed bg-card/20" : "bg-card"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="label-eyebrow">{b.category}</span>
                      {b.isAuto && (
                        <span className="font-mono text-[8px] bg-accent/10 border border-accent/20 text-accent px-1 py-0.5 rounded tracking-wider">
                          Auto-Detected
                        </span>
                      )}
                    </div>
                    <h2 className={`mt-2 text-sm font-semibold text-foreground ${b.resolved ? "line-through" : ""}`}>
                      {b.title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 border px-2.5 py-1 font-mono text-[9px] tracking-widest uppercase ${priorityStyle[b.priority]}`}
                  >
                    {b.priority}
                  </span>
                </div>

                <dl className="mt-5 space-y-4 text-xs">
                  <div>
                    <dt className="label-eyebrow">Impact</dt>
                    <dd className="mt-1 text-muted-foreground">{b.impact}</dd>
                  </div>
                  <div>
                    <dt className="label-eyebrow">Root cause</dt>
                    <dd className="mt-1 text-muted-foreground">{b.rootCause}</dd>
                  </div>
                  <div>
                    <dt className="label-eyebrow">Recommendation</dt>
                    <dd className="mt-1 text-foreground font-medium">{b.recommendation}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 border-t border-border pt-4 flex items-center justify-between">
                <button
                  onClick={() => handleToggle(b.id, b.isAuto)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                    b.resolved
                      ? "bg-signal-good/10 text-signal-good border border-signal-good/20 hover:bg-signal-good/20"
                      : "border border-border hover:bg-secondary text-foreground"
                  }`}
                >
                  {b.resolved ? "✓ Resolved" : "Mark Resolved"}
                </button>
                
                {!b.isAuto && (
                  <button
                    onClick={() => handleDelete(b.id)}
                    className="text-xs text-destructive/70 hover:text-destructive cursor-pointer"
                  >
                    Delete Finding
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  );
}