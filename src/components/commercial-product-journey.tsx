import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Compass,
  Zap,
} from "lucide-react";

interface CommercialProductJourneyProps {
  dbState: any;
  computedMetrics: any;
}

interface JourneyStep {
  step: number;
  title: string;
  category: "Reality" | "Governance" | "Execution" | "Learning";
  question: string;
  route: string;
  isReady: boolean;
  statusText: string;
  rationale: string;
}

export function CommercialProductJourney({ dbState, computedMetrics }: CommercialProductJourneyProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const diagnostics = dbState?.diagnostics || [];
  const ownership = dbState?.ownership || [];
  const bottlenecks = dbState?.custom_bottlenecks || [];
  const nodes = dbState?.workflow_nodes || [];
  const findings = dbState?.operational_findings || [];
  const interventions = dbState?.operational_interventions || [];

  const completedDiagnostics = diagnostics.filter((d: any) => d.status === "complete").length;
  const isDiagReady = diagnostics.length > 0 && completedDiagnostics >= 4;

  const isWorkflowReady = nodes.length >= 3;
  const isOwnershipReady = computedMetrics.ownershipScore >= 70;
  const isBottleneckIdentified = bottlenecks.length > 0;
  const isCostQuantified = !computedMetrics.frictionSummary?.isExample;
  const isSignalsActive = Boolean(computedMetrics.operatingModelHealth?.signalHealth >= 50);
  const isDecisionReady = computedMetrics.decisionScore >= 60;
  const isGatePassed = computedMetrics.isAiReady;
  const isFindingsManaged = findings.length > 0;
  const isInterventionPlanned = interventions.length > 0 || findings.some((f: any) => f.status === "ACTION_IN_PROGRESS");
  const isPilotBound = isGatePassed && isDecisionReady;
  const isOutcomeValidated = findings.some((f: any) => f.status === "VALIDATED" || f.status === "LEARNED");
  const isLearningCodified = findings.some((f: any) => f.status === "LEARNED" && Boolean(f.learningGenerated));

  const steps: JourneyStep[] = [
    {
      step: 1,
      title: "Operational Reality Capture",
      category: "Reality",
      question: "Are real floor handoffs and departmental roles documented?",
      route: "/diagnostics",
      isReady: isDiagReady,
      statusText: `${completedDiagnostics}/${diagnostics.length || 8} Diagnostics Complete`,
      rationale: "Unstructured operations hide undocumented workarounds and informal shadow channels.",
    },
    {
      step: 2,
      title: "Process & Workflow Mapping",
      category: "Reality",
      question: "Is the end-to-end execution path mapped without circular loops?",
      route: "/workflow",
      isReady: isWorkflowReady,
      statusText: `${nodes.length} Steps Mapped`,
      rationale: "Workflows must be visualized before deciding which checkpoints can be automated.",
    },
    {
      step: 3,
      title: "RACI Ownership Allocation",
      category: "Governance",
      question: "Does every step have a single named process and decision owner?",
      route: "/ownership",
      isReady: isOwnershipReady,
      statusText: `RACI Integrity: ${computedMetrics.ownershipScore}%`,
      rationale: "When everyone is accountable, nobody is accountable when exceptions occur.",
    },
    {
      step: 4,
      title: "Bottleneck Detection",
      category: "Reality",
      question: "Where are approval delays and manual re-keying creating friction?",
      route: "/bottlenecks",
      isReady: isBottleneckIdentified,
      statusText: `${bottlenecks.length} Bottlenecks Identified`,
      rationale: "Eliminates premature optimization by targeting only empirically verified delays.",
    },
    {
      step: 5,
      title: "Friction & Inaction Cost Quantification",
      category: "Reality",
      question: "What is the dollar cost of doing nothing for 12 months?",
      route: "/outcomes",
      isReady: isCostQuantified,
      statusText: computedMetrics.frictionSummary?.isExample
        ? "Your costs not entered yet"
        : `$${Math.round(computedMetrics.operatingModelHealth.costOfFriction / 1000)}k/yr entered`,
      rationale: "Converts vague operational frustration into concrete board-level financial exposure.",
    },
    {
      step: 6,
      title: "Signal Intelligence",
      category: "Reality",
      question: "Can operational deviations be detected before customer impact?",
      route: "/signals",
      isReady: isSignalsActive,
      statusText: `Signal Health: ${computedMetrics.operatingModelHealth?.signalHealth || 65}%`,
      rationale: "Real-time telemetry prevents reliance on delayed lagging indicators.",
    },
    {
      step: 7,
      title: "Decision Rights & Escalation Boundaries",
      category: "Governance",
      question: "Who can authorize exceptions and at what dollar threshold?",
      route: "/governance",
      isReady: isDecisionReady,
      statusText: `Decision Flow: ${computedMetrics.decisionScore}/100`,
      rationale: "Empowers frontline leads with upper bounds while protecting executive oversight.",
    },
    {
      step: 8,
      title: "Readiness Gate Assessment",
      category: "Governance",
      question: "Is this process genuinely ready for AI or automation (Gate >= 75)?",
      route: "/readiness",
      isReady: isGatePassed,
      statusText: `Readiness Score: ${computedMetrics.readinessScore}/100 (${isGatePassed ? "GATE OPEN" : "GATE BLOCKED"})`,
      rationale: "Automating an unstable or unowned process accelerates failure and liability.",
    },
    {
      step: 9,
      title: "Persistent Finding Follow-Through",
      category: "Execution",
      question: "Are findings assigned to owners in a persistent attention queue?",
      route: "/dashboard",
      isReady: isFindingsManaged,
      statusText: `${findings.length} Findings in Active Queue`,
      rationale: "Transforms one-off diagnostics into continuous operational follow-through.",
    },
    {
      step: 10,
      title: "60–90 Day Milestone Tracking",
      category: "Execution",
      question: "Are progress checkpoints committed at Day 0, 30, 60, and 90?",
      route: "/outcomes",
      isReady: isInterventionPlanned,
      statusText: `${findings.filter((f: any) => f.milestones?.length > 0).length} Finding Journeys Active`,
      rationale: "Ensures operational change sustains beyond initial executive fanfare.",
    },
    {
      step: 11,
      title: "Bounded Pilot Deployment",
      category: "Execution",
      question: "Is automation confined within strict human approval boundaries?",
      route: "/automations",
      isReady: isPilotBound,
      statusText: isPilotBound ? "Authorized for Pilot" : "Remediation Required",
      rationale: "Guarantees human-in-the-loop sign-off on high-consequence thresholds.",
    },
    {
      step: 12,
      title: "Closed-Loop Outcome Validation",
      category: "Learning",
      question: "Did the intervention deliver the expected cycle time and cost reduction?",
      route: "/learning-loop",
      isReady: isOutcomeValidated,
      statusText: isOutcomeValidated ? "Outcomes Validated" : "Awaiting Floor Data",
      rationale: "Measures actual variance vs target assumptions to prevent self-deception.",
    },
    {
      step: 13,
      title: "Institutional Learning & Policy Codification",
      category: "Learning",
      question: "Has the learning been permanently codified into SOP rules or code?",
      route: "/learning-loop",
      isReady: isLearningCodified,
      statusText: isLearningCodified ? "Rules Codified in SOP" : "Institutional Memory Pending",
      rationale: "Insulates the enterprise from employee turnover by hardening operational wisdom.",
    },
  ];

  const readyCount = steps.filter((s) => s.isReady).length;
  const readinessPercent = Math.round((readyCount / steps.length) * 100);

  return (
    <div className="panel p-6 bg-card border border-border/80">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border/80 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs uppercase tracking-wider text-primary font-bold">
              Commercial Product Journey
            </span>
            <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
              13-Step Operating Architecture
            </span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Is This Process Genuinely Ready for AI or Automation?
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            OpsArchitect prevents catastrophic automation failures by validating operating reality before software, models, or workflows are deployed.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right font-mono">
            <div className="text-2xl font-black text-foreground">
              {readyCount}<span className="text-sm text-muted-foreground">/13</span>
            </div>
            <div className="text-[10px] text-muted-foreground uppercase font-semibold">
              Steps Qualified ({readinessPercent}%)
            </div>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-3 py-1.5 rounded-md border border-border bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 flex items-center gap-1 transition-colors"
          >
            {isExpanded ? (
              <>
                Collapse <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Inspect 13 Steps <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Bar Strip */}
      <div className="mt-4">
        <div className="h-2 w-full rounded-full bg-secondary overflow-hidden flex">
          {steps.map((s, idx) => (
            <div
              key={idx}
              className={`h-full flex-1 border-r border-background ${
                s.isReady ? "bg-primary" : "bg-muted/40"
              }`}
              title={`Step ${s.step}: ${s.title} (${s.isReady ? "READY" : "NEEDS ACTION"})`}
            />
          ))}
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground mt-1.5">
          <span>Step 1: Operational Reality</span>
          <span>Step 8: Gate Assessment</span>
          <span>Step 13: Permanent Learning</span>
        </div>
      </div>

      {/* Step details grid when expanded */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-6 pt-4 border-t border-border/80">
          {steps.map((s) => (
            <div
              key={s.step}
              className={`p-3.5 rounded-lg border text-xs flex flex-col justify-between transition-colors ${
                s.isReady
                  ? "border-emerald-500/30 bg-emerald-950/10"
                  : "border-border/80 bg-secondary/20"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono font-bold text-muted-foreground text-[10px] uppercase">
                    Step {s.step} &bull; {s.category}
                  </span>
                  <span
                    className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      s.isReady
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-amber-500/20 text-amber-400"
                    }`}
                  >
                    {s.isReady ? "PASS" : "ACTION REQUIRED"}
                  </span>
                </div>
                <h4 className="font-bold text-foreground text-sm mb-1">{s.title}</h4>
                <p className="text-muted-foreground text-[11px] mb-2">{s.question}</p>
                <div className="text-[10px] font-mono text-primary font-semibold mb-2">{s.statusText}</div>
                <p className="text-[10px] text-muted-foreground/90 italic">{s.rationale}</p>
              </div>

              <div className="pt-3 mt-2 border-t border-border/50 flex justify-end">
                <Link
                  to={s.route as any}
                  className="font-mono text-[11px] text-primary hover:underline flex items-center gap-1 font-semibold"
                >
                  Manage Step &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
