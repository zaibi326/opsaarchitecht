import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { SampleNotice } from "@/components/sample-notice";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/api";
import { DecisionEditor } from "@/components/decision-editor";
import { RecordActions } from "@/components/record-editor";
import { useTeamRecords } from "@/hooks/use-team-records";
import {
  ownAlignment,
  toDecisionObject,
  toImpactNodes,
  toSignal,
  toStrategyBridges,
  type OwnDecision,
  type OwnLedgerEntry,
  type OwnSignal,
} from "@/lib/own-records";
import { TeamLedger } from "@/components/team-ledger";
import {
  DEFAULT_DECISION_OBJECTS,
  DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT,
  DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS,
  DEFAULT_IMPACT_GRAPH,
  DEFAULT_STRATEGY_BRIDGES,
  getAccountabilityAuthorityAlignmentScore,
} from "@/lib/decision-intelligence/engine";
import {
  findOwnDependencies,
  findResilienceSignalsForRole,
  findResilienceSignalsForProcess,
  getDependencyTypeLabel,
  DEFAULT_LEARNING_LOOP_ITEMS,
  DEFAULT_OUTCOME_RECORDS,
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
  Target,
  Layers,
  ChevronRight,
  HelpCircle,
  TrendingUp,
  Compass,
  ArrowDown,
  LifeBuoy,
  BookOpen,
  Repeat,
} from "lucide-react";

const TITLE = "Decision Intelligence Engine — OpsArchitect AI";
const DESC =
  "Universal Decision Intelligence: Structured Decision Objects, Signal-to-Authority Alignment, Accountability vs Authority Diagnostics, and Cross-Functional Impact Graphs.";

export const Route = createFileRoute("/decision-intelligence")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: DecisionIntelligencePage,
});

function DecisionIntelligencePage() {
  const [activeTab, setActiveTab] = useState<
    | "decision-objects"
    | "signal-authority"
    | "accountability-authority"
    | "strategy-bridge"
    | "impact-graph"
    | "decision-ledger"
  >(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "signals") return "signal-authority";
      if (p === "alignment") return "accountability-authority";
      if (p === "strategy" || p === "bridge") return "strategy-bridge";
      if (p === "impact") return "impact-graph";
      if (p === "ledger" || p === "provenance") return "decision-ledger";
    }
    return "decision-objects";
  });

  const [selectedDecisionId, setSelectedDecisionId] = useState<string>("dec-1");
  const [selectedNodeId, setSelectedNodeId] = useState<string>("node-decision");
  const { data: dbState } = useQuery({ queryKey: ["dbState"], queryFn: () => getDbState() });
  const { own, save, status, reload } = useTeamRecords<OwnDecision>("decisions");
  const [editing, setEditing] = useState<OwnDecision | null>(null);

  const isExample = own.length === 0;
  const decisions = isExample ? DEFAULT_DECISION_OBJECTS : own.map(toDecisionObject);
  const ownSignals: OwnSignal[] = dbState?.signals ?? [];
  const exampleSignals = ownSignals.length === 0;
  const signalList = exampleSignals ? DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT : ownSignals.map(toSignal);
  const alignmentScore = isExample
    ? { ...getAccountabilityAuthorityAlignmentScore(), gaps: DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS }
    : ownAlignment(own, ownSignals.map(toSignal));
  const ledger = useTeamRecords<OwnLedgerEntry>("ledger");
  const bridges = isExample ? DEFAULT_STRATEGY_BRIDGES : toStrategyBridges(own, ledger.own);
  const unit = isExample ? "roles" : "decisions";

  const selectedDecision =
    decisions.find((d) => d.id === selectedDecisionId) || decisions[0];

  const ownSelected = own.find((d) => d.id === selectedDecision.id);
  const impactNodes = ownSelected ? toImpactNodes(ownSelected) : DEFAULT_IMPACT_GRAPH.nodes;
  const selectedNode = impactNodes.find((n) => n.id === selectedNodeId) || impactNodes[1];

  return (
    <AppShell>
      <PageHeader
        module="Central Intelligence Layer"
        title="Decision Intelligence & Authority Alignment"
        intro="Transforming operational friction into structured, actionable decision objects. Connects strategy, leading signals, decision rights, authority, downstream risk, and measurable outcomes."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Target className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Engine:</span>
            <span className="font-semibold text-foreground">Decision Intelligence Core</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active Decision Objects</span>
              <Target className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {decisions.length} {isExample ? "Example " : ""}Decisions
            </div>
            <p className="text-[11px] text-muted-foreground">
              Operational issues framed as structured decisions.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Signal-Authority Mismatches</span>
              <ShieldAlert className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              {signalList.filter((s) => !s.hasDirectAuthority).length} {exampleSignals ? "Example " : ""}Disconnects
            </div>
            <p className="text-[11px] text-muted-foreground">
              Frontline detects problem but decision authority resides elsewhere.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Accountability–Authority Alignment</span>
              <AlertTriangle className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              {alignmentScore.score}/100
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isExample ? "Example. " : ""}{alignmentScore.mismatchedRolesCount} of {alignmentScore.totalAuditedRoles} {unit} lack authority.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Human Oversight Gate</span>
              <Users className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">Human in the Loop</div>
            <p className="text-[11px] text-muted-foreground">
              AI surfaces &amp; connects signals; humans decide, authorize &amp; act.
            </p>
          </div>
        </section>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setActiveTab("decision-objects")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "decision-objects"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            1. Structured Decision Objects
          </button>
          <button
            onClick={() => setActiveTab("signal-authority")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "signal-authority"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            2. Signal-to-Authority Alignment
          </button>
          <button
            onClick={() => setActiveTab("accountability-authority")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "accountability-authority"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            3. Accountability vs Authority Diagnostic
          </button>
          <button
            onClick={() => setActiveTab("strategy-bridge")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "strategy-bridge"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            4. Strategy → Frontline Translation
          </button>
          <button
            onClick={() => setActiveTab("impact-graph")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "impact-graph"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            5. Cross-Functional Impact Chain Graph
          </button>
          <button
            onClick={() => setActiveTab("decision-ledger")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "decision-ledger"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            6. Decision Ledger
          </button>
        </div>

        {/* TAB 1: Structured Decision Objects */}
        {activeTab === "decision-objects" && (
          <div className="space-y-6">
            {isExample && (
              <SampleNotice>
                These decisions show how the page works. Add your first one and your own list replaces them here and on
                Decision Governance.
              </SampleNotice>
            )}
            <DecisionEditor
              records={own}
              editing={editing}
              onDone={() => setEditing(null)}
              onSave={save}
              onSaved={(d) => setSelectedDecisionId(d.id)}
              status={status}
              onReload={reload}
            />
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    Enterprise Decision Objects Queue
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Every operational issue is framed with strategic objective, required information, options, and downstream risk.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {decisions.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setSelectedDecisionId(d.id)}
                      className={`px-3.5 py-2 rounded border text-xs font-semibold cursor-pointer transition-all ${
                        selectedDecision.id === d.id
                          ? "bg-accent text-accent-foreground border-accent shadow-sm"
                          : "bg-background/60 text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                      }`}
                    >
                      {isExample ? d.id.toUpperCase() : d.decisionPoint}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Decision Object Deep Dive */}
              <div className="rounded-xl border border-border bg-background/50 p-6 space-y-6 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                        selectedDecision.signalSeverity === "CRITICAL"
                          ? "bg-signal-bad/20 text-signal-bad"
                          : "bg-signal-warn/20 text-signal-warn"
                      }`}>
                        {selectedDecision.signalSeverity} Severity
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        Due: <strong className="text-foreground">{isExample ? selectedDecision.timeSensitivity.replace(/_/g, " ") : selectedDecision.actionDeadline}</strong>
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-foreground mt-1">
                      {selectedDecision.decisionPoint}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Signal: <strong className="text-foreground">{selectedDecision.operationalSignal}</strong>
                    </p>
                  </div>

                  <div className="text-right font-mono">
                    <span className="text-[10px] text-muted-foreground uppercase block">Downstream Financial Risk</span>
                    <span className="text-2xl font-bold text-signal-bad">
                      ${selectedDecision.downstreamImpact.financial.toLocaleString()}
                    </span>
                  </div>
                </div>

                {!isExample && (
                  <RecordActions
                    name={selectedDecision.decisionPoint}
                    onEdit={() => setEditing(own.find((d) => d.id === selectedDecision.id) ?? null)}
                    onRemove={() => save(own.filter((d) => d.id !== selectedDecision.id))}
                  />
                )}

                {/* Core Decision Grid */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  <div className="p-4 rounded-lg bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-accent">Strategic Objective</span>
                    <p className="text-foreground font-medium">{selectedDecision.strategicObjective}</p>
                    <div className="pt-2 border-t border-border text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Decision Owner:</span>
                        <span className="font-mono text-foreground font-semibold">{selectedDecision.decisionOwner}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Decision Authority:</span>
                        <span className="font-mono text-accent font-semibold">{selectedDecision.decisionAuthority}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-foreground">Required Information</span>
                    <ul className="space-y-1 text-muted-foreground list-disc list-inside text-[11px]">
                      {selectedDecision.requiredInformation.map((info, i) => (
                        <li key={i}>{info}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-card border border-accent/30 space-y-2">
                    <span className="label-eyebrow text-accent">Recommended Action</span>
                    <p className="text-foreground font-medium">{selectedDecision.recommendedAction}</p>
                    <div className="pt-2 border-t border-border text-[11px] text-muted-foreground">
                      <strong>Deadline:</strong> {selectedDecision.actionDeadline}
                    </div>
                  </div>
                </div>

                {/* Available Decision Options Comparison */}
                {selectedDecision.availableOptions.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="label-eyebrow text-muted-foreground block">Available Decision Options</span>
                  <div className="grid gap-4 md:grid-cols-2">
                    {selectedDecision.availableOptions.map((opt) => (
                      <div
                        key={opt.id}
                        className={`p-4 rounded-lg border space-y-2 ${
                          opt.isRecommended
                            ? "bg-accent/10 border-accent/40"
                            : "bg-card border-border"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-foreground text-sm">{opt.label}</span>
                          {opt.isRecommended && (
                            <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-accent text-accent-foreground font-bold uppercase">
                              Recommended
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground text-xs">{opt.description}</p>
                        <div className="pt-2 border-t border-border/70 flex justify-between text-[11px]">
                          <span className="text-muted-foreground">Expected Outcome:</span>
                          <span className="font-medium text-signal-good">{opt.expectedOutcome}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {/* Cross-Architecture Dependency Lens for this Decision */}
                {(() => {
                  const signals = !isExample
                    ? findOwnDependencies(selectedDecision.decisionPoint, selectedDecision.decisionOwner, dbState?.dependencies)
                    : [
                    ...findResilienceSignalsForRole(selectedDecision.decisionAuthority),
                    ...findResilienceSignalsForRole(selectedDecision.decisionOwner),
                    ...findResilienceSignalsForProcess(selectedDecision.decisionPoint),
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
                          <span>Inspect in Resilience Module</span>
                          <ArrowRight className="size-3" />
                        </Link>
                      </div>
                      <p className="text-muted-foreground leading-relaxed text-[11px]">
                        Decision relies on key individual: <strong className="text-foreground">{sig.keyRoleInvolved}</strong> ({sig.capabilityStatus === "RESCUED_BY_INDIVIDUAL" ? "Heroic rescue" : "Governed SOP"}).
                        {sig.underlyingProcessDefect || sig.riskIfPersonUnavailable}
                      </p>
                    </div>
                  );
                })()}

                {/* Explicit Decision → Action → Actual Outcome → Variance → Learning → Change Lineage */}
                {(() => {
                  const learningMatch = DEFAULT_LEARNING_LOOP_ITEMS.find((l) => l.decisionId === selectedDecision.id);
                  const outcomeMatch = DEFAULT_OUTCOME_RECORDS.find((o) => o.decisionId === selectedDecision.id);
                  const fb = selectedDecision.closedLoopFeedback;
                  if (!fb && !learningMatch && !outcomeMatch) return null;

                  const action = fb?.actionTaken || learningMatch?.actionTaken || outcomeMatch?.actionTaken || "Action executed";
                  const actual = fb?.actualOutcome || learningMatch?.actualOutcome || outcomeMatch?.actualOutcome || "Outcome observed";
                  const expected = outcomeMatch?.expectedOutcome || selectedDecision.availableOptions.find((o) => o.isRecommended)?.expectedOutcome || "Target operational outcome";
                  const variance = outcomeMatch?.variancePercent ?? learningMatch?.variancePercent ?? (fb?.signalImproved ? 8.5 : -12.0);
                  const learning = fb?.learningGenerated || learningMatch?.organisationalLearning || "Codified operational experience";
                  const recommendedChange = learningMatch?.ruleChangeRecommended || "Update system operating rules and remove manual checkpoints";

                  return (
                    <div className="p-5 rounded-xl border border-signal-good/30 bg-signal-good/5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-signal-good/20 pb-3">
                        <div className="flex items-center gap-2 text-signal-good font-bold text-xs">
                          <Repeat className="size-4 text-signal-good" />
                          <span>Decision-to-Learning Lineage: Decision → Action → Outcome → Variance → Learning → Change</span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase bg-signal-good/20 text-signal-good">
                          {variance >= 0 ? `+${variance}% vs Target` : `${variance}% Variance`}
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                        <div className="p-3 rounded-lg bg-card/60 border border-border space-y-1">
                          <strong className="text-[10px] text-muted-foreground uppercase block">1. Decision & Authority:</strong>
                          <p className="font-semibold text-foreground">{selectedDecision.decisionPoint}</p>
                          <span className="text-[10px] font-mono text-accent">Authority: {selectedDecision.decisionAuthority}</span>
                        </div>

                        <div className="p-3 rounded-lg bg-card/60 border border-border space-y-1">
                          <strong className="text-[10px] text-muted-foreground uppercase block">2. Action Taken:</strong>
                          <p className="text-foreground leading-snug">{action}</p>
                        </div>

                        <div className="p-3 rounded-lg bg-card/60 border border-border space-y-1">
                          <strong className="text-[10px] text-muted-foreground uppercase block">3. Expected vs Actual:</strong>
                          <p className="text-[11px] text-muted-foreground"><strong className="text-foreground">Expected:</strong> {expected}</p>
                          <p className="text-[11px] font-medium text-signal-good"><strong className="text-foreground">Actual:</strong> {actual}</p>
                        </div>

                        <div className="p-3 rounded-lg bg-card/60 border border-accent/30 space-y-1">
                          <strong className="text-[10px] text-accent uppercase block">4. Learning & Recommended Change:</strong>
                          <p className="text-foreground font-medium leading-tight">{learning}</p>
                          <p className="text-[10px] text-accent mt-1 leading-tight"><strong className="text-muted-foreground">Rule Change:</strong> {recommendedChange}</p>
                        </div>
                      </div>

                      <div className="pt-2 flex justify-between items-center border-t border-signal-good/20 text-[11px]">
                        <span className="text-muted-foreground">
                          Institutional Memory: Verified closed-loop empirical feedback
                        </span>
                        <Link
                          to="/learning-loop"
                          className="font-semibold text-accent hover:underline flex items-center gap-1 font-mono text-xs"
                        >
                          <span>Open Institutional Learning Loop</span>
                          <ArrowRight className="size-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Signal-to-Authority Alignment */}
        {activeTab === "signal-authority" && (
          <div className="space-y-6">
            {exampleSignals && (
              <SampleNotice>
                Add your own signals on the{" "}
                <Link to="/signals" className="text-accent underline">
                  Signal Intelligence
                </Link>{" "}
                page and they replace these.
              </SampleNotice>
            )}
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="border-b border-border pb-4">
                <div className="inline-flex items-center gap-2 text-signal-bad font-mono text-xs font-semibold uppercase">
                  <ShieldAlert className="size-4" />
                  <span>Major Governance Diagnostic: Signal-to-Authority Alignment</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mt-1">
                  Detecting &quot;Signal without Authority&quot; Bottlenecks
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Occurs when frontline employees who observe the operational problem lack the authority to make the decision, creating latency loops.
                </p>
              </div>

              <div className="space-y-4">
                {signalList.map((item) => (
                  <div key={item.id} className="p-5 rounded-xl border border-border bg-background/60 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground text-sm">{item.signalName}</span>
                          {!item.hasDirectAuthority && (
                            <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-signal-bad/20 text-signal-bad uppercase">
                              Signal Without Authority
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground text-xs mt-1">
                          Escalation Path: <span className="font-mono text-foreground">{item.escalationPath || "Not filled in yet."}</span>
                        </p>
                      </div>

                      <div className="text-right font-mono">
                        <span className="text-[10px] text-muted-foreground uppercase block">Latency Gap</span>
                        <span className="text-base font-bold text-signal-bad">
                          +{item.latencyGapHours}h ({item.actualResponseTimeHours}h vs {item.expectedResponseTimeHours}h SLA)
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-muted-foreground">Who Sees the Signal?</span>
                        <div className="font-semibold text-foreground">{item.signalOwnerRole}</div>
                        <span className="label-eyebrow text-muted-foreground block pt-2">Who Has Authority?</span>
                        <div className="font-mono text-accent font-semibold">{item.decisionOwnerRole}</div>
                      </div>

                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-signal-bad">Impact of Delay</span>
                        <p className="text-muted-foreground leading-relaxed text-[11px]">{item.impactOfDelay || "Not filled in yet."}</p>
                        <span className="text-[10px] font-mono text-signal-bad font-semibold block pt-1">
                          Cost of Delay: ${item.costOfDelayPerDay}/day
                        </span>
                      </div>

                      <div className="p-3 rounded bg-accent/10 border border-accent/30 space-y-1">
                        <span className="label-eyebrow text-accent">Recommended Governance Fix</span>
                        <p className="text-foreground font-medium leading-relaxed text-[11px]">{item.governanceFix || "Not filled in yet."}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Accountability vs Authority Diagnostic */}
        {activeTab === "accountability-authority" && (
          <div className="space-y-6">
            {isExample && <SampleNotice>Add your own decisions in tab 1 and this is worked out from them.</SampleNotice>}
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="border-b border-border pb-4">
                <div className="inline-flex items-center gap-2 text-signal-warn font-mono text-xs font-semibold uppercase">
                  <AlertTriangle className="size-4" />
                  <span>Governance Risk: Accountability vs. Authority Misalignment</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mt-1">
                  High Accountability + Low Authority Risk Radar
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Accountability without decision authority creates the appearance of responsibility without the ability to influence the outcome.
                </p>
              </div>

              {/* Accountability-Authority Alignment Scorecard */}
              <div className="p-5 rounded-xl border border-signal-bad/40 bg-signal-bad/5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-signal-bad/20 pb-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-signal-bad font-semibold">
                      Enterprise Diagnostic Metric
                    </span>
                    <h4 className="text-base font-bold text-foreground mt-0.5">
                      Accountability–Authority Alignment Score: {alignmentScore.score}/100
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Distinction: A person can be accountable without having the authority required to influence the outcome.
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-muted-foreground uppercase block">Diagnostic Rating</span>
                    <span className="px-2.5 py-1 rounded text-xs font-bold bg-signal-bad/20 text-signal-bad border border-signal-bad/30 uppercase">
                      {alignmentScore.rating}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4 text-xs">
                  <div className="p-3 rounded bg-card/70 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase block">Checked</span>
                    <span className="font-mono text-base font-bold text-foreground">{alignmentScore.totalAuditedRoles} {unit}</span>
                    <span className="text-[10px] text-muted-foreground block">{isExample ? "Frontline and supervisory" : "Entered by your team"}</span>
                  </div>
                  <div className="p-3 rounded bg-card/70 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase block">Authority Mismatches</span>
                    <span className="font-mono text-base font-bold text-signal-bad">{alignmentScore.mismatchedRolesCount} {unit}</span>
                    <span className="text-[10px] text-muted-foreground block">Responsible without Authority</span>
                  </div>
                  <div className="p-3 rounded bg-card/70 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase block">Escalation Dead-Time</span>
                    <span className="font-mono text-base font-bold text-signal-warn">+{alignmentScore.avgEscalationLatencyHours}h Latency</span>
                    <span className="text-[10px] text-muted-foreground block">Signal to Decision Gap</span>
                  </div>
                  <div className="p-3 rounded bg-card/70 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase block">Daily Friction Drag</span>
                    <span className="font-mono text-base font-bold text-signal-bad">${alignmentScore.totalCostOfDelayPerDay.toLocaleString()}/day</span>
                    <span className="text-[10px] text-muted-foreground block">Cost of Inaction &amp; Delay</span>
                  </div>
                </div>

                <div className="pt-2">
                  <span className="label-eyebrow text-muted-foreground">
                    {alignmentScore.keyGaps.length > 0 ? "Gaps found:" : "No gaps found: every owner can approve their own decisions."}
                  </span>
                  <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                    {alignmentScore.keyGaps.map((gap, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-signal-bad font-mono font-bold">•</span>
                        <span>{gap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {alignmentScore.gaps.map((gap) => (
                  <div key={gap.id} className="p-5 rounded-xl border border-border bg-background/60 space-y-4 text-xs flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="font-bold text-foreground text-sm">{gap.role}</span>
                        <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-signal-bad/20 text-signal-bad uppercase">
                          {gap.riskSeverity} Risk
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">Accountability Area:</span>
                          <span className="font-medium text-foreground">{gap.accountabilityArea}</span>
                        </div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">Decision Authority:</span>
                          <span className="font-mono text-signal-bad font-bold">{gap.decisionAuthorityLevel}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <strong className="text-signal-warn text-[10px] uppercase block">Operational Friction:</strong>
                        <p className="text-muted-foreground text-[11px] leading-relaxed">{gap.consequence}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border space-y-1">
                      <span className="label-eyebrow text-accent">Recommended Governance Mandate</span>
                      <p className="text-foreground font-medium text-[11px]">{gap.recommendedGovernanceChange}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Strategy → Frontline Translation Layer */}
        {activeTab === "strategy-bridge" && (
          <div className="space-y-6">
            {isExample && (
              <SampleNotice>Add your own decisions in tab 1, with a business goal, and they replace these.</SampleNotice>
            )}
            {!isExample && bridges.length === 0 && (
              <p className="panel p-5 bg-card text-xs text-muted-foreground">
                None of your decisions has a business goal yet. Edit one in tab 1 and fill in “Which business goal does it
                serve?”
              </p>
            )}
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="border-b border-border pb-4">
                <div className="inline-flex items-center gap-2 text-accent font-mono text-xs font-semibold uppercase">
                  <Compass className="size-4" />
                  <span>Translation Architecture: Boardroom to Frontline</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mt-1">
                  Strategy → Frontline Operational Decision Bridge
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Strategy must not remain an executive statement. The platform converts strategic priorities into leading signals, decision rights, authority, and frontline actions—answering: <strong className="text-foreground">&quot;What does this strategic priority mean for the person making the decision today?&quot;</strong>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-mono text-muted-foreground bg-secondary/50 p-2.5 rounded border border-border/50">
                  <span className="text-accent font-semibold">STRATEGY</span>
                  <ArrowRight className="size-3" />
                  <span>LEADING SIGNAL</span>
                  <ArrowRight className="size-3" />
                  <span>DECISION</span>
                  <ArrowRight className="size-3" />
                  <span>OWNER</span>
                  <ArrowRight className="size-3" />
                  <span>AUTHORITY</span>
                  <ArrowRight className="size-3" />
                  <span>ACTION</span>
                  <ArrowRight className="size-3" />
                  <span>OUTCOME</span>
                  <ArrowRight className="size-3" />
                  <span className="text-emerald-400 font-semibold">LEARNING</span>
                </div>
              </div>

              <div className="space-y-6">
                {bridges.map((bridge) => (
                  <div key={bridge.id} className="p-6 rounded-xl border border-border bg-background/60 space-y-5">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-border pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-accent/20 text-accent uppercase">
                            Strategic Priority
                          </span>
                          <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            Leading Signal First
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-foreground mt-1.5">{bridge.strategicPriority}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">{bridge.strategicContext}</p>
                      </div>
                    </div>

                    {/* Operational Core Answer Banner */}
                    <div className="p-4 rounded-lg bg-card border-l-4 border-l-accent border border-border space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-accent font-semibold">
                        Frontline Operational Translation
                      </div>
                      <p className="text-xs text-foreground font-medium leading-relaxed">
                        {bridge.frontlineQuestionAnswered}
                      </p>
                    </div>

                    {/* Handoff Chain Grid */}
                    <div className="grid gap-3 md:grid-cols-3 text-xs">
                      <div className="p-3.5 rounded bg-card border border-border space-y-1.5">
                        <span className="label-eyebrow text-signal-bad">1. Leading Operational Signal</span>
                        <p className="text-foreground font-semibold text-xs">{bridge.operationalSignal}</p>
                        <span className="text-[10px] text-muted-foreground block pt-1">
                          vs. Lagging KPI: Signal is actionable BEFORE the failure cascades.
                        </span>
                      </div>

                      <div className="p-3.5 rounded bg-card border border-border space-y-1.5">
                        <span className="label-eyebrow text-accent">2. Decision &amp; Owner</span>
                        <div className="font-semibold text-foreground">{bridge.decisionPoint}</div>
                        <div className="pt-1 text-[11px] text-muted-foreground">
                          Decision Owner: <strong className="text-foreground">{bridge.decisionOwnerRole}</strong>
                        </div>
                      </div>

                      <div className="p-3.5 rounded bg-card border border-signal-warn/30 space-y-1.5">
                        <span className="label-eyebrow text-signal-warn">3. Authority Required &amp; Gap</span>
                        <p className="text-foreground text-xs leading-relaxed">{bridge.decisionAuthorityRequired}</p>
                        {bridge.authorityGapIdentified && (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-mono bg-signal-bad/20 text-signal-bad font-semibold uppercase">
                            Authority Gap Flagged
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action, Outcome & Learning Loop */}
                    <div className="grid gap-3 md:grid-cols-3 text-xs">
                      <div className="p-3.5 rounded bg-secondary/40 border border-border space-y-1">
                        <span className="label-eyebrow text-muted-foreground">4. Frontline Action</span>
                        <p className="text-foreground">{bridge.frontlineAction}</p>
                      </div>

                      <div className="p-3.5 rounded bg-signal-good/10 border border-signal-good/30 space-y-1">
                        <span className="label-eyebrow text-signal-good">5. Measurable Outcome</span>
                        <p className="text-foreground font-medium">{bridge.measurableOutcome}</p>
                      </div>

                      <div className="p-3.5 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-accent">6. Closed-Loop Learning</span>
                        <p className="text-muted-foreground text-[11px]">{bridge.learningGenerated}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Cross-Functional Impact Chain Graph */}
        {activeTab === "impact-graph" && (
          <div className="space-y-6">
            {isExample ? (
              <SampleNotice>Add your own decisions in tab 1 and you can follow each one here.</SampleNotice>
            ) : (
              <label className="block max-w-md text-xs text-muted-foreground">
                Which decision do you want to follow?
                <select
                  value={selectedDecision.id}
                  onChange={(e) => setSelectedDecisionId(e.target.value)}
                  className="mt-1 w-full rounded border border-input bg-background px-2 py-1.5 text-xs text-foreground outline-none focus:border-accent"
                >
                  {own.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="border-b border-border pb-4">
                <h3 className="text-lg font-bold text-foreground">
                  Interactive Cross-Functional Impact Chain
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Click any node to trace how an operational signal cascades into decision delay, downstream friction, and financial loss.
                </p>
              </div>

              {/* Visual Chain Nodes */}
              <div className="flex items-center gap-3 overflow-x-auto pb-4 pt-2">
                {impactNodes.map((node, i) => {
                  const isSelected = node.id === selectedNode.id;
                  return (
                    <div key={node.id} className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`p-4 rounded-xl border text-left space-y-1 transition-all cursor-pointer w-48 ${
                          isSelected
                            ? "border-accent bg-accent/15 shadow-md scale-105"
                            : "border-border bg-background/60 hover:bg-secondary/40"
                        }`}
                      >
                        <span className="font-mono text-[9px] text-muted-foreground uppercase block">
                          Step {i + 1} · {node.type.replace(/_/g, " ")}
                        </span>
                        <div className="font-bold text-foreground text-xs leading-snug">{node.label}</div>
                        <span className="text-[10px] text-accent font-mono block pt-1">{node.impactMetrics}</span>
                      </button>
                      {i < impactNodes.length - 1 && (
                        <ArrowRight className="size-4 text-muted-foreground shrink-0 opacity-60" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Selected Node Details */}
              <div className="p-5 rounded-xl border border-accent/30 bg-background/50 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                  <div>
                    <span className="label-eyebrow text-accent">Selected Node Details</span>
                    <h4 className="text-base font-bold text-foreground mt-0.5">{selectedNode.label}</h4>
                    <p className="text-xs text-muted-foreground">{selectedNode.description}</p>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-muted-foreground uppercase block">Owner &amp; Authority</span>
                    <span className="text-sm font-bold text-foreground">{selectedNode.owner} / {selectedNode.authority}</span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="p-3 rounded bg-card border border-border space-y-1">
                    <strong className="text-muted-foreground text-[10px] uppercase block">Impact Metric:</strong>
                    <span className="font-mono text-signal-bad text-sm font-bold">{selectedNode.impactMetrics}</span>
                  </div>
                  <div className="p-3 rounded bg-card border border-accent/30 space-y-1">
                    <strong className="text-accent text-[10px] uppercase block">Action Required:</strong>
                    <span className="font-medium text-foreground text-xs">{selectedNode.actionRequired}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: 26-Field Decision Ledger & Audit Reconstruction */}
        {activeTab === "decision-ledger" && (
          <div className="space-y-6">
            <TeamLedger {...ledger} />
          </div>
        )}
      </div>
    </AppShell>
  );
}
