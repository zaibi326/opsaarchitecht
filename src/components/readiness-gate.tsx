import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { READINESS_THRESHOLD } from "@/lib/ops-data";
import { Sparkles, ArrowRight, ShieldCheck, ShieldAlert, TrendingUp } from "lucide-react";

export function ReadinessGate({
  compact = false,
  minScore,
  message,
  children,
}: {
  compact?: boolean;
  minScore?: number;
  message?: string;
  children?: ReactNode;
}) {
  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  if (isLoading || !dbState) {
    return <div className="panel h-48 animate-pulse bg-muted/20" />;
  }

  const { isAiReady, readinessScore, blockers } = computeMetrics(dbState);

  // Gate mode: render children only when the score clears the threshold.
  if (children) {
    const threshold = minScore ?? READINESS_THRESHOLD;
    if (readinessScore >= threshold) return <>{children}</>;
    return (
      <div className="panel p-8 bg-card">
        <div className="flex items-center gap-2">
          <ShieldAlert className="size-5 text-signal-warn" />
          <span className="label-eyebrow">Automation Locked</span>
        </div>
        <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground">
          Readiness score {readinessScore} / {threshold}
        </h2>
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {message ??
            "Automation is disabled until the AI readiness threshold is cleared."}
        </p>
        {blockers.length > 0 && (
          <ul className="mt-5 grid gap-2 md:grid-cols-2">
            {blockers.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <span className="mt-1.5 inline-block size-1.5 shrink-0 bg-signal-warn rounded-full" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/recommendations"
            className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
          >
            <span>View Action Items</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`panel relative overflow-hidden ${compact ? "p-6" : "p-8 md:p-10"} bg-card`}>
      {/* Decorative gradient overlay */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] pointer-events-none" />

      <div className="flex flex-wrap items-start justify-between gap-6 relative z-10">
        <div>
          <span className="label-eyebrow">Operational Readiness Verdict</span>
          <div className="mt-3 flex items-center gap-3">
            <span
              className={`inline-block size-3 rounded-full animate-pulse ${isAiReady ? "bg-signal-good" : "bg-signal-warn"}`}
            />
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
              {isAiReady ? "AI Readiness Threshold Cleared" : "Remediation Phase Active"}
            </h2>
          </div>
          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {isAiReady
              ? "Your operating structure is mature and has names assigned to RACI roles. Automation will reinforce these solid foundations. Proceed to candidate commissions."
              : "Automation cannot compensate for operational gaps. Name RACI owners, remove redundant approval loops, and resolve shadow process channels before configuring agent code."}
          </p>
        </div>

        <div className="flex items-center gap-4 bg-secondary/30 border border-border p-3.5 rounded">
          <div className="text-right">
            <span className="label-eyebrow text-[10px]">Readiness Score</span>
            <div
              className={`font-mono text-4xl font-bold tracking-tight ${isAiReady ? "text-signal-good" : "text-signal-warn"}`}
            >
              {readinessScore}
            </div>
            <div className="font-mono text-[9px] text-muted-foreground mt-0.5">
              target score {READINESS_THRESHOLD}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 h-1.5 w-full bg-secondary rounded-full overflow-hidden relative z-10">
        <div
          className={`h-full transition-all duration-500 ${isAiReady ? "bg-signal-good" : "bg-signal-warn"}`}
          style={{ width: `${Math.min(100, (readinessScore / READINESS_THRESHOLD) * 100)}%` }}
        />
      </div>

      {blockers.length > 0 && (
        <div className="mt-6 border-t border-border/80 pt-5 relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="size-4 text-signal-warn" />
            <span className="label-eyebrow">Remediation Obstacles ({blockers.length})</span>
          </div>
          <ul className="grid gap-2 md:grid-cols-2">
            {blockers.map((b) => (
              <li
                key={b}
                className="flex items-start gap-2.5 text-xs text-muted-foreground font-medium"
              >
                <span className="mt-1.5 inline-block size-1.5 shrink-0 bg-signal-warn rounded-full" />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/readiness"
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
            >
              <span>Open What-If Simulator</span>
              <TrendingUp className="size-3.5" />
            </Link>
            <Link
              to="/recommendations"
              className="border border-border text-xs font-medium px-4 py-2 rounded hover:bg-secondary transition-colors text-foreground flex items-center gap-1.5 cursor-pointer"
            >
              <span>View Action Items</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
