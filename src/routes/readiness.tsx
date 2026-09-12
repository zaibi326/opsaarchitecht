import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScoreRow } from "@/components/score-panel";
import { EvidenceTraceabilityModal } from "@/components/evidence-traceability-modal";
import { getDbState } from "@/lib/api";
import { computeMetrics, explainScoreTrace } from "@/lib/scoring";
import { READINESS_THRESHOLD, blueprintItems } from "@/lib/ops-data";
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
} from "lucide-react";

const TITLE = "AI Readiness & What-If Simulator — Layer 2";
const DESC =
  "Operational Readiness assessment and multi-scenario What-If Simulator testing operational changes, signal shifts, authority changes, and automation impacts.";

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
              <span className="label-eyebrow text-accent">Interactive Scenario Lab</span>
              <h2 className="text-lg font-bold text-foreground mt-0.5">
                Test Structural Interventions Before Spending on AI
              </h2>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              {activeScenarioIds.length} of {SCENARIOS.length} Interventions Active
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono pt-2">
            <div className="p-3 rounded bg-background/50 border border-border flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground block text-[9px] uppercase">1. CURRENT AUDIT SCORE</span>
                  <button
                    onClick={() => setIsTraceModalOpen(true)}
                    className="text-[10px] font-mono text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    Why? Trace &rarr;
                  </button>
                </div>
                <span className="text-2xl font-bold font-mono text-foreground mt-1 block">
                  {readinessScore} / 100
                </span>
              </div>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">2. SIMULATED PROJECTED SCORE</span>
              <span className={`text-2xl font-bold font-mono mt-1 block ${isSimReady ? "text-signal-good" : "text-signal-warn"}`}>
                {simulatedScore} / 100
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">3. SCORE DELTA</span>
              <span className="text-2xl font-bold font-mono text-signal-good mt-1 block">
                +{simulatedScore - readinessScore} pts
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">4. UNLOCKED CANDIDATES</span>
              <span className="text-2xl font-bold font-mono text-accent mt-1 block">
                {simulatedUnlockedCount} / 9
              </span>
            </div>
          </div>
        </section>

        {/* Master Detail Simulator Layout */}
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
                      <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-secondary text-muted-foreground">
                        {sc.category}
                      </span>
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
                <span className="label-eyebrow text-accent">Scenario Chain Walkthrough</span>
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

            {/* Structured 7-Stage Scenario Chain */}
            <div className="space-y-4 text-xs">
              {/* 1. Current State */}
              <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-signal-bad">1. CURRENT OPERATIONAL STATE</span>
                <p className="text-muted-foreground leading-relaxed">{inspectedScenario.currentState}</p>
              </div>

              {/* 2. Proposed Intervention */}
              <div className="p-3.5 rounded bg-accent/10 border border-accent/25 space-y-1">
                <span className="label-eyebrow text-accent">2. PROPOSED INTERVENTION</span>
                <p className="text-foreground font-medium leading-relaxed">{inspectedScenario.proposedIntervention}</p>
              </div>

              {/* 3. Expected Impact */}
              <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-signal-good">3. EXPECTED IMPACT</span>
                <p className="text-foreground leading-relaxed">{inspectedScenario.expectedImpact}</p>
              </div>

              {/* Risk & Dependency */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-signal-warn">4. OPERATIONAL RISK</span>
                  <p className="text-muted-foreground leading-relaxed">{inspectedScenario.risk}</p>
                </div>

                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">5. CRITICAL DEPENDENCY</span>
                  <p className="text-muted-foreground leading-relaxed">{inspectedScenario.dependency}</p>
                </div>
              </div>

              {/* Authority & Outcome */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">6. DECISION AUTHORITY</span>
                  <p className="text-foreground font-medium leading-relaxed">{inspectedScenario.decisionAuthority}</p>
                </div>

                <div className="p-3.5 rounded bg-signal-good/10 border border-signal-good/30 space-y-1">
                  <span className="label-eyebrow text-signal-good">7. EXPECTED OUTCOME</span>
                  <p className="text-foreground font-medium leading-relaxed">{inspectedScenario.expectedOutcome}</p>
                </div>
              </div>

              {/* Assumptions */}
              <div className="p-3.5 rounded bg-background/40 border border-border space-y-1">
                <span className="label-eyebrow text-muted-foreground">DOCUMENTED AUDIT ASSUMPTIONS</span>
                <ul className="list-disc list-inside text-muted-foreground text-[11px] space-y-0.5">
                  {inspectedScenario.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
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
