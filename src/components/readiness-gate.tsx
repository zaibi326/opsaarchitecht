import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/server-functions";
import { computeMetrics } from "@/lib/scoring";
import { READINESS_THRESHOLD } from "@/lib/ops-data";

export function ReadinessGate({ compact = false }: { compact?: boolean }) {
  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  if (isLoading || !dbState) {
    return (
      <div className="panel h-48 animate-pulse bg-muted/20" />
    );
  }

  const { isAiReady, readinessScore, blockers } = computeMetrics(dbState);

  return (
    <div
      className={`panel relative overflow-hidden ${compact ? "p-6" : "p-8 md:p-10"}`}
      style={{ backgroundImage: "var(--gradient-authority)" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <div className="label-eyebrow">Readiness verdict</div>
          <div className="mt-3 flex items-center gap-3">
            <span
              className={`inline-block size-3 rounded-full ${isAiReady ? "bg-signal-good" : "bg-signal-bad"}`}
            />
            <h2 className="text-2xl font-semibold md:text-3xl">
              {isAiReady ? "AI Ready" : "Not Ready for AI"}
            </h2>
          </div>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            {isAiReady
              ? "The operating model is stable enough for automation to reinforce it. Proceed with the blueprint."
              : "Do NOT automate yet. Automating in this state would encode duplicated work and unclear accountability into software."}
          </p>
        </div>
        <div className="text-right">
          <div className="label-eyebrow">Overall</div>
          <div
            className={`font-mono text-5xl ${isAiReady ? "text-signal-good" : "text-signal-bad"}`}
          >
            {readinessScore}
          </div>
          <div className="font-mono text-xs text-muted-foreground">
            threshold {READINESS_THRESHOLD}
          </div>
        </div>
      </div>

      {!isAiReady && (
        <div className="mt-8 border-t border-border pt-6">
          <div className="label-eyebrow">Why</div>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {blockers.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="mt-1.5 inline-block size-1.5 shrink-0 bg-signal-bad" />
                {b}
              </li>
            ))}
          </ul>
          <Link
            to="/recommendations"
            className="mt-6 inline-flex border border-border px-4 py-2 text-xs font-medium transition-colors hover:bg-secondary text-foreground hover:border-accent"
          >
            View remediation sequence
          </Link>
        </div>
      )}
    </div>
  );
}