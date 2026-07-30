import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { company, executiveSummary, reportSections, roadmap } from "@/lib/ops-data";

const TITLE = "Executive Report — OpsArchitect AI";
const DESC =
  "A board-ready assessment: root causes, ownership map, readiness, risk, roadmap, ROI and a 90-day plan.";

export const Route = createFileRoute("/report")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Report,
});

function Report() {
  return (
    <AppShell>
      <PageHeader
        module="Module 08 — Executive Report"
        title="Board-ready in one document."
        intro={`A 56-page assessment for ${company.name}, written for a board audience: findings, causes, risk, and a sequenced plan.`}
        actions={
          <button
            onClick={() => window.print()}
            className="bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Generate PDF
          </button>
        }
      />

      <div className="grid gap-4 px-6 py-10 md:px-10 lg:grid-cols-[1.2fr_1fr]">
        <section className="panel divide-y divide-border">
          {reportSections.map((s, i) => (
            <div key={s.title} className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="flex items-baseline gap-4">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-medium">{s.title}</span>
              </div>
              <div className="text-right">
                <div className="font-mono text-[11px] text-muted-foreground">pp. {s.pages}</div>
                <div
                  className={`font-mono text-[10px] uppercase ${
                    s.status === "Ready" ? "text-signal-good" : "text-signal-warn"
                  }`}
                >
                  {s.status}
                </div>
              </div>
            </div>
          ))}
        </section>

        <div className="space-y-4">
          <section className="panel p-6">
            <div className="label-eyebrow">Executive summary</div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {executiveSummary}
            </p>
          </section>

          <section className="panel p-6">
            <div className="label-eyebrow">90-day transformation plan</div>
            <div className="mt-4 space-y-5">
              {roadmap.map((p) => (
                <div key={p.phase} className="border-l-2 border-accent pl-4">
                  <div className="font-mono text-[11px] text-muted-foreground">{p.phase}</div>
                  <div className="text-sm font-semibold">{p.title}</div>
                  <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    {p.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}