import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { diagnosticSections } from "@/lib/ops-data";

const TITLE = "Operational Diagnostics — OpsArchitect AI";
const DESC =
  "A guided AI interview that captures departments, roles, decision flow, approvals, KPIs and manual work.";

export const Route = createFileRoute("/diagnostics")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Diagnostics,
});

const statusStyle: Record<string, string> = {
  complete: "text-signal-good",
  partial: "text-signal-warn",
  open: "text-signal-bad",
};

function Diagnostics() {
  const [active, setActive] = useState(diagnosticSections[0].id);
  const [answer, setAnswer] = useState("");
  const current = diagnosticSections.find((s) => s.id === active) ?? diagnosticSections[0];
  const completed = diagnosticSections.filter((s) => s.status === "complete").length;

  return (
    <AppShell>
      <PageHeader
        module="Module 01 — Operational Diagnostics"
        title="The AI interviews the organisation."
        intro="Structured questioning across every operating dimension. Nothing is recommended at this stage — the objective is an accurate picture of how work, decisions and information actually move."
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Coverage</div>
            <div className="font-mono text-sm">
              {completed} / {diagnosticSections.length} complete
            </div>
          </div>
        }
      />

      <div className="grid gap-4 px-6 py-10 md:px-10 lg:grid-cols-[320px_1fr]">
        <div className="panel divide-y divide-border">
          {diagnosticSections.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setActive(s.id);
                setAnswer("");
              }}
              className={`flex w-full items-center justify-between px-5 py-3 text-left text-sm transition-colors hover:bg-secondary ${
                s.id === active ? "bg-secondary" : ""
              }`}
            >
              <span>{s.title}</span>
              <span className={`font-mono text-[10px] uppercase ${statusStyle[s.status]}`}>
                {s.status}
              </span>
            </button>
          ))}
        </div>

        <div className="panel p-6 md:p-8">
          <div className="label-eyebrow">Interview thread — {current.title}</div>

          <div className="mt-6 border-l-2 border-accent pl-5">
            <div className="label-eyebrow">OpsArchitect AI</div>
            <p className="mt-2 text-base leading-relaxed">{current.question}</p>
          </div>

          <div className="mt-8">
            <div className="label-eyebrow">Captured so far</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {current.captured.map((c) => (
                <span key={c} className="border border-border px-3 py-1.5 text-xs">
                  {c}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <label className="label-eyebrow" htmlFor="answer">
              Your response
            </label>
            <textarea
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={5}
              placeholder="Answer in plain language. The diagnostic engine will normalise it."
              className="mt-3 w-full resize-none border border-input bg-background p-4 text-sm outline-none focus:border-accent"
            />
            <div className="mt-3 flex items-center gap-3">
              <button className="bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
                Submit response
              </button>
              <button className="border border-border px-5 py-2.5 text-sm transition-colors hover:bg-secondary">
                Skip for now
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}