import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import { computeMetrics, type RoleKey } from "@/lib/scoring";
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
  Target,
  Building2,
  DollarSign,
  ShieldAlert,
} from "lucide-react";

const TITLE = "Executive Governance Report — OpsArchitect AI";
const DESC =
  "A board-ready operational decision intelligence report: Executive Governance Summary, Decision Quality, Operational Risk, RACI Ownership, and Priority Actions.";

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
  const [activeRole, setActiveRole] = useState<RoleKey>("CEO");

  useEffect(() => {
    const savedRole = (localStorage.getItem("executive_role") as RoleKey) || "CEO";
    setActiveRole(savedRole);

    const handleRoleChange = () => {
      const updated = (localStorage.getItem("executive_role") as RoleKey) || "CEO";
      setActiveRole(updated);
    };

    window.addEventListener("executive_role_changed", handleRoleChange);
    return () => window.removeEventListener("executive_role_changed", handleRoleChange);
  }, []);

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

  const computed = computeMetrics(dbState, activeRole);
  const company = dbState?.company || {
    name: "Enterprise Organisation",
    headcount: 480,
    departments: 7,
    analyst: "Analyst Desk",
    assessedOn: new Date().toLocaleDateString("en-GB"),
  };
  const ownershipList = dbState?.ownership || [];
  const diagnosticsList = dbState?.diagnostics || [];
  const activeBottlenecks = computed.computedBottlenecks.filter((b) => !b.resolved);
  const gov = computed.governanceSummary;
  const decisionQual = computed.decisionQuality;
  const risks = computed.operationalRisks;
  const outcomes = computed.measurableOutcomes;

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    try {
      let csv = "Section,Metric/Step,Score/Value,Status/Owner\n";
      csv += `Executive Summary,Operational Health,${computed.healthScore},${computed.healthScore >= 75 ? "Healthy" : "Needs Alignment"}\n`;
      csv += `Executive Summary,Decision Quality,${decisionQual.score},${decisionQual.score >= 70 ? "High Velocity" : "Friction Active"}\n`;
      csv += `Executive Summary,Governance Index,${gov.healthScore},${gov.criticalRisksCount} Critical Risks\n`;
      csv += `Executive Summary,AI Readiness,${computed.readinessScore},${computed.isAiReady ? "Ready" : "Gated"}\n`;

      ownershipList.forEach((r) => {
        csv += `RACI Step,${r.step.replace(/,/g, " ")},${r.decisionOwner.replace(/,/g, " ")},${r.issue}\n`;
      });

      risks.forEach((rk) => {
        csv += `Operational Risk,${rk.title.replace(/,/g, " ")},${rk.level},${rk.owner.replace(/,/g, " ")}\n`;
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute(
        "download",
        `opsarchitect_governance_report_${company.name.replace(/\s+/g, "_")}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Excel governance report exported successfully.");
    } catch (err) {
      toast.error("Failed to export Excel report.");
    }
  };

  const handleExportWord = () => {
    try {
      const html = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><title>Executive Governance Report</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333333; }
          h1 { color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 8px; font-size: 24pt; }
          h2 { color: #1e293b; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 30px; font-size: 16pt; }
          table { border-collapse: collapse; width: 100%; margin: 20px 0; }
          th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 10pt; }
          th { background-color: #f8fafc; font-weight: bold; color: #1e293b; }
          .highlight { font-weight: bold; color: #2563eb; }
        </style>
        </head>
        <body>
          <h1>${company.name} — Board Executive Governance Report</h1>
          <p><strong>Generated:</strong> ${company.assessedOn} | <strong>Analyst:</strong> ${company.analyst}</p>
          <p><strong>Headcount:</strong> ${company.headcount} | <strong>Departments:</strong> ${company.departments}</p>

          <h2>1. Executive Governance Summary</h2>
          <p><strong>WHAT IS AT RISK?</strong> ${gov.boardSummary.whatIsAtRisk}</p>
          <p><strong>WHO OWNS IT?</strong> ${gov.boardSummary.whoOwnsIt}</p>
          <p><strong>WHAT HAS BEEN DONE?</strong> ${gov.boardSummary.whatHasBeenDone}</p>
          <p><strong>WHAT REMAINS?</strong> ${gov.boardSummary.whatRemains}</p>
          <p><strong>BUSINESS IMPACT:</strong> ${gov.boardSummary.businessImpact}</p>

          <h2>2. Decision Quality Breakdown</h2>
          <p>Decision Quality Score: <span class="highlight">${decisionQual.score}/100</span></p>

          <h2>3. Operational Risk Matrix</h2>
          <table>
            <thead>
              <tr>
                <th>Risk Title</th>
                <th>Level</th>
                <th>Category</th>
                <th>Impact</th>
                <th>Owner</th>
                <th>Cost of Inaction</th>
              </tr>
            </thead>
            <tbody>
              ${risks
                .map(
                  (r) => `
                <tr>
                  <td>${r.title}</td>
                  <td>${r.level}</td>
                  <td>${r.category}</td>
                  <td>${r.businessImpact}</td>
                  <td>${r.owner}</td>
                  <td>${r.costOfInaction}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>

          <h2>4. RACI Accountability Matrix</h2>
          <table>
            <thead>
              <tr>
                <th>Workflow Step</th>
                <th>Process Owner</th>
                <th>Decision Owner</th>
                <th>Issue Status</th>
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
                  <td>${r.issue}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </body>
        </html>
      `;

      const blob = new Blob([html], { type: "application/msword" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.setAttribute(
        "download",
        `opsarchitect_governance_report_${company.name.replace(/\s+/g, "_")}.doc`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Word governance report exported successfully.");
    } catch (err) {
      toast.error("Failed to export Word report.");
    }
  };

  return (
    <AppShell>
      <div className="print:hidden border-b border-border">
        <PageHeader
          module="Module 08 — Executive Governance Report"
          title="Board-Level Operational Intelligence Audit"
          intro={`A comprehensive, outcome-driven operational intelligence report for ${company.name}. Formatted for board reviews, executive leadership, and transformation governance.`}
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

      <div className="grid gap-6 px-6 py-10 md:px-10 lg:grid-cols-[1fr_360px] print:grid-cols-1 print:p-0 bg-background text-foreground transition-colors duration-200">
        <div className="space-y-10 print:space-y-16 print:bg-white print:text-black">
          {/* Cover Page (Print only) */}
          <section className="hidden print:flex flex-col justify-between h-[1000px] border-b-2 border-border p-16">
            <div>
              <div className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                OpsArchitect AI Operational Intelligence Platform
              </div>
              <h1 className="text-5xl font-bold mt-20 leading-tight text-foreground">
                {company.name}
              </h1>
              <h2 className="text-2xl text-muted-foreground mt-4">
                Executive Governance &amp; Decision Intelligence Audit
              </h2>
            </div>

            <div className="border-t border-border pt-10 grid grid-cols-2 gap-6 text-sm">
              <div>
                <div className="label-eyebrow">Assessed Enterprise</div>
                <div className="font-semibold text-base mt-1">{company.name}</div>
                <div className="text-muted-foreground mt-0.5">
                  {company.headcount} Employees · {company.departments} Departments
                </div>
              </div>
              <div>
                <div className="label-eyebrow">Audit Parameters</div>
                <div className="font-semibold text-base mt-1">Generated: {company.assessedOn}</div>
                <div className="text-muted-foreground mt-0.5">Analyst: {company.analyst}</div>
              </div>
            </div>
          </section>

          {/* Section 1: Executive Governance Summary */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-accent" />
                <h3 className="label-eyebrow text-foreground">01 Board-Level Executive Governance Summary</h3>
              </div>
              <span className="text-xs font-mono text-accent font-bold">
                Governance Index: {gov.healthScore}/100
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 text-xs">
              <div className="p-3 rounded bg-background/50 border border-border space-y-1 print:bg-white">
                <span className="label-eyebrow text-signal-bad">WHAT IS AT RISK?</span>
                <p className="text-muted-foreground print:text-black font-medium">{gov.boardSummary.whatIsAtRisk}</p>
              </div>
              <div className="p-3 rounded bg-background/50 border border-border space-y-1 print:bg-white">
                <span className="label-eyebrow text-accent">WHO OWNS IT?</span>
                <p className="text-muted-foreground print:text-black font-medium">{gov.boardSummary.whoOwnsIt}</p>
              </div>
              <div className="p-3 rounded bg-background/50 border border-border space-y-1 print:bg-white">
                <span className="label-eyebrow text-signal-good">WHAT HAS BEEN DONE?</span>
                <p className="text-muted-foreground print:text-black font-medium">{gov.boardSummary.whatHasBeenDone}</p>
              </div>
              <div className="p-3 rounded bg-background/50 border border-border space-y-1 print:bg-white">
                <span className="label-eyebrow text-signal-warn">WHAT REMAINS?</span>
                <p className="text-muted-foreground print:text-black font-medium">{gov.boardSummary.whatRemains}</p>
              </div>
              <div className="p-3 rounded bg-background/50 border border-border space-y-1 print:bg-white">
                <span className="label-eyebrow text-foreground">BUSINESS IMPACT</span>
                <p className="text-muted-foreground print:text-black font-medium">{gov.boardSummary.businessImpact}</p>
              </div>
            </div>
          </section>

          {/* Section 2: Decision Quality & Drivers */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Target className="size-4 text-accent" />
                <h3 className="label-eyebrow text-foreground">02 Decision Quality Analysis</h3>
              </div>
              <span className="text-xs font-mono font-bold text-foreground">
                Score: {decisionQual.score}/100
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              {decisionQual.drivers.map((drv, i) => (
                <div key={i} className="p-3 rounded bg-muted/5 border border-border print:bg-white">
                  <span className="font-semibold text-foreground print:text-black block">{drv.title}</span>
                  <p className="text-muted-foreground print:text-black text-xs mt-1">{drv.impact}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Operational Risk Matrix */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page space-y-4">
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              03 Operational Risk Matrix &amp; Cost of Inaction
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/5 font-semibold text-muted-foreground print:text-black">
                    <th className="p-3">Risk Title</th>
                    <th className="p-3">Level</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Business Impact</th>
                    <th className="p-3">Owner</th>
                    <th className="p-3">Cost of Inaction</th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map((rk) => (
                    <tr key={rk.id} className="border-b border-border last:border-0">
                      <td className="p-3 font-semibold text-foreground print:text-black">{rk.title}</td>
                      <td className="p-3 font-mono font-bold uppercase text-signal-bad">{rk.level}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{rk.category}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{rk.businessImpact}</td>
                      <td className="p-3 font-mono text-muted-foreground print:text-black">{rk.owner}</td>
                      <td className="p-3 font-mono font-bold text-signal-bad">{rk.costOfInaction}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 4: RACI Ownership Matrix */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page space-y-4">
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              04 RACI Ownership &amp; Accountability Grid
            </h3>
            <div className="overflow-x-auto">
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
                    <tr key={i} className="border-b border-border last:border-0">
                      <td className="p-3 font-semibold text-foreground print:text-black">{r.step}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.processOwner}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.decisionOwner}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.dataOwner}</td>
                      <td className="p-3 text-muted-foreground print:text-black">{r.kpiOwner}</td>
                      <td className="p-3 font-mono text-[9px] uppercase text-muted-foreground print:text-black">
                        {ownershipIssueLabel[r.issue as keyof typeof ownershipIssueLabel] || "Clear"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 5: AI Readiness Pillars */}
          <section className="panel p-6 md:p-8 print:border-0 print:shadow-none print:p-0 print:break-after-page space-y-4">
            <h3 className="label-eyebrow border-b border-border pb-2 text-foreground">
              05 AI Readiness Pillars Profile
            </h3>
            <div className="space-y-3">
              {computed.dimensions.map((d) => (
                <div
                  key={d.label}
                  className="grid grid-cols-[140px_1fr_40px] items-center gap-4 border-b border-border pb-3 last:border-0"
                >
                  <div className="text-xs font-bold text-foreground">{d.label}</div>
                  <div className="text-xs text-muted-foreground print:text-black font-medium">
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

        {/* Sidebar Checklist */}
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
