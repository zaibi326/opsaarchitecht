// @ts-nocheck
import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  getDbState,
  saveDiagnosticAnswer,
  addDiagnosticQuestion,
  deleteDiagnosticQuestion,
} from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { HelpCircle, Calculator } from "lucide-react";
import { toast } from "sonner";

const quickOptions: Record<string, string[]> = {
  departments: [
    "Sales",
    "Finance",
    "HR",
    "Operations",
    "Supply Chain",
    "Manufacturing",
    "IT",
    "Procurement",
    "Customer Service",
  ],
  roles: [
    "COO",
    "Regional Ops Manager",
    "Finance Controller",
    "Sales Director",
    "Plant Lead",
    "Logistics Coord.",
    "Marketing Ops",
    "Finance Ops",
    "Support Agent",
    "Production Analyst",
  ],
  "decision-flow": [
    "Deal desk (informal)",
    "Weekly ops review",
    "COO escalation",
    "Departmental budget checkpoint",
    "Board alignment",
  ],
  "approval-chains": [
    "Requester → Ops Manager",
    "Ops Manager → Controller → COO",
    "Finance re-check",
    "VP signoff",
    "CFO approval",
  ],
  kpis: [
    "OTIF 91%",
    "Gross margin 34%",
    "Ticket FRT 6h",
    "Attrition 14%",
    "Net Promoter Score (NPS)",
    "Inventory turns",
    "Revenue per FTE",
  ],
  "pain-points": [
    "PO approvals",
    "Quote turnaround",
    "Month-end close",
    "Onboarding delay",
    "Inventory lag",
    "Customer complaint loop",
  ],
  software: [
    "Salesforce",
    "SAP B1",
    "HubSpot",
    "Zendesk",
    "BambooHR",
    "Spreadsheets",
    "Notion",
    "Slack",
    "Teams",
    "n8n",
  ],
  meetings: [
    "14 recurring weeklies",
    "9 produce no recorded decision",
    "Monthly leadership alignment",
    "Daily operational sync",
  ],
  "manual-tasks": [
    "Order entry",
    "Invoice matching",
    "Commission calc",
    "Shift rota",
    "Manual lead dispatch",
    "Copying PDF data to ERP",
  ],
  "duplicate-work": [
    "Weekly revenue pack (Sales + Finance)",
    "Stock report (Ops + Production)",
    "Duplicate customer master entry",
    "Manual double-entry in CRM",
  ],
  channels: [
    "Email",
    "WhatsApp groups",
    "Teams / Slack",
    "Verbal on the floor",
    "Shadow spreadsheets",
  ],
};

const TITLE = "Operational Diagnostics — OpsArchitect AI";
const DESC =
  "A guided AI interview that captures departments, roles, decision flow, approvals, KPIs and manual work.";

export const Route = createFileRoute("/diagnostics")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Diagnostics,
});

const statusStyle: Record<string, string> = {
  complete: "text-signal-good border-signal-good/20 bg-signal-good/5",
  partial: "text-signal-warn border-signal-warn/20 bg-signal-warn/5",
  open: "text-signal-bad border-signal-bad/20 bg-signal-bad/5",
};

function Diagnostics() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState("");
  const [answer, setAnswer] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showExplainScore, setShowExplainScore] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newQuestion, setNewQuestion] = useState("");

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const diagnostics = useMemo(() => dbState?.diagnostics || [], [dbState?.diagnostics]);

  // Set first question as active by default
  useEffect(() => {
    if (diagnostics.length > 0 && !activeId) {
      setActiveId(diagnostics[0].id);
    }
  }, [diagnostics, activeId]);

  const current = diagnostics.find((s) => s.id === activeId) || diagnostics[0];

  // Prefill answer textarea when active question changes
  useEffect(() => {
    if (current) {
      setAnswer(current.captured.join("\n"));
    }
  }, [activeId, current]);

  const saveAnswerMutation = useMutation({
    mutationFn: saveDiagnosticAnswer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Diagnostic answer updated.");
    },
    onError: () => {
      toast.error("Failed to update answer.");
    },
  });

  const addQuestionMutation = useMutation({
    mutationFn: addDiagnosticQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setShowAddForm(false);
      setNewTitle("");
      setNewQuestion("");
      toast.success("Custom diagnostic question created.");
    },
    onError: () => {
      toast.error("Failed to add question.");
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: deleteDiagnosticQuestion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Custom question deleted.");
      // Reset active index
      if (diagnostics.length > 0) {
        setActiveId(diagnostics[0].id);
      }
    },
    onError: () => {
      toast.error("Failed to delete question.");
    },
  });

  if (isLoading || !dbState || !current) {
    return (
      <AppShell>
        <div className="p-10 space-y-10 animate-pulse">
          <div className="h-20 bg-muted/20 w-1/3 rounded" />
          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            <div className="h-96 bg-muted/20 rounded" />
            <div className="h-96 bg-muted/20 rounded" />
          </div>
        </div>
      </AppShell>
    );
  }

  const computed = computeMetrics(dbState);
  const completed = diagnostics.filter((s) => s.status === "complete").length;

  const handleSubmit = (status: "complete" | "partial") => {
    saveAnswerMutation.mutate({
      id: current.id,
      answer,
      status,
    });
  };

  const handleSkip = () => {
    // Save current status as is or mark partial, then move to next
    saveAnswerMutation.mutate({
      id: current.id,
      answer: answer || current.captured.join("\n"),
      status: current.captured.length > 0 ? "partial" : "open",
    });

    // Find next index
    const index = diagnostics.findIndex((s) => s.id === current.id);
    if (index !== -1 && index < diagnostics.length - 1) {
      setActiveId(diagnostics[index + 1].id);
    }
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newQuestion.trim()) return;
    addQuestionMutation.mutate({
      title: newTitle,
      question: newQuestion,
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this custom diagnostic section?")) {
      deleteQuestionMutation.mutate(id);
    }
  };

  return (
    <AppShell>
      <PageHeader
        module="Module 01 — Operational Diagnostics"
        title="The AI interviews the organisation."
        intro="Structured questioning across every operating dimension. Nothing is recommended at this stage — the objective is an accurate picture of how work, decisions and information actually move."
        actions={
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowExplainScore(!showExplainScore)}
              className="flex items-center gap-1.5 border border-border px-3 py-1.5 rounded text-xs font-semibold hover:border-accent hover:bg-secondary transition-all cursor-pointer text-foreground"
            >
              <HelpCircle className="size-3.5 text-accent" />
              <span>{showExplainScore ? "Hide Score Logic" : "Explain Scores"}</span>
            </button>
            <div className="text-right">
              <div className="label-eyebrow">Coverage</div>
              <div className="font-mono text-sm">
                {completed} / {diagnostics.length} complete
              </div>
            </div>
          </div>
        }
      />

      {/* Explain Score Drawer / Audit Modal */}
      {showExplainScore && (
        <div className="px-6 md:px-10 pt-6 animate-slide-in">
          <div className="panel p-6 bg-card border-l-4 border-l-accent space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="size-4 text-accent" />
                <h3 className="text-sm font-bold text-foreground">
                  Operational Health Explainability Engine (INPUT → WEIGHT → CALCULATION → RESULT)
                </h3>
              </div>
              <button
                onClick={() => setShowExplainScore(false)}
                className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Every score in OpsArchitect AI is deterministic and traceable. normal users see summarized benchmarks, while executive auditors can inspect the raw formula, weights, and inputs below:
            </p>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-2">
              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">1. Ownership Clarity</strong>
                  <span className="font-mono text-accent font-bold">{computed.ownershipScore}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 15%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Clear Process &amp; Decision Owners ({dbState.ownership?.filter((r: any) => r.issue === "none").length || 0} of {dbState.ownership?.length || 0} steps)</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: (Clear RACI Steps / Total Steps) × 100 = {computed.ownershipScore}%
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">2. Decision Latency</strong>
                  <span className="font-mono text-accent font-bold">{computed.decisionScore}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 15%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Unowned gates, conflicting sign-offs, and meeting decision lag</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (conflicts × 12) - (unowned × 10) - (bottlenecks × 12) = {computed.decisionScore}%
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">3. Workflow Complexity</strong>
                  <span className="font-mono text-accent font-bold">{computed.workflowScore}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 10%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Duplicate approval nodes &amp; handoff delay flags in workflow graph</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (duplicate nodes × 15) - (delay flags × 10) = {computed.workflowScore}%
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">4. Handoff Friction</strong>
                  <span className="font-mono text-accent font-bold">{Math.max(25, 100 - (dbState.custom_bottlenecks?.filter((b: any) => !b.resolved && b.category === "Disconnected teams").length || 0) * 20)}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 10%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Inter-departmental handoffs between Sales, Ops, and Finance</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (Disconnected Team Bottlenecks × 20)
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">5. Exception Frequency</strong>
                  <span className="font-mono text-accent font-bold">{Math.max(20, 100 - (dbState.custom_bottlenecks?.filter((b: any) => !b.resolved && b.category === "Shadow processes").length || 0) * 18)}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 10%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Volume diverted to WhatsApp groups &amp; shadow channels</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (Active Shadow Bottlenecks × 18)
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">6. Data Quality</strong>
                  <span className="font-mono text-accent font-bold">{computed.dataScore}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 10%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Manual re-keying bottlenecks and software master declaration</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (Manual Re-keying × 12) - (Missing Master Data × 25) = {computed.dataScore}%
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">7. Process Consistency</strong>
                  <span className="font-mono text-accent font-bold">{computed.dimensions.find((d: any) => d.label === "Process Stability")?.score || 50}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 10%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Standard operating lane compliance vs ad-hoc bypasses</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (Stability Bottlenecks × 15)
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">8. Escalation Dependency</strong>
                  <span className="font-mono text-accent font-bold">{Math.max(30, 100 - (dbState.custom_bottlenecks?.filter((b: any) => !b.resolved && b.category === "Repeated meetings").length || 0) * 15)}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 10%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Executive hours consumed in unrecorded weekly review forums</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (Meeting Bottlenecks × 15)
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-foreground font-semibold">9. Accountability Clarity</strong>
                  <span className="font-mono text-accent font-bold">{Math.max(20, 100 - (dbState.ownership?.filter((r: any) => r.issue === "missing-accountability" || r.issue === "responsibility-without-authority").length || 0) * 15)}/100</span>
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">WEIGHT: 5%</div>
                <div className="text-[11px] text-muted-foreground"><strong>INPUT:</strong> Missing KPI or Data owners across RACI rows</div>
                <div className="p-2 rounded bg-card border border-border/60 font-mono text-[10px] text-muted-foreground">
                  CALCULATION: 100 - (Missing Accountability Rows × 15)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 px-6 py-10 md:px-10 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <div className="panel divide-y divide-border overflow-hidden">
            {diagnostics.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveId(s.id);
                }}
                className={`flex w-full items-center justify-between px-5 py-3 text-left text-sm transition-colors hover:bg-secondary cursor-pointer ${
                  s.id === current.id ? "bg-secondary font-medium" : ""
                }`}
              >
                <span className="truncate mr-2">{s.title}</span>
                <span
                  className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${statusStyle[s.status]}`}
                >
                  {s.status}
                </span>
              </button>
            ))}
          </div>

          <div className="panel p-4">
            {!showAddForm ? (
              <button
                onClick={() => setShowAddForm(true)}
                className="w-full border border-dashed border-border py-3 text-xs font-mono uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-accent transition-colors cursor-pointer"
              >
                + Add Custom Area
              </button>
            ) : (
              <form onSubmit={handleAddQuestion} className="space-y-3">
                <div className="font-semibold text-xs uppercase tracking-wider">
                  New Interview Area
                </div>
                <div>
                  <label htmlFor="newTitle" className="sr-only">
                    Title
                  </label>
                  <input
                    id="newTitle"
                    placeholder="Area Title (e.g. Storage)"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="newQuestion" className="sr-only">
                    Question
                  </label>
                  <textarea
                    id="newQuestion"
                    placeholder="Interview Question..."
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    rows={3}
                    className="w-full resize-none border border-input bg-background p-2 text-xs outline-none focus:border-accent"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="bg-primary text-primary-foreground text-[10px] uppercase tracking-wider font-semibold px-3 py-1.5 hover:opacity-90 transition-opacity"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="border border-border text-[10px] uppercase tracking-wider px-3 py-1.5 hover:bg-secondary transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <div className="panel p-6 md:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="label-eyebrow">Interview thread — {current.title}</div>
              {current.id.startsWith("custom-") && (
                <button
                  onClick={() => handleDelete(current.id)}
                  className="text-xs text-destructive/80 hover:text-destructive border border-destructive/20 hover:border-destructive/50 px-2.5 py-1 transition-colors cursor-pointer"
                >
                  Delete Section
                </button>
              )}
            </div>

            <div className="mt-6 border-l-2 border-accent pl-5">
              <div className="label-eyebrow">OpsArchitect AI</div>
              <p className="mt-2 text-base leading-relaxed text-foreground">{current.question}</p>
            </div>

            <div className="mt-8">
              <div className="label-eyebrow">Captured Findings</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {current.captured.length === 0 ? (
                  <span className="text-xs text-muted-foreground italic">
                    No findings captured yet. Type your response below.
                  </span>
                ) : (
                  current.captured.map((c: string, i: number) => (
                    <span
                      key={`${c}-${i}`}
                      className="border border-border px-3 py-1.5 text-xs bg-muted/10 font-mono text-muted-foreground"
                    >
                      {c}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-border">
            {quickOptions[current.id] && (
              <div className="mb-6">
                <span className="label-eyebrow block mb-2.5">
                  Smart Chips (Click to Toggle Options)
                </span>
                <div className="flex flex-wrap gap-2">
                  {quickOptions[current.id].map((opt) => {
                    const cleanAnswer = answer || "";
                    const isSelected = cleanAnswer
                      .split(/[\n,;·•]+/)
                      .map((x) => x.trim().toLowerCase())
                      .includes(opt.toLowerCase());
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          const items = cleanAnswer
                            .split(/[\n,;•]+/)
                            .map((x) => x.trim())
                            .filter((x) => x.length > 0);
                          const idx = items.findIndex((x) => x.toLowerCase() === opt.toLowerCase());
                          if (idx > -1) {
                            items.splice(idx, 1);
                          } else {
                            items.push(opt);
                          }
                          setAnswer(items.join(", "));
                        }}
                        className={`border px-3 py-1.5 text-xs rounded transition-all cursor-pointer ${
                          isSelected
                            ? "bg-accent/15 border-accent text-accent font-semibold"
                            : "border-border hover:bg-secondary text-muted-foreground"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="label-eyebrow" htmlFor="answer">
              Your response (newline or commas create separate items)
            </label>
            <textarea
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={4}
              placeholder="Select options from the smart chips above or type custom responses here..."
              className="mt-3 w-full resize-none border border-input bg-background p-4 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent rounded transition-all"
            />
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleSubmit("complete")}
                  disabled={saveAnswerMutation.isPending}
                  className="bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                >
                  {saveAnswerMutation.isPending ? "Saving..." : "Submit Complete"}
                </button>
                <button
                  onClick={() => handleSubmit("partial")}
                  disabled={saveAnswerMutation.isPending}
                  className="border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary text-foreground cursor-pointer"
                >
                  Save Draft
                </button>
              </div>
              <button
                onClick={handleSkip}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Skip &amp; Next →
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
