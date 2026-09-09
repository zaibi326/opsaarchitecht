import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  HEALTHCARE_VALUE_CHAIN_HANDOFFS,
  SAMPLE_LOS_SCENARIOS,
  SAMPLE_REVENUE_CYCLE_PREEMPTIONS,
} from "@/lib/healthcare/cases";
import {
  getHealthcareValueChainMetrics,
  getLOSScenarios,
  getRevenueCyclePreemptions,
} from "@/lib/healthcare/engine";
import {
  HeartPulse,
  Activity,
  ShieldAlert,
  Clock,
  DollarSign,
  Users,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  Building2,
  Stethoscope,
  FileSpreadsheet,
  Workflow,
  Sparkles,
  Search,
} from "lucide-react";

const TITLE = "Healthcare Decision Intelligence — OpsArchitect AI";
const DESC =
  "Healthcare Operational Decision Intelligence: 11-step value chain handoffs, Length of Stay (LOS) closed-loop barrier removal, and Revenue Cycle denial pre-emption.";

export const Route = createFileRoute("/healthcare")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: HealthcarePage,
});

function HealthcarePage() {
  const [activeTab, setActiveTab] = useState<"value-chain" | "los-scenarios" | "revenue-cycle" | "decision-matrix">("value-chain");
  const [selectedHandoffId, setSelectedHandoffId] = useState<string>("hc-2"); // Default to Authorization
  const [selectedLOSPatientId, setSelectedLOSPatientId] = useState<string>("PT-8042");

  const valueChain = getHealthcareValueChainMetrics();
  const losData = getLOSScenarios();
  const revCycle = getRevenueCyclePreemptions();

  const selectedHandoff =
    HEALTHCARE_VALUE_CHAIN_HANDOFFS.find((h) => h.id === selectedHandoffId) ||
    HEALTHCARE_VALUE_CHAIN_HANDOFFS[1];

  const selectedLOSScenario =
    SAMPLE_LOS_SCENARIOS.find((s) => s.patientId === selectedLOSPatientId) ||
    SAMPLE_LOS_SCENARIOS[0];

  return (
    <AppShell>
      <PageHeader
        module="Domain Intelligence Pack · Sits on Top of 3 Core Layers"
        title="Healthcare Decision Intelligence"
        intro="STRATEGY → OPERATIONAL SIGNAL → DECISION AUTHORITY → ACTION → MEASURABLE OUTCOME. Mapped by critical handoffs and decision rights rather than department silos."
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
              <HeartPulse className="size-3.5 text-rose-500" />
              <span className="text-muted-foreground">Framework:</span>
              <span className="font-semibold text-foreground">Healthcare Decision Model</span>
            </div>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* 3-Layer Architecture Mapping for Healthcare */}
        <div className="p-4 rounded-xl border border-border bg-card/60 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="label-eyebrow text-accent">Healthcare Domain Alignment Across 3 Core Layers</span>
            <span className="text-[10px] font-mono text-muted-foreground">Contextual Pack Architecture</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-accent block font-bold">Layer 1: Operational Signals</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                11-step clinical & administrative handoffs, discharge barrier velocity, prior-authorization intake latency, telemetry alerts, and unassigned bed delays.
              </p>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-foreground block font-bold">Layer 2: Decision Governance</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Clinical vs administrative decision rights, case manager discharge escalation boundaries, utilization review SLAs, physician override protocols.
              </p>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-signal-good block font-bold">Layer 3: Outcomes & Resilience</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Avoidable bed days averted, claim denial pre-emption ROI, single-specialist dependency stress, and retrospective clinical pathway learning loops.
              </p>
            </div>
          </div>
        </div>
        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Value Chain Handoffs</span>
              <Workflow className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{valueChain.totalHandoffs} Decision Points</div>
            <p className="text-[11px] text-muted-foreground">
              {valueChain.activeBottlenecksCount} active friction handoffs requiring authority alignment.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Avoidable Days (LOS)</span>
              <Clock className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">{losData.totalAvoidableDays} Avoidable Days</div>
            <p className="text-[11px] text-muted-foreground">
              ${losData.totalAvoidableCost.toLocaleString()} est. excess inpatient stay cost.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Revenue Cycle at Risk</span>
              <DollarSign className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              ${(revCycle.totalFinancialExposure / 1000).toFixed(1)}k Claim Exposure
            </div>
            <p className="text-[11px] text-muted-foreground">
              {revCycle.criticalCount} procedures with missing authorizations within 48h.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Decision Authority Parity</span>
              <ShieldAlert className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">Leading &gt; Lagging</div>
            <p className="text-[11px] text-muted-foreground">
              Surface tomorrow&apos;s denial while operational decisions remain actionable.
            </p>
          </div>
        </section>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setActiveTab("value-chain")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "value-chain"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            1. 11-Step Value Chain Handoffs
          </button>
          <button
            onClick={() => setActiveTab("los-scenarios")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "los-scenarios"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            2. Length of Stay (LOS) Scenario
          </button>
          <button
            onClick={() => setActiveTab("revenue-cycle")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "revenue-cycle"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            3. Patient Flow &amp; Revenue Cycle
          </button>
          <button
            onClick={() => setActiveTab("decision-matrix")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "decision-matrix"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            4. Leading vs Lagging Signals Matrix
          </button>
        </div>

        {/* TAB 1: 11-Step Value Chain Explorer */}
        {activeTab === "value-chain" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h3 className="font-bold text-base text-foreground">
                    Healthcare Operational Value Chain Handoff Explorer
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Select a handoff point to inspect decision rights, required clinical/billing info, and downstream risk consequences.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="size-2.5 rounded-full bg-signal-bad animate-pulse" />
                  <span className="text-muted-foreground">Red pulse indicates active bottleneck handoff</span>
                </div>
              </div>

              {/* Step Sequence Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1">
                {HEALTHCARE_VALUE_CHAIN_HANDOFFS.map((step) => {
                  const isSelected = step.id === selectedHandoffId;
                  return (
                    <button
                      key={step.id}
                      onClick={() => setSelectedHandoffId(step.id)}
                      className={`shrink-0 px-3.5 py-2.5 rounded border text-xs font-medium transition-all flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? "border-accent bg-accent/15 text-accent font-bold shadow-md scale-105"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-70">0{step.sequenceOrder}</span>
                      <span>{step.stepName}</span>
                      {step.isBottleneckActive && (
                        <span className="size-2 rounded-full bg-signal-bad" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Detailed Selected Handoff Inspection */}
              <div className="mt-4 rounded-xl border border-border bg-background/50 p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-accent/20 text-accent uppercase">
                        Handoff Point #{selectedHandoff.sequenceOrder}
                      </span>
                      <h4 className="text-lg font-bold text-foreground">
                        {selectedHandoff.stepName} Step Analysis
                      </h4>
                      {selectedHandoff.isBottleneckActive && (
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-signal-bad/20 text-signal-bad uppercase">
                          Active Friction Point
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Trigger Signal: <strong className="text-foreground">{selectedHandoff.triggerSignal}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">
                      Estimated Financial Exposure
                    </span>
                    <span className="text-2xl font-bold font-mono text-signal-bad">
                      ${selectedHandoff.downstreamFinancialImpact.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* 10 Captured Dimensions for Handoff */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 text-xs">
                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-accent">1. Who Owns the Decision?</span>
                    <div className="font-semibold text-foreground">{selectedHandoff.decisionOwnerRole}</div>
                    <span className="label-eyebrow text-muted-foreground block pt-2">Authority to Act</span>
                    <div className="font-mono text-muted-foreground">{selectedHandoff.decisionAuthorityRole}</div>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-foreground">2. Required Information</span>
                    <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                      {selectedHandoff.requiredInformation.map((info, i) => (
                        <li key={i}>{info}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-signal-good">3. Expected Outcome</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.expectedOutcome}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-signal-bad">4. Wrong Decision Impact</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.wrongDecisionImpact}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-signal-warn">5. Delayed Decision Impact</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.delayedDecisionImpact}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-rose-400">6. Downstream Patient Impact</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.downstreamPatientImpact}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 pt-2 border-t border-border text-xs">
                  <div className="p-3 rounded bg-accent/5 border border-accent/20 space-y-1">
                    <span className="label-eyebrow text-accent">Leading Signals (Early Warning)</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedHandoff.leadingIndicators.map((lead, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-background border border-border text-[11px] font-mono text-foreground">
                          {lead}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded bg-secondary/30 border border-border space-y-1">
                    <span className="label-eyebrow text-muted-foreground">Lagging Indicators (Historical)</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedHandoff.laggingIndicators.map((lag, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-background border border-border text-[11px] font-mono text-muted-foreground">
                          {lag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Length of Stay (LOS) Scenario */}
        {activeTab === "los-scenarios" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-rose-500 font-mono text-xs font-semibold uppercase">
                    <Stethoscope className="size-4" />
                    <span>Sample Scenario — Length of Stay (LOS) Optimization</span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mt-1">
                    Patient Case: {selectedLOSScenario.patientId} — {selectedLOSScenario.unit}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Attending: <strong className="text-foreground">{selectedLOSScenario.attendingPhysician}</strong> · Primary Barrier: <strong className="text-signal-bad">{selectedLOSScenario.primaryBarrierCategory}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-6 text-right font-mono">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase block">Actual vs Target LOS</span>
                    <span className="text-xl font-bold text-signal-bad">
                      {selectedLOSScenario.currentDayOfStay} Days <span className="text-xs text-muted-foreground">/ {selectedLOSScenario.expectedDischargeDay} Target</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase block">Avoidable Days Cost</span>
                    <span className="text-xl font-bold text-signal-bad">
                      ${(selectedLOSScenario.avoidableDaysCount * selectedLOSScenario.costPerAvoidableDay).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Barrier Breakdown Callout */}
              <div className="p-4 rounded-lg bg-signal-bad/10 border border-signal-bad/30 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-signal-bad font-semibold">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>Primary Operating Model Barrier</span>
                </div>
                <p className="text-foreground leading-relaxed">
                  {selectedLOSScenario.barrierDetails}
                </p>
              </div>

              {/* Role Alignment Matrix: Why each role made a locally reasonable decision */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                    <Users className="size-4 text-accent" />
                    <span>Multi-Role Decision Rights &amp; Local Priority Misalignment</span>
                  </h4>
                  <span className="text-xs text-muted-foreground font-mono">
                    6 Key Stakeholder Perspectives
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {selectedLOSScenario.roleDecisions.map((rd, i) => (
                    <div key={i} className="p-4 rounded bg-background/60 border border-border space-y-3 text-xs flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-border/70 pb-2">
                          <span className="font-bold text-foreground text-sm">{rd.role}</span>
                          <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-secondary text-muted-foreground">
                            {rd.decisionAuthority}
                          </span>
                        </div>
                        <div>
                          <strong className="text-accent text-[11px] block">Local Priority:</strong>
                          <p className="text-muted-foreground mt-0.5">{rd.localPriority}</p>
                        </div>
                        <div>
                          <strong className="text-foreground text-[11px] block">Perceived Constraint:</strong>
                          <p className="text-muted-foreground mt-0.5">{rd.perceivedConstraint}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-border space-y-1">
                        <span className="text-[10px] text-signal-warn font-mono block uppercase">Barrier Contribution:</span>
                        <p className="text-muted-foreground text-[11px]">{rd.barrierContribution}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Closed-Loop Review & Learning */}
              <div className="p-5 rounded-xl border border-signal-good/30 bg-signal-good/5 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-signal-good font-bold text-sm">
                  <CheckCircle2 className="size-4" />
                  <span>Closed-Loop Review: Did the Decision Remove the Barrier?</span>
                </div>
                <div className="grid gap-4 md:grid-cols-3 pt-1">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Action Authorized</span>
                    <p className="font-semibold text-foreground mt-1">{selectedLOSScenario.closedLoopReview.decisionMade}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Decision Owner</span>
                    <p className="font-mono text-accent mt-1">{selectedLOSScenario.closedLoopReview.decisionOwner}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Financial &amp; Clinical Impact</span>
                    <p className="text-muted-foreground mt-1">{selectedLOSScenario.closedLoopReview.laggingLOSImpact}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Patient Flow + Revenue Cycle Pre-emption */}
        {activeTab === "revenue-cycle" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-signal-warn font-mono text-xs font-semibold uppercase">
                    <DollarSign className="size-4" />
                    <span>Denial Pre-Emption &amp; Patient Flow Early Warning</span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mt-1">
                    Active High-Risk Clinical Cases (Pre-Service Gate)
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Surface tomorrow&apos;s financial problem while the operational decision is still actionable.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {SAMPLE_REVENUE_CYCLE_PREEMPTIONS.map((c) => (
                  <div key={c.caseId} className="p-5 rounded-xl border border-border bg-background/60 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-foreground text-sm">{c.caseId}</span>
                          <span className="text-muted-foreground font-medium">· {c.patientName}</span>
                          <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                            c.operationalHandoffBreakdown.claimRiskRating === "CRITICAL"
                              ? "bg-signal-bad/20 text-signal-bad"
                              : "bg-signal-warn/20 text-signal-warn"
                          }`}>
                            {c.operationalHandoffBreakdown.claimRiskRating} Risk
                          </span>
                        </div>
                        <p className="text-muted-foreground mt-1">
                          Scheduled: <strong className="text-foreground">{c.serviceScheduled}</strong> ({c.serviceDate})
                        </p>
                      </div>

                      <div className="text-right font-mono">
                        <span className="text-[10px] text-muted-foreground uppercase block">Potential Claim Loss</span>
                        <span className="text-xl font-bold text-signal-bad">
                          ${c.estimatedClaimValue.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-muted-foreground">Authorization State</span>
                        <div className="font-semibold text-signal-bad">{c.operationalHandoffBreakdown.authorizationStatus}</div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Potential Denial: {c.operationalHandoffBreakdown.potentialDenialReason}
                        </p>
                      </div>

                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-muted-foreground">Operating Room Capacity Impact</span>
                        <p className="text-muted-foreground text-[11px] leading-relaxed">
                          {c.operationalHandoffBreakdown.schedulingCapacityImpact}
                        </p>
                      </div>

                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-accent">Pre-Emptive Action Required</span>
                        <p className="font-medium text-foreground text-[11px] leading-relaxed">
                          {c.operationalHandoffBreakdown.preEmptiveActionRequired}
                        </p>
                        <span className="text-[10px] font-mono text-signal-bad block pt-1">
                          Deadline: {c.operationalHandoffBreakdown.actionDeadlineHoursBeforeService}h before procedure
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Leading vs Lagging Signals Matrix */}
        {activeTab === "decision-matrix" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="border-b border-border pb-4">
                <h3 className="text-lg font-bold text-foreground">
                  Leading vs Lagging Healthcare Operational Indicators
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Leading operational signals improve before the lagging financial and length-of-stay KPIs move.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2 text-xs">
                <div className="p-5 rounded-xl border border-accent/30 bg-accent/5 space-y-4">
                  <div className="flex items-center gap-2 text-accent font-bold text-sm">
                    <Sparkles className="size-4" />
                    <span>Leading Operational Signals (Intervene Here)</span>
                  </div>
                  <ul className="space-y-2.5 text-foreground">
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <strong>Unresolved Barriers at 48h Prior to Target LOS:</strong>
                        <span className="text-muted-foreground block text-[11px]">Identifies placement or consult delays before avoidable days accumulate.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <strong>Pending Prior-Authorization Queue for Inpatient Surgeries:</strong>
                        <span className="text-muted-foreground block text-[11px]">Enables peer-to-peer review before day-of-service OR cancellation.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <strong>Escalation Latency on Special Placement Holds:</strong>
                        <span className="text-muted-foreground block text-[11px]">Measures how long a patient sits waiting for decision authority intervention.</span>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="p-5 rounded-xl border border-border bg-secondary/30 space-y-4">
                  <div className="flex items-center gap-2 text-muted-foreground font-bold text-sm">
                    <Clock className="size-4" />
                    <span>Lagging Operational Indicators (Outcome Measurement)</span>
                  </div>
                  <ul className="space-y-2.5 text-muted-foreground">
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <TrendingDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Average Length of Stay (ALOS) by Unit:</strong>
                        <span className="block text-[11px]">Calculated post-discharge; cannot rescue the specific patient stay.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <TrendingDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Final Payer Denial Write-Off Amount:</strong>
                        <span className="block text-[11px]">Surfaced 60-90 days after service delivery when revenue is unrecoverable.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <TrendingDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Discharged Not Final Billed (DNFB) Days:</strong>
                        <span className="block text-[11px]">Measures post-discharge chart accumulation across coding and billing.</span>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
