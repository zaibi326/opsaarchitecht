import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState, toggleRemediationItem, saveOperationalIntervention, saveOperationalFinding } from "@/lib/api";
import { computeMetrics, type RoleKey } from "@/lib/scoring";
import { recommendations } from "@/lib/ops-data";
import { toast } from "sonner";
import { Check, Users, Target, ShieldCheck, DollarSign, Sparkles, AlertTriangle, ArrowRight, Play } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

const TITLE = "Executive Recommendations — OpsArchitect AI";
const DESC =
  "Context-aware operational, governance, decision, and workflow recommendations connected to measurable enterprise outcomes.";

export const Route = createFileRoute("/recommendations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Recommendations,
});

function Recommendations() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState<RoleKey>("CEO");

  useEffect(() => {
    const savedRole = (localStorage.getItem("executive_role") as RoleKey) || "CEO";
    setActiveRole(savedRole);

    const handleRoleChange = () => {
      const updated = (localStorage.getItem("executive_role") as RoleKey) || "CEO";
      setActiveRole(updated);
    };

    window.addEventListener("executive_role_changed", handleRoleChange);
    return () => window.removeEventListener("executive_role_changed", handleRoleChange);
  }, []);

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const [localCompleted, setLocalCompleted] = useState<string[] | null>(null);

  useEffect(() => {
    if (dbState?.remediation_completed) {
      setLocalCompleted(dbState.remediation_completed);
    }
  }, [dbState?.remediation_completed]);

  const completedItems = localCompleted !== null ? localCompleted : (dbState?.remediation_completed || []);

  const toggleItemMutation = useMutation({
    mutationFn: (item: string) => toggleRemediationItem(item),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Action item status updated.");
    },
    onError: (_err, item: string) => {
      setLocalCompleted((prev) => {
        const current = prev || [];
        return current.includes(item) ? current.filter((i) => i !== item) : [...current, item];
      });
      toast.error("Failed to update action item.");
    },
  });

  const handleCheckboxChange = (item: string) => {
    const isChecked = completedItems.includes(item);
    const updated = isChecked
      ? completedItems.filter((i) => i !== item)
      : [...completedItems, item];
    
    setLocalCompleted(updated);

    queryClient.setQueryData(["dbState"], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        remediation_completed: updated,
      };
    });

    toggleItemMutation.mutate(item);
  };

  const handleConvertToIntervention = async (rec: any) => {
    try {
      const interventionPayload = {
        id: `int-${Date.now()}`,
        domain: "Core Enterprise",
        process: rec.problem,
        problem: rec.problem,
        processOwner: rec.owner,
        decisionOwner: rec.owner,
        decisionAuthority: "Authorized Process Signer",
        baselinePeriod: "30 Operating Days Baseline",
        baselineValue: 100,
        baselineUnit: "Operational Latency (Index)",
        interventionDate: new Date().toISOString().split("T")[0],
        actionDescription: rec.requiredAction,
        targetOutcome: rec.expectedImpact,
        targetValue: 40,
        currentValue: null,
        previousValue: null,
        leadingIndicators: [
          {
            id: `lead-${Date.now()}-1`,
            name: "Pending Process Approval Backlog",
            baseline: 12,
            current: null,
            target: 2,
            unit: "Tasks",
            status: "AWAITING_EVIDENCE",
          },
        ],
        laggingIndicators: [
          {
            id: `lag-${Date.now()}-1`,
            name: "Process Cycle Turnaround",
            baseline: 48,
            current: null,
            target: 12,
            unit: "Hours",
            status: "AWAITING_EVIDENCE",
          },
        ],
        operationalSignals: [rec.rootCause],
        expectedImprovement: rec.expectedImpact,
        riskConsequence: "Ongoing operating friction and turnaround delay.",
        evidenceSources: ["Diagnostic findings & System logs"],
        measurementPeriod: "30 Operating Days",
        status: "PLANNED",
        sustainability: {
          initialImprovement: "Awaiting implementation.",
          d30Status: "NOT_YET_MEASURED",
          d60Status: "NOT_YET_MEASURED",
          d90Status: "NOT_YET_MEASURED",
          recurrenceStatus: "NOT_YET_MEASURED",
          ownershipStability: "STABLE",
          authorityStability: "RESPECTED",
          signalStability: "STABLE",
        },
        estimatedFrictionAnnual: 60000,
        observedFrictionReduction: null,
        validationVerdict: "Not Yet Measured",
      };

      await saveOperationalIntervention(interventionPayload);
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Converted to Operational Intervention! Opening Validation Workbench...");
      navigate({ to: "/outcomes" });
    } catch (err: any) {
      toast.error("Failed to convert recommendation.");
    }
  };

  const handlePromoteToFinding = async (rec: any) => {
    try {
      await saveOperationalFinding({
        process: rec.problem,
        sourceEvidence: `Derived from Recommendation: ${rec.problem}. Root Cause: ${rec.rootCause}`,
        owner: rec.owner,
        decisionOwner: rec.owner.includes("Controller") || rec.owner.includes("COO") ? rec.owner : "VP Operations / COO",
        decisionRight: "Authority to reallocate process resources and adjust operational procedure within threshold",
        requiredAction: rec.requiredAction,
        severity: rec.priority === "Critical" ? "Critical" : "High",
        category: rec.problem.toLowerCase().includes("accountab") ? "UNCLEAR_AUTHORITY" : "RECURRING_BOTTLENECK",
        status: "DECISION_REQUIRED",
        targetOutcome: rec.expectedImpact,
        costOfInactionAnnual: rec.priority === "Critical" ? 64000 : 32000,
      });
      await queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Promoted to Operational Attention Queue! Opening Dashboard...");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error("Failed to promote recommendation to finding.");
    }
  };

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

  const computed = computeMetrics({
    ...dbState,
    remediation_completed: completedItems,
  }, activeRole);

  const roleInsight = computed.roleInsights[activeRole] || computed.roleInsights.CEO;
  const outcomes = computed.measurableOutcomes;

  let totalItemsCount = 0;
  let completedItemsCount = 0;
  recommendations.forEach((r) => {
    r.items.forEach((item) => {
      totalItemsCount++;
      if (completedItems.includes(item)) {
        completedItemsCount++;
      }
    });
  });

  const structuredRecommendations = useMemo(() => {
    const list: Array<{
      id: string;
      problem: string;
      rootCause: string;
      owner: string;
      priority: "Critical" | "High" | "Medium";
      expectedImpact: string;
      requiredAction: string;
      successMetric: string;
      reassessmentCondition: string;
    }> = [];

    // From active custom bottlenecks in database
    (dbState?.custom_bottlenecks || []).forEach((b: any) => {
      list.push({
        id: b.id || b.title,
        problem: b.title,
        rootCause: b.rootCause || "Undefined cross-department handoff and non-delegated authority.",
        owner: b.category === "Repeated approvals" ? "Finance Controller" : b.category === "Manual work" ? "Logistics Coord." : "Regional Ops Manager",
        priority: b.priority || "High",
        expectedImpact: b.impact || "Reduces operating cycle delay and eliminates duplicate labor.",
        requiredAction: b.recommendation || "Establish standardized process boundary and publish delegated sign-off criteria.",
        successMetric: "Zero unapproved bypasses for 30 consecutive operating days.",
        reassessmentCondition: "Verify via weekly audit log and throughput measurement.",
      });
    });

    // From unowned / conflicting ownership steps
    (dbState?.ownership || []).filter((r: any) => r.issue !== "none").forEach((r: any) => {
      list.push({
        id: `raci-${r.step}`,
        problem: `Unclear Accountability on Step: "${r.step}"`,
        rootCause: `Status is flagged as "${r.issue.replace("-", " ")}". Missing single accountable decision authority.`,
        owner: r.decisionOwner !== "—" ? r.decisionOwner : "COO",
        priority: r.step.toLowerCase().includes("quote") || r.step.toLowerCase().includes("pricing") ? "Critical" : "High",
        expectedImpact: "Eliminates decision stalling and removes rework write-offs.",
        requiredAction: `Assign one named accountable role in RACI matrix for "${r.step}".`,
        successMetric: "100% of decisions on this step recorded with single accountable signer.",
        reassessmentCondition: "Reassess in RACI matrix upon role confirmation.",
      });
    });

    return list;
  }, [dbState?.custom_bottlenecks, dbState?.ownership]);

  return (
    <AppShell>
      <PageHeader
        module="Module 07 — Context-Aware Recommendations"
        title="Better Decisions Through Clear Accountability"
        intro="Recommendations are context-aware and linked directly to measurable outcomes. Closing items updates your operational health profile and decision quality score in real time."
        actions={
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
              <Users className="size-3.5 text-accent" />
              <span className="text-muted-foreground">Executive Perspective:</span>
              <select
                value={activeRole}
                onChange={(e) => {
                  const role = e.target.value as RoleKey;
                  setActiveRole(role);
                  localStorage.setItem("executive_role", role);
                  window.dispatchEvent(new Event("executive_role_changed"));
                }}
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
              >
                <option value="CEO" className="bg-card text-foreground">CEO</option>
                <option value="COO" className="bg-card text-foreground">COO</option>
                <option value="Operations Manager" className="bg-card text-foreground">Operations Manager</option>
                <option value="Department Manager" className="bg-card text-foreground">Department Manager</option>
                <option value="Admin" className="bg-card text-foreground">Admin</option>
              </select>
            </div>

            <div className="text-right border-l border-border pl-4">
              <div className="label-eyebrow">Transformation Progress</div>
              <div className="font-mono text-sm font-semibold text-accent">
                {completedItemsCount} / {totalItemsCount} actions closed
              </div>
            </div>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-10 md:px-10">
        {/* Role-Specific Executive Mandate Card */}
        <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-accent" />
              <span className="label-eyebrow text-accent">{activeRole} Contextual Recommendations</span>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Directly mapped from real enterprise assessment
            </span>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed font-medium">
            {roleInsight.summary}
          </p>

          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            {roleInsight.topRecommendations.map((rec, idx) => (
              <div key={idx} className="p-3 rounded bg-background/50 border border-border text-xs space-y-1">
                <span className="font-mono text-[9px] text-accent block uppercase">Priority {idx + 1}</span>
                <span className="font-medium text-foreground">{rec}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Section 16: Diagnostic Findings Action Dossier (PROBLEM -> ROOT CAUSE -> OWNER -> PRIORITY -> EXPECTED IMPACT -> REQUIRED ACTION -> SUCCESS METRIC -> REASSESSMENT CONDITION) */}
        {structuredRecommendations.length > 0 && (
          <section className="panel p-6 bg-card space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Target className="size-4 text-accent" />
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Section 16 — Diagnostic Findings Action Dossier
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Deterministic 8-factor remediation derived from actual diagnostic gaps and unowned workflow nodes.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent/10 text-accent border border-accent/20 font-bold uppercase">
                {structuredRecommendations.length} Dynamic Items
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {structuredRecommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-lg bg-background/60 border border-border space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
                    <div>
                      <span className="text-[10px] font-mono text-signal-bad uppercase font-bold block">PROBLEM:</span>
                      <strong className="text-foreground text-sm">{rec.problem}</strong>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[9px] uppercase font-bold shrink-0 ${
                        rec.priority === "Critical"
                          ? "bg-signal-bad/20 text-signal-bad border border-signal-bad/30"
                          : "bg-signal-warn/20 text-signal-warn border border-signal-warn/30"
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div>
                      <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold block">ROOT CAUSE:</span>
                      <p className="text-muted-foreground">{rec.rootCause}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold block">ACCOUNTABLE OWNER:</span>
                        <strong className="text-foreground">{rec.owner}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-signal-good uppercase font-bold block">EXPECTED IMPACT:</span>
                        <span className="text-foreground">{rec.expectedImpact}</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-card border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold block">REQUIRED ACTION:</span>
                      <p className="text-foreground font-medium">{rec.requiredAction}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] font-mono text-muted-foreground">
                      <div>
                        <span className="font-bold text-foreground block">SUCCESS METRIC:</span>
                        <span>{rec.successMetric}</span>
                      </div>
                      <div>
                        <span className="font-bold text-foreground block">REASSESSMENT:</span>
                        <span>{rec.reassessmentCondition}</span>
                      </div>
                    </div>

                    {/* Full Recommendation Traceability Chain */}
                    <div className="p-2.5 rounded bg-secondary/40 border border-border/80 font-mono text-[10px] space-y-1">
                      <span className="text-primary font-bold uppercase tracking-wider block">Deterministic Recommendation Traceability Chain:</span>
                      <div className="flex items-center gap-1.5 flex-wrap text-muted-foreground">
                        <span className="text-foreground font-semibold">Evidence</span> &rarr;
                        <span className="text-foreground font-semibold">Finding</span> &rarr;
                        <span className="text-rose-400 font-semibold">Risk ({rec.priority})</span> &rarr;
                        <span className="text-foreground font-semibold">Recommendation</span> &rarr;
                        <span className="text-amber-400 font-semibold">Decision Required</span> &rarr;
                        <span className="text-foreground font-semibold">Owner ({rec.owner})</span> &rarr;
                        <span className="text-foreground font-semibold">Action</span> &rarr;
                        <span className="text-emerald-400 font-semibold">Target Outcome</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border flex flex-wrap items-center justify-end gap-2">
                      <button
                        onClick={() => handlePromoteToFinding(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Sparkles className="size-3" />
                        <span>Promote to Operational Finding (Queue)</span>
                        <ArrowRight className="size-3" />
                      </button>
                      <button
                        onClick={() => handleConvertToIntervention(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent/15 hover:bg-accent/25 text-accent text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Play className="size-3" />
                        <span>Convert to Operational Intervention</span>
                        <ArrowRight className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Connect to Measurable Outcomes */}
        <section className="panel p-6 bg-card space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <DollarSign className="size-4 text-signal-good" />
              <h3 className="text-sm font-semibold text-foreground">Connected Measurable Outcomes</h3>
            </div>
            <span className="text-xs font-mono text-signal-good font-bold">
              Est. £{(outcomes.estimatedAnnualCostReduction / 1000).toFixed(0)}k Annual Impact
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-4 text-xs font-mono">
            <div className="p-3 rounded bg-background/50 border border-border text-center">
              <span className="text-muted-foreground block text-[9px] uppercase">Hours Saved</span>
              <span className="text-xl font-bold text-foreground mt-1 block">{outcomes.estimatedHoursSavedPerWeek} hrs/wk</span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border text-center">
              <span className="text-muted-foreground block text-[9px] uppercase">Decision Velocity</span>
              <span className="text-xl font-bold text-signal-good mt-1 block">-{outcomes.decisionTimeReductionDays} days</span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border text-center">
              <span className="text-muted-foreground block text-[9px] uppercase">Risk Reduction</span>
              <span className="text-xl font-bold text-accent mt-1 block">+{outcomes.riskReductionPercent}%</span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border text-center">
              <span className="text-muted-foreground block text-[9px] uppercase">Workflow Efficiency</span>
              <span className="text-xl font-bold text-signal-good mt-1 block">+{outcomes.workflowEfficiencyGainPercent}%</span>
            </div>
          </div>
        </section>

        {!computed.isAiReady && (
          <div className="panel border-l-2 border-l-signal-bad p-6 bg-signal-bad/5">
            <div className="label-eyebrow">Constraint active</div>
            <p className="mt-2 text-sm text-foreground">
              AI and automation recommendations are locked in the blueprint until readiness clears
              the threshold of 65. Complete the action items below to resolve process gaps.
            </p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {recommendations.map((r) => (
            <section key={r.area} className="panel p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <h2 className="text-sm font-semibold text-foreground">{r.area}</h2>
                  <span className="font-mono text-[9px] tracking-widest text-accent uppercase font-medium">
                    {r.horizon}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {r.items.map((item) => {
                    const isChecked = completedItems.includes(item);
                    return (
                      <div
                        key={item}
                        onClick={() => handleCheckboxChange(item)}
                        className={`group flex items-start gap-3 text-sm transition-all cursor-pointer p-3 rounded-lg border select-none ${
                          isChecked
                            ? "bg-accent/10 border-accent/30 text-foreground"
                            : "bg-card border-border hover:border-accent/50 hover:bg-secondary/20"
                        }`}
                      >
                        <div
                          className={`mt-0.5 size-5 shrink-0 rounded flex items-center justify-center transition-all ${
                            isChecked
                              ? "bg-accent text-accent-foreground border border-accent shadow-sm"
                              : "border-2 border-muted-foreground/50 bg-background group-hover:border-accent"
                          }`}
                        >
                          {isChecked && <Check className="size-3.5 stroke-[3]" />}
                        </div>
                        <span
                          className={`leading-relaxed transition-all ${
                            isChecked
                              ? "text-muted-foreground line-through font-medium"
                              : "text-foreground font-medium"
                          }`}
                        >
                          {item}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="flex justify-between items-center pt-4">
          <Link
            to="/blueprint"
            className="inline-flex border border-border px-5 py-2.5 text-sm transition-colors hover:bg-secondary text-foreground hover:border-accent rounded font-medium"
          >
            {computed.isAiReady
              ? "Proceed to Automation Blueprint →"
              : "View locked Automation Blueprint"}
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
