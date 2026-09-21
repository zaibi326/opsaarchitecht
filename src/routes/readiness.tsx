import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScoreRow } from "@/components/score-panel";
import { EvidenceTraceabilityModal } from "@/components/evidence-traceability-modal";
import { getDbState } from "@/lib/api";
import { computeMetrics, explainScoreTrace } from "@/lib/scoring";
import { READINESS_THRESHOLD, blueprintItems } from "@/lib/ops-data";
import { getCostOfFrictionSummary } from "@/lib/cost-of-friction/engine";
import { evaluateAutomationGate } from "@/lib/governance/automation-gate";
import {
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Play,
  Info,
  Sparkles,
  Sliders,
  Scale,
  Users,
  Clock,
  DollarSign,
  Radio,
  Target,
  ShieldCheck,
  CheckCircle2,
  Workflow,
  Cpu,
  Lock,
  ShieldAlert,
  FileText,
  BarChart3,
} from "lucide-react";

const TITLE = "Operational Readiness & What-If Simulator — OpsArchitect AI";
const DESC =
  "Operational Readiness assessment results and multi-scenario What-If Simulator: identify what was found, why it matters, friction costs, and what NOT to automate yet.";

export const Route = createFileRoute("/readiness")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Readiness,
});

export interface ScenarioImpact {
  id: string;
  name: string;
  category:
    | "Operational Change"
    | "Signal Change"
    | "Decision Change"
    | "Authority Change"
    | "Staffing / Resource Change"
    | "Bottleneck Removal"
    | "Automation Introduction"
    | "Human Override Requirement";
  currentState: string;
  proposedIntervention: string;
  expectedImpact: string;
  risk: string;
  dependency: string;
  decisionAuthority: string;
  expectedOutcome: string;
  assumptions: string[];
  nextAction: string;
  scoreDeltas: {
    structure?: number;
    ownership?: number;
    doc?: number;
    data?: number;
    workflow?: number;
    decision?: number;
    stability?: number;
    adoption?: number;
  };
}

export const SCENARIOS: ScenarioImpact[] = [
  {
    id: "sc-1",
    name: "Name Accountable RACI Owners on All Process Steps",
    category: "Operational Change",
    currentState: "14 unowned and multi-owned steps cause cross-department finger-pointing and delayed task execution.",
    proposedIntervention: "Formally assign a single named role for each workflow step with board-approved RACI charter.",
    expectedImpact: "+35 Ownership score, removes unowned gaps, clarifies operational accountability.",
    risk: "Department pushback on single accountability without authority adjustment.",
    dependency: "COO executive endorsement and team alignment workshop.",
    decisionAuthority: "COO & Department Heads",
    expectedOutcome: "Ownership score increases to 100/100; eliminates recurring task stalls.",
    assumptions: ["All named role holders receive 2-hour RACI operational briefing."],
    nextAction: "Publish executive RACI operational charter and align Department Heads on single accountability sign-offs.",
    scoreDeltas: { ownership: 45, structure: 15 },
  },
  {
    id: "sc-2",
    name: "Real-Time Quote Turnaround Telemetry & Alerts",
    category: "Signal Change",
    currentState: "Commercial quote turnaround measured retrospectively via end-of-month finance spreadsheet.",
    proposedIntervention: "Deploy real-time CRM webhook that fires alert when quote queue dwell time exceeds 24 hours.",
    expectedImpact: "+25 Signal Health, detection latency reduced from 30 days to <15 minutes.",
    risk: "Alert fatigue if threshold is set too low on non-standard deals.",
    dependency: "CRM pipeline field timestamp capture.",
    decisionAuthority: "Sales Operations Lead",
    expectedOutcome: "Immediate visibility into deal bottlenecks before customer bids expire.",
    assumptions: ["Sales reps log custom quote requirements directly in CRM."],
    nextAction: "Instruct IT/SalesOps to enable CRM dwell time trigger webhook for deals exceeding 24 hours.",
    scoreDeltas: { stability: 20, workflow: 15 },
  },
  {
    id: "sc-3",
    name: "Replace Dual Controller Review with Hard Margin Floor",
    category: "Decision Change",
    currentState: "Every custom discount quote requires dual review by Controller and Commercial Director (4.2 days lag).",
    proposedIntervention: "Codify 32% gross margin floor guardrail in CRM; quotes meeting floor pass with single signature.",
    expectedImpact: "+25 Decision Quality, commercial turnaround reduced from 4.2 days to <4 hours.",
    risk: "Potential margin leakage on complex custom delivery services if bill-of-materials is miscalculated.",
    dependency: "Automated BOM margin validation script in CRM.",
    decisionAuthority: "Commercial Finance Controller & CFO",
    expectedOutcome: "18% increase in Tier-1 deal win rate, £72,000/yr friction eliminated.",
    assumptions: ["Standard service margin costs are pre-calculated in ERP."],
    nextAction: "Codify 32% gross margin floor guardrail in CRM quote approval rule set.",
    scoreDeltas: { decision: 30, workflow: 20 },
  },
  {
    id: "sc-4",
    name: "Empower Plant Shift Supervisors with £2,500 Emergency Card",
    category: "Authority Change",
    currentState: "Emergency spare part procurement requires 5 executive sign-offs, keeping machinery idled for 18 hours.",
    proposedIntervention: "Issue emergency purchasing cards capped at £2,500 with mandatory 4-hour post-event reconciliation.",
    expectedImpact: "+30 Decision Velocity, saves £15,300 in downtime per sensor failure incident.",
    risk: "Small spend variance if unauthorized purchases are made (<£500 audit risk).",
    dependency: "Weekly Finance audit reconciliation contract.",
    decisionAuthority: "Plant Lead with post-event Finance Controller review",
    expectedOutcome: "Repair completed in under 1 hour; downtime penalty claims reduced to zero.",
    assumptions: ["Spare parts supplier maintains local courier delivery capability."],
    nextAction: "Issue £2,500 capped emergency purchasing cards to Plant Supervisors with weekly Finance audit protocol.",
    scoreDeltas: { decision: 25, stability: 25 },
  },
  {
    id: "sc-5",
    name: "Cross-Train Front Desk Runners & Designate Assistant Backup",
    category: "Staffing / Resource Change",
    currentState: "F&B cover surges cause meal pacing delays while Front Desk idle capacity exists during midday lulls.",
    proposedIntervention: "Establish cross-department surge protocol: Front Desk runners deployed to dining room during peak windows.",
    expectedImpact: "+20 Resilience, saves £1,800 per weekend in emergency agency overtime.",
    risk: "Transient fatigue if shifts are scheduled consecutively without breaks.",
    dependency: "Cross-training certification completed for 6 front-of-house staff.",
    decisionAuthority: "Operations Duty Manager",
    expectedOutcome: "Dining service pacing maintained; zero agency labor expense incurred.",
    assumptions: ["Guest arrival velocity remains predictable via PMS flight telemetry."],
    nextAction: "Schedule cross-training certification for 6 front-of-house staff for surge dining pacing.",
    scoreDeltas: { adoption: 20, structure: 15 },
  },
  {
    id: "sc-6",
    name: "Automate Bidirectional Sync Between Salesforce & SAP ERP",
    category: "Bottleneck Removal",
    currentState: "4 analysts spend 61 hours/week manually re-typing closed won deals from CRM into SAP.",
    proposedIntervention: "Implement real-time API sync between CRM deal objects and ERP sales orders with field-level schema contract.",
    expectedImpact: "+30 Workflow Clarity, eliminates £54,600/yr in pure labor duplication.",
    risk: "Data corruption if field mapping contracts are altered without change control.",
    dependency: "IT enterprise architecture data dictionary sign-off.",
    decisionAuthority: "Head of IT & COO",
    expectedOutcome: "Order entry typo rate drops from 3.4% to <0.1%; order processing time <10 minutes.",
    assumptions: ["Product catalog SKUs are synchronized between CRM and ERP."],
    nextAction: "Sign off IT schema mapping contract between Salesforce Opportunity and SAP Sales Order objects.",
    scoreDeltas: { workflow: 35, data: 35 },
  },
  {
    id: "sc-7",
    name: "Commission Real-Time Payer Eligibility EDI 270/271 Check",
    category: "Automation Introduction",
    currentState: "Patient insurance eligibility checked manually at reception desk; 12% insurance card typos go to collections.",
    proposedIntervention: "Deploy automated real-time EDI eligibility verification 24 hours prior to scheduled clinic arrival.",
    expectedImpact: "+35 Data Quality, eliminates uncompensated care bad debt write-offs.",
    risk: "Payer gateway downtime causing fallback to manual clearance.",
    dependency: "Clearinghouse API connection and patient phone number accuracy.",
    decisionAuthority: "Patient Financial Services Director",
    expectedOutcome: "Prior authorization delays caught 5 days ahead of procedure dates.",
    assumptions: ["Patient portal collects active subscriber policy numbers during online check-in."],
    nextAction: "Connect clearinghouse 270/271 real-time eligibility API gateway to patient access portal.",
    scoreDeltas: { data: 30, workflow: 20 },
  },
  {
    id: "sc-8",
    name: "Enforce Mandatory General Manager Sign-Off on Guest Relocation",
    category: "Human Override Requirement",
    currentState: "Front desk supervisors negotiate guest involuntary walks under pressure during overbooked sold-out nights.",
    proposedIntervention: "Embed hard system gate: PMS blocks room re-allocation until General Manager biometric/PIN override is logged.",
    expectedImpact: "+30 Governance Health, prevents brand damage and eliminates avoidable compensation claims.",
    risk: "Short line delays at check-in desk if GM is away from floor.",
    dependency: "GM mobile push notification authorization.",
    decisionAuthority: "Hotel General Manager",
    expectedOutcome: "Zero unauthorized guest walks; VIP relationship capital protected.",
    assumptions: ["General Manager is accessible via hotel mobile radio during peak check-in."],
    nextAction: "Implement GM PIN authorization requirement on PMS room inventory relocation module.",
    scoreDeltas: { decision: 20, stability: 20 },
  },
];

function Readiness() {
  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const [activeScenarioIds, setActiveScenarioIds] = useState<string[]>([
    "sc-1",
    "sc-3",
  ]);

  const [inspectedScenarioId, setInspectedScenarioId] = useState<string>("sc-3");
  const [isTraceModalOpen, setIsTraceModalOpen] = useState(false);

  const computed = computeMetrics(dbState);
  const { dimensions, readinessScore, isAiReady, blockers } = computed;

  const inspectedScenario =
    SCENARIOS.find((s) => s.id === inspectedScenarioId) || SCENARIOS[0];

  // Dynamic simulated score calculation based on active scenario toggles
  const simulatedDimensions = useMemo(() => {
    return dimensions.map((d) => {
      let boosted = d.score;
      activeScenarioIds.forEach((id) => {
        const sc = SCENARIOS.find((s) => s.id === id);
        if (!sc) return;
        if (d.label === "Structure" && sc.scoreDeltas.structure) boosted += sc.scoreDeltas.structure;
        if (d.label === "Ownership" && sc.scoreDeltas.ownership) boosted += sc.scoreDeltas.ownership;
        if (d.label === "Documentation" && sc.scoreDeltas.doc) boosted += sc.scoreDeltas.doc;
        if (d.label === "Data Quality" && sc.scoreDeltas.data) boosted += sc.scoreDeltas.data;
        if (d.label === "Workflow Clarity" && sc.scoreDeltas.workflow) boosted += sc.scoreDeltas.workflow;
        if (d.label === "Decision Quality" && sc.scoreDeltas.decision) boosted += sc.scoreDeltas.decision;
        if (d.label === "Process Stability" && sc.scoreDeltas.stability) boosted += sc.scoreDeltas.stability;
        if (d.label === "Human Adoption" && sc.scoreDeltas.adoption) boosted += sc.scoreDeltas.adoption;
      });
      return {
        ...d,
        score: Math.min(100, Math.round(boosted)),
      };
    });
  }, [dimensions, activeScenarioIds]);

  const simulatedScore = Math.round(
    simulatedDimensions.reduce((acc, d) => acc + d.score, 0) / simulatedDimensions.length
  );
  const isSimReady = simulatedScore >= READINESS_THRESHOLD;

  const simulatedUnlockedCount = blueprintItems.filter((item) => {
    if (simulatedScore >= READINESS_THRESHOLD) return true;
    const simOwnership = simulatedDimensions.find((d) => d.label === "Ownership")?.score || 0;
    const simData = simulatedDimensions.find((d) => d.label === "Data Quality")?.score || 0;
    const simDecision = simulatedDimensions.find((d) => d.label === "Decision Quality")?.score || 0;
    if (item.unlock.toLowerCase().includes("ownership") && simOwnership >= 70) return true;
    if (item.unlock.toLowerCase().includes("master") && simData >= 70) return true;
    if (item.unlock.toLowerCase().includes("authority") && simDecision >= 70) return true;
    return false;
  }).length;

  const toggleScenario = (id: string) => {
    setActiveScenarioIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const frictionSummary = getCostOfFrictionSummary(undefined, dbState);
  const gateData = evaluateAutomationGate(undefined, dbState);
  const activeBottlenecks = (dbState?.custom_bottlenecks || []).filter((b: any) => !b.resolved);
  const unownedCount = (dbState?.ownership || []).filter(
    (r: any) =>
      r.issue === "no-owner" ||
      r.issue === "unclear-decision-rights" ||
      r.issue === "responsibility-without-authority" ||
      r.processOwner === "—" ||
      r.decisionOwner === "—",
  ).length;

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

  return (
    <AppShell>
      <PageHeader
        module="Layer 2 — Decision Intelligence & Governance"
        title="AI Readiness & What-If Operational Simulator"
        intro="Simulate structural improvements across operational, signal, decision, authority, staffing, and override parameters. Observe how governance changes unlock safe automation without making unsupported predictions."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Sliders className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Simulator:</span>
            <span className="font-semibold text-foreground">Multi-Factor Engine</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Progression strip */}
        <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="label-eyebrow text-accent">Operational Assessment</span>
              <h2 className="text-lg font-bold text-foreground mt-0.5">
                Organizational Readiness & Navigation Baseline
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-secondary text-muted-foreground border border-border">
                {activeScenarioIds.length} of {SCENARIOS.length} Interventions Active
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono pt-2">
            <div className="p-3 rounded bg-background/50 border border-border flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground block text-[9px] uppercase">1. CURRENT AUDIT SCORE</span>
                  <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 uppercase">
                    MEASURED EVIDENCE
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-bold font-mono text-foreground">
                    {readinessScore} / 100
                  </span>
                  <button
                    onClick={() => setIsTraceModalOpen(true)}
                    className="text-[10px] font-mono text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    Why? Trace &rarr;
                  </button>
                </div>
              </div>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground block text-[9px] uppercase">2. SIMULATED PROJECTED SCORE</span>
                <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 uppercase">
                  SIMULATED / ASSUMED
                </span>
              </div>
              <span className={`text-2xl font-bold font-mono mt-1 block ${isSimReady ? "text-signal-good" : "text-signal-warn"}`}>
                {simulatedScore} / 100
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground block text-[9px] uppercase">3. SCORE DELTA</span>
                <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/30 uppercase">
                  PROJECTED LIFT
                </span>
              </div>
              <span className="text-2xl font-bold font-mono text-signal-good mt-1 block">
                +{simulatedScore - readinessScore} pts
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground block text-[9px] uppercase">4. UNLOCKED CANDIDATES</span>
                <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/30 uppercase">
                  SIMULATED GATES
                </span>
              </div>
              <span className="text-2xl font-bold font-mono text-accent mt-1 block">
                {simulatedUnlockedCount} / 9
              </span>
            </div>
          </div>

          {/* Navigation Signal Callout */}
          <div className="p-3.5 rounded bg-secondary/30 border border-border flex items-start gap-3 mt-3 text-xs">
            <ShieldAlert className="size-4 text-accent shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-foreground">Score as Navigation Signal — Not a Vanity Metric:</span>
              <p className="text-muted-foreground leading-relaxed">
                This score of <strong className="text-foreground">{readinessScore}/100</strong> is an operational compass pointing directly to friction and exposure. It signals that <strong className="text-signal-warn">{gateData.blockedCount} automations are blocked</strong> from rollout, <strong className="text-foreground">£{frictionSummary.totalEstimatedAnnualFriction.toLocaleString()}/yr</strong> in quantifiable friction is occurring across rework and latency, and <strong className="text-foreground">{unownedCount} workflow steps</strong> lack single-threaded human decision authority. Fix the operating model before introducing AI.
              </p>
            </div>
          </div>
        </section>

        {/* Executive Assessment Findings — The 6 Core Questions */}
        <section className="panel p-6 bg-card border border-border space-y-4">
          <div className="border-b border-border pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="label-eyebrow text-accent">Executive Synthesis</span>
              <h2 className="text-lg font-bold text-foreground mt-0.5">
                Assessment Results: The 6 Core Executive Inquiries
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent/15 text-accent border border-accent/30">
              BOARD & LEADERSHIP DOSSIER
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pt-2 text-xs">
            {/* 1. What Did We Find? */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-accent/20 text-accent font-bold font-mono flex items-center justify-center text-[10px]">1</span>
                <span className="label-eyebrow text-foreground">WHAT DID WE FIND?</span>
              </div>
              <p className="text-foreground font-semibold text-sm">
                Baseline Readiness Score: {readinessScore}/100
              </p>
              <p className="text-muted-foreground leading-relaxed">
                We identified {unownedCount} unowned handoffs, {activeBottlenecks.length} active process bottlenecks, and fragmented decision rights across core operating workflows. Frontline staff compensate with ad-hoc manual workarounds.
              </p>
            </div>

            {/* 2. Why Does It Matter? */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-signal-warn/20 text-signal-warn font-bold font-mono flex items-center justify-center text-[10px]">2</span>
                <span className="label-eyebrow text-signal-warn">WHY DOES IT MATTER?</span>
              </div>
              <p className="text-foreground font-semibold text-sm">
                Automating Broken Workflows Accelerates Chaos
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Injecting AI or automation into workflows with ambiguous ownership propagates data errors 10x faster, removes critical human sanity checks, and leads to costly customer or clinical escalations.
              </p>
            </div>

            {/* 3. What Is The Business Consequence? */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-signal-bad/20 text-signal-bad font-bold font-mono flex items-center justify-center text-[10px]">3</span>
                <span className="label-eyebrow text-signal-bad">WHAT IS THE BUSINESS CONSEQUENCE?</span>
              </div>
              <p className="text-foreground font-semibold text-sm">
                £{frictionSummary.totalEstimatedAnnualFriction.toLocaleString()}/yr in Friction Loss
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Measurable annual loss concentrated in rework, manual duplicate data entry ({Math.round(frictionSummary.breakdown.find(b => b.category === "Labor Duplication")?.amount || 54600).toLocaleString()}/yr), pricing approval delay, and coordination drag across frontline teams.
              </p>
            </div>

            {/* 4. Who Owns It? */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-accent/20 text-accent font-bold font-mono flex items-center justify-center text-[10px]">4</span>
                <span className="label-eyebrow text-accent">WHO OWNS IT?</span>
              </div>
              <p className="text-foreground font-semibold text-sm">
                Chief Operating Officer & Department Heads
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Accountability is anchored to the COO, Operations Duty Managers, and Patient/Commercial Services Directors. Each workflow handoff requires a single named role with explicit override authority.
              </p>
            </div>

            {/* 5. What Should We Do Next? */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-signal-good/20 text-signal-good font-bold font-mono flex items-center justify-center text-[10px]">5</span>
                <span className="label-eyebrow text-signal-good">WHAT SHOULD WE DO NEXT?</span>
              </div>
              <p className="text-foreground font-semibold text-sm">
                Execute 90-Day Structural Stabilization
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Prioritize Day 1–30 ownership resolution and contract sign-off, Day 31–60 handoff and SLA standardization, and Day 61–90 pilot validation before deploying enterprise automation capital.
              </p>
            </div>

            {/* 6. What Should We NOT Automate Yet? */}
            <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-5 rounded-full bg-signal-bad/20 text-signal-bad font-bold font-mono flex items-center justify-center text-[10px]">6</span>
                <span className="label-eyebrow text-signal-bad">WHAT SHOULD WE NOT AUTOMATE YET?</span>
              </div>
              <p className="text-foreground font-semibold text-sm">
                {gateData.blockedCount} Processes Blocked by Governance Gate
              </p>
              <p className="text-muted-foreground leading-relaxed">
                High-risk exceptions, prior authorization clinical disputes, and non-standard contract pricing must remain strictly manual until single-threaded human authority and baseline cycle times are proven.
              </p>
            </div>
          </div>
        </section>

        {/* Master Detail Simulator Layout */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 panel p-4 bg-card border border-border">
            <div>
              <span className="label-eyebrow text-accent">What-If Operational Simulator</span>
              <h3 className="text-base font-bold text-foreground mt-0.5">
                Model Operating Model Interventions Before Investing Capital
              </h3>
            </div>
            <div className="px-3 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>SIMULATED / PROJECTED MODEL · NOT ACHIEVED OUTCOME</span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Toggles List */}
            <div className="lg:col-span-5 panel p-6 bg-card border border-border space-y-4">
              <div>
                <span className="label-eyebrow text-accent">Select Interventions to Test</span>
                <h3 className="text-base font-bold text-foreground mt-0.5">
                  Operating Model Interventions
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Toggle scenario switches to model readiness score gains and policy impacts.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {SCENARIOS.map((sc) => {
                  const isActive = activeScenarioIds.includes(sc.id);
                  const isInspected = inspectedScenarioId === sc.id;
                  return (
                    <div
                      key={sc.id}
                      className={`p-3.5 rounded-lg border transition-all text-xs space-y-2 ${
                        isInspected ? "border-accent ring-1 ring-accent" : "border-border"
                      } ${isActive ? "bg-accent/10" : "bg-card/40 hover:bg-secondary/30"}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-secondary text-muted-foreground">
                            {sc.category}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            SIMULATED
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleScenario(sc.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer ${
                            isActive
                              ? "bg-signal-good text-white"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {isActive ? "ACTIVE" : "INACTIVE"}
                        </button>
                      </div>

                      <div
                        onClick={() => setInspectedScenarioId(sc.id)}
                        className="cursor-pointer"
                      >
                        <h4 className="font-semibold text-foreground text-sm leading-snug">
                          {sc.name}
                        </h4>
                        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                          {sc.expectedImpact}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scenario Walkthrough Inspector */}
            <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
              <div className="flex items-start justify-between border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="label-eyebrow text-accent">Scenario Chain Walkthrough</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      PROJECTED SIMULATION
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mt-1">
                    {inspectedScenario.name}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    Category: <strong className="text-foreground">{inspectedScenario.category}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleScenario(inspectedScenario.id)}
                  className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase transition-colors cursor-pointer ${
                    activeScenarioIds.includes(inspectedScenario.id)
                      ? "bg-signal-good text-white"
                      : "bg-secondary text-foreground hover:bg-secondary/70"
                  }`}
                >
                  {activeScenarioIds.includes(inspectedScenario.id) ? "Simulated in Model" : "Click to Include"}
                </button>
              </div>

              {/* Structured 6-Stage Executive Sequence */}
              <div className="space-y-4 text-xs">
                {/* 1. Current State */}
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-signal-bad">1. CURRENT OPERATIONAL STATE</span>
                  <p className="text-muted-foreground leading-relaxed">{inspectedScenario.currentState}</p>
                </div>

                {/* 2. What Changes (Proposed Intervention) */}
                <div className="p-3.5 rounded bg-accent/10 border border-accent/25 space-y-1">
                  <span className="label-eyebrow text-accent">2. WHAT CHANGES (PROPOSED INTERVENTION)</span>
                  <p className="text-foreground font-medium leading-relaxed">{inspectedScenario.proposedIntervention}</p>
                </div>

                {/* 3. Expected Operational Effect */}
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-signal-good">3. EXPECTED OPERATIONAL EFFECT</span>
                  <p className="text-foreground leading-relaxed">{inspectedScenario.expectedOutcome}</p>
                  <p className="text-muted-foreground text-[11px] pt-1">
                    Direct handoff dependency: <strong className="text-foreground">{inspectedScenario.dependency}</strong>
                  </p>
                </div>

                {/* 4. Potential Business Impact */}
                <div className="p-3.5 rounded bg-signal-good/10 border border-signal-good/30 space-y-1">
                  <span className="label-eyebrow text-signal-good">4. POTENTIAL BUSINESS IMPACT (PROJECTED)</span>
                  <p className="text-foreground font-semibold leading-relaxed">{inspectedScenario.expectedImpact}</p>
                  <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                    <span>Governance dimension lift:</span>
                    {Object.entries(inspectedScenario.scoreDeltas).map(([k, v]) => (
                      <span key={k} className="px-1.5 py-0.5 rounded bg-background/60 font-mono font-bold text-signal-good border border-border">
                        +{v} {k}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 5. Operational Risk & Assumptions */}
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-2">
                  <span className="label-eyebrow text-signal-warn">5. OPERATIONAL RISK & ASSUMPTIONS</span>
                  <p className="text-muted-foreground leading-relaxed"><strong className="text-foreground">Risk:</strong> {inspectedScenario.risk}</p>
                  <div className="pt-1 border-t border-border/50">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">Documented Assumptions:</span>
                    <ul className="list-disc list-inside text-muted-foreground text-[11px] space-y-0.5">
                      {inspectedScenario.assumptions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 6. Next Action & Authority */}
                <div className="p-3.5 rounded bg-primary/10 border border-primary/25 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="label-eyebrow text-primary">6. NEXT ACTION & DECISION AUTHORITY</span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Authority: <strong className="text-foreground">{inspectedScenario.decisionAuthority}</strong>
                    </span>
                  </div>
                  <p className="text-foreground font-semibold leading-relaxed">{inspectedScenario.nextAction}</p>
                </div>

                <div className="pt-2 flex justify-between items-center border-t border-border">
                  <span className="text-xs text-muted-foreground">
                    Ready to formalize this intervention?
                  </span>
                  <Link
                    to="/recommendations"
                    className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Open 90-Day Remediation Plan</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dimension scores block */}
        <section className="panel p-6 md:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <span className="label-eyebrow text-accent">Simulated Dimension Details</span>
              <h3 className="text-base font-bold text-foreground mt-0.5">
                Projected Organizational Profile Breakdown
              </h3>
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              Score: <strong className={isSimReady ? "text-signal-good" : "text-signal-warn"}>{simulatedScore}</strong> / 100
            </span>
          </div>

          <div className="mt-4">
            {simulatedDimensions.map((d) => (
              <ScoreRow
                key={d.label}
                label={d.label}
                score={d.score}
                comment={dimensions.find((orig) => orig.label === d.label)?.comment}
              />
            ))}
          </div>
        </section>
      </div>

      <EvidenceTraceabilityModal
        isOpen={isTraceModalOpen}
        onClose={() => setIsTraceModalOpen(false)}
        trace={explainScoreTrace("readiness", dbState)}
      />
    </AppShell>
  );
}
