import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScorePanel } from "@/components/score-panel";
import { ReadinessGate } from "@/components/readiness-gate";
import { company, executiveSummary, metrics, principles } from "@/lib/ops-data";

const TITLE = "Executive Dashboard — OpsArchitect AI";
const DESC =
  "Operational health, ownership, workflow maturity, data quality and AI readiness in one executive surface.";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <AppShell>
      <PageHeader
        module="Executive dashboard"
        title={company.name}
        intro={`${company.headcount} employees · ${company.departments} departments · assessed ${company.assessedOn} by ${company.analyst}.`}
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Assessment cycle</div>
            <div className="font-mono text-sm">Q1 2026</div>
          </div>
        }
      />

      <div className="space-y-10 px-6 py-10 md:px-10">
        <ReadinessGate />

        <section>
          <div className="label-eyebrow">Operating indicators</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((m) => (
              <ScorePanel
                key={m.key}
                label={m.label}
                score={m.score}
                delta={m.delta}
                note={m.note}
              />
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="panel p-6 md:p-8">
            <div className="label-eyebrow">Executive summary</div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {executiveSummary}
            </p>
          </div>
          <div className="panel p-6 md:p-8">
            <div className="label-eyebrow">Applied principles</div>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {principles.map((p) => (
                <li key={p} className="flex gap-3">
                  <span className="mt-2 inline-block size-1 shrink-0 bg-accent" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </AppShell>
  );
}