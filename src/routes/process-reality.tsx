import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { SampleNotice } from "@/components/sample-notice";
import { RecordActions, RecordEditor, type RecordField } from "@/components/record-editor";
import { useTeamRecords } from "@/hooks/use-team-records";
import { toAssessments, type OwnProcessStep } from "@/lib/own-records";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/api";
import {
  getProcessRealityAnalysis,
} from "@/lib/process-reality/engine";
import {
  findOwnDependencies,
  findResilienceSignalsForProcess,
  getDependencyTypeLabel,
} from "@/lib/outcomes-resilience/engine";
import {
  Sparkles,
  Workflow,
  AlertTriangle,
  Clock,
  DollarSign,
  Users,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  FileSpreadsheet,
  Layers,
  HelpCircle,
  LifeBuoy,
} from "lucide-react";

const TITLE = "Process Reality Intelligence — OpsArchitect AI";
const DESC =
  "Process Reality Intelligence: Designed Process vs. Actual Process, identifying where processes break and where employees compensate without blame.";

export const Route = createFileRoute("/process-reality")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: ProcessRealityPage,
});

const FIELDS: RecordField<OwnProcessStep>[] = [
  { key: "processName", label: "Which process?", required: true, placeholder: "Roof estimate to signed job" },
  { key: "stepName", label: "Which step?", required: true, placeholder: "Send the estimate" },
  { key: "designedFlow", label: "How should it be done?", type: "textarea", required: true },
  { key: "actualFlow", label: "How is it really done?", type: "textarea", required: true },
  { key: "frequency", label: "How often is it done differently?", type: "select", options: ["Never", "Rare", "Occasional", "Frequent", "Constant"] },
  { key: "whoCompensates", label: "Who makes up for it?" },
  { key: "whyItHappens", label: "Why does it happen?", type: "textarea" },
  { key: "operationalConsequence", label: "What does it cause?", type: "textarea" },
  { key: "financialConsequence", label: "Cost per year ($, if known)", type: "number" },
  { key: "department", label: "Team or department" },
  { key: "recommendedRemediation", label: "What would fix it?", type: "textarea" },
];

function ProcessRealityPage() {
  const [selectedProcessIdx, setSelectedProcessIdx] = useState<number>(0);
  const { own, save, status, reload } = useTeamRecords<OwnProcessStep>("process_steps");
  const [editing, setEditing] = useState<OwnProcessStep | null>(null);
  const { data: dbState } = useQuery({ queryKey: ["dbState"], queryFn: () => getDbState() });
  const isExample = own.length === 0;
  const realityData = getProcessRealityAnalysis(isExample ? undefined : toAssessments(own));
  const selectedAssessment = realityData.assessments[selectedProcessIdx] || realityData.assessments[0];

  return (
    <AppShell>
      <PageHeader
        module="Layer 1 — Core Enterprise Operating Intelligence"
        title="Process Reality Assessment"
        intro="Designed Process vs. Actual Process. Identifies where documented workflows break and where experienced employees compensate for structural friction (framed as operating model friction, never employee blame)."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Sparkles className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Analysis:</span>
            <span className="font-semibold text-foreground">Process Reality Framework</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {isExample && (
          <SampleNotice>
            These processes show how the page works. Add your first step and your own processes replace them.
          </SampleNotice>
        )}
        <RecordEditor
          noun="step"
          fields={FIELDS}
          records={own}
          editing={editing}
          onDone={() => setEditing(null)}
          onSave={save}
          onSaved={(step) => {
            const others = own.filter((s) => s.id !== step.id);
            const names = toAssessments(own.some((s) => s.id === step.id) ? own.map((s) => (s.id === step.id ? step : s)) : [...others, step]);
            const same = (n: string) => n.trim().toLowerCase() === step.processName.trim().toLowerCase();
            setSelectedProcessIdx(Math.max(0, names.findIndex((a) => same(a.processName))));
          }}
          status={status}
          onReload={reload}
        />
        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Reality Divergence Score</span>
              <Workflow className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              {realityData.averageFrictionScore}/100 Friction
            </div>
            <p className="text-[11px] text-muted-foreground">
              {realityData.unfollowedStepsCount} documented steps routinely bypassed in practice.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Labor Workaround Drag</span>
              <Clock className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              ${realityData.totalAnnualCompensationCost.toLocaleString()} / year
            </div>
            <p className="text-[11px] text-muted-foreground">
              Labor drag: employees compensating with time to manually bridge broken handoffs.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active Workarounds Detected</span>
              <AlertTriangle className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-accent">
              {realityData.totalWorkaroundsCount} Informal Workarounds
            </div>
            <p className="text-[11px] text-muted-foreground">
              Steps people do in a different way than planned.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Governance Philosophy</span>
              <ShieldAlert className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">Zero Worker Blame</div>
            <p className="text-[11px] text-muted-foreground">
              Workarounds are treated as empirical evidence of operating model defects.
            </p>
          </div>
        </section>

        {isExample && (
        <>
        {/* Diagnostic Section: Compensation & Incentive Structure vs Labor Workaround Drag */}
        <section className="panel p-6 bg-card border border-border space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="label-eyebrow text-accent flex items-center gap-1.5">
                <DollarSign className="size-3.5" />
                <span>Behavioral Operations Diagnostic</span>
              </div>
              <h3 className="text-base font-bold text-foreground mt-0.5">
                Incentive &amp; Compensation Structure &rarr; Operational Reality Audit
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Auditing how formal incentive alignment drives floor behavior, separating labor workaround drag from compensation incentives.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded bg-secondary text-[10px] font-mono text-muted-foreground border border-border font-bold">
                OPSARCHITECT METHODOLOGY
              </span>
            </div>
          </div>

          {/* Critical Methodological Distinction Alert */}
          <div className="p-4 rounded-lg bg-secondary/30 border border-border/80 grid gap-4 md:grid-cols-2 text-xs">
            <div className="space-y-1 border-l-2 border-l-signal-warn pl-3">
              <span className="font-bold text-foreground block uppercase text-[10px] tracking-wider">
                1. Labor Workaround Friction (Compensating Labor)
              </span>
              <p className="text-muted-foreground leading-relaxed">
                The manual time, friction, and heroic effort employees expend to keep broken handoffs moving when enterprise tools fail. Framed as operational debt, not worker error.
              </p>
            </div>
            <div className="space-y-1 border-l-2 border-l-accent pl-3">
              <span className="font-bold text-foreground block uppercase text-[10px] tracking-wider">
                2. Incentive &amp; Compensation Alignment (Behavioral Driver)
              </span>
              <p className="text-muted-foreground leading-relaxed">
                The formal commission, quota, and bonus rules that unintentionally incentivize employees to bypass formal gates. Rational actors optimize for their incentive plan.
              </p>
            </div>
          </div>

          {/* Canonical Progression Banner */}
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3.5 text-center">
            <span className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
              Diagnostic Behavioral Causal Chain
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono font-bold text-foreground">
              <span className="px-2.5 py-1 rounded bg-card border border-border text-accent">INCENTIVE / COMPENSATION STRUCTURE</span>
              <span className="text-muted-foreground">&rarr;</span>
              <span className="px-2.5 py-1 rounded bg-card border border-border text-foreground">EMPLOYEE BEHAVIOUR</span>
              <span className="text-muted-foreground">&rarr;</span>
              <span className="px-2.5 py-1 rounded bg-card border border-border text-signal-warn">PROCESS EXECUTION REALITY</span>
              <span className="text-muted-foreground">&rarr;</span>
              <span className="px-2.5 py-1 rounded bg-card border border-border text-signal-bad">OPERATIONAL OUTCOME</span>
            </div>
          </div>

          {/* Multi-Domain Case Audits */}
          <div className="grid gap-4 md:grid-cols-3 text-xs">
            {/* Sales / Enterprise */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="font-bold text-foreground uppercase tracking-wider text-[11px]">Enterprise / Sales</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">Deal Desk</span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div>
                  <strong className="text-muted-foreground block text-[10px] uppercase font-mono">Incentive Structure:</strong>
                  <p className="text-foreground">Quarterly gross booking quotas; commission paid on closed bookings with zero margin clawback.</p>
                </div>
                <div>
                  <strong className="text-muted-foreground block text-[10px] uppercase font-mono">Observed Behaviour:</strong>
                  <p className="text-foreground">Reps prioritize cycle speed; negotiate non-standard contract discounts via offline WhatsApp chats.</p>
                </div>
                <div>
                  <strong className="text-signal-warn block text-[10px] uppercase font-mono">Process Reality:</strong>
                  <p className="text-muted-foreground">Formal 3-day Deal Desk and Legal review workflows are bypassed; contracts submitted at midnight on quarter-end.</p>
                </div>
                <div>
                  <strong className="text-signal-bad block text-[10px] uppercase font-mono">Operational Outcome:</strong>
                  <p className="text-foreground font-semibold">$180k/yr billing rework, unapproved SLAs, and 6.2% gross margin erosion.</p>
                </div>
              </div>
            </div>

            {/* Healthcare / Clinical */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="font-bold text-foreground uppercase tracking-wider text-[11px]">Healthcare / Clinical</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">Inpatient Ward</span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div>
                  <strong className="text-muted-foreground block text-[10px] uppercase font-mono">Incentive Structure:</strong>
                  <p className="text-foreground">Shift discharge turnaround time KPIs; departmental throughput bonuses tied to bed clearance velocity.</p>
                </div>
                <div>
                  <strong className="text-muted-foreground block text-[10px] uppercase font-mono">Observed Behaviour:</strong>
                  <p className="text-foreground">Floor staff rush to mark beds vacant before shift changeover to prevent turnaround penalty flags.</p>
                </div>
                <div>
                  <strong className="text-signal-warn block text-[10px] uppercase font-mono">Process Reality:</strong>
                  <p className="text-muted-foreground">Mandatory 4-screen electronic medical record medication reconciliation bypassed with paper notes.</p>
                </div>
                <div>
                  <strong className="text-signal-bad block text-[10px] uppercase font-mono">Operational Outcome:</strong>
                  <p className="text-foreground font-semibold">Delayed pharmacy delivery, missed discharge scripts, and a 14% elevation in 30-day readmission risk.</p>
                </div>
              </div>
            </div>

            {/* Hospitality / Front Desk */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="font-bold text-foreground uppercase tracking-wider text-[11px]">Hospitality / Guest</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">Front Desk</span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div>
                  <strong className="text-muted-foreground block text-[10px] uppercase font-mono">Incentive Structure:</strong>
                  <p className="text-foreground">Monthly individual customer review scores (TripAdvisor / NPS) directly dictate front desk variable compensation.</p>
                </div>
                <div>
                  <strong className="text-muted-foreground block text-[10px] uppercase font-mono">Observed Behaviour:</strong>
                  <p className="text-foreground">Staff avoid check-in friction or guest confrontation at all costs to protect review ratings.</p>
                </div>
                <div>
                  <strong className="text-signal-warn block text-[10px] uppercase font-mono">Process Reality:</strong>
                  <p className="text-muted-foreground">Complimentary room upgrades and comp vouchers given offline without updating PMS inventory status.</p>
                </div>
                <div>
                  <strong className="text-signal-bad block text-[10px] uppercase font-mono">Operational Outcome:</strong>
                  <p className="text-foreground font-semibold">Review scores remain green, but $68k/yr phantom inventory discrepancy and housekeeping schedule chaos.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        </>
        )}

        {/* Process Selector */}
        <div className="panel p-6 bg-card border border-border space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="label-eyebrow text-accent">Select Process to Inspect</span>
              <h3 className="text-lg font-bold text-foreground mt-1">
                {selectedAssessment.processName}
              </h3>
              <p className="text-xs text-muted-foreground">
                Department: <strong className="text-foreground">{selectedAssessment.department}</strong> · Friction Score: <strong className="text-signal-bad">{selectedAssessment.designedVsActualFrictionScore}/100</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {realityData.assessments.map((proc, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedProcessIdx(idx)}
                  className={`px-3 py-2 text-xs font-semibold rounded border transition-all cursor-pointer ${
                    selectedProcessIdx === idx
                      ? "bg-accent text-accent-foreground border-accent shadow-sm"
                      : "bg-background/60 text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  {isExample ? `Process #${idx + 1}` : proc.processName}
                </button>
              ))}
            </div>
          </div>

          {/* Shadow Process Callout if detected */}
          {selectedAssessment.shadowProcessDetected && (
            <div className="p-4 rounded-xl border border-signal-warn/30 bg-signal-warn/5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-signal-warn font-bold">
                <AlertTriangle className="size-4" />
                <span>Informal Shadow Process Detected in Active Use</span>
              </div>
              <p className="text-foreground leading-relaxed">
                {selectedAssessment.shadowProcessDescription}
              </p>
              <div className="pt-2 border-t border-signal-warn/20 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-muted-foreground">Key Employee Dependencies:</span>
                  {selectedAssessment.keyEmployeeDependencies.map((dep, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-background border border-border font-mono text-foreground font-medium">
                      {dep}
                    </span>
                  ))}
                </div>
                <Link
                  to="/resilience"
                  className="font-mono text-[10px] text-accent hover:underline flex items-center gap-1"
                >
                  <LifeBuoy className="size-3 text-signal-warn" />
                  <span>View in Dependency &amp; Resilience Engine</span>
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            </div>
          )}

          {/* Step-by-Step Comparison: Designed vs Actual */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Layers className="size-4 text-accent" />
                <span>Process Step Deep-Dive: Designed vs. Actual Execution</span>
              </h4>
              <span className="text-xs font-mono text-muted-foreground">
                {selectedAssessment.steps.length} Documented Steps Mapped
              </span>
            </div>

            <div className="space-y-4">
              {selectedAssessment.steps.map((step) => (
                <div
                  key={step.id}
                  className="p-5 rounded-xl border border-border bg-background/60 space-y-4 text-xs"
                >
                  {/* Step Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded bg-secondary text-foreground font-mono text-xs font-bold">
                        {step.stepName}
                      </span>
                      {step.hasWorkaround ? (
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-signal-bad/20 text-signal-bad uppercase">
                          Workaround Active ({step.frequency})
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-signal-good/20 text-signal-good uppercase">
                          Compliant Flow
                        </span>
                      )}
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-[10px] text-muted-foreground uppercase block">Annual Friction Impact</span>
                      <span className="text-base font-bold text-signal-bad">
                        ${step.financialConsequence.toLocaleString()}/yr
                      </span>
                    </div>
                  </div>

                  {!isExample && (
                    <RecordActions
                      name={step.stepName}
                      onEdit={() => setEditing(own.find((s) => s.id === step.id) ?? null)}
                      onRemove={() => save(own.filter((s) => s.id !== step.id))}
                    />
                  )}

                  {/* Designed vs Actual Grid */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-3.5 rounded-lg bg-card border border-border space-y-1.5">
                      <div className="flex items-center gap-1.5 text-accent font-semibold text-xs">
                        <CheckCircle2 className="size-3.5" />
                        <span>Designed Process (On Paper)</span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">{step.designedFlow}</p>
                    </div>

                    <div className="p-3.5 rounded-lg bg-card border border-signal-warn/30 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-signal-warn font-semibold text-xs">
                        <AlertTriangle className="size-3.5" />
                        <span>Actual Process (Floor Reality)</span>
                      </div>
                      <p className="text-foreground leading-relaxed">{step.actualFlow}</p>
                    </div>
                  </div>

                  {/* Impact & Remediation Footer */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1 text-[11px]">
                    <div className="p-2.5 rounded bg-card border border-border space-y-1">
                      <strong className="text-muted-foreground block text-[10px] uppercase">Who Compensates:</strong>
                      <span className="font-medium text-foreground">{step.whoCompensates}</span>
                    </div>

                    <div className="p-2.5 rounded bg-card border border-border space-y-1">
                      <strong className="text-muted-foreground block text-[10px] uppercase">Why It Happens:</strong>
                      <span className="text-muted-foreground">{step.whyItHappens}</span>
                    </div>

                    <div className="p-2.5 rounded bg-card border border-border space-y-1">
                      <strong className="text-signal-bad block text-[10px] uppercase">Operational Impact:</strong>
                      <span className="text-muted-foreground">{step.operationalConsequence}</span>
                    </div>

                    <div className="p-2.5 rounded bg-card border border-accent/30 space-y-1">
                      <strong className="text-accent block text-[10px] uppercase">Remediation:</strong>
                      <span className="text-foreground font-medium">{step.recommendedRemediation}</span>
                    </div>
                  </div>

                  {/* Cross-Architecture Resilience Lens Indicator */}
                  {(() => {
                    const resilienceSignals = isExample
                      ? findResilienceSignalsForProcess(step.stepName)
                      : findOwnDependencies(step.stepName, undefined, dbState?.dependencies);
                    if (resilienceSignals.length === 0) return null;
                    const signal = resilienceSignals[0];
                    return (
                      <div className="p-3 rounded-lg border border-amber-500/25 bg-amber-500/5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <LifeBuoy className="size-3.5 text-signal-warn shrink-0" />
                          <span className="font-semibold text-amber-300">
                            Resilience Signal: {getDependencyTypeLabel(signal.dependencyType)}
                          </span>
                          <span className="text-muted-foreground hidden sm:inline">·</span>
                          <span className="text-muted-foreground hidden sm:inline">
                            Key Actor: <strong className="text-foreground">{signal.keyRoleInvolved}</strong> ({signal.capabilityStatus === "RESCUED_BY_INDIVIDUAL" ? "Heroic Rescue" : "System SOP"})
                          </span>
                        </div>
                        <Link
                          to="/resilience"
                          className="font-mono text-[10px] text-accent hover:underline flex items-center gap-1 shrink-0"
                        >
                          <span>Inspect in Resilience Engine</span>
                          <ArrowRight className="size-3" />
                        </Link>
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
