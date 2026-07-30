import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { isAiReady, recommendations } from "@/lib/ops-data";

const TITLE = "AI Recommendations — OpsArchitect AI";
const DESC =
  "Structural, ownership, workflow, decision, data and governance improvements sequenced before any automation.";

export const Route = createFileRoute("/recommendations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Recommendations,
});

function Recommendations() {
  return (
    <AppShell>
      <PageHeader
        module="Module 06 — AI Recommendations"
        title="Fix the operating model first."
        intro="No technology is recommended while critical structural issues remain open. Each item below is a prerequisite, not an option."
      />

      <div className="space-y-4 px-6 py-10 md:px-10">
        {!isAiReady && (
          <div className="panel border-l-2 border-l-signal-bad p-6">
            <div className="label-eyebrow">Constraint</div>
            <p className="mt-2 text-sm">
              AI and automation recommendations are withheld until the items below are closed and
              the readiness score clears the threshold.
            </p>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          {recommendations.map((r) => (
            <section key={r.area} className="panel p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-base font-semibold">{r.area}</h2>
                <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                  {r.horizon}
                </span>
              </div>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {r.items.map((i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-2 inline-block size-1 shrink-0 bg-accent" />
                    {i}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <Link
          to="/blueprint"
          className="inline-flex border border-border px-5 py-2.5 text-sm transition-colors hover:bg-secondary"
        >
          View the gated automation blueprint
        </Link>
      </div>
    </AppShell>
  );
}