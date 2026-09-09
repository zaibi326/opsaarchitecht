import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  DEFAULT_OUTCOME_RECORDS,
  type OutcomeRecord,
} from "@/lib/outcomes-resilience/engine";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Repeat,
  RotateCcw,
  Ban,
  ArrowRight,
  ShieldCheck,
  Target,
  Sparkles,
  Layers,
  Activity,
  Radio,
  UserCheck,
} from "lucide-react";

const TITLE = "Outcome Validation & Outcome Loop — Layer 3";
const DESC =
  "Closed-loop decision outcome tracking: Decision made, Action taken, Expected vs Actual outcome, Variance, Time to outcome, and Repeat/Adjust/Stop verdicts.";

export const Route = createFileRoute("/outcomes")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: OutcomesPage,
});

export function OutcomesPage() {
  const [selectedRecordId, setSelectedRecordId] = useState<string>("out-1");
  const [filterVerdict, setFilterVerdict] = useState<string>("ALL");

  const outcomes = DEFAULT_OUTCOME_RECORDS;
  const filteredOutcomes = outcomes.filter((o) => {
    if (filterVerdict === "ALL") return true;
    return o.interventionVerdict === filterVerdict;
  });

  const selectedRecord =
    outcomes.find((o) => o.id === selectedRecordId) || outcomes[0];

  const totalFinancialBenefit = outcomes.reduce((acc, curr) => acc + curr.financialDelta, 0);
  const totalHoursSaved = outcomes.reduce((acc, curr) => acc + curr.cycleTimeSavedHours, 0);

  const getVerdictBadge = (verdict: OutcomeRecord["interventionVerdict"]) => {
    switch (verdict) {
      case "REPEAT_DECISION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-signal-good/15 text-signal-good">
            <Repeat className="size-3" /> REPEAT DECISION
          </span>
        );
      case "ADJUST_RULE":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-signal-warn/15 text-signal-warn">
            <RotateCcw className="size-3" /> ADJUST RULE
          </span>
        );
      case "STOP_DECISION":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-signal-bad/15 text-signal-bad">
            <Ban className="size-3" /> STOP DECISION
          </span>
        );
    }
  };

  return (
    <AppShell>
      <PageHeader
        module="Layer 3 — Outcomes, Learning & Resilience"
        title="Outcome Validation & Closed Loop"
        intro="Did the decision work? Close the loop between decision, authorized action, and real-world operational result. Track expected vs. actual variance, time to outcome, and determine whether decisions should be repeated, modified, or stopped."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <ShieldCheck className="size-3.5 text-signal-good" />
            <span className="text-muted-foreground">Loop Status:</span>
            <span className="font-semibold text-foreground">Active Validation Engine</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Tracked Decisions</span>
              <Target className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {outcomes.length} Validated Interventions
            </div>
            <p className="text-[11px] text-muted-foreground">
              Direct empirical measurements post-decision.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-good/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Verified Financial Benefit</span>
              <DollarSign className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">
              +£{(totalFinancialBenefit / 1000).toFixed(0)}k / yr
            </div>
            <p className="text-[11px] text-muted-foreground">
              Validated margin preservation &amp; downtime recovery.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Average Time to Outcome</span>
              <Clock className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-accent">
              10.2 Days
            </div>
            <p className="text-[11px] text-muted-foreground">
              Speed at which operational intervention impact materialized.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Cycle Time Reclaimed</span>
              <TrendingUp className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">
              {totalHoursSaved} Hours / mo
            </div>
            <p className="text-[11px] text-muted-foreground">
              Approval chasing and manual intervention eliminated.
            </p>
          </div>
        </section>

        {/* Visual Lifecycle Chain Strip */}
        <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-4">
          <div className="flex items-center justify-between">
            <span className="label-eyebrow text-accent">The OpsArchitect Decision Lifecycle</span>
            <span className="text-[10px] font-mono text-muted-foreground">6-Stage End-to-End Governance</span>
          </div>

          <div className="grid gap-2 grid-cols-2 md:grid-cols-6 text-xs font-mono">
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[9px] text-muted-foreground block uppercase font-bold">1. SIGNAL</span>
              <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                <Radio className="size-3 text-accent shrink-0" />
                <span>Detected</span>
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[9px] text-muted-foreground block uppercase font-bold">2. DECISION</span>
              <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                <Target className="size-3 text-accent shrink-0" />
                <span>Framed</span>
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[9px] text-muted-foreground block uppercase font-bold">3. AUTHORITY</span>
              <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                <UserCheck className="size-3 text-signal-good shrink-0" />
                <span>Verified</span>
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[9px] text-muted-foreground block uppercase font-bold">4. ACTION</span>
              <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                <Activity className="size-3 text-accent shrink-0" />
                <span>Executed</span>
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[9px] text-muted-foreground block uppercase font-bold">5. OUTCOME</span>
              <span className="text-xs font-semibold text-signal-good flex items-center gap-1">
                <CheckCircle2 className="size-3 shrink-0" />
                <span>Measured</span>
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[9px] text-muted-foreground block uppercase font-bold">6. LEARNING</span>
              <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                <Repeat className="size-3 text-accent shrink-0" />
                <span>Captured</span>
              </span>
            </div>
          </div>
        </section>

        {/* Filter Controls */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground">Intervention Verdict:</span>
            <button
              onClick={() => setFilterVerdict("ALL")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                filterVerdict === "ALL"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              All ({outcomes.length})
            </button>
            <button
              onClick={() => setFilterVerdict("REPEAT_DECISION")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                filterVerdict === "REPEAT_DECISION"
                  ? "bg-signal-good/20 text-signal-good font-semibold border border-signal-good/40"
                  : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              Repeat Decision ({outcomes.filter((o) => o.interventionVerdict === "REPEAT_DECISION").length})
            </button>
            <button
              onClick={() => setFilterVerdict("ADJUST_RULE")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                filterVerdict === "ADJUST_RULE"
                  ? "bg-signal-warn/20 text-signal-warn font-semibold border border-signal-warn/40"
                  : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              Adjust Rule ({outcomes.filter((o) => o.interventionVerdict === "ADJUST_RULE").length})
            </button>
          </div>
        </div>

        {/* Master Detail Section */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Outcomes List */}
          <div className="lg:col-span-5 space-y-3">
            {filteredOutcomes.map((record) => {
              const isSelected = record.id === selectedRecord.id;
              return (
                <div
                  key={record.id}
                  onClick={() => setSelectedRecordId(record.id)}
                  className={`p-4 rounded-lg border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? "bg-card border-accent shadow-sm ring-1 ring-accent"
                      : "bg-card/40 border-border hover:bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {record.domain} · {record.executionDate}
                    </span>
                    {getVerdictBadge(record.interventionVerdict)}
                  </div>
                  <h4 className="font-bold text-foreground text-sm leading-snug">
                    {record.decisionTitle}
                  </h4>
                  <div className="mt-2 text-[11px] text-muted-foreground flex justify-between">
                    <span>Authorized: <strong className="text-foreground">{record.authorizedActorRole}</strong></span>
                    <span className="font-mono text-signal-good font-semibold">
                      +£{(record.financialDelta / 1000).toFixed(0)}k/yr
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Decision Lifecycle Card */}
          <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="label-eyebrow text-accent">Decision Validation Lifecycle</span>
                <h3 className="text-xl font-bold text-foreground mt-1">
                  {selectedRecord.decisionTitle}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Executed by <strong className="text-foreground">{selectedRecord.authorizedActorName}</strong> ({selectedRecord.authorizedActorRole})
                </p>
              </div>
              {getVerdictBadge(selectedRecord.interventionVerdict)}
            </div>

            {/* Lifecycle Stages */}
            <div className="space-y-4 text-xs">
              {/* Trigger Signal */}
              <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-accent">1. OPERATIONAL SIGNAL TRIGGER</span>
                <p className="text-foreground font-medium">{selectedRecord.triggerSignal}</p>
              </div>

              {/* Decision & Action */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">2. DECISION MADE</span>
                  <p className="text-muted-foreground leading-relaxed">{selectedRecord.decisionMade}</p>
                </div>
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">3. ACTION TAKEN</span>
                  <p className="text-muted-foreground leading-relaxed">{selectedRecord.actionTaken}</p>
                </div>
              </div>

              {/* Expected vs Actual */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-muted-foreground">4. EXPECTED OUTCOME</span>
                  <p className="text-muted-foreground leading-relaxed">{selectedRecord.expectedOutcome}</p>
                </div>
                <div className="p-3.5 rounded bg-background/50 border border-signal-good/30 space-y-1">
                  <span className="label-eyebrow text-signal-good">5. ACTUAL MEASURED OUTCOME</span>
                  <p className="text-foreground font-medium leading-relaxed">{selectedRecord.actualOutcome}</p>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[10px]">TIME TO OUTCOME</span>
                  <span className="text-lg font-bold text-foreground mt-1 block">
                    {selectedRecord.timeToOutcomeDays} Days
                  </span>
                </div>
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[10px]">VARIANCE DELTA</span>
                  <span className="text-lg font-bold text-signal-good mt-1 block">
                    {selectedRecord.variancePercent > 0 ? `+${selectedRecord.variancePercent}%` : `${selectedRecord.variancePercent}%`}
                  </span>
                </div>
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[10px]">FINANCIAL DELTA</span>
                  <span className="text-lg font-bold text-signal-good mt-1 block">
                    +£{selectedRecord.financialDelta.toLocaleString()}/yr
                  </span>
                </div>
              </div>

              {/* Verdict Rationale */}
              <div className="p-4 rounded bg-accent/10 border border-accent/20 space-y-1.5">
                <span className="label-eyebrow text-accent">INTERVENTION VERDICT &amp; POLICY RECOMMENDATION</span>
                <p className="text-foreground font-medium leading-relaxed">
                  {selectedRecord.verdictRationale}
                </p>
              </div>

              <div className="pt-2 flex justify-between items-center border-t border-border">
                <span className="text-xs text-muted-foreground">
                  View organizational learnings:
                </span>
                <Link
                  to="/learning-loop"
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Learning Loop Engine</span>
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
