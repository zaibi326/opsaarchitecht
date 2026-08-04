import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { reportSections, roadmap, ownershipIssueLabel, READINESS_THRESHOLD } from "@/lib/ops-data";
import { toast } from "sonner";
import {
  Printer,
  Download,
  FileText,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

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
  const company = dbState?.company || {
    name: "Enterprise Organisation",
    headcount: 0,
    departments: 0,
    analyst: "Analyst Desk",
    assessedOn: new Date().toLocaleDateString("en-GB"),
  };
  const ownershipList = dbState?.ownership || [];
  const diagnosticsList = dbState?.diagnostics || [];
  const activeBottlenecks = computed.computedBottlenecks.filter((b) => !b.resolved);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    try {
      let csv = "Section,Metric/Step,Score/Value,Status/Owner\n";
      // 1. General Scores
      csv += `Readiness,Overall Score,${computed.readinessScore},${computed.isAiReady ? "Ready" : "Not Ready"}\n`;
      csv += `Health,Operational Health,${computed.healthScore},-\n`;

      // 2. Ownership RACI
      ownershipList.forEach((r) => {
        csv += `RACI Step,${r.step.replace(/,/g, " ")},${r.decisionOwner.replace(/,/g, " ")},${r.issue}\n`;
      });

      // 3. Bottlenecks
      computed.computedBottlenecks.forEach((b) => {
        csv += `Bottleneck,${b.title.replace(/,/g, " ")},${b.priority},${b.resolved ? "Resolved" : "Active"}\n`;
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute(
        "download",
        `opsarchitect_audit_report_${company.name.replace(/\s+/g, "_")}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Excel report exported successfully.");
    } catch (err) {
      toast.error("Failed to export Excel report.");
    }
  };

  const handleExportWord = () => {
    try {
      const html = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><title>Executive Diagnostic Report</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333333; }
          h1 { color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 8px; font-size: 24pt; }
          h2 { color: #1e293b; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 30px; font-size: 16pt; }
          h3 { color: #334155; font-size: 13pt; margin-top: 15px; }
          table { border-collapse: collapse; width: 100%; margin: 20px 0; }
          th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 10pt; }
          th { background-color: #f8fafc; font-weight: bold; color: #1e293b; }
          .highlight { font-weight: bold; color: #2563eb; }
          ul { margin-top: 5px; }
          li { margin-bottom: 8px; font-size: 10.5pt; }
        </style>
        </head>
        <body>
          <h1>${company.name} - Executive Diagnostics Report</h1>
          <p><strong>Generated on:</strong> ${company.assessedOn}</p>
          <p><strong>Analyst Desk:</strong> ${company.analyst}</p>
          <p><strong>Headcount:</strong> ${company.headcount} employees | <strong>Departments:</strong> ${company.departments}</p>
          
          <h2>1. Executive Summary</h2>
          <p>Overall Operational Health Score: <span class="highlight">${computed.healthScore}/100</span></p>
          <p>Overall AI Readiness Score: <span class="highlight">${computed.readinessScore}/100</span> (Threshold: ${READINESS_THRESHOLD})</p>
          <p>Current Status: <strong>${computed.isAiReady ? "Approved for Automation" : "Remediation Phase Active"}</strong></p>
          
          <h2>2. Accountability Matrix (RACI)</h2>
          <table>
            <thead>
              <tr>
                <th>Workflow Step</th>
                <th>Process Owner (R)</th>
                <th>Decision Owner (A)</th>
                <th>Data Owner (C)</th>
                <th>KPI Owner (I)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${ownershipList
                .map(
                  (r) => `
                <tr>
                  <td>${r.step}</td>
                  <td>${r.processOwner}</td>
                  <td>${r.decisionOwner}</td>
                  <td>${r.dataOwner}</td>
                  <td>${r.kpiOwner}</td>
                  <td>${r.issue}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
          
          <h2>3. Active Operational Bottlenecks</h2>
          <ul>
            ${computed.computedBottlenecks
              .filter((b) => !b.resolved)
              .map(
                (b) => `
              <li><strong>[${b.priority}] ${b.title}:</strong> ${b.impact} (Root cause: ${b.rootCause})</li>
            `,
              )
              .join("")}
          </ul>
        </body>
        </html>
      `;

      const blob = new Blob([html], { type: "application/msword" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute(
        "download",
        `opsarchitect_audit_report_${company.name.replace(/\s+/g, "_")}.doc`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Word report exported successfully.");
    } catch (err) {
      toast.error("Failed to export Word report.");
    }
  };

  return (
    <AppShell>
      {/* Page Header (hidden in print) */}
      <div className="print:hidden border-b border-border">
        <PageHeader
          module="Module 08 — Executive Report"
          title="Board-ready operational audit."
          intro={`A comprehensive operational diagnostic assessment for ${company.name}, compiled dynamically. Export to board-ready files below.`}
          actions={
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handlePrint}
                className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="size-3.5" />
                <span>PDF Print</span>
              </button>
              <button
                onClick={handleExportWord}
                className="border border-border bg-card hover:bg-secondary px-4 py-2 text-xs font-semibold rounded transition-all cursor-pointer text-foreground flex items-center gap-1.5"
              >
                <Download className="size-3.5" />
                <span>Export Word (.doc)</span>
              </button>
              <button
                onClick={handleExportExcel}
                className="border border-border bg-card hover:bg-secondary px-4 py-2 text-xs font-semibold rounded transition-all cursor-pointer text-foreground flex items-center gap-1.5"
              >
                <FileSpreadsheet className="size-3.5" />
                <span>Export Excel (.csv)</span>
              </button>
            </div>
          }
        />
      </div>

      {/* Main Report layout */}
      <div className="grid gap-6 px-6 py-10 md:px-10 lg:grid-cols-[1fr_360px] print:grid-cols-1 print:p-0 bg-background text-foreground transition-colors duration-200">
        {/* Printable Document Sheet */}
        <div className="space-y-10 print:space-y-16 print:bg-white print:text-black">
          {/* Cover Page (Print only) */}
          <section className="hidden print:flex flex-col justify-between h-[1000px] border-b-2 border-border p-16">
            <div>
              <div className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                OpsArchitect AI Diagnostic Engine
              </div>
              <h1 className="text-5xl font-bold mt-20 leading-tight text-foreground">
                {company.name}
              </h1>
              <h2 className="text-2xl text-muted-foreground mt-4">
                Operational Diagnostics &amp; AI Readiness Report
              </h2>
            </div>

            <div className="border-t border-border pt-10 grid grid-cols-2 gap-6 text-sm">
              <div>
                <div className="label-eyebrow">Assessed Organisation</div>
                <div className="font-semibold text-base mt-1">{company.name}</div>
                <div className="text-muted-foreground mt-0.5">
                  {company.headcount} Employees · {company.departments} Departments
                </div>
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
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Layers className="size-4 text-accent" />
              <h3 className="label-eyebrow text-foreground">01 Executive Summary</h3>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground print:text-black font-medium">
              <p>
                OpsArchitect AI has completed an operational diagnostics audit on {company.name}.
                The company exhibits an Operational Health Score of{" "}
                <strong>{computed.healthScore}/100</strong> and an AI Readiness Score of{" "}
                <strong>{computed.readinessScore}/100</strong>.
              </p>
              <p>
                The organizational model operates on {company.departments} departments. Diagnostics
                verify that the primary impediments to scale are not software systems—there are{" "}
                {diagnosticsList.find((d) => d.id === "software")?.captured?.length || 7} core
                software packages deployed—but process misalignment. Gaps include{" "}
                {
                  computed.computedBottlenecks.filter(
                    (b) => b.priority === "Critical" && !b.resolved,
                  ).length
                }{" "}
                critical bottlenecks involving duplicated approvals and unowned workflow stages.
              </p>

              <div className="mt-4 p-4 rounded bg-secondary/30 border border-border flex items-start gap-3">
                {computed.isAiReady ? (
                  <>
                    <ShieldCheck className="size-5 text-signal-good shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-foreground block">
                        AI Readiness Verdict: Threshold Cleared
                      </strong>
                      <span className="text-xs text-muted-foreground">
                        The operating structure is stable. We authorize proceeding with the
                        automation blueprint.
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="size-5 text-signal-warn shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-foreground block">
                        AI Readiness Verdict: Remediation Required
                      </strong>
                      <span className="text-xs text-muted-foreground">
                        Automating workflows in the current state would freeze inefficient paths
                        into permanent software. Remediation is required.
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Diagnostics Index */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              02 Diagnostic Area Assessments
            </h3>
            <div className="mt-4 divide-y divide-border">
              {diagnosticsList.map((diag) => (
                <div key={diag.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold text-sm text-foreground print:text-black">
                      {diag.title}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                      {diag.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 print:text-black font-medium">
                    {diag.question}
                  </p>
                  {(diag.captured?.length || 0) > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {diag.captured.map((c: string, i: number) => (
                        <span
                          key={i}
                          className="border border-border bg-muted/5 font-mono text-[10px] px-2.5 py-1 rounded text-muted-foreground print:text-black"
                        >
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
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              03 Accountability Matrix (RACI)
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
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
                  {ownershipList.map((r, i) => (
                    <tr
                      key={i}
                      className="border-b border-border last:border-0 hover:bg-secondary/5"
                    >
                      <td className="p-3 font-semibold text-foreground print:text-black">
                        {r.step}
                      </td>
                      <td className="p-3 text-muted-foreground print:text-black font-medium">
                        {r.processOwner}
                      </td>
                      <td className="p-3 text-muted-foreground print:text-black font-medium">
                        {r.decisionOwner}
                      </td>
                      <td className="p-3 text-muted-foreground print:text-black font-medium">
                        {r.dataOwner}
                      </td>
                      <td className="p-3 text-muted-foreground print:text-black font-medium">
                        {r.kpiOwner}
                      </td>
                      <td className="p-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground print:text-black">
                        {ownershipIssueLabel[r.issue as keyof typeof ownershipIssueLabel] || "Clear"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 4: Operational Bottlenecks */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              04 Operational Bottlenecks &amp; Root Causes
            </h3>
            <div className="mt-4 space-y-6">
              {activeBottlenecks.length === 0 ? (
                <p className="text-sm text-muted-foreground italic font-medium">
                  No active bottlenecks found. The operating model is stable.
                </p>
              ) : (
                activeBottlenecks.map((b, i) => (
                  <div
                    key={i}
                    className="border border-border p-4 rounded bg-muted/5 print:bg-white print:text-black space-y-2"
                  >
                    <div className="flex justify-between items-baseline border-b border-border/60 pb-2">
                      <h4 className="font-bold text-sm text-foreground print:text-black">
                        {b.title}
                      </h4>
                      <span className="font-mono text-[9px] uppercase text-signal-bad font-semibold">
                        {b.priority}
                      </span>
                    </div>
                    <div className="grid gap-x-4 gap-y-3 text-xs sm:grid-cols-3 pt-1">
                      <div>
                        <span className="label-eyebrow text-[9px]">Impact</span>
                        <p className="mt-0.5 text-muted-foreground print:text-black font-medium">
                          {b.impact}
                        </p>
                      </div>
                      <div>
                        <span className="label-eyebrow text-[9px]">Root Cause</span>
                        <p className="mt-0.5 text-muted-foreground print:text-black font-medium">
                          {b.rootCause}
                        </p>
                      </div>
                      <div>
                        <span className="label-eyebrow text-[9px]">AI Recommendation</span>
                        <p className="mt-0.5 font-semibold text-foreground print:text-black">
                          {b.recommendation}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Section 5: AI Readiness Pillars */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page">
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              05 AI Readiness Pillars Profile
            </h3>
            <div className="mt-4 space-y-4">
              {computed.dimensions.map((d) => (
                <div
                  key={d.label}
                  className="grid grid-cols-[140px_1fr_40px] items-center gap-4 border-b border-border pb-3 last:border-0"
                >
                  <div className="text-xs font-bold text-foreground">{d.label}</div>
                  <div className="text-xs text-muted-foreground print:text-black pr-4 font-medium">
                    {d.comment}
                  </div>
                  <div className="font-mono text-xs font-bold text-right text-foreground">
                    {d.score}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Summary Widget (Print hidden) */}
        <div className="space-y-4 print:hidden">
          <section className="panel p-6 bg-card">
            <div className="label-eyebrow">Document Checklist</div>
            <div className="mt-4 space-y-4">
              {reportSections.map((s, i) => (
                <div
                  key={s.title}
                  className="flex justify-between items-baseline border-b border-border pb-2 last:border-0 last:pb-0"
                >
                  <div className="flex gap-2 items-baseline">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xs font-semibold text-foreground">{s.title}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[9px] text-muted-foreground">pp. {s.pages}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel p-6 bg-card">
            <div className="label-eyebrow">90-day transformation plan</div>
            <div className="mt-4 space-y-5">
              {roadmap.map((p) => (
                <div key={p.phase} className="border-l-2 border-accent pl-4 space-y-1">
                  <div className="font-mono text-[9px] text-muted-foreground font-semibold">
                    {p.phase}
                  </div>
                  <div className="text-xs font-bold text-foreground">{p.title}</div>
                  <ul className="space-y-1 text-[11px] text-muted-foreground font-medium">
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
