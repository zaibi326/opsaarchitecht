import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/server-functions";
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
          <div className="label-eyebrow">Automation Candidates</div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {blueprintItems.map((b) => (
              <article
                key={b.title}
                className={`panel p-6 flex flex-col justify-between transition-opacity ${
                  isAiReady ? "bg-card" : "opacity-60 bg-card/60"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                    <h3 className="text-sm font-bold text-foreground">{b.title}</h3>
                    <span
                      className={`font-mono text-[8px] tracking-widest uppercase border px-1.5 py-0.5 rounded font-bold ${
                        isAiReady
                          ? "text-signal-good border-signal-good/20 bg-signal-good/5"
                          : "text-signal-bad border-signal-bad/20 bg-signal-bad/5"
                      }`}
                    >
                      {isAiReady ? "Ready" : "Locked"}
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground leading-relaxed font-medium">
                    {b.detail}
                  </p>
                </div>
                <p className="mt-5 border-t border-border pt-3 font-mono text-[9px] text-muted-foreground flex items-center gap-1.5">
                  <span>🔐</span>
                  <span className="truncate">{b.unlock}</span>
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
