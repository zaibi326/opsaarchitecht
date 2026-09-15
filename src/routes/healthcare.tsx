import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { HealthcarePreventableDenialsMVP } from "@/components/healthcare-preventable-denials-mvp";
import {
  HEALTHCARE_VALUE_CHAIN_HANDOFFS,
  SAMPLE_LOS_SCENARIOS,
  SAMPLE_REVENUE_CYCLE_PREEMPTIONS,
} from "@/lib/healthcare/cases";
import {
  getHealthcareValueChainMetrics,
  getLOSScenarios,
  getRevenueCyclePreemptions,
  getPatientToCashCases,
  getRevenueCycleExposureSummary,
  executeRevenueCycleIntervention,
  getLeadingVsLaggingBridge,
} from "@/lib/healthcare/engine";
import type {
  PatientToCashCase,
  RevenueCycleRiskCategory,
} from "@/lib/healthcare/types";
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
  Receipt,
  FileText,
  ShieldCheck,
  AlertCircle,
  CalendarClock,
  ArrowUpRight,
  Filter,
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
  const [activeTab, setActiveTab] = useState<
    | "preventable-denials"
    | "value-chain"
    | "los-scenarios"
    | "revenue-cycle"
    | "decision-matrix"
    | "patient-to-cash"
  >("preventable-denials");
  const [selectedHandoffId, setSelectedHandoffId] = useState<string>("hc-2"); // Default to Authorization
  const [selectedLOSPatientId, setSelectedLOSPatientId] = useState<string>("PT-8042");

  // Patient-to-Claim-to-Cash Revenue Cycle Intelligence State
  const [p2cCases, setP2cCases] = useState<PatientToCashCase[]>(() => getPatientToCashCases());
  const [selectedP2CCaseId, setSelectedP2CCaseId] = useState<string>("P2C-CAR-01");
  const [p2cSubView, setP2cSubView] = useState<"lifecycle-explorer" | "risk-exposure" | "leading-lagging-bridge">("lifecycle-explorer");
  const [riskFilter, setRiskFilter] = useState<RevenueCycleRiskCategory | "ALL">("ALL");
  const [customInterventionNotes, setCustomInterventionNotes] = useState<string>("");
  const [feedbackBanner, setFeedbackBanner] = useState<{ message: string; type: "success" | "info" } | null>(null);

  const valueChain = getHealthcareValueChainMetrics();
  const losData = getLOSScenarios();
  const revCycle = getRevenueCyclePreemptions();

  const p2cExposureSummary = getRevenueCycleExposureSummary(p2cCases);
  const leadingVsLaggingItems = getLeadingVsLaggingBridge();

  const filteredP2CCases = p2cCases.filter((c) => {
    if (riskFilter !== "ALL" && c.riskCategory !== riskFilter) return false;
    return true;
  });

  const selectedP2CCase =
    p2cCases.find((c) => c.id === selectedP2CCaseId) || p2cCases[0];

  const handleExecuteIntervention = (caseId: string) => {
    const targetCase = p2cCases.find((c) => c.id === caseId);
    if (!targetCase) return;
    const result = executeRevenueCycleIntervention(
      caseId,
      targetCase.decisionAuthorityRole,
      customInterventionNotes || undefined,
      p2cCases
    );
    if (result.success) {
      setP2cCases(result.updatedCases);
      setFeedbackBanner({
        message: `Operational intervention authorized by ${targetCase.decisionAuthorityRole}. $${result.netLossPrevented.toLocaleString()} in developing loss protected and ${targetCase.financialConsequenceDeveloping.potentialDaysInArIncrease} days in A/R saved!`,
        type: "success",
      });
      setCustomInterventionNotes("");
      setTimeout(() => setFeedbackBanner(null), 7000);
    }
  };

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

        {/* Tangible Staffing & Capacity Decision Flow */}
        <section className="panel p-6 bg-card border-l-4 border-l-rose-500 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="label-eyebrow text-rose-500 font-mono uppercase">
                  Staffing &amp; Inpatient Capacity Decision Intelligence
                </span>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                  DEMO / ILLUSTRATIVE
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground mt-0.5">
                Staffing &amp; Capacity Decision Flow: Demand Origin to Measurable Outcome
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Operational sequence mapping how frontline nursing and bed placement handoffs directly impact avoidable days and net financial exposure.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-secondary text-foreground border border-border">
                Telemetry &amp; Inpatient Census
              </span>
            </div>
          </div>

          {/* 8-Stage Tangible Pipeline: Staffing Demand Origin → Decision Rights → Handoffs → Delays → Capacity → LOS → Cost → Outcome */}
          <div className="space-y-3">
            <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold block">
              Operational Decision Pipeline:
            </span>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 text-xs font-mono">
              {/* Step 1 */}
              <div className="p-3 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="text-[9px] text-accent uppercase font-bold block">1. DEMAND ORIGIN</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">ED &amp; Census Spikes</p>
                <p className="text-[10px] text-muted-foreground font-sans">14 ED boarders awaiting telemetry beds; floor nurse call-off puts ratio at 1:5 vs 1:4 mandate.</p>
              </div>

              {/* Step 2 */}
              <div className="p-3 rounded-lg bg-background/60 border border-accent/40 space-y-1">
                <span className="text-[9px] text-accent uppercase font-bold block">2. DECISION RIGHTS</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">Nurse Executive Authority</p>
                <p className="text-[10px] text-muted-foreground font-sans">Bed Board Duty Manager holds immediate agency nurse call-in authority up to £15k/shift without counter-sign.</p>
              </div>

              {/* Step 3 */}
              <div className="p-3 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="text-[9px] text-accent uppercase font-bold block">3. HANDOFFS</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">ED Charge &rarr; Staffing</p>
                <p className="text-[10px] text-muted-foreground font-sans">Acuity roster handoff from ED triage charge nurse to central inpatient staffing coordinator.</p>
              </div>

              {/* Step 4 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-warn/40 space-y-1">
                <span className="text-[9px] text-signal-warn uppercase font-bold block">4. DELAYS</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">140m Approval Latency</p>
                <p className="text-[10px] text-muted-foreground font-sans">Manual PO generation and multi-manager sign-off creates 2.3-hour lag before agency nurse dispatch.</p>
              </div>

              {/* Step 5 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-bad/40 space-y-1">
                <span className="text-[9px] text-signal-bad uppercase font-bold block">5. CAPACITY</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">12 Unstaffed Beds Blocked</p>
                <p className="text-[10px] text-muted-foreground font-sans">Physical rooms clean and ready, but blocked due to unstaffed nursing ratio; ED boarding backs up.</p>
              </div>

              {/* Step 6 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-bad/40 space-y-1">
                <span className="text-[9px] text-signal-bad uppercase font-bold block">6. LOS EXPANSION</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">+1.4 Avoidable Days</p>
                <p className="text-[10px] text-muted-foreground font-sans">Delayed morning discharge cascading into hallway boarding expands inpatient stay from 4.2d to 5.6d.</p>
              </div>

              {/* Step 7 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-bad/40 space-y-1">
                <span className="text-[9px] text-signal-bad uppercase font-bold block">7. COST EXPOSURE</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">$2,100 / Day Avoidable Cost</p>
                <p className="text-[10px] text-muted-foreground font-sans">$680,400 annualized loss across 324 excess patient days + $4,200 emergency shift overtime premiums.</p>
              </div>

              {/* Step 8 */}
              <div className="p-3 rounded-lg bg-signal-good/10 border border-signal-good/30 space-y-1">
                <span className="text-[9px] text-signal-good uppercase font-bold block">8. OUTCOME</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">$486,000 Recovered</p>
                <p className="text-[10px] text-muted-foreground font-sans">Delegated nurse override cut unstaffed bed hours by 74%, cut ED boarding to 1.8h, recovered 240 bed-days.</p>
              </div>
            </div>
          </div>

          {/* 6 Executive Staffing & Capacity Inquiries */}
          <div className="space-y-3 pt-2 border-t border-border">
            <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold block">
              Executive Staffing &amp; Capacity Inquiries:
            </span>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-accent uppercase font-bold block">
                  Where is staffing demand originating?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Demand originates at the confluence of acute ED volume surges (unpredictable ambulance arrivals) and floor nurse-to-patient ratio call-offs. Telemetry acuity spikes push nurse ratios past safe clinical thresholds.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-accent uppercase font-bold block">
                  Who decides whether supplemental staffing is required?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Historically dispersed across Unit Charge Nurse, Central HR, and On-Call Administrator. OpsArchitect establishes single-threaded decision rights for the Bed Board Duty Manager with pre-authorized surge budget.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-signal-warn uppercase font-bold block">
                  What handoff delays create artificial bed block?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  A 140-minute verification gap between environmental services discharge turnaround sign-off and central staffing nurse dispatch. Physically clean beds sit empty because staffing verification has not closed.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">
                  How does delayed discharge expand length of stay?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Late attending rounds and pending outpatient pharmacy approval delay departure past 11:00 AM. Admitted ED patients are held in triage bays until 7:00 PM, expanding inpatient hospital stay by +1.4 avoidable days.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">
                  What is the daily and annualized cost of avoidable days?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Direct avoidable inpatient cost averages <strong className="text-foreground">$2,100 per patient per day</strong>. Across 324 excess patient days annually, this produces <strong className="text-signal-bad">$680,400 in uncompensated care</strong> and capacity loss.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-signal-good/40 space-y-1.5">
                <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">
                  What measurable outcome occurred after establishing authority?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Vesting single-threaded override authority in the Bed Board Duty Manager compressed nurse dispatch from 140m to 18m, eliminated 74% of artificial bed blocks, and recovered <strong className="text-signal-good">$486,000/yr</strong> in avoidable stay costs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setActiveTab("preventable-denials")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === "preventable-denials"
                ? "bg-accent text-accent-foreground shadow-sm font-bold"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            <Sparkles className="size-3.5 text-amber-400" />
            <span>Commercial MVP: Preventable Denial Early-Warning</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-signal-good/20 text-signal-good font-bold">
              Live MVP
            </span>
          </button>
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
          <button
            onClick={() => setActiveTab("patient-to-cash")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === "patient-to-cash"
                ? "bg-accent text-accent-foreground shadow-sm font-bold"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            <Receipt className="size-3.5" />
            <span>5. Patient-to-Claim-to-Cash (Risk &amp; Exposure)</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-signal-bad/20 text-signal-bad font-bold">
              ${Math.round(p2cExposureSummary.totalDevelopingLossExposure / 1000)}k Risk
            </span>
          </button>
        </div>

        {/* COMMERCIAL MVP TAB: Preventable Denial Early-Warning & Intervention */}
        {activeTab === "preventable-denials" && (
          <HealthcarePreventableDenialsMVP />
        )}

        {/* TAB 1: 11-Step Value Chain Explorer */}
        {activeTab === "value-chain" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-foreground">
                      Healthcare Operational Value Chain Handoff Explorer
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
                  </div>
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
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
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
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Discharge Outcome</span>
                    <p className="font-semibold text-signal-good mt-1">{selectedLOSScenario.closedLoopReview.actualDischargeOutcome || selectedLOSScenario.closedLoopReview.laggingLOSImpact}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Policy Codified</span>
                    <p className="text-muted-foreground mt-1 text-[11px]">{selectedLOSScenario.closedLoopReview.systemicImprovement || (selectedLOSScenario.closedLoopReview.barrierRemoved ? "Barrier Remediated · SOP Escalation Protocol Codified" : "Action Pending Operational Review")}</p>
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
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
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
              <div className="border-b border-border pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-foreground">
                      Leading vs Lagging Healthcare Operational Indicators
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Leading operational signals improve before the lagging financial and length-of-stay KPIs move.
                  </p>
                </div>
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

        {/* TAB 5: Patient-to-Claim-to-Cash Revenue Cycle Intelligence */}
        {activeTab === "patient-to-cash" && (
          <div className="space-y-6">
            {/* Feedback Alert Banner */}
            {feedbackBanner && (
              <div className="p-4 rounded-xl border border-signal-good/40 bg-signal-good/10 text-xs flex items-center justify-between gap-4 animate-in fade-in duration-300">
                <div className="flex items-center gap-2.5 text-signal-good">
                  <ShieldCheck className="size-5 shrink-0" />
                  <span className="font-semibold">{feedbackBanner.message}</span>
                </div>
                <button
                  onClick={() => setFeedbackBanner(null)}
                  className="px-2 py-0.5 rounded text-[10px] text-muted-foreground hover:text-foreground border border-border cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Top Revenue Cycle Exposure Metrics Banner Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground uppercase font-bold">
                Patient-to-Claim-to-Cash Portfolio Exposure
              </span>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                DEMO / ILLUSTRATIVE CASES
              </span>
            </div>

            {/* Top Revenue Cycle Exposure Metrics Banner */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="panel p-5 bg-card border border-border space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Gross Claims Monitored</span>
                  <Receipt className="size-4 text-accent" />
                </div>
                <div className="text-2xl font-bold font-mono text-foreground">
                  ${(p2cExposureSummary.totalGrossClaimExposure / 1000).toFixed(1)}k
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {p2cExposureSummary.totalInFlightCases} active patient-to-cash lifecycle cases.
                </p>
              </div>

              <div className="panel p-5 bg-card border border-border space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Developing Loss Exposure</span>
                  <AlertCircle className="size-4 text-signal-bad" />
                </div>
                <div className="text-2xl font-bold font-mono text-signal-bad">
                  ${(p2cExposureSummary.totalDevelopingLossExposure / 1000).toFixed(1)}k
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {p2cExposureSummary.criticalCasesCount} critical cases facing immediate write-off risk.
                </p>
              </div>

              <div className="panel p-5 bg-card border border-border space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Preventable via Early Action</span>
                  <ShieldCheck className="size-4 text-signal-good" />
                </div>
                <div className="text-2xl font-bold font-mono text-signal-good">
                  ${(p2cExposureSummary.totalPreventableLossAmount / 1000).toFixed(1)}k
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {Math.round(
                    (p2cExposureSummary.totalPreventableLossAmount /
                      (p2cExposureSummary.totalDevelopingLossExposure || 1)) *
                      100
                  )}
                  % of total financial loss can be recovered before claim submission.
                </p>
              </div>

              <div className="panel p-5 bg-card border border-border space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Avg Intervention Window</span>
                  <CalendarClock className="size-4 text-signal-warn" />
                </div>
                <div className="text-2xl font-bold font-mono text-signal-warn">
                  {p2cExposureSummary.averageInterventionLeadTimeHours}h Remaining
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Average time remaining to act before leading signals convert to hard denials.
                </p>
              </div>
            </div>

            {/* Sub-View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setP2cSubView("lifecycle-explorer")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all ${
                    p2cSubView === "lifecycle-explorer"
                      ? "bg-secondary text-foreground border border-border shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  1. Operational Breakdown &amp; Decision Authority Explorer
                </button>
                <button
                  onClick={() => setP2cSubView("risk-exposure")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all ${
                    p2cSubView === "risk-exposure"
                      ? "bg-secondary text-foreground border border-border shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  2. Revenue Cycle Risk &amp; Financial Exposure Matrix
                </button>
                <button
                  onClick={() => setP2cSubView("leading-lagging-bridge")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all ${
                    p2cSubView === "leading-lagging-bridge"
                      ? "bg-secondary text-foreground border border-border shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  3. Leading Signals vs. Lagging Indicators Bridge
                </button>
              </div>

              <div className="text-xs text-muted-foreground font-mono">
                Framework: <span className="text-foreground font-semibold">Pre-Service → Mid-Service → Post-Service Cash Acceleration</span>
              </div>
            </div>

            {/* SUB-VIEW 1: LIFECYCLE EXPLORER */}
            {p2cSubView === "lifecycle-explorer" && (
              <div className="panel p-6 bg-card border border-border space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      Patient-to-Claim-to-Cash Operational Case Explorer
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Identify where clinical and administrative execution fractured, clarify who owns decision authority, and trigger early intervention before billing submission.
                    </p>
                  </div>

                  {/* Filter by Risk Category */}
                  <div className="flex items-center gap-2 text-xs">
                    <Filter className="size-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Filter Risk:</span>
                    <select
                      value={riskFilter}
                      onChange={(e) => setRiskFilter(e.target.value as any)}
                      className="bg-background border border-border rounded px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                    >
                      <option value="ALL">All Risk Categories ({p2cCases.length})</option>
                      <option value="DOCUMENTATION_GAP">Documentation Gap</option>
                      <option value="AUTHORIZATION_DELAY">Authorization Delay</option>
                      <option value="ELIGIBILITY_REGISTRATION">Eligibility &amp; Registration</option>
                      <option value="BILLING_DELAY">Billing &amp; Scrubber Delay</option>
                      <option value="CLAIM_DENIAL_RISK">Claim Denial / Medical Necessity</option>
                    </select>
                  </div>
                </div>

                {/* Case Selector Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1">
                  {filteredP2CCases.map((c) => {
                    const isSelected = c.id === selectedP2CCaseId;
                    const isExecuted = c.interventionOutcome.status === "INTERVENTION_EXECUTED";
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedP2CCaseId(c.id)}
                        className={`shrink-0 px-3.5 py-2.5 rounded border text-xs font-medium transition-all flex flex-col items-start gap-1 cursor-pointer ${
                          isSelected
                            ? "border-accent bg-accent/15 text-accent font-bold shadow-md scale-105"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                        }`}
                      >
                        <div className="flex items-center gap-2 w-full justify-between">
                          <span className="font-mono text-[10px] uppercase font-bold">{c.id}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase ${
                              isExecuted
                                ? "bg-signal-good/20 text-signal-good"
                                : c.urgency === "CRITICAL_IMMEDIATE"
                                ? "bg-signal-bad/20 text-signal-bad"
                                : "bg-signal-warn/20 text-signal-warn"
                            }`}
                          >
                            {isExecuted ? "RESOLVED" : c.urgency.replace("_", " ")}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-foreground truncate max-w-[210px]">
                          {c.patientIdentifier.split(" - ")[0]}
                        </span>
                        <span className="text-[10px] text-muted-foreground truncate max-w-[210px]">
                          {c.stage} · ${c.financialConsequenceDeveloping.developingLossExposure.toLocaleString()} at risk
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Case Inspection Card */}
                <div className="rounded-xl border border-border bg-background/50 p-6 space-y-6">
                  {/* Case Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-accent/20 text-accent uppercase">
                          {selectedP2CCase.stage}
                        </span>
                        <h4 className="text-lg font-bold text-foreground">
                          {selectedP2CCase.patientIdentifier}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                            selectedP2CCase.interventionOutcome.status === "INTERVENTION_EXECUTED"
                              ? "bg-signal-good/20 text-signal-good"
                              : "bg-signal-bad/20 text-signal-bad"
                          }`}
                        >
                          {selectedP2CCase.interventionOutcome.status === "INTERVENTION_EXECUTED"
                            ? "Intervention Executed"
                            : "Actionable Operational Gap"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Service Line: <strong className="text-foreground">{selectedP2CCase.serviceLine}</strong> · Risk Category: <strong className="text-foreground">{selectedP2CCase.riskCategory.replace("_", " ")}</strong>
                      </p>
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-[10px] text-muted-foreground uppercase block">
                        Developing Loss Exposure
                      </span>
                      <span className="text-2xl font-bold text-signal-bad">
                        ${selectedP2CCase.financialConsequenceDeveloping.developingLossExposure.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-signal-good block font-semibold">
                        ${selectedP2CCase.financialConsequenceDeveloping.preventableLossAmount.toLocaleString()} Preventable with Early Action
                      </span>
                    </div>
                  </div>

                  {/* Developing Financial Consequence Alert */}
                  <div className="p-4 rounded-lg bg-signal-warn/10 border border-signal-warn/30 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-signal-warn font-semibold">
                        <DollarSign className="size-4" />
                        <span>Developing Financial Consequence</span>
                      </div>
                      <span className="font-mono text-signal-warn font-bold">
                        +{selectedP2CCase.financialConsequenceDeveloping.potentialDaysInArIncrease} Days in A/R Inflation
                      </span>
                    </div>
                    <p className="text-foreground leading-relaxed">
                      {selectedP2CCase.financialConsequenceDeveloping.description}
                    </p>
                  </div>

                  {/* 9 Core Dimensions Grid */}
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 text-xs">
                    {/* Dimension 1: Operational Condition */}
                    <div className="p-4 rounded bg-card border border-border space-y-2">
                      <span className="label-eyebrow text-signal-bad flex items-center gap-1.5">
                        <AlertTriangle className="size-3 text-signal-bad" />
                        1. Operational Condition Creating Problem
                      </span>
                      <p className="text-muted-foreground leading-relaxed">
                        {selectedP2CCase.operationalCondition}
                      </p>
                    </div>

                    {/* Dimension 2: Workflow Breakdown */}
                    <div className="p-4 rounded bg-card border border-border space-y-2">
                      <span className="label-eyebrow text-accent flex items-center gap-1.5">
                        <Workflow className="size-3 text-accent" />
                        2. Where Workflow / Handoff Broke Down
                      </span>
                      <p className="text-foreground font-semibold leading-relaxed">
                        {selectedP2CCase.workflowBreakdownLocation}
                      </p>
                      <span className="text-[11px] text-muted-foreground block pt-1">
                        Upstream operational friction point before electronic claim generation.
                      </span>
                    </div>

                    {/* Dimension 3 & 4: Decision Owner vs Authority to Act */}
                    <div className="p-4 rounded bg-card border border-border space-y-3">
                      <div>
                        <span className="label-eyebrow text-muted-foreground flex items-center gap-1.5">
                          <Users className="size-3 text-muted-foreground" />
                          3. Who Owns the Decision?
                        </span>
                        <p className="font-medium text-foreground mt-0.5">{selectedP2CCase.decisionOwnerRole}</p>
                      </div>
                      <div className="pt-2 border-t border-border">
                        <span className="label-eyebrow text-signal-good flex items-center gap-1.5">
                          <ShieldAlert className="size-3 text-signal-good" />
                          4. Who Has Authority to Act?
                        </span>
                        <p className="font-mono text-signal-good font-bold mt-0.5">
                          {selectedP2CCase.decisionAuthorityRole}
                        </p>
                      </div>
                    </div>

                    {/* Dimension 5: Available Evidence & Telemetry */}
                    <div className="p-4 rounded bg-card border border-border space-y-2">
                      <span className="label-eyebrow text-foreground flex items-center gap-1.5">
                        <FileText className="size-3 text-foreground" />
                        5. Evidence &amp; Information Available
                      </span>
                      <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                        {selectedP2CCase.evidenceAvailable.map((ev, idx) => (
                          <li key={idx} className="leading-snug">{ev}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Dimension 6: Recommended Intervention */}
                    <div className="p-4 rounded bg-card border border-border space-y-2">
                      <span className="label-eyebrow text-accent flex items-center gap-1.5">
                        <Sparkles className="size-3 text-accent" />
                        6. Recommended Pre-Emptive Action
                      </span>
                      <p className="text-foreground font-medium leading-relaxed">
                        {selectedP2CCase.recommendedIntervention}
                      </p>
                    </div>

                    {/* Dimension 7 & 8: Downstream Impact */}
                    <div className="p-4 rounded bg-card border border-border space-y-2">
                      <span className="label-eyebrow text-rose-400 flex items-center gap-1.5">
                        <Activity className="size-3 text-rose-400" />
                        7 &amp; 8. Downstream Patient &amp; Operational Impact
                      </span>
                      <div>
                        <strong className="text-foreground text-[11px] block">Patient Impact:</strong>
                        <p className="text-muted-foreground leading-snug">{selectedP2CCase.downstreamImpact.patientImpact}</p>
                      </div>
                      <div className="pt-1 border-t border-border/60">
                        <strong className="text-foreground text-[11px] block">Operational Impact:</strong>
                        <p className="text-muted-foreground leading-snug">{selectedP2CCase.downstreamImpact.operationalImpact}</p>
                      </div>
                    </div>
                  </div>

                  {/* Leading Signals vs Lagging Indicators for this Case */}
                  <div className="grid gap-4 md:grid-cols-2 pt-2 border-t border-border text-xs">
                    <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="label-eyebrow text-accent font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="size-3.5 text-accent" />
                          Leading Signals (Actionable Early Warning)
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-accent/20 text-accent font-bold">
                          {selectedP2CCase.leadingSignals[0]?.actionTimeframeRemainingHours}h Left to Intervene
                        </span>
                      </div>
                      <div className="space-y-2">
                        {selectedP2CCase.leadingSignals.map((ls) => (
                          <div key={ls.signalId} className="p-2.5 rounded bg-background border border-border space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-foreground">{ls.signalName}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                                ls.isActionable ? "bg-signal-warn/20 text-signal-warn" : "bg-signal-good/20 text-signal-good"
                              }`}>
                                {ls.isActionable ? "ACTIONABLE NOW" : "RESOLVED"}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-[11px]">{ls.operationalCondition}</p>
                            <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground pt-1">
                              <span>Value: <strong className="text-foreground">{ls.metricCurrentValue}</strong></span>
                              <span>Threshold: <strong className="text-foreground">{ls.metricSafetyThreshold}</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="label-eyebrow text-muted-foreground font-bold flex items-center gap-1.5">
                          <Clock className="size-3.5 text-muted-foreground" />
                          Lagging Indicators (If Left Unresolved)
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-signal-bad/10 text-signal-bad font-bold">
                          Post-Billing Damage
                        </span>
                      </div>
                      <div className="space-y-2">
                        {selectedP2CCase.laggingIndicatorsIfUnresolved.map((li) => (
                          <div key={li.indicatorId} className="p-2.5 rounded bg-background border border-border space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-foreground">{li.indicatorName}</span>
                              <span className="font-mono text-signal-bad font-bold">
                                -${li.financialImpactAmount.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-[11px]">{li.operationalConsequence}</p>
                            <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground pt-1">
                              {li.denialCodeReference && (
                                <span>Denial Code: <strong className="text-signal-bad">{li.denialCodeReference}</strong></span>
                              )}
                              <span>A/R Impact: <strong className="text-foreground">+{li.daysInArImpact} Days</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Dimension 9: Measurable Outcome & Interactive Authority Intervention Console */}
                  <div className="p-5 rounded-xl border border-border bg-card/80 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-3">
                      <div>
                        <span className="label-eyebrow text-signal-good font-bold flex items-center gap-1.5">
                          <ShieldCheck className="size-4 text-signal-good" />
                          9. Decision Authority Sign-Off &amp; Closed-Loop Outcome
                        </span>
                        <h5 className="font-bold text-sm text-foreground mt-0.5">
                          Authorized Action Console: {selectedP2CCase.decisionAuthorityRole}
                        </h5>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded bg-background border border-border font-mono text-[10px]">
                          Target Loss Prevention: <strong className="text-signal-good">${selectedP2CCase.financialConsequenceDeveloping.preventableLossAmount.toLocaleString()}</strong>
                        </span>
                      </div>
                    </div>

                    {selectedP2CCase.interventionOutcome.status === "PENDING_INTERVENTION" ? (
                      <div className="space-y-3">
                        <div className="p-3 rounded bg-background/60 border border-border space-y-2">
                          <label className="text-[11px] font-medium text-foreground block">
                            Intervention Authorization Notes / Clinical Instructions (Optional):
                          </label>
                          <input
                            type="text"
                            value={customInterventionNotes}
                            onChange={(e) => setCustomInterventionNotes(e.target.value)}
                            placeholder={`e.g., Authorized by ${selectedP2CCase.decisionAuthorityRole}: execute immediate electronic query clarification...`}
                            className="w-full bg-background border border-border rounded p-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-muted-foreground">
                            Early intervention prevents billing hold, secures accurate coding, and protects cash flow.
                          </span>
                          <button
                            onClick={() => handleExecuteIntervention(selectedP2CCase.id)}
                            className="px-4 py-2.5 rounded bg-accent text-accent-foreground font-bold text-xs hover:bg-accent/90 cursor-pointer shadow flex items-center gap-2"
                          >
                            <ShieldCheck className="size-4" />
                            <span>Authorize &amp; Execute Pre-Emptive Operational Intervention</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-lg bg-signal-good/10 border border-signal-good/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-signal-good font-bold">
                            <CheckCircle2 className="size-4" />
                            <span>Operational Intervention Executed Under Authority</span>
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            Executed At: {new Date(selectedP2CCase.interventionOutcome.executedAt || "").toLocaleTimeString()}
                          </span>
                        </div>

                        <div className="grid gap-3 md:grid-cols-3 text-[11px] pt-1">
                          <div>
                            <span className="text-[10px] text-muted-foreground uppercase font-mono block">Authorized By</span>
                            <span className="font-semibold text-foreground">{selectedP2CCase.interventionOutcome.authorizedBy}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground uppercase font-mono block">Action Executed</span>
                            <span className="text-muted-foreground">{selectedP2CCase.interventionOutcome.actionTaken}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground uppercase font-mono block">Measurable Net Outcome</span>
                            <span className="font-mono font-bold text-signal-good">
                              +${selectedP2CCase.interventionOutcome.netLossPrevented?.toLocaleString()} Loss Prevented · {selectedP2CCase.interventionOutcome.actualDaysInArSaved} Days A/R Saved
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] text-foreground font-medium pt-1 border-t border-signal-good/20">
                          {selectedP2CCase.interventionOutcome.outcomeSummary}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-VIEW 2: REVENUE CYCLE RISK & EXPOSURE MATRIX */}
            {p2cSubView === "risk-exposure" && (
              <div className="panel p-6 bg-card border border-border space-y-6">
                <div className="border-b border-border pb-4">
                  <h3 className="text-base font-bold text-foreground">
                    Revenue Cycle Operational Risk &amp; Financial Exposure Matrix
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Connecting upstream operational breakdown categories directly to developing financial exposure ($) and preventable savings.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {p2cExposureSummary.riskCategoryBreakdown.map((rb) => (
                    <div
                      key={rb.category}
                      onClick={() => {
                        setRiskFilter(rb.category);
                        setP2cSubView("lifecycle-explorer");
                      }}
                      className="p-4 rounded-xl border border-border bg-background/50 space-y-3 text-xs hover:border-accent/40 cursor-pointer transition-all"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="font-bold text-foreground truncate">{rb.category.replace("_", " ")}</span>
                        <span className="px-1.5 py-0.2 rounded font-mono text-[9px] bg-secondary text-muted-foreground">
                          {rb.caseCount} Case{rb.caseCount > 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="space-y-1 font-mono">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Exposure:</span>
                          <span className="font-bold text-signal-bad">${rb.financialExposure.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Preventable:</span>
                          <span className="font-bold text-signal-good">${rb.preventableLoss.toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-accent flex items-center justify-between pt-1">
                        <span>Inspect in Lifecycle</span>
                        <ArrowUpRight className="size-3" />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Stage Breakdown Waterfall */}
                <div className="p-5 rounded-xl border border-border bg-background/40 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="font-bold text-foreground">Financial Exposure Across 9 Patient-to-Cash Stages</span>
                    <span className="text-[10px] font-mono text-muted-foreground">Value Stream Allocation</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {p2cExposureSummary.stageBreakdown.map((sb) => (
                      <div key={sb.stage} className="p-3 rounded bg-card border border-border flex items-center justify-between">
                        <div>
                          <strong className="text-foreground block">{sb.stage}</strong>
                          <span className="text-[10px] text-muted-foreground">{sb.caseCount} In-Flight Case</span>
                        </div>
                        <div className="font-mono text-right">
                          <span className="text-signal-bad font-bold block">${sb.financialExposure.toLocaleString()}</span>
                          <span className="text-[10px] text-muted-foreground">At Risk</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-VIEW 3: LEADING SIGNALS VS LAGGING INDICATORS BRIDGE */}
            {p2cSubView === "leading-lagging-bridge" && (
              <div className="panel p-6 bg-card border border-border space-y-6">
                <div className="border-b border-border pb-4">
                  <h3 className="text-base font-bold text-foreground">
                    Leading Signals vs. Lagging Indicators Architecture
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    OpsArchitect surfaces the early operational condition while there is still time to intervene, preventing it from hardening into a retrospective financial write-off.
                  </p>
                </div>

                <div className="space-y-4">
                  {leadingVsLaggingItems.map((item) => (
                    <div key={item.riskCategory} className="p-5 rounded-xl border border-border bg-background/50 space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                        <div className="space-y-0.5">
                          <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-accent/20 text-accent uppercase">
                            {item.riskCategory.replace("_", " ")}
                          </span>
                          <h4 className="font-bold text-sm text-foreground mt-1">{item.categoryLabel}</h4>
                          <p className="text-muted-foreground text-[11px]">
                            Operational Condition: <strong className="text-foreground">{item.operationalCondition}</strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-muted-foreground uppercase font-mono block">Decision Authority</span>
                          <span className="font-mono text-accent font-semibold">{item.decisionAuthority}</span>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        {/* Leading Signal Column */}
                        <div className="p-3.5 rounded-lg bg-accent/5 border border-accent/20 space-y-2">
                          <div className="flex items-center gap-2 text-accent font-bold">
                            <Sparkles className="size-4" />
                            <span>LEADING SIGNAL (Early Warning &amp; Actionable)</span>
                          </div>
                          <div>
                            <strong className="text-foreground block text-[11px]">{item.leadingSignal.signal}</strong>
                            <span className="text-muted-foreground block text-[10px] font-mono mt-0.5">
                              Action Window: <strong className="text-accent">{item.leadingSignal.actionWindow}</strong>
                            </span>
                          </div>
                          <p className="text-muted-foreground text-[11px] pt-1">
                            {item.leadingSignal.actionableTrigger}
                          </p>
                        </div>

                        {/* Lagging Indicator Column */}
                        <div className="p-3.5 rounded-lg bg-secondary/30 border border-border space-y-2">
                          <div className="flex items-center gap-2 text-muted-foreground font-bold">
                            <Clock className="size-4" />
                            <span>LAGGING INDICATOR (Historical Problem Post-Event)</span>
                          </div>
                          <div>
                            <strong className="text-foreground block text-[11px]">{item.laggingIndicator.metric}</strong>
                            <span className="text-muted-foreground block text-[10px] font-mono mt-0.5">
                              Visibility: <strong className="text-foreground">{item.laggingIndicator.postEventVisibility}</strong>
                            </span>
                          </div>
                          <p className="text-signal-bad text-[11px] pt-1 font-medium">
                            Damage: {item.laggingIndicator.financialDamage}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 rounded bg-signal-good/5 border border-signal-good/20 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-signal-good">
                          Why Early Intervention Matters:
                        </span>
                        <span className="text-foreground">{item.interventionAdvantage}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
