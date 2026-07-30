import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/server-functions";
import { computeMetrics } from "@/lib/scoring";
import { reportSections, roadmap, ownershipIssueLabel } from "@/lib/ops-data";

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
  const { company } = dbState;

  const handlePrint = () => {
    window.print();
  };

  const completedActions = dbState.remediation_completed.length;
  const activeBottlenecks = computed.computedBottlenecks.filter((b) => !b.resolved);

  return (
    <AppShell>
      {/* Page Header (hidden in print) */}
      <div className="print:hidden">
        <PageHeader
          module="Module 08 — Executive Report"
          title="Board-ready in one document."
          intro={`A comprehensive operational diagnostic assessment for ${company.name}, compiled dynamically. Click "Generate PDF" to output a board-ready styled document.`}
          actions={
            <button
              onClick={handlePrint}
              className="bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            >
              Generate PDF / Print
            </button>
          }
        />
      </div>

      {/* Main Report layout */}
      <div className="grid gap-6 px-6 py-10 md:px-10 lg:grid-cols-[1fr_380px] print:grid-cols-1 print:p-0">
        
        {/* Printable Document Sheet */}
        <div className="space-y-10 print:space-y-16 print:bg-white print:text-black">
          
          {/* Cover Page (Print only) */}
          <section className="hidden print:flex flex-col justify-between h-[1000px] border-b-2 border-border p-16">
            <div>
              <div className="font-mono text-xs tracking-widest text-muted-foreground uppercase">OpsArchitect AI Diagnostic Engine</div>
              <h1 className="text-5xl font-bold mt-20 leading-tight">{company.name}</h1>
              <h2 className="text-2xl text-muted-foreground mt-4">Operational Diagnostics &amp; AI Readiness Report</h2>
            </div>
            
            <div className="border-t border-border pt-10 grid grid-cols-2 gap-6 text-sm">
              <div>
                <div className="label-eyebrow">Assessed Organisation</div>
                <div className="font-semibold text-base mt-1">{company.name}</div>
                <div className="text-muted-foreground mt-0.5">{company.headcount} Employees · {company.departments} Departments</div>
              </div>
              <div>
                <div className="label-eyebrow">Assessment Parameters</div>
                <div className="font-semibold text-base mt-1">Generated: {company.assessedOn}</div>
                <div className="text-muted-foreground mt-0.5">Analyst: {company.analyst}</div>
              </div>
            </div>
          </section>

          {/* Section 1: Executive Summary */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2">01 Executive Summary</h3>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground print:text-black">
              <p>
                OpsArchitect AI has completed an operational diagnostics audit on {company.name}. The company exhibits 
                an Operational Health Score of {computed.healthScore}/100 and an AI Readiness Score of {computed.readinessScore}/100.
              </p>
              <p>
                The organizational model operates on {company.departments} departments. Diagnostics verify that the primary 
                impediments to scale are not software systems—there are {dbState.diagnostics.find(d => d.id === 'software')?.captured.length || 7} core software packages 
                deployed—but process misalignment. Gaps include {computed.computedBottlenecks.filter(b => b.priority === "Critical" && !b.resolved).length} critical bottlenecks 
                involving duplicated approvals and unowned workflow stages.
              </p>
              <p>
                <strong>AI Readiness Verdict:</strong> The organisation is currently scored at <strong>{computed.readinessScore}/100</strong>, which is 
                {" "}{computed.isAiReady ? "ABOVE" : "BELOW"} the standard safety threshold of {READINESS_THRESHOLD} for automation. 
                {computed.isAiReady 
                  ? " The operating structure is stable. We authorize proceeding with the automation blueprint."
                  : " Automating workflows in the current state would freeze inefficient paths into permanent software architecture. Remediation is required."}
              </p>
            </div>
          </section>

          {/* Section 2: Diagnostics Index */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2">02 Diagnostic Area Assessments</h3>
            <div className="mt-4 divide-y divide-border">
              {dbState.diagnostics.map((diag) => (
                <div key={diag.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex justify-between items-baseline">
                    <span className="font-medium text-sm text-foreground print:text-black">{diag.title}</span>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{diag.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 print:text-black">{diag.question}</p>
                  {diag.captured.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {diag.captured.map((c, i) => (
                        <span key={i} className="border border-border bg-muted/5 font-mono text-[10px] px-2 py-0.5 text-muted-foreground print:text-black">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: RACI Ownership Matrix */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2">03 Accountability Matrix (RACI)</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/5 font-semibold text-muted-foreground print:text-black">
                    <th className="p-3">Workflow Step</th>
                    <th className="p-3">Process (R)</th>
                    <th className="p-3">Decision (A)</th>
                    <th className="p-3">Data (C)</th>
                    <th className="p-3">KPI (I)</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dbState.ownership.map((r, i) => (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-secondary/5">
                      <td className="p-3 font-medium text-foreground print:text-black">{r.step}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.processOwner}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.decisionOwner}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.dataOwner}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.kpiOwner}</td>
                      <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground print:text-black">
                        {ownershipIssueLabel[r.issue] || "Clear"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 4: Operational Bottlenecks */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2">04 Operational Bottlenecks &amp; Root Causes</h3>
            <div className="mt-4 space-y-6">
              {activeBottlenecks.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No active bottlenecks found. The operating model is stable.</p>
              ) : (
                activeBottlenecks.map((b, i) => (
                  <div key={i} className="border border-border p-4 rounded bg-muted/5 print:bg-white print:text-black">
                    <div className="flex justify-between items-baseline border-b border-border pb-2">
                      <h4 className="font-semibold text-sm text-foreground print:text-black">{b.title}</h4>
                      <span className="font-mono text-[9px] uppercase text-signal-bad">{b.priority}</span>
                    </div>
                    <dl className="mt-3 grid gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="label-eyebrow text-[9px]">Impact</dt>
                        <dd className="mt-0.5 text-muted-foreground print:text-black">{b.impact}</dd>
                      </div>
                      <div>
                        <dt className="label-eyebrow text-[9px]">Root Cause</dt>
                        <dd className="mt-0.5 text-muted-foreground print:text-black">{b.rootCause}</dd>
                      </div>
                      <div>
                        <dt className="label-eyebrow text-[9px]">Remediation Recommendation</dt>
                        <dd className="mt-0.5 font-medium text-foreground print:text-black">{b.recommendation}</dd>
                      </div>
                    </dl>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Section 5: AI Readiness Pillars */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2">05 AI Readiness Pillars Profile</h3>
            <div className="mt-4 space-y-4">
              {computed.dimensions.map((d) => (
                <div key={d.label} className="grid grid-cols-[140px_1fr_40px] items-center gap-4 border-b border-border pb-3 last:border-0">
                  <div className="text-xs font-semibold">{d.label}</div>
                  <div className="text-xs text-muted-foreground print:text-black pr-4">
                    {d.comment}
                  </div>
                  <div className="font-mono text-xs font-bold text-right">{d.score}</div>
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* Sidebar Summary Widget (Print hidden) */}
        <div className="space-y-4 print:hidden">
          <section className="panel p-6">
            <div className="label-eyebrow">Document Checklist</div>
            <div className="mt-4 space-y-4">
              {reportSections.map((s, i) => (
                <div key={s.title} className="flex justify-between items-baseline border-b border-border pb-2 last:border-0 last:pb-0">
                  <div className="flex gap-2 items-baseline">
                    <span className="font-mono text-[10px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-xs font-medium text-foreground">{s.title}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[9px] text-muted-foreground">pp. {s.pages}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel p-6">
            <div className="label-eyebrow">90-day transformation plan</div>
            <div className="mt-4 space-y-5">
              {roadmap.map((p) => (
                <div key={p.phase} className="border-l-2 border-accent pl-4">
                  <div className="font-mono text-[9px] text-muted-foreground">{p.phase}</div>
                  <div className="text-xs font-semibold">{p.title}</div>
                  <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                    {p.points.map((pt) => (
                      <li key={pt}>· {pt}</li>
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