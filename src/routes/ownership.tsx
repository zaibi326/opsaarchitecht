import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ownershipIssueLabel, ownershipRows } from "@/lib/ops-data";

const TITLE = "Ownership Engine — OpsArchitect AI";
const DESC =
  "Process, decision, data, KPI and AI ownership for every workflow step, with accountability gaps flagged.";

export const Route = createFileRoute("/ownership")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Ownership,
});

const issueStyle: Record<string, string> = {
  none: "text-muted-foreground",
  "no-owner": "text-signal-bad",
  multiple: "text-signal-warn",
  conflicting: "text-signal-bad",
  "missing-accountability": "text-signal-warn",
};

function Ownership() {
  const clean = ownershipRows.filter((r) => r.issue === "none").length;
  return (
    <AppShell>
      <PageHeader
        module="Module 03 — Ownership Engine"
        title="Every step needs one accountable name."
        intro="Ownership is the single strongest predictor of whether automation will succeed. Where a step has no owner, two owners, or contradictory authority, automation will formalise the ambiguity."
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Clear ownership</div>
            <div className="font-mono text-sm">
              {clean} / {ownershipRows.length} steps
            </div>
          </div>
        }
      />

      <div className="space-y-4 px-6 py-10 md:px-10">
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "Workflow step",
                  "Process owner",
                  "Decision owner",
                  "Data owner",
                  "KPI owner",
                  "AI owner",
                  "Status",
                ].map((h) => (
                  <th key={h} className="label-eyebrow px-5 py-4 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ownershipRows.map((r) => (
                <tr key={r.step} className="border-b border-border last:border-0">
                  <td className="px-5 py-4 font-medium">{r.step}</td>
                  <td className="px-5 py-4 text-muted-foreground">{r.processOwner}</td>
                  <td className="px-5 py-4 text-muted-foreground">{r.decisionOwner}</td>
                  <td className="px-5 py-4 text-muted-foreground">{r.dataOwner}</td>
                  <td className="px-5 py-4 text-muted-foreground">{r.kpiOwner}</td>
                  <td className="px-5 py-4 text-muted-foreground">{r.aiOwner}</td>
                  <td className={`px-5 py-4 font-mono text-xs ${issueStyle[r.issue]}`}>
                    {ownershipIssueLabel[r.issue]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {(
            ["no-owner", "multiple", "conflicting", "missing-accountability"] as const
          ).map((issue) => (
            <div key={issue} className="panel p-5">
              <div className="label-eyebrow">{ownershipIssueLabel[issue]}</div>
              <div className={`mt-3 font-mono text-3xl ${issueStyle[issue]}`}>
                {ownershipRows.filter((r) => r.issue === issue).length}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}