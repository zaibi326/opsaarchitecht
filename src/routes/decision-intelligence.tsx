import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  DEFAULT_DECISION_OBJECTS,
  DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT,
  DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS,
  DEFAULT_IMPACT_GRAPH,
} from "@/lib/decision-intelligence/engine";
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
  const [activeTab, setActiveTab] = useState<"decision-objects" | "signal-authority" | "accountability-authority" | "impact-graph">("decision-objects");
  const [selectedDecisionId, setSelectedDecisionId] = useState<string>("dec-1");
  const [selectedNodeId, setSelectedNodeId] = useState<string>("node-decision");

  const selectedDecision =
    DEFAULT_DECISION_OBJECTS.find((d) => d.id === selectedDecisionId) ||
    DEFAULT_DECISION_OBJECTS[0];

  const selectedNode =
    DEFAULT_IMPACT_GRAPH.nodes.find((n) => n.id === selectedNodeId) ||
    DEFAULT_IMPACT_GRAPH.nodes[1];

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
              {DEFAULT_DECISION_OBJECTS.length} Governed Decisions
            </div>
            <p className="text-[11px] text-muted-foreground">
              Live operational issues converted into structured decision objects.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Signal-Authority Mismatches</span>
              <ShieldAlert className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              {DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT.filter((s) => !s.hasDirectAuthority).length} Disconnects
            </div>
            <p className="text-[11px] text-muted-foreground">
              Frontline detects problem but decision authority resides elsewhere.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Accountability-Authority Gaps</span>
              <AlertTriangle className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              {DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS.length} High-Risk Roles
            </div>
            <p className="text-[11px] text-muted-foreground">
              High accountability paired with insufficient decision rights.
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
            onClick={() => setActiveTab("impact-graph")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "impact-graph"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            4. Cross-Functional Impact Chain Graph
          </button>
        </div>

        {/* TAB 1: Structured Decision Objects */}
        {activeTab === "decision-objects" && (
          <div className="space-y-6">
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

                <div className="flex items-center gap-2">
                  {DEFAULT_DECISION_OBJECTS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setSelectedDecisionId(d.id)}
                      className={`px-3.5 py-2 rounded border text-xs font-semibold cursor-pointer transition-all ${
                        selectedDecisionId === d.id
                          ? "bg-accent text-accent-foreground border-accent shadow-sm"
                          : "bg-background/60 text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                      }`}
                    >
                      {d.id.toUpperCase()}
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
                        Time Sensitivity: <strong className="text-foreground">{selectedDecision.timeSensitivity}</strong>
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
                      £{selectedDecision.downstreamImpact.financial.toLocaleString()}
                    </span>
                  </div>
                </div>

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

                {/* Downstream Impact & Closed-Loop Feedback */}
                {selectedDecision.closedLoopFeedback && (
                  <div className="p-4 rounded-lg bg-signal-good/10 border border-signal-good/30 space-y-2">
                    <div className="flex items-center gap-2 text-signal-good font-bold text-xs">
                      <CheckCircle2 className="size-4" />
                      <span>Closed-Loop Outcome &amp; Organizational Learning</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 text-xs">
                      <div>
                        <strong className="text-muted-foreground text-[10px] uppercase block">Action Taken:</strong>
                        <p className="text-foreground">{selectedDecision.closedLoopFeedback.actionTaken}</p>
                      </div>
                      <div>
                        <strong className="text-muted-foreground text-[10px] uppercase block">Actual Outcome:</strong>
                        <p className="text-foreground">{selectedDecision.closedLoopFeedback.actualOutcome}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Signal-to-Authority Alignment */}
        {activeTab === "signal-authority" && (
          <div className="space-y-6">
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
                {DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT.map((item) => (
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
                          Escalation Path: <span className="font-mono text-foreground">{item.escalationPath}</span>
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
                        <p className="text-muted-foreground leading-relaxed text-[11px]">{item.impactOfDelay}</p>
                        <span className="text-[10px] font-mono text-signal-bad font-semibold block pt-1">
                          Cost of Delay: £{item.costOfDelayPerDay}/day
                        </span>
                      </div>

                      <div className="p-3 rounded bg-accent/10 border border-accent/30 space-y-1">
                        <span className="label-eyebrow text-accent">Recommended Governance Fix</span>
                        <p className="text-foreground font-medium leading-relaxed text-[11px]">{item.governanceFix}</p>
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

              <div className="grid gap-4 md:grid-cols-3">
                {DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS.map((gap) => (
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

        {/* TAB 4: Cross-Functional Impact Chain Graph */}
        {activeTab === "impact-graph" && (
          <div className="space-y-6">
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
                {DEFAULT_IMPACT_GRAPH.nodes.map((node, i) => {
                  const isSelected = node.id === selectedNodeId;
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
                          Step {i + 1} · {node.type}
                        </span>
                        <div className="font-bold text-foreground text-xs leading-snug">{node.label}</div>
                        <span className="text-[10px] text-accent font-mono block pt-1">{node.impactMetrics}</span>
                      </button>
                      {i < DEFAULT_IMPACT_GRAPH.nodes.length - 1 && (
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
      </div>
    </AppShell>
  );
}
