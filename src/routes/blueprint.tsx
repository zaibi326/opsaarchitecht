import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { blueprintItems, READINESS_THRESHOLD } from "@/lib/ops-data";
import {
  Calendar,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  Activity,
} from "lucide-react";
import { useState } from "react";

const TITLE = "Automation Blueprint — OpsArchitect AI";
const DESC =
  "AI agents, CRM, email, WhatsApp, n8n, approval and reporting automation — unlocked only after readiness clears.";

export const Route = createFileRoute("/blueprint")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Blueprint,
});

const roadmapPhases = [
  {
    phase: "Phase 1",
    title: "Operational Fixes",
    timeline: "Days 1–30",
    impact:
      "Process noise eliminated. Establishes the expedite lane, removes unread reports, and consolidates status review forums.",
    impactRating: "High",
    risk: "Low (Process compliance only)",
    roi: "Returns 28 leader-hours per week; reduces friction for urgent deals.",
    keyActions: [
      "Define standard expedite path",
      "Cancel unread status meetings",
      "Publish decision logs",
    ],
  },
  {
    phase: "Phase 2",
    title: "Workflow Optimization",
    timeline: "Days 31–45",
    impact:
      "Friction loops removed. Collapses pricing approvals to a single step and resolves Salesforce-to-SAP transcription bottlenecks.",
    impactRating: "Very High",
    risk: "Medium (Requires alignment on values grid)",
    roi: "Reduces quote delay from 4.2 days to <1.5 days; £45,000/yr saved.",
    keyActions: [
      "Consolidate pricing approvals",
      "Document exception pathways",
      "Align Sales-Finance revenue logs",
    ],
  },
  {
    phase: "Phase 3",
    title: "Ownership Alignment",
    timeline: "Days 46–60",
    impact:
      "Accountability gaps closed. Resolves unowned entry stages, assigns SAP roles, and establishes authority boundaries.",
    impactRating: "High",
    risk: "Low (Clarifies responsibilities)",
    roi: "Reduces shift errors by 3.4%; saves 14 FTE-hours in monthly reconciliations.",
    keyActions: [
      "Publish delegated authority matrix",
      "Name owners for SAP ingestion",
      "Declare data master rules",
    ],
  },
  {
    phase: "Phase 4",
    title: "System Automation",
    timeline: "Days 61–75",
    impact:
      "Direct digital connections. n8n pipelines copy customer objects; automated PO validation active.",
    impactRating: "Critical",
    risk: "High (Integration code config)",
    roi: "£96,000/yr saved; 61 hours/week returned to Operations team.",
    keyActions: [
      "Deploy n8n CRM-ERP contracts",
      "Configure auto invoice matching",
      "Activate value-band PO routing",
    ],
  },
  {
    phase: "Phase 5",
    title: "AI Agent Orchestration",
    timeline: "Days 76–90",
    impact:
      "Cognitive workflows active. AI drafts custom pricing quotes and triggers dispatch notices.",
    impactRating: "Exponential",
    risk: "Medium (Requires strict compliance checks)",
    roi: "CX turnaround down to seconds; answers 240 tracking queries/mo.",
    keyActions: [
      "Launch quote-drafting assistant",
      "Deploy dispatch email responder",
      "Grounded KB retrieval active",
    ],
  },
];

function Blueprint() {
  const [activePhaseTab, setActivePhaseTab] = useState(0);
  const [expandedCandidate, setExpandedCandidate] = useState<string | null>(null);

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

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

  const computed = computeMetrics(dbState);
  const { isAiReady, readinessScore } = computed;

  return (
    <AppShell>
      <PageHeader
        module="Module 07 — Automation Blueprint"
        title="The execution layer, held back on purpose."
        intro="This module outlines the implementation roadmap and automation candidates. Safely commission these candidates once organizational readiness has cleared."
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Gate Status</div>
            <div
              className={`font-mono text-sm font-bold ${isAiReady ? "text-signal-good" : "text-signal-bad"}`}
            >
              {readinessScore} / {READINESS_THRESHOLD}
            </div>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-10 md:px-10">
        {!isAiReady && (
          <div className="panel border-l-2 border-l-signal-bad p-6 bg-signal-bad/5">
            <h2 className="text-sm font-semibold text-signal-bad uppercase tracking-wider">
              Operational Constraint Active
            </h2>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Commissioning candidates below in the current state would automate inefficient loops,
              unowned entry steps, and fragmented data. Complete remediation checklist first.
            </p>
            <Link
              to="/recommendations"
              className="mt-4 inline-flex border border-border px-4 py-2 text-xs font-semibold hover:border-accent hover:bg-secondary transition-all cursor-pointer text-foreground rounded"
            >
              Open remediation sequence
            </Link>
          </div>
        )}

        {isAiReady && (
          <div className="panel border-l-2 border-l-signal-good p-6 bg-signal-good/5">
            <h2 className="text-sm font-semibold text-signal-good uppercase tracking-wider">
              Readiness Gate Unlocked
            </h2>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Congratulations. Your organizational structure is fully aligned (score{" "}
              {readinessScore} &ge; {READINESS_THRESHOLD}). All automation candidates are safe to
              deploy.
            </p>
          </div>
        )}

        {/* 5-Phase Implementation Roadmap Interactive Panel */}
        <section className="panel p-6 bg-card space-y-6">
          <div>
            <div className="label-eyebrow">Implementation Roadmap</div>
            <h2 className="text-lg font-bold text-foreground mt-1">
              Operational Transformation Stepper
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Click through the phases to inspect the structured progression of tasks, timelines,
              risk mitigation, and returns.
            </p>
          </div>

          {/* Stepper Tabs */}
          <div className="flex flex-wrap border-b border-border">
            {roadmapPhases.map((phase, idx) => (
              <button
                key={phase.phase}
                onClick={() => setActivePhaseTab(idx)}
                className={`flex-1 py-3 px-4 text-xs font-semibold border-b-2 text-center transition-all cursor-pointer ${
                  activePhaseTab === idx
                    ? "border-accent text-accent bg-secondary/10"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="font-mono text-[9px] uppercase tracking-wider opacity-60">
                  {phase.phase}
                </div>
                <div className="mt-0.5 truncate">{phase.title}</div>
              </button>
            ))}
          </div>

          {/* Active Tab Details */}
          <div className="grid gap-6 md:grid-cols-3 bg-secondary/15 p-5 rounded animate-slide-in">
            <div className="md:col-span-2 space-y-4 text-xs">
              <div>
                <span className="label-eyebrow text-[9px]">Timeline &amp; Purpose</span>
                <div className="flex items-center gap-2 mt-1.5">
                  <Calendar className="size-4 text-accent" />
                  <span className="font-semibold text-sm text-foreground">
                    {roadmapPhases[activePhaseTab].timeline}
                  </span>
                  <span className="text-[10px] bg-accent/10 text-accent font-semibold px-2 py-0.5 rounded uppercase font-mono ml-2">
                    {roadmapPhases[activePhaseTab].phase}
                  </span>
                </div>
                <p className="mt-2.5 text-muted-foreground leading-relaxed text-xs font-medium">
                  {roadmapPhases[activePhaseTab].impact}
                </p>
              </div>

              <div>
                <span className="label-eyebrow text-[9px]">Remediation Actions</span>
                <ul className="mt-2 space-y-1.5 pl-4 list-disc text-muted-foreground font-medium">
                  {roadmapPhases[activePhaseTab].keyActions.map((action, i) => (
                    <li key={i}>{action}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3.5 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-5 text-xs">
              <div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <TrendingUp className="size-4" />
                  <span className="label-eyebrow text-[9px]">Expected ROI</span>
                </div>
                <p className="mt-1 text-foreground font-bold">
                  {roadmapPhases[activePhaseTab].roi}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <AlertTriangle className="size-4" />
                  <span className="label-eyebrow text-[9px]">Project Risk Profiler</span>
                </div>
                <p className="mt-1 text-foreground font-semibold">
                  {roadmapPhases[activePhaseTab].risk}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Activity className="size-4" />
                  <span className="label-eyebrow text-[9px]">Impact Level</span>
                </div>
                <p className="mt-1 font-mono font-bold text-accent">
                  {roadmapPhases[activePhaseTab].impactRating}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Blueprint Candidates list */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="label-eyebrow">Section 17 · Automation Blueprint Candidates</div>
              <h2 className="text-lg font-bold text-foreground mt-0.5">
                Target Architecture &amp; 10-Step Execution Workflows
              </h2>
            </div>
            <div className="flex gap-2">
              <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-signal-good/15 text-signal-good border border-signal-good/30">
                AUTOMATE
              </span>
              <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-accent/15 text-accent border border-accent/30">
                ASSIST
              </span>
              <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-signal-warn/15 text-signal-warn border border-signal-warn/30">
                HUMAN DECISION
              </span>
              <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-signal-bad/15 text-signal-bad border border-signal-bad/30">
                DO NOT AUTOMATE
              </span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            In accordance with enterprise governance, every automated or assisted process must define its full 10-step execution chain: Trigger → Data → Decision → Human checkpoint → Action → Exception handling → Escalation → Logging → Outcome → Feedback.
          </p>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {blueprintItems.map((b) => {
              const isExpanded = expandedCandidate === b.title;

              // Determine classification status
              const status = !isAiReady
                ? "DO NOT AUTOMATE"
                : b.title.includes("n8n") || b.title.includes("CRM") || b.title.includes("Reporting")
                ? "AUTOMATE"
                : b.title.includes("Approval") || b.title.includes("Executive")
                ? "HUMAN DECISION"
                : "ASSIST";

              return (
                <article
                  key={b.title}
                  className={`panel p-6 flex flex-col justify-between transition-all ${
                    isAiReady ? "bg-card" : "opacity-75 bg-card/60"
                  } ${isExpanded ? "ring-1 ring-accent" : ""}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-foreground">{b.title}</h3>
                        <span className="font-mono text-[9px] text-muted-foreground block mt-0.5">
                          {b.detail}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[8px] tracking-widest uppercase border px-2 py-0.5 rounded font-bold shrink-0 ${
                          status === "AUTOMATE"
                            ? "text-signal-good border-signal-good/30 bg-signal-good/10"
                            : status === "ASSIST"
                            ? "text-accent border-accent/30 bg-accent/10"
                            : status === "HUMAN DECISION"
                            ? "text-signal-warn border-signal-warn/30 bg-signal-warn/10"
                            : "text-signal-bad border-signal-bad/30 bg-signal-bad/10"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    {/* 10-Step Operational Execution Pipeline */}
                    <div className="mt-4 pt-2 border-t border-border/60">
                      <button
                        onClick={() => setExpandedCandidate(isExpanded ? null : b.title)}
                        className="text-[10px] font-mono font-bold text-accent hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <span>{isExpanded ? "Hide 10-Step Execution Pipeline ▲" : "View 10-Step Execution Definition ▼"}</span>
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-2 text-[11px] p-3 rounded bg-background/80 border border-border animate-slide-in">
                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                            <div>
                              <strong className="text-muted-foreground uppercase block">1. Trigger:</strong>
                              <span className="text-foreground">Inbound event or state change</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">2. Data Contract:</strong>
                              <span className="text-foreground">Structured payload (JSON/Schema)</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">3. Decision:</strong>
                              <span className="text-foreground">Policy-evaluated algorithmic gate</span>
                            </div>
                            <div>
                              <strong className="text-signal-warn uppercase block">4. Human Checkpoint:</strong>
                              <span className="text-foreground">{status === "AUTOMATE" ? "Exception routing only" : "Mandatory supervisor review"}</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">5. Action:</strong>
                              <span className="text-foreground">Target API / ERP transaction execution</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">6. Exception:</strong>
                              <span className="text-foreground">Halt batch and push to triage queue</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">7. Escalation:</strong>
                              <span className="text-foreground">4-hour SLA to accountable Process Lead</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">8. Logging:</strong>
                              <span className="text-foreground">Immutable audit trail with timestamps</span>
                            </div>
                            <div>
                              <strong className="text-signal-good uppercase block">9. Outcome:</strong>
                              <span className="text-foreground">Measurable SLA throughput &amp; accuracy</span>
                            </div>
                            <div>
                              <strong className="text-muted-foreground uppercase block">10. Feedback:</strong>
                              <span className="text-foreground">Weekly variance review &amp; model fine-tuning</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-5 border-t border-border pt-3 font-mono text-[9px] text-muted-foreground flex items-center gap-1.5">
                    <span>🔐</span>
                    <span className="truncate">{b.unlock}</span>
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
