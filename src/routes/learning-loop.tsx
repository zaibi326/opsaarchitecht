import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { SampleNotice } from "@/components/sample-notice";
import { getDbState } from "@/lib/api";
import {
  DEFAULT_LEARNING_LOOP_ITEMS,
  findResilienceSignalsForRole,
  findResilienceSignalsForProcess,
  getDependencyTypeLabel,
  type LearningLoopItem,
} from "@/lib/outcomes-resilience/engine";
import {
  Repeat,
  Sparkles,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Workflow,
  ShieldCheck,
  Scale,
  FileCheck2,
  LifeBuoy,
  Target,
  Activity,
  Layers,
} from "lucide-react";

const TITLE = "Learning Loop — Layer 3 Outcomes, Learning & Resilience";
const DESC =
  "What happened after the decision? Did the expected outcome occur? What should the organization learn? Should the decision rule or workflow be changed?";

export const Route = createFileRoute("/learning-loop")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: LearningLoopPage,
});

export function LearningLoopPage() {
  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const liveTenantLearnings: LearningLoopItem[] = useMemo(() => {
    const findings = dbState?.operational_findings || [];
    return findings
      .filter(
        (f: any) =>
          f.validationStatus === "VALIDATED" ||
          f.status === "LEARNED" ||
          f.status === "AWAITING_OUTCOME" ||
          Boolean(f.actualOutcome || f.learningGenerated)
      )
      .map((f: any) => {
        const isValidated = f.validationStatus === "VALIDATED" && Boolean(f.actualOutcome);
        return {
          id: `tenant-${f.id}`,
          decisionContext: f.process,
          decisionMade: f.decisionRight || f.requiredAction || f.action,
          authorizedActorRole: f.decisionOwner || f.owner || "Operating Lead",
          actionTaken: f.requiredAction || f.action,
          expectedOutcome: f.targetOutcome || "Mitigate operational exposure",
          actualOutcome: isValidated ? f.actualOutcome : (f.actualOutcome || "Outcome pending"),
          variancePercent: f.outcomeVariancePercent || 0,
          didExpectedOutcomeOccur: isValidated && (f.outcomeVariancePercent >= 0),
          whatHappenedAfterDecision: isValidated
            ? f.actualOutcome
            : (f.actualOutcome || "Outcome pending: post-decision operational observation in progress."),
          outcomeEvidence: isValidated
            ? (f.sourceEvidence || "Validated operational audit artifact.")
            : "Insufficient outcome evidence.",
          organisationalLearning: isValidated
            ? (f.learningGenerated || `Institutional learning for ${f.process}: Authority alignment verified.`)
            : "Insufficient outcome evidence.",
          ruleChangeRecommended: isValidated
            ? (f.policyOrRuleUpdate || "Standard operating rule codified into operating procedures.")
            : "Rule change deferred until outcome evidence is validated.",
          workflowChangeRequired: isValidated
            ? "Workflow handoff gates adjusted to match empirical decision authority."
            : "Pending outcome validation.",
          policyUpdateStatus: (f.status === "LEARNED" ? "APPLIED" : "UNDER_REVIEW") as LearningLoopItem["policyUpdateStatus"],
          governanceSignOffRole: f.decisionOwner || "Operations Director",
        };
      });
  }, [dbState?.operational_findings]);

  const items = useMemo(() => {
    return [...liveTenantLearnings, ...DEFAULT_LEARNING_LOOP_ITEMS];
  }, [liveTenantLearnings]);

  const [selectedLearnId, setSelectedLearnId] = useState<string>("");
  const selectedItem = items.find((i) => i.id === selectedLearnId) || items[0];

  return (
    <AppShell>
      <PageHeader
        module="Layer 3 — Outcomes, Learning & Resilience"
        title="Institutional Learning Loop"
        intro="Transform post-decision empirical outcomes into structural policy and workflow improvements. Answer: What happened? What did we learn? Should our rules or workflows change?"
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Repeat className="size-3.5 text-accent animate-spin-slow" />
            <span className="text-muted-foreground">Learning Cadence:</span>
            <span className="font-semibold text-foreground">Active Institutional Memory</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        <SampleNotice>Entries marked Live Tenant Retrospective are yours. The rest are worked examples.</SampleNotice>
        {/* Summary Metric Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Captured Case Learnings</span>
              <BookOpen className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {items.length} Strategic Case Lessons
            </div>
            <p className="text-[11px] text-muted-foreground">
              Empirical decision retrospectives captured.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-good/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Hypothesis Success Rate</span>
              <CheckCircle2 className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">
              {Math.round(
                (items.filter((i) => i.didExpectedOutcomeOccur).length / items.length) * 100
              )}% Verified
            </div>
            <p className="text-[11px] text-muted-foreground">
              Expected operational outcome materialized as modeled.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Policy Changes Applied</span>
              <FileCheck2 className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {items.filter((i) => i.policyUpdateStatus === "APPLIED").length} Permanent SOP Changes
            </div>
            <p className="text-[11px] text-muted-foreground">
              Operating rules formally updated into system config.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-warn/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Board Review Pending</span>
              <Scale className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              {items.filter((i) => i.policyUpdateStatus === "PENDING_BOARD_APPROVAL").length} Governance Updates
            </div>
            <p className="text-[11px] text-muted-foreground">
              Delegated authority expansions requiring board sign-off.
            </p>
          </div>
        </section>

        {/* Master Detail Layout */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* List of Learnings */}
          <div className="lg:col-span-5 space-y-3">
            <span className="label-eyebrow text-muted-foreground block mb-2">
              Decision Context Retrospectives
            </span>
            {items.map((item) => {
              const isSelected = item.id === selectedItem.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedLearnId(item.id)}
                  className={`p-4 rounded-lg border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? "bg-card border-accent shadow-sm ring-1 ring-accent"
                      : "bg-card/40 border-border hover:bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                          item.didExpectedOutcomeOccur
                            ? "bg-signal-good/15 text-signal-good"
                            : "bg-signal-warn/15 text-signal-warn"
                        }`}
                      >
                        {item.didExpectedOutcomeOccur ? "Outcome Verified" : "Adjustment Required"}
                      </span>
                      {item.id.startsWith("tenant-") && (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase bg-accent/20 text-accent border border-accent/30">
                          Live Tenant Retrospective
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Status: {item.policyUpdateStatus}
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm leading-snug">
                    {item.decisionContext}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                    {item.organisationalLearning}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Deep-Dive Learning Card */}
          <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="label-eyebrow text-accent">Institutional Learning Retrospective</span>
                <h3 className="text-xl font-bold text-foreground mt-1">
                  {selectedItem.decisionContext}
                </h3>
              </div>
              <span
                className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase ${
                  selectedItem.didExpectedOutcomeOccur
                    ? "bg-signal-good/15 text-signal-good"
                    : "bg-signal-warn/15 text-signal-warn"
                }`}
              >
                {selectedItem.didExpectedOutcomeOccur
                  ? "Expected Outcome Achieved"
                  : "Variance Identified"}
              </span>
            </div>

            <div className="space-y-4 text-xs">
              {/* Decision Workflow Lineage Header */}
              {selectedItem.decisionMade && (
                <div className="p-4 rounded-lg bg-card/80 border border-border space-y-2.5">
                  <span className="label-eyebrow text-accent block">
                    UPSTREAM DECISION &amp; ACTION LINEAGE
                  </span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <strong className="text-[10px] text-muted-foreground uppercase block">Decision Made &amp; Authority:</strong>
                      <p className="font-semibold text-foreground text-xs">{selectedItem.decisionMade}</p>
                      <span className="font-mono text-[10px] text-accent">Authority: {selectedItem.authorizedActorRole}</span>
                    </div>
                    <div className="space-y-1">
                      <strong className="text-[10px] text-muted-foreground uppercase block">Operational Action Taken:</strong>
                      <p className="text-foreground text-xs leading-snug">{selectedItem.actionTaken}</p>
                    </div>
                  </div>
                  {(selectedItem.expectedOutcome || selectedItem.actualOutcome) && (
                    <div className="pt-2 border-t border-border/60 grid gap-3 sm:grid-cols-2 text-[11px]">
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-mono">Expected Result:</span>
                        <p className="text-muted-foreground">{selectedItem.expectedOutcome}</p>
                      </div>
                      <div>
                        <span className="text-signal-good block text-[10px] uppercase font-mono">
                          Actual Observed Result ({selectedItem.variancePercent !== undefined ? (selectedItem.variancePercent >= 0 ? `+${selectedItem.variancePercent}%` : `${selectedItem.variancePercent}%`) : "Measured"}):
                        </span>
                        <p className="text-foreground font-medium">{selectedItem.actualOutcome}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Question 1: What Happened After Decision? */}
              <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-foreground">
                  1. WHAT HAPPENED AFTER THE DECISION WAS EXECUTED?
                </span>
                <p className="text-sm font-semibold text-foreground">
                  {selectedItem.whatHappenedAfterDecision}
                </p>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  Evidence: {selectedItem.outcomeEvidence}
                </p>
              </div>

              {/* Question 2: What Should Organisation Learn? */}
              <div className="p-4 rounded bg-accent/10 border border-accent/20 space-y-1">
                <span className="label-eyebrow text-accent">
                  2. WHAT SHOULD THE ORGANISATION LEARN FROM THIS?
                </span>
                <p className="text-foreground font-medium leading-relaxed">
                  {selectedItem.organisationalLearning}
                </p>
              </div>

              {/* Question 3: Rule Change Recommended */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">
                    3. DECISION RULE CHANGE
                  </span>
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedItem.ruleChangeRecommended}
                  </p>
                </div>

                <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">
                    4. WORKFLOW CHANGE REQUIRED
                  </span>
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedItem.workflowChangeRequired}
                  </p>
                </div>
              </div>

              {/* Sign-off Role */}
              <div className="p-3.5 rounded bg-background/40 border border-border flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-muted-foreground uppercase font-mono block">
                    Governance Sign-Off
                  </span>
                  <strong className="text-foreground">{selectedItem.governanceSignOffRole}</strong>
                </div>
                <span className="px-2.5 py-1 rounded bg-secondary text-foreground text-xs font-mono font-bold">
                  {selectedItem.policyUpdateStatus}
                </span>
              </div>

              {/* Cross-Architecture Resilience Signal */}
              {(() => {
                const signals = [
                  ...findResilienceSignalsForRole(selectedItem.authorizedActorRole || ""),
                  ...findResilienceSignalsForProcess(selectedItem.decisionContext),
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
                      Underlying Process Defect: {sig.underlyingProcessDefect}.
                      {sig.capabilityStatus === "RESCUED_BY_INDIVIDUAL" && " Process is actively being rescued by individuals rather than institutional capability."}
                    </p>
                  </div>
                );
              })()}

              <div className="pt-2 flex justify-between items-center border-t border-border">
                <span className="text-xs text-muted-foreground">
                  View full organizational dependency health:
                </span>
                <Link
                  to="/resilience"
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Resilience &amp; Dependency View</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
