import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ReadinessGate } from "@/components/readiness-gate";
import { ScoreRow } from "@/components/score-panel";
import { readinessDimensions, READINESS_THRESHOLD } from "@/lib/ops-data";

const TITLE = "AI Readiness Assessment — OpsArchitect AI";
const DESC =
  "Structure, ownership, documentation, data quality, workflow clarity, decision quality, stability and adoption scored.";

export const Route = createFileRoute("/readiness")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Readiness,
});

function Readiness() {
  return (
    <AppShell>
      <PageHeader
        module="Module 05 — AI Readiness Assessment"
        title="Readiness is earned, not purchased."
        intro={`Eight dimensions are scored independently. An overall score below ${READINESS_THRESHOLD} blocks the automation blueprint by design.`}
      />

      <div className="space-y-10 px-6 py-10 md:px-10">
        <ReadinessGate />

        <section className="panel p-6 md:p-8">
          <div className="label-eyebrow">Dimension scores</div>
          <div className="mt-4">
            {readinessDimensions.map((d) => (
              <ScoreRow key={d.label} label={d.label} score={d.score} comment={d.comment} />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}