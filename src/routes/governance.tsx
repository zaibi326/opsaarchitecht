import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { SampleNotice } from "@/components/sample-notice";
import { RecordActions, RecordEditor, type RecordField } from "@/components/record-editor";
import { useTeamRecords } from "@/hooks/use-team-records";
import { DecisionEditor } from "@/components/decision-editor";
import { GATE_QUESTIONS, toDecisionChain, type OwnCandidate, type OwnDecision } from "@/lib/own-records";
import { getDbState } from "@/lib/api";
import {
  evaluateAutomationGate,
  getDoNotAutomateYetReport,
} from "@/lib/governance/automation-gate";
import {
  findOwnDependencies,
  findResilienceSignalsForRole,
  findResilienceSignalsForProcess,
  getDependencyTypeLabel,
} from "@/lib/outcomes-resilience/engine";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Cpu,
  HelpCircle,
  FileText,
  DollarSign,
  ArrowRight,
  Scale,
  Sparkles,
  Ban,
  Radio,
  Target,
  UserCheck,
  Activity,
  Layers,
  Repeat,
  LifeBuoy,
} from "lucide-react";

const TITLE = "Decision Governance & Risk-Based Gate — Layer 2";
const DESC =
  "Decision Governance Chain & Risk-Based Automation Gate. Governs the complete decision chain: Decision, Signal, Action, Decision Owner, Authorized Actor, AI Authority, Human Boundary, Escalation, and Accountability.";

export const Route = createFileRoute("/governance")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: GovernancePage,
});

export interface GovernedDecisionChainItem {
  id: string;
  decisionTitle: string;
  decisionDomain: string;
  // 1. Decision
  decision: string;
  // 2. Signal
  signal: string;
  // 3. Recommended Action
  recommendedAction: string;
  // 4. Decision Owner
  decisionOwner: string;
  // 5. Authorized Actor
  authorizedActor: string;
  // 6. AI Authority
  aiAuthority: string;
  // 7. Human Boundary
  humanBoundary: string;
  // 8. Escalation
  escalation: string;
  // 9. Accountability
  accountability: string;
}

export const GOVERNED_DECISION_CHAINS: GovernedDecisionChainItem[] = [
  {
    id: "gdc-1",
    decisionTitle: "Commercial Deal Discounting & Custom Terms",
    decisionDomain: "Sales & Finance",
    decision: "Determine non-standard pricing and discount authorisations for high-value enterprise quotes.",
    signal: "Quote turnaround exceeds 96 hours on Tier-1 customer bids; dual Controller approval queue active.",
    recommendedAction: "Establish Delegated Authority Matrix with automated CRM gross margin floor guardrails.",
    decisionOwner: "Regional Sales Director",
    authorizedActor: "Account Executive (up to 10%) / Sales Director (10-18% if GM >32%)",
    aiAuthority: "Synthesize customer historical win-rate, calculate margin contribution, and validate deal compliance.",
    humanBoundary: "Mandatory human sign-off on any deal with gross margin below 32% or contract value >$50k.",
    escalation: "Discount >18% or margin <30% triggers immediate escalation to Commercial Finance Controller & CFO.",
    accountability: "Regional Sales Director owns gross margin contribution and quarterly conversion quota.",
  },
  {
    id: "gdc-2",
    decisionTitle: "Emergency Spare Parts Purchasing Authority",
    decisionDomain: "Plant Maintenance & Production",
    decision: "Authorize emergency procurement of failed machine components during active manufacturing shifts.",
    signal: "Assembly line machine hold waiting on $450 replacement sensor; line idle cost is $850/hr.",
    recommendedAction: "Issue sanctioned emergency p-card authority up to $2,500 with 4-hour reconciliation.",
    decisionOwner: "Plant Shift Supervisor",
    authorizedActor: "Lead Maintenance Technician / Shift Supervisor",
    aiAuthority: "Check supplier inventory, track delivery ETA, and flag historical failure recurrence rates.",
    humanBoundary: "Physical sign-off on safety lockout/tagout protocol; purchase orders >$2,500 require Director approval.",
    escalation: "Spare part unavailable within 24 hours or cost >$2,500 triggers Central Procurement Director escalation.",
    accountability: "Plant Shift Supervisor owns line uptime (target: >95% OTIF) and maintenance budget variance.",
  },
  {
    id: "gdc-3",
    decisionTitle: "Clinical Prior-Authorization Preemption (Healthcare)",
    decisionDomain: "Healthcare Revenue Cycle",
    decision: "Clear clinical medical necessity and payer authorization before scheduled procedure date.",
    signal: "Scheduled inpatient surgery with prior authorization status PENDING within 72 hours of service.",
    recommendedAction: "Trigger electronic 278 EDI re-query and initiate emergency peer-to-peer physician consultation.",
    decisionOwner: "Revenue Cycle Director",
    authorizedActor: "Financial Clearance Specialist / Utilization Review Lead",
    aiAuthority: "Extract clinical necessity criteria from payer policy documents and draft appeal packet.",
    humanBoundary: "Only a licensed credentialed physician may conduct peer-to-peer discussions with payer medical director.",
    escalation: "Unresolved authorization at T-48 hours escalates to Chief Medical Officer and Surgical Chair.",
    accountability: "Revenue Cycle Director owns initial denial rate (<4%) and avoidable same-day cancellation count.",
  },
  {
    id: "gdc-4",
    decisionTitle: "Hotel Overcapacity & Priority Room Allocation",
    decisionDomain: "Hospitality Operations",
    decision: "Manage room inventory and guest arrival sequencing during high-occupancy demand compression.",
    signal: "Hotel occupancy exceeds 102% on event night; VIP check-in arrival pace exceeds 25 rooms/hr.",
    recommendedAction: "Activate institutional room readiness protocol; rebalance housekeeping runners to priority floors.",
    decisionOwner: "Front Office Duty Manager",
    authorizedActor: "Assistant Front Office Manager / Executive Housekeeper",
    aiAuthority: "Forecast arrival velocity, simulate late checkout impacts, and auto-prioritize cleaning order.",
    humanBoundary: "Mandatory General Manager personal sign-off before initiating any guest involuntary walk.",
    escalation: "Zero clean rooms available at 18:00 with arriving VIP guests escalates directly to General Manager.",
    accountability: "Operations Director owns guest satisfaction score and avoidable guest relocation costs.",
  },
];

const CANDIDATE_FIELDS: RecordField<OwnCandidate>[] = [
  { key: "name", label: "Which work do you want to automate?", required: true, placeholder: "Sending appointment reminders" },
  { key: "department", label: "Team or department" },
  { key: "benefit", label: "What would you gain?" },
  ...GATE_QUESTIONS.map(([key, , , question]) => ({ key, label: question, type: "checkbox" as const })),
];

export function GovernancePage() {
  const [activeTab, setActiveTab] = useState<
    "decision-chain" | "automation-gate" | "do-not-automate"
  >("decision-chain");

  const [selectedChainId, setSelectedChainId] = useState<string>("gdc-1");
  const [selectedProcessId, setSelectedProcessId] = useState<string>("auto-prior-auth");

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const decisions = useTeamRecords<OwnDecision>("decisions");
  const candidates = useTeamRecords<OwnCandidate>("automation_candidates");
  const [editingDecision, setEditingDecision] = useState<OwnDecision | null>(null);
  const [editingCandidate, setEditingCandidate] = useState<OwnCandidate | null>(null);
  const exampleChains = decisions.own.length === 0;
  const chains: GovernedDecisionChainItem[] = exampleChains
    ? GOVERNED_DECISION_CHAINS
    : decisions.own.map(toDecisionChain);
  const withHumanRule = exampleChains ? chains.length : decisions.own.filter((d) => d.humanMust).length;

  const gateData = evaluateAutomationGate(undefined, { ...dbState, automation_candidates: candidates.own });
  const doNotAutomateReport = getDoNotAutomateYetReport(gateData.candidates);

  const selectedProcess =
    gateData.candidates.find((p) => p.id === selectedProcessId) ||
    gateData.candidates[0];

  const selectedChain =
    chains.find((c) => c.id === selectedChainId) || chains[0];

  return (
    <AppShell>
      <PageHeader
        module="Layer 2 — Decision Intelligence & Governance"
        title="Decision Governance & Automation Gate"
        intro="Philosophy: DON'T AUTOMATE CHAOS. Establishes coherent decision governance chains—connecting decision, signal, authority, human boundaries, and accountability—and enforces the 10-dimension risk gate before automation is unlocked."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Scale className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Governance:</span>
            <span className="font-semibold text-foreground">Decision Chain Standard</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Top Summary Metric Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Governed Decision Chains</span>
              <Target className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {chains.length} {exampleChains ? "Example " : ""}Decisions
            </div>
            <p className="text-[11px] text-muted-foreground">
              End-to-end signal, authority, and accountability alignment.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-bad/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>DO NOT AUTOMATE YET</span>
              <Lock className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              {gateData.blockedCount} Blocked (Red Gate)
            </div>
            <p className="text-[11px] text-muted-foreground">
              Operating model remediation required before coding agents.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-good/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Safe for Controlled Automation</span>
              <CheckCircle2 className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">
              {gateData.greenCount} Approved
            </div>
            <p className="text-[11px] text-muted-foreground">
              Every check answered yes.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Human Boundary Policy</span>
              <ShieldCheck className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {withHumanRule} of {chains.length}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Decisions that say when a person must decide.
            </p>
          </div>
        </section>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("decision-chain")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "decision-chain"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Scale className="size-3.5" />
            Decision Governance Chain ({chains.length})
          </button>
          <button
            onClick={() => setActiveTab("automation-gate")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "automation-gate"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Cpu className="size-3.5" />
            10-Dimension Automation Gate ({gateData.totalEvaluated})
          </button>
          <button
            onClick={() => setActiveTab("do-not-automate")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "do-not-automate"
                ? "bg-signal-bad text-white font-semibold"
                : "text-signal-bad hover:bg-signal-bad/10"
            }`}
          >
            <Ban className="size-3.5" />
            DO NOT AUTOMATE YET Report ({gateData.blockedCount})
          </button>
        </div>

        {/* TAB 1: COHERENT DECISION CHAIN */}
        {activeTab === "decision-chain" && (
          <div className="space-y-6">
            {exampleChains && (
              <SampleNotice>
                These decisions show how the page works. Add your first one and your own list replaces them here and on
                Decision Intelligence.
              </SampleNotice>
            )}
            <DecisionEditor
              records={decisions.own}
              editing={editingDecision}
              onDone={() => setEditingDecision(null)}
              onSave={decisions.save}
              onSaved={(d) => setSelectedChainId(d.id)}
              status={decisions.status}
              onReload={decisions.reload}
            />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="label-eyebrow text-accent">Select Operational Decision</span>
                <h3 className="text-xl font-bold text-foreground mt-0.5">
                  {selectedChain.decisionTitle}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Domain: <strong className="text-foreground">{selectedChain.decisionDomain}</strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {chains.map((chain) => (
                  <button
                    key={chain.id}
                    onClick={() => setSelectedChainId(chain.id)}
                    className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                      chain.id === selectedChain.id
                        ? "bg-accent text-accent-foreground font-semibold shadow-sm"
                        : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
                    }`}
                  >
                    {exampleChains
                      ? `${chain.decisionTitle.split(" ")[0]} (${chain.decisionDomain.split(" ")[0]})`
                      : chain.decisionTitle}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Connected Decision Chain */}
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="label-eyebrow text-accent">Governed Decision Chain Architecture</span>
                <span className="text-xs font-mono text-muted-foreground">9 Explicit Governance Nodes</span>
              </div>
              {!exampleChains && (
                <RecordActions
                  name={selectedChain.decisionTitle}
                  onEdit={() => setEditingDecision(decisions.own.find((d) => d.id === selectedChain.id) ?? null)}
                  onRemove={() => decisions.save(decisions.own.filter((d) => d.id !== selectedChain.id))}
                />
              )}

              <div className="grid gap-4 md:grid-cols-3">
                {/* 1. Decision */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1.5">
                  <div className="flex items-center gap-1.5 text-accent font-mono text-[10px] font-bold uppercase">
                    <Target className="size-3.5" />
                    <span>1. DECISION</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">What needs to be decided:</strong>
                  <p className="text-xs text-muted-foreground leading-relaxed">{selectedChain.decision}</p>
                </div>

                {/* 2. Signal */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1.5">
                  <div className="flex items-center gap-1.5 text-signal-warn font-mono text-[10px] font-bold uppercase">
                    <Radio className="size-3.5" />
                    <span>2. TRIGGER SIGNAL</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">What triggered the decision:</strong>
                  <p className="text-xs text-muted-foreground leading-relaxed">{selectedChain.signal}</p>
                </div>

                {/* 3. Recommended Action */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1.5">
                  <div className="flex items-center gap-1.5 text-signal-good font-mono text-[10px] font-bold uppercase">
                    <Activity className="size-3.5" />
                    <span>3. RECOMMENDED ACTION</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">What should happen:</strong>
                  <p className="text-xs text-muted-foreground leading-relaxed">{selectedChain.recommendedAction}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {/* 4. Decision Owner */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1.5">
                  <div className="flex items-center gap-1.5 text-foreground font-mono text-[10px] font-bold uppercase">
                    <UserCheck className="size-3.5" />
                    <span>4. DECISION OWNER</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">Who owns the decision:</strong>
                  <span className="text-sm font-bold text-accent">{selectedChain.decisionOwner}</span>
                </div>

                {/* 5. Authorized Actor */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1.5">
                  <div className="flex items-center gap-1.5 text-foreground font-mono text-[10px] font-bold uppercase">
                    <ShieldCheck className="size-3.5" />
                    <span>5. AUTHORIZED ACTOR</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">Who is authorized to act:</strong>
                  <span className="text-sm font-bold text-foreground">{selectedChain.authorizedActor}</span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {/* 6. AI Authority */}
                <div className="p-4 rounded-lg bg-accent/10 border border-accent/25 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-accent font-mono text-[10px] font-bold uppercase">
                    <Cpu className="size-3.5" />
                    <span>6. AI / SYSTEM AUTHORITY</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">What system can do automatically:</strong>
                  <p className="text-xs text-foreground font-medium leading-relaxed">{selectedChain.aiAuthority}</p>
                </div>

                {/* 7. Human Boundary */}
                <div className="p-4 rounded-lg bg-signal-warn/10 border border-signal-warn/25 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-signal-warn font-mono text-[10px] font-bold uppercase">
                    <UserCheck className="size-3.5" />
                    <span>7. HUMAN BOUNDARY</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">Where human judgement is mandatory:</strong>
                  <p className="text-xs text-foreground font-medium leading-relaxed">{selectedChain.humanBoundary}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {/* 8. Escalation */}
                <div className="p-4 rounded-lg bg-signal-bad/10 border border-signal-bad/25 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-signal-bad font-mono text-[10px] font-bold uppercase">
                    <AlertTriangle className="size-3.5" />
                    <span>8. ESCALATION THRESHOLD</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">What threshold triggers escalation:</strong>
                  <p className="text-xs text-foreground leading-relaxed">{selectedChain.escalation}</p>
                </div>

                {/* 9. Accountability */}
                <div className="p-4 rounded-lg bg-background/60 border border-border space-y-1.5">
                  <div className="flex items-center gap-1.5 text-signal-good font-mono text-[10px] font-bold uppercase">
                    <ShieldAlert className="size-3.5" />
                    <span>9. OUTCOME ACCOUNTABILITY</span>
                  </div>
                  <strong className="text-xs font-bold text-foreground block">Who owns the outcome:</strong>
                  <p className="text-xs text-muted-foreground leading-relaxed">{selectedChain.accountability}</p>
                </div>
              </div>

              {/* Cross-Architecture Dependency & Resilience Lens */}
              {(() => {
                const signals = !exampleChains
                  ? findOwnDependencies(selectedChain.decisionTitle, selectedChain.decisionOwner, dbState?.dependencies)
                  : [
                  ...findResilienceSignalsForRole(selectedChain.decisionOwner),
                  ...findResilienceSignalsForRole(selectedChain.authorizedActor),
                  ...findResilienceSignalsForProcess(selectedChain.decisionTitle),
                ];
                if (signals.length === 0) return null;
                const sig = signals[0];
                return (
                  <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/25 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-300 font-bold">
                        <LifeBuoy className="size-3.5 text-signal-warn" />
                        <span>Resilience Finding: {getDependencyTypeLabel(sig.dependencyType)}</span>
                      </div>
                      <Link
                        to="/resilience"
                        className="text-accent hover:underline flex items-center gap-1 font-mono text-[10px]"
                      >
                        <span>Inspect in Resilience Engine</span>
                        <ArrowRight className="size-3" />
                      </Link>
                    </div>
                    <p className="text-muted-foreground leading-relaxed text-[11px]">
                      Authority / rescue relies on <strong className="text-foreground">{sig.keyRoleInvolved}</strong> ({sig.capabilityStatus === "RESCUED_BY_INDIVIDUAL" ? "Individual hero rescue" : "Governed organizational SOP"}).
                      Risk if unavailable: {sig.riskIfPersonUnavailable}
                    </p>
                  </div>
                );
              })()}

              <div className="pt-2 flex justify-between items-center border-t border-border">
                <span className="text-xs text-muted-foreground">
                  Trace outcome validation for this decision:
                </span>
                <Link
                  to="/outcomes"
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Outcome Validation &amp; Closed Loop</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {activeTab !== "decision-chain" && (
          <>
            {gateData.isExample && (
              <SampleNotice>
                These processes show how the gate works. Add your own and answer the ten checks to see what is safe to
                automate.
              </SampleNotice>
            )}
            <RecordEditor
              noun="process"
              fields={CANDIDATE_FIELDS}
              records={candidates.own}
              editing={editingCandidate}
              onDone={() => setEditingCandidate(null)}
              onSave={candidates.save}
              onSaved={(c) => setSelectedProcessId(c.id)}
              status={candidates.status}
              onReload={candidates.reload}
            />
          </>
        )}

        {/* TAB 2: AUTOMATION GATE */}
        {activeTab === "automation-gate" && (
          <div className="panel p-6 bg-card border border-border space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <span className="label-eyebrow text-accent">Select Candidate Process</span>
                <h3 className="text-lg font-bold text-foreground mt-1">{selectedProcess.processName}</h3>
                <p className="text-xs text-muted-foreground">
                  Department: <strong className="text-foreground">{selectedProcess.department}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {gateData.candidates.map((proc) => {
                  const isSelected = proc.id === selectedProcess.id;
                  return (
                    <button
                      key={proc.id}
                      onClick={() => setSelectedProcessId(proc.id)}
                      className={`px-3.5 py-2 rounded border text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? "bg-accent text-accent-foreground border-accent shadow-sm"
                          : "bg-background/60 text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                      }`}
                    >
                      <span>{gateData.isExample ? proc.processName.split(" ")[0] : proc.processName}</span>
                      <span
                        className={`size-2 rounded-full ${
                          proc.gateStatus === "RED" ? "bg-signal-bad" : proc.gateStatus === "YELLOW" ? "bg-signal-warn" : "bg-signal-good"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {!gateData.isExample && (
              <RecordActions
                name={selectedProcess.processName}
                onEdit={() => setEditingCandidate(candidates.own.find((c) => c.id === selectedProcess.id) ?? null)}
                onRemove={() => candidates.save(candidates.own.filter((c) => c.id !== selectedProcess.id))}
              />
            )}

            {/* Differentiator Banner: DO NOT AUTOMATE YET */}
            {selectedProcess.isBlockedFromAutomation ? (
              <div className="rounded-xl border border-signal-bad/40 bg-signal-bad/10 p-6 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-signal-bad/20 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded bg-signal-bad/20 text-signal-bad font-mono text-sm font-bold flex items-center gap-1.5">
                      <Lock className="size-4" />
                      <span>STATUS: DO NOT AUTOMATE YET</span>
                    </div>
                    <span className="font-mono text-muted-foreground">
                      Readiness: {selectedProcess.automationReadinessScore}/100 · Risk: {selectedProcess.automationRiskScore}/100
                    </span>
                  </div>

                  <span className="px-2.5 py-1 rounded bg-signal-bad text-white font-mono text-[10px] font-bold uppercase">
                    Gated By OpsArchitect
                  </span>
                </div>

                <div className="grid gap-6 md:grid-cols-2 pt-1">
                  <div className="space-y-2">
                    <strong className="text-signal-bad text-xs uppercase block font-mono">Why Automation Is Blocked:</strong>
                    <ul className="space-y-1.5 text-foreground list-disc list-inside leading-relaxed">
                      {selectedProcess.blockedReasons.map((reason, i) => (
                        <li key={i}>{reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <strong className="text-accent text-xs uppercase block font-mono">Required Operational Remediation:</strong>
                    <ul className="space-y-1.5 text-foreground list-disc list-inside leading-relaxed">
                      {selectedProcess.requiredRemediations.map((rem, i) => (
                        <li key={i}>{rem}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-signal-bad/20 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Human Oversight Policy: <strong className="text-foreground">{selectedProcess.humanOversightPolicy}</strong></span>
                </div>
              </div>
            ) : (
              <div
                className={`rounded-xl border p-6 space-y-3 text-xs ${
                  selectedProcess.gateStatus === "GREEN"
                    ? "border-signal-good/40 bg-signal-good/10"
                    : "border-signal-warn/40 bg-signal-warn/10"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                  <CheckCircle2 className="size-4" />
                  <span>
                    {selectedProcess.gateStatus === "GREEN"
                      ? "GREEN: every check has passed"
                      : "YELLOW: automate only with a person checking each result"}
                  </span>
                </div>
                {selectedProcess.gateStatus === "YELLOW" && (
                  <ul className="list-disc list-inside text-foreground space-y-1">
                    {selectedProcess.blockedReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* 10 Evaluation Dimensions Grid */}
            <div className="space-y-3">
              <h4 className="font-bold text-sm text-foreground">10-Dimension Risk Evaluation Audit</h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {selectedProcess.dimensions.map((dim, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground text-[11px]">{dim.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                          dim.status === "PASS"
                            ? "bg-signal-good/20 text-signal-good"
                            : dim.status === "WARN"
                            ? "bg-signal-warn/20 text-signal-warn"
                            : "bg-signal-bad/20 text-signal-bad"
                        }`}
                      >
                        {dim.status} ({dim.score})
                      </span>
                    </div>
                    <p className="text-muted-foreground text-[10px] leading-snug">{dim.findings}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DO NOT AUTOMATE YET REPORT */}
        {activeTab === "do-not-automate" && (
          <section className="panel p-6 bg-card border border-border space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="label-eyebrow text-signal-bad flex items-center gap-1.5">
                  <Ban className="size-3.5" />
                  <span>Crown-Jewel Operational Report</span>
                </div>
                <h3 className="text-xl font-bold text-foreground mt-0.5">
                  “DO NOT AUTOMATE YET” Governance Findings
                </h3>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded bg-signal-bad/10 text-signal-bad border border-signal-bad/30 font-bold">
                {gateData.blockedCount} PROCESSES BLOCKED
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Automating an unowned or fragmented process accelerates operational failure. Below is the explainable audit of blocked candidate workflows, identifying precise gaps in ownership, decision authority, data consistency, and failure consequence.
            </p>

            <div className="space-y-4">
              {doNotAutomateReport.map((rpt) => (
                <div
                  key={rpt.processId}
                  className={`p-5 rounded-xl border ${
                    rpt.status === "DO NOT AUTOMATE YET"
                      ? "border-signal-bad/40 bg-signal-bad/5"
                      : rpt.status === "CONTROLLED AUTOMATION"
                      ? "border-signal-warn/40 bg-signal-warn/5"
                      : "border-signal-good/40 bg-signal-good/5"
                  } space-y-4 text-xs`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
                    <div>
                      <h4 className="font-bold text-sm text-foreground">{rpt.process}</h4>
                      <p className="text-[11px] text-muted-foreground">{rpt.department}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block font-mono">READINESS</span>
                        <span className="font-mono font-bold text-foreground">{rpt.readinessScore}/100</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block font-mono">RISK SCORE</span>
                        <span className="font-mono font-bold text-signal-bad">{rpt.riskScore}/100</span>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-bold px-2.5 py-1 rounded uppercase tracking-wider ${
                          rpt.status === "DO NOT AUTOMATE YET"
                            ? "bg-signal-bad/20 text-signal-bad border border-signal-bad/30"
                            : rpt.status === "CONTROLLED AUTOMATION"
                            ? "bg-signal-warn/20 text-signal-warn border border-signal-warn/30"
                            : "bg-signal-good/20 text-signal-good border border-signal-good/30"
                        }`}
                      >
                        {rpt.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-signal-bad uppercase font-bold">Why Blocked</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.whyBlocked}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Owner Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.ownerGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Decision-Right Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.decisionRightGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Data Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.dataGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Workflow Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.workflowGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Regulatory / Risk Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.regulatoryRiskGap}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/50 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-signal-good uppercase font-bold">Required Remediation:</span>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        {rpt.requiredRemediation.map((rem, i) => (
                          <li key={i}>{rem}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold">Reassessment Condition:</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.reassessmentCondition}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
