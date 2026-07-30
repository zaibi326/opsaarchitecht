import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { blueprintItems, isAiReady, readinessScore, READINESS_THRESHOLD } from "@/lib/ops-data";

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
  return (
    <AppShell>
      <PageHeader
        module="Module 07 — Automation Blueprint"
        title="The execution layer, held back on purpose."
        intro="This module only becomes actionable once readiness is acceptable. Until then each candidate is shown with the structural condition that unlocks it."
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Gate</div>
            <div
              className={`font-mono text-sm ${isAiReady ? "text-signal-good" : "text-signal-bad"}`}
            >
              {readinessScore} / {READINESS_THRESHOLD}
            </div>
          </div>
        }
      />

      <div className="space-y-4 px-6 py-10 md:px-10">
        {!isAiReady && (
          <div className="panel border-l-2 border-l-signal-bad p-6 md:p-8">
            <h2 className="text-xl font-semibold text-signal-bad">Do NOT automate yet.</h2>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
              Commissioning any of the items below in the current state would encode duplicated
              approvals, an unowned order-entry step and a fragmented customer master into permanent
              infrastructure. Close the remediation sequence first, then re-assess.
            </p>
            <Link
              to="/recommendations"
              className="mt-5 inline-flex border border-border px-4 py-2 text-xs transition-colors hover:bg-secondary"
            >
              Open remediation sequence
            </Link>
          </div>
        )}

        <div className="grid gap-px bg-border md:grid-cols-2 xl:grid-cols-3">
          {blueprintItems.map((b) => (
            <article key={b.title} className={`bg-card p-6 ${isAiReady ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold">{b.title}</h3>
                <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                  {isAiReady ? "Ready" : "Locked"}
                </span>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{b.detail}</p>
              <p className="mt-4 border-t border-border pt-3 font-mono text-[11px] text-muted-foreground">
                {b.unlock}
              </p>
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  );
}