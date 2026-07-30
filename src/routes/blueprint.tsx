import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/server-functions";
import { computeMetrics } from "@/lib/scoring";
import { blueprintItems, READINESS_THRESHOLD } from "@/lib/ops-data";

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

function Blueprint() {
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
        intro="This module only becomes actionable once readiness is acceptable. Until then, each candidate is shown with the structural condition that unlocks it."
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

      <div className="space-y-6 px-6 py-10 md:px-10">
        {!isAiReady && (
          <div className="panel border-l-2 border-l-signal-bad p-6 md:p-8 bg-signal-bad/5">
            <h2 className="text-xl font-semibold text-signal-bad">Do NOT automate yet.</h2>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground leading-relaxed">
              Commissioning any of the items below in the current state would encode duplicated
              approvals, unowned order-entry steps, and a fragmented customer master into permanent
              infrastructure. Close the remediation sequence first, then re-assess.
            </p>
            <Link
              to="/recommendations"
              className="mt-5 inline-flex border border-border px-4 py-2 text-xs font-semibold hover:border-accent hover:bg-secondary transition-all cursor-pointer text-foreground"
            >
              Open remediation sequence
            </Link>
          </div>
        )}

        {isAiReady && (
          <div className="panel border-l-2 border-l-signal-good p-6 md:p-8 bg-signal-good/5">
            <h2 className="text-xl font-semibold text-signal-good">Readiness Gate Unlocked.</h2>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground leading-relaxed">
              Congratulations. The organisation's process structures and accountability roles are now fully aligned (score {readinessScore} &ge; {READINESS_THRESHOLD}). The automation candidates below are safe to configure.
            </p>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {blueprintItems.map((b) => (
            <article
              key={b.title}
              className={`panel p-6 flex flex-col justify-between transition-opacity ${
                isAiReady ? "bg-card" : "opacity-60 bg-card/50"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                  <h3 className="text-sm font-semibold text-foreground">{b.title}</h3>
                  <span
                    className={`font-mono text-[9px] tracking-widest uppercase border px-1.5 py-0.5 font-bold ${
                      isAiReady
                        ? "text-signal-good border-signal-good/20 bg-signal-good/5"
                        : "text-signal-bad border-signal-bad/20 bg-signal-bad/5"
                    }`}
                  >
                    {isAiReady ? "Ready" : "Locked"}
                  </span>
                </div>
                <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{b.detail}</p>
              </div>
              <p className="mt-6 border-t border-border pt-3 font-mono text-[10px] text-muted-foreground">
                🔐 {b.unlock}
              </p>
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  );
}