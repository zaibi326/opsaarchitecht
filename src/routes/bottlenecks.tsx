import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { bottlenecks } from "@/lib/ops-data";

const TITLE = "Bottleneck Detection — OpsArchitect AI";
const DESC =
  "Repeated approvals, manual work, duplicate systems, shadow processes and reporting overload with root causes.";

export const Route = createFileRoute("/bottlenecks")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Bottlenecks,
});

const priorityStyle: Record<string, string> = {
  Critical: "text-signal-bad border-signal-bad",
  High: "text-signal-warn border-signal-warn",
  Medium: "text-muted-foreground border-border",
};

function Bottlenecks() {
  return (
    <AppShell>
      <PageHeader
        module="Module 04 — Bottleneck Detection"
        title="Where the operating model loses time."
        intro="Each finding is traced to a root cause rather than a symptom. Recommendations at this stage are structural — none of them introduce technology."
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Findings</div>
            <div className="font-mono text-sm">
              {bottlenecks.filter((b) => b.priority === "Critical").length} critical ·{" "}
              {bottlenecks.length} total
            </div>
          </div>
        }
      />

      <div className="grid gap-4 px-6 py-10 md:px-10 xl:grid-cols-2">
        {bottlenecks.map((b) => (
          <article key={b.title} className="panel p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="label-eyebrow">{b.category}</div>
                <h2 className="mt-2 text-base font-semibold">{b.title}</h2>
              </div>
              <span
                className={`shrink-0 border px-2.5 py-1 font-mono text-[10px] tracking-widest uppercase ${priorityStyle[b.priority]}`}
              >
                {b.priority}
              </span>
            </div>

            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="label-eyebrow">Impact</dt>
                <dd className="mt-1 text-muted-foreground">{b.impact}</dd>
              </div>
              <div>
                <dt className="label-eyebrow">Root cause</dt>
                <dd className="mt-1 text-muted-foreground">{b.rootCause}</dd>
              </div>
              <div>
                <dt className="label-eyebrow">Recommendation</dt>
                <dd className="mt-1">{b.recommendation}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </AppShell>
  );
}