import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import { computeMetrics, type RoleKey } from "@/lib/scoring";
import { reportSections, roadmap, ownershipIssueLabel, READINESS_THRESHOLD } from "@/lib/ops-data";
import { DEFAULT_FRICTION_BREAKDOWN, getCostOfFrictionSummary } from "@/lib/cost-of-friction/engine";
import { DEFAULT_AUTOMATION_CANDIDATES, evaluateAutomationGate } from "@/lib/governance/automation-gate";
import { DEFAULT_PROCESS_REALITY_ASSESSMENTS } from "@/lib/process-reality/engine";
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
  Lock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Scale,
} from "lucide-react";

const TITLE = "Executive Operational Readiness Report — OpsArchitect AI";
const DESC =
  "Board-level decision instrument: Overall Readiness, Top Operational Risks, Decision Bottlenecks, DO NOT AUTOMATE YET, 90-Day Intervention Plan, and Evidence Quality.";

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
  const [expandedFrictionIdx, setExpandedFrictionIdx] = useState<number | null>(null);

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
  const activeBottlenecks = computed.computedBottlenecks.filter((b) => !b.resolved);
  const gov = computed.governanceSummary;
  const decisionQual = computed.decisionQuality;
  const risks = computed.operationalRisks;
  const frictionSummary = getCostOfFrictionSummary(undefined, dbState);
  const gateData = evaluateAutomationGate(undefined, dbState);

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
        `opsarchitect_executive_report_${company.name.replace(/\s+/g, "_")}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Excel executive report exported successfully.");
    } catch (err) {
      toast.error("Failed to export Excel report.");
    }
  };

  return (
    <AppShell>
      <PageHeader
        module="Crown Jewel — Board-Level Instrument"
        title="Executive Operational Readiness Report"
        intro="An operating-model and decision-intelligence instrument for the Board, CEO, COO, CFO, and Executive Leadership. Identifies operational risks before they become expensive."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 rounded border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="size-3.5 text-emerald-500" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      <div className="space-y-10 px-6 py-8 md:px-10 max-w-6xl mx-auto">
        {/* CHAPTER 1: Executive Cover Page & Overall Readiness */}
        <section className="panel p-8 bg-card border-l-4 border-l-accent space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-border pb-6">
            <div className="space-y-2">
              <span className="label-eyebrow text-accent">Chapter 01 · Board Executive Summary</span>
              <h2 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {company.name}
              </h2>
              <p className="text-xs text-muted-foreground font-mono">
                Assessed On: {company.assessedOn} · Headcount: {company.headcount} · Departments: {company.departments} · Lead Analyst: {company.analyst}
              </p>
            </div>

            <div className="flex items-center gap-4 text-right font-mono">
              <div className="p-4 rounded-xl bg-background/60 border border-border">
                <span className="text-[10px] text-muted-foreground uppercase block">Operational Health</span>
                <span className="text-3xl font-bold text-foreground">{computed.healthScore}</span>
                <span className="text-xs text-muted-foreground"> / 100</span>
              </div>
              <div className="p-4 rounded-xl bg-background/60 border border-border">
                <span className="text-[10px] text-muted-foreground uppercase block">AI Readiness Gate</span>
                <span className={`text-3xl font-bold ${computed.isAiReady ? "text-signal-good" : "text-signal-bad"}`}>
                  {computed.readinessScore}
                </span>
                <span className="text-xs text-muted-foreground"> / 65 Target</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-sm text-foreground">Executive Thesis</h3>
            <p className="text-xs leading-relaxed text-muted-foreground font-medium">
              {company.name} operates a capable but structurally constrained operating model. Throughput delays are not caused by lack of technology; they stem from fragmented decision rights at the point of action, redundant secondary approval loops between Sales and Finance, and unowned handoffs between core systems. Commissioning AI automation before remediating these governance fundamentals would encode existing defects and accelerate friction.
            </p>
          </div>

          {/* Section 19 — Board-Level Strategic Interpretation View */}
          <div className="pt-4 border-t border-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-accent font-mono uppercase">
                Section 19 · Board-Level Executive Interpretation
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                9 Core Strategic Inquiries
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">1. What is Broken?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  Unowned process handoffs, duplicate pricing sign-offs, and manual SAP re-keying.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">2. Who Owns It?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  Fragmented across {gov.unresolvedOwnershipCount} steps with conflicting or absent decision authority.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">3. Why Is It Happening?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  Informal shadow lanes (WhatsApp) and undocumented commercial concession precedents.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-warn uppercase font-bold block">4. What Does It Cost?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  Est. £{frictionSummary.totalEstimatedAnnualFriction.toLocaleString()}/yr across delay, rework, and labor duplication.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">5. What Is the Risk?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  {gov.criticalRisksCount} critical operational vulnerabilities; automating now accelerates margin leaks.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">6. What Should We Fix First?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  Consolidate pricing approval under single authority and assign clear SAP ingestion ownership.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">7. What NOT to Automate?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  {gateData.blockedCount} high-risk workflows (commercial discounting &amp; prior auth) are hard-blocked.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">8. What to Automate Safely?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  {gateData.greenCount} low-consequence processes (3-way PO invoice reconciliation) under human oversight.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">9. Expected Outcome?</span>
                <p className="text-muted-foreground text-xs leading-snug">
                  £{(computed.measurableOutcomes.estimatedAnnualCostReduction / 1000).toFixed(0)}k savings, {computed.measurableOutcomes.decisionTimeReductionDays}d faster turnaround, {computed.measurableOutcomes.riskReductionPercent}% risk reduction.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CHAPTER 2: Top 5 Operational Risks & Top 5 Decision Bottlenecks */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="panel p-6 bg-card space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="size-4 text-signal-bad" />
                <h3 className="font-bold text-sm text-foreground">Top Operational Risks</h3>
              </div>
              <span className="text-[10px] font-mono text-signal-bad font-semibold">
                {risks.filter((r) => r.level === "High").length} High Severity
              </span>
            </div>

            <div className="space-y-3">
              {risks.slice(0, 5).map((risk, i) => (
                <div key={risk.id || i} className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">{risk.title}</span>
                    <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                      risk.level === "High" ? "bg-signal-bad/15 text-signal-bad" : "bg-signal-warn/15 text-signal-warn"
                    }`}>
                      {risk.level}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">{risk.businessImpact}</p>
                  <div className="pt-1 flex justify-between text-[10px] font-mono">
                    <span className="text-muted-foreground">Owner: <strong className="text-foreground">{risk.owner}</strong></span>
                    <span className="text-signal-bad font-semibold">{risk.costOfInaction}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-6 bg-card space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Target className="size-4 text-accent" />
                <h3 className="font-bold text-sm text-foreground">Top Decision Bottlenecks</h3>
              </div>
              <span className="text-[10px] font-mono text-accent font-semibold">
                {activeBottlenecks.length} Open Bottlenecks
              </span>
            </div>

            <div className="space-y-3">
              {activeBottlenecks.slice(0, 5).map((b, i) => (
                <div key={b.id || i} className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">{b.title}</span>
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      {b.priority}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">{b.impact}</p>
                  <div className="pt-1 text-[10px] text-accent">
                    <strong>Root Cause:</strong> {b.rootCause}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CHAPTER 3: Crown Jewel — "DO NOT AUTOMATE YET" Blocked Processes */}
        <section className="panel p-6 bg-card border border-signal-bad/40 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="inline-flex items-center gap-2 text-signal-bad font-mono text-xs font-bold uppercase">
                <Lock className="size-4" />
                <span>Core Differentiator · Risk-Based Gate</span>
              </div>
              <h3 className="text-xl font-bold text-foreground mt-1">
                DO NOT AUTOMATE YET Dossiers
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                The platform protects capital by explicitly blocking automation on processes with unstable decision rights or high failure risk.
              </p>
            </div>

            <span className="px-3 py-1 rounded bg-signal-bad text-white font-mono text-xs font-bold uppercase">
              {gateData.blockedCount} Processes Blocked
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {gateData.blockedProcesses.map((proc) => (
              <div key={proc.id} className="p-5 rounded-xl border border-signal-bad/30 bg-signal-bad/5 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-signal-bad/20 pb-2">
                  <h4 className="font-bold text-foreground text-sm">{proc.processName}</h4>
                  <span className="font-mono text-[10px] text-signal-bad font-bold uppercase">
                    Risk: {proc.automationRiskScore}/100
                  </span>
                </div>

                <div className="space-y-1.5">
                  <strong className="text-signal-bad font-mono text-[10px] uppercase block">Why Automation Is Blocked:</strong>
                  <ul className="space-y-1 text-foreground list-disc list-inside leading-relaxed text-[11px]">
                    {proc.blockedReasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded bg-background/80 border border-border space-y-1">
                  <strong className="text-accent font-mono text-[10px] uppercase block">Required Remediation:</strong>
                  <ul className="space-y-1 text-muted-foreground list-disc list-inside text-[11px]">
                    {proc.requiredRemediations.map((rem, i) => (
                      <li key={i}>{rem}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CHAPTER 4: Transparent Cost of Friction Breakdown */}
        <section className="panel p-6 bg-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="inline-flex items-center gap-2 text-signal-good font-mono text-xs font-bold uppercase">
                <DollarSign className="size-4" />
                <span>Defensible Financial Modeling</span>
              </div>
              <h3 className="text-xl font-bold text-foreground mt-1">
                Cost of Operational Friction Breakdown
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Every financial estimate exposes its exact input, assumption, and calculation formula.
              </p>
            </div>

            <div className="text-right font-mono">
              <span className="text-[10px] text-muted-foreground uppercase block">Total Estimated Annual Friction</span>
              <span className="text-2xl font-bold text-signal-bad">
                £{frictionSummary.totalEstimatedAnnualFriction.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {frictionSummary.breakdown.map((item, idx) => {
              const isExpanded = expandedFrictionIdx === idx;
              return (
                <div key={idx} className="rounded-lg border border-border bg-background/50 overflow-hidden text-xs">
                  <button
                    onClick={() => setExpandedFrictionIdx(isExpanded ? null : idx)}
                    className="w-full p-4 flex items-center justify-between hover:bg-secondary/40 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-foreground text-sm">{item.category}</span>
                      <span className={`px-2 py-0.5 rounded font-mono text-[9px] uppercase font-semibold ${
                        item.measurementType === "Measured"
                          ? "bg-signal-good/20 text-signal-good"
                          : item.measurementType === "Estimated"
                          ? "bg-accent/20 text-accent"
                          : "bg-signal-warn/20 text-signal-warn"
                      }`}>
                        {item.measurementType}
                      </span>
                      {item.dataTier && (
                        <span className="px-2 py-0.5 rounded font-mono text-[9px] uppercase bg-muted/30 text-muted-foreground border border-border">
                          {item.dataTier}
                        </span>
                      )}
                      {item.resolved && (
                        <span className="px-2 py-0.5 rounded font-mono text-[9px] uppercase bg-signal-good/20 text-signal-good border border-signal-good/30 font-bold">
                          Remediated
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 font-mono">
                      <span className="font-bold text-foreground text-sm">£{item.amount.toLocaleString()}</span>
                      {isExpanded ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-4 border-t border-border bg-card/40 space-y-3 text-[11px]">
                      <div>
                        <strong className="text-muted-foreground text-[10px] uppercase block">Input:</strong>
                        <p className="text-foreground mt-0.5">{item.input}</p>
                      </div>

                      <div>
                        <strong className="text-muted-foreground text-[10px] uppercase block">Assumptions:</strong>
                        <ul className="space-y-0.5 text-muted-foreground list-disc list-inside mt-0.5">
                          {item.assumptions.map((asm, i) => (
                            <li key={i}>{asm}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-2.5 rounded bg-background border border-border font-mono space-y-1">
                        <div>
                          <strong className="text-accent text-[9px] uppercase block">Formula:</strong>
                          <span className="text-foreground">{item.formula}</span>
                        </div>
                        {item.calculation && (
                          <div className="pt-1 border-t border-border/50">
                            <strong className="text-signal-good text-[9px] uppercase block">Arithmetic Calculation:</strong>
                            <span className="text-foreground text-[10px]">{item.calculation}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-between text-[10px] text-muted-foreground font-mono pt-1">
                        <span>Evidence Quality: <strong className="text-foreground">{item.evidenceQuality}</strong></span>
                        <span>Confidence Level: <strong className="text-foreground">{item.confidenceLevel}</strong></span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* CHAPTER 5: 90-Day Intervention Plan */}
        <section className="panel p-6 bg-card space-y-6">
          <div className="border-b border-border pb-4">
            <span className="label-eyebrow text-accent">Chapter 05 · Transformation Roadmap</span>
            <h3 className="text-xl font-bold text-foreground mt-1">
              90-Day Operational Intervention Plan
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Only recommend automation after the operating model is stabilized and ownership is validated.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3 text-xs">
            <div className="p-5 rounded-xl border border-border bg-background/60 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-bold text-foreground font-mono">PHASE 1 (Days 0–30)</span>
                <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-accent/20 text-accent uppercase font-bold">
                  Diagnose
                </span>
              </div>
              <strong className="text-accent text-xs block">Clarify Ownership &amp; Decision Rights</strong>
              <ul className="space-y-2 text-muted-foreground text-[11px] list-disc list-inside">
                <li>Name a single accountable owner for order entry.</li>
                <li>Publish delegated authority matrix for pricing.</li>
                <li>Retire 9 meetings that produce no decisions.</li>
                <li>Establish baseline operational signals.</li>
              </ul>
            </div>

            <div className="p-5 rounded-xl border border-border bg-background/60 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-bold text-foreground font-mono">PHASE 2 (Days 31–60)</span>
                <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-signal-warn/20 text-signal-warn uppercase font-bold">
                  Remediate
                </span>
              </div>
              <strong className="text-signal-warn text-xs block">Fix Handoffs &amp; Latency Loops</strong>
              <ul className="space-y-2 text-muted-foreground text-[11px] list-disc list-inside">
                <li>Collapse redundant secondary Finance approvals.</li>
                <li>Declare SAP as single customer master.</li>
                <li>Create sanctioned expedite lane to retire WhatsApp shadow path.</li>
                <li>Configure leading indicators for turnaround delays.</li>
              </ul>
            </div>

            <div className="p-5 rounded-xl border border-border bg-background/60 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="font-bold text-foreground font-mono">PHASE 3 (Days 61–90)</span>
                <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-signal-good/20 text-signal-good uppercase font-bold">
                  Validate
                </span>
              </div>
              <strong className="text-signal-good text-xs block">Measure &amp; Gate Automation</strong>
              <ul className="space-y-2 text-muted-foreground text-[11px] list-disc list-inside">
                <li>Re-run AI Readiness Assessment (Target &gt;65).</li>
                <li>Validate £180k+ in recovered decision time.</li>
                <li>Evaluate 10-dimension Risk Gate for automation candidates.</li>
                <li>Commission pilot automation on clean processes only.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* CHAPTER 6: Evidence Quality & Confidence Layer */}
        <section className="panel p-6 bg-card space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Scale className="size-4 text-accent" />
              <h3 className="font-bold text-sm text-foreground">Evidence Quality &amp; Confidence Governance</h3>
            </div>
            <span className="font-mono text-muted-foreground text-[11px]">
              Evidence Quality: <strong className="text-signal-good">HIGH</strong> · Confidence: <strong className="text-signal-good">88%</strong>
            </span>
          </div>

          <p className="text-muted-foreground leading-relaxed text-[11px]">
            In accordance with enterprise governance principles, calculated readiness and financial indices are grounded in explicit diagnostic interview data, RACI matrix step ownership audits, and measured process timestamps. Future releases support benchmark baselines against anonymized peer industry cohorts.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
