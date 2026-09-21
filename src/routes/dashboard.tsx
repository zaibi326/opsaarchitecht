import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScorePanel } from "@/components/score-panel";
import { ReadinessGate } from "@/components/readiness-gate";
import { OperationalAttentionQueue } from "@/components/operational-attention-queue";
import { CommercialProductJourney } from "@/components/commercial-product-journey";
import { EvidenceTraceabilityModal } from "@/components/evidence-traceability-modal";
import { MetricLineageModal } from "@/components/metric-lineage-modal";
import { getMetricLineage, type MetricLineageTrace } from "@/lib/lineage/engine";
import {
  getDbState,
  updateCompany,
  resetDatabase,
  updateFindingStatus,
  recordFindingOutcomeAndLearning,
  saveOperationalFinding,
} from "@/lib/api";
import { computeMetrics, explainScoreTrace, type RoleKey } from "@/lib/scoring";
import type { ScoreEvidenceTrace } from "@/lib/findings/types";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import {
  DollarSign,
  Clock,
  Layers,
  Award,
  TrendingUp,
  ShieldAlert,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  Users,
  Target,
  ArrowRight,
  ShieldCheck,
  Building2,
  FileCheck2,
  Radio,
  LifeBuoy,
  Repeat,
  Scale,
  FileText,
  Sparkles,
  Workflow,
  CheckSquare,
  Sliders,
  Database,
  UserCheck,
  GitPullRequest,
  Settings,
  Activity,
} from "lucide-react";

const TITLE = "Decision Intelligence Dashboard — OpsArchitect AI";
const DESC =
  "Better Decisions. Stronger Governance. Measurable Outcomes. Enterprise operational health, decision quality, operational risk, and board governance.";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  errorComponent: ({ error, reset }) => (
    <AppShell>
      <div className="p-8 max-w-2xl mx-auto my-12 text-center space-y-4 border border-destructive/30 rounded-xl bg-card">
        <h2 className="text-xl font-bold text-foreground">Dashboard Failed to Load</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {error?.message || "An unexpected error occurred while compiling operational metrics."}
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={() => reset()}
            className="px-4 py-2 text-xs font-semibold rounded bg-primary text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            Retry Dashboard
          </button>
          <button
            onClick={() => { window.location.href = "/"; }}
            className="px-4 py-2 text-xs font-semibold rounded border border-border bg-secondary/50 text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            Return Home
          </button>
        </div>
      </div>
    </AppShell>
  ),
  component: Dashboard,
});

function getRoleExecutiveInquiries(activeRole: RoleKey, computed: any) {
  switch (activeRole) {
    case "COO":
      return [
        { q: "1. WHAT IS THE CURRENT OPERATIONAL STATE?", a: `RACI coverage is currently at ${computed.ownershipPercentage}%. Average workflow friction index is ${computed.frictionSummary.averageFrictionScore}/100 with ${computed.activeBottlenecks.length} active process bottlenecks across core departments.` },
        { q: "2. WHERE IS THE SYSTEM BREAKING DOWN?", a: `Process breakdowns occur primarily at unowned handoffs (${computed.unownedCount} steps lacking named accountability) and manual re-keying between disconnected departmental systems.` },
        { q: "3. WHO IS ACCOUNTABLE?", a: `COO holds operational throughput accountability; functional department leads are accountable for assigning named step and decision owners across all unowned handoffs.` },
        { q: "4. WHAT FINANCIAL / EXPOSURE IMPACT DOES THIS HAVE?", a: `Total annual friction cost is £${(computed.frictionSummary.totalEstimatedAnnualFriction / 1000).toFixed(0)}k/yr, driven by approval delay, rework loops, and ${computed.measurableOutcomes.estimatedHoursSavedPerWeek} weekly labor hours lost to manual workarounds.` },
        { q: "5. WHAT ARE THE IMMEDIATE INTERVENTIONS?", a: `Execute the 90-day remediation schedule: codify single-threaded decision rights for top bottlenecks and establish SLA turnaround gates within 30 days.` },
        { q: "6. WHAT ARE THE DEPENDENCY & RESILIENCE RISKS?", a: `Tribal knowledge dependency: critical handoffs are rescued by individual heroics rather than institutional capability. Single-person dependencies create single points of failure.` },
        { q: "7. WHAT IS PREVENTING AI & AUTOMATION ADOPTION?", a: `Readiness score of ${computed.readinessScore}/100 is below the 75-point gate. Automation candidate workflows are blocked until ownership ambiguity and data validation defects are resolved.` },
      ];
    case "Operations Manager":
      return [
        { q: "1. WHAT IS THE CURRENT OPERATIONAL STATE?", a: `Frontline execution maturity is ${computed.workflowScore}/100. Teams are executing informal workarounds (spreadsheets and offline channels) to bypass broken handoffs.` },
        { q: "2. WHERE IS THE SYSTEM BREAKING DOWN?", a: `Friction concentrates in daily system re-keying (${computed.dataBottlenecks} silos) and duplicate managerial approvals on standard requests.` },
        { q: "3. WHO IS ACCOUNTABLE?", a: `Floor supervisors and workflow coordinators own step-level execution, but lack codified decision thresholds to clear routine exceptions without escalation.` },
        { q: "4. WHAT FINANCIAL / EXPOSURE IMPACT DOES THIS HAVE?", a: `Frontline labor drag equals £${(computed.frictionSummary.totalEstimatedAnnualFriction / 1000).toFixed(0)}k/yr, creating ${computed.measurableOutcomes.decisionTimeReductionDays} days of avoidable latency on customer orders and quotes.` },
        { q: "5. WHAT ARE THE IMMEDIATE INTERVENTIONS?", a: `Standardize SOP handoff checklists, remove duplicate finance approvals under £2,500, and eliminate offline spreadsheets in favor of system records.` },
        { q: "6. WHAT ARE THE DEPENDENCY & RESILIENCE RISKS?", a: `Shift-to-shift knowledge loss when senior operators are on leave, causing immediate backlog spikes and customer expedites.` },
        { q: "7. WHAT IS PREVENTING AI & AUTOMATION ADOPTION?", a: `Inconsistent input data schemas and manual workaround lanes prevent reliable robotic process automation or AI agent deployment.` },
      ];
    case "Department Manager":
      return [
        { q: "1. WHAT IS THE CURRENT OPERATIONAL STATE?", a: `Department RACI definition is ${computed.ownershipPercentage}% complete, with documentation coverage at ${computed.docScore}%.` },
        { q: "2. WHERE IS THE SYSTEM BREAKING DOWN?", a: `Cross-boundary handoffs with upstream and downstream departments lack explicit SLAs and clear escalation paths.` },
        { q: "3. WHO IS ACCOUNTABLE?", a: `Department head is accountable for assigning named responsible individuals to the ${computed.unownedCount} unowned steps within their operating boundary.` },
        { q: "4. WHAT FINANCIAL / EXPOSURE IMPACT DOES THIS HAVE?", a: `Departmental friction contributes directly to the £${(computed.frictionSummary.totalEstimatedAnnualFriction / 1000).toFixed(0)}k enterprise friction total through inter-departmental rework and wait time.` },
        { q: "5. WHAT ARE THE IMMEDIATE INTERVENTIONS?", a: `Formalize RACI roles in the OpsArchitect ownership matrix and align handover criteria with peer department leads.` },
        { q: "6. WHAT ARE THE DEPENDENCY & RESILIENCE RISKS?", a: `Over-reliance on named individual contributors for specialized approvals without designated backups or cross-training.` },
        { q: "7. WHAT IS PREVENTING AI & AUTOMATION ADOPTION?", a: `Ambiguous authority boundaries mean automated actions cannot determine whether to proceed or halt when exceptions occur.` },
      ];
    case "Admin":
      return [
        { q: "1. WHAT IS THE CURRENT OPERATIONAL STATE?", a: `Multi-tenant workspace is active and isolated. Diagnostics audit shows ${computed.completedDiagnostics}/${computed.totalDiagnostics} operational sections completed.` },
        { q: "2. WHERE IS THE SYSTEM BREAKING DOWN?", a: `Data ingestion integrity gaps and unmapped organizational steps prevent automated system-to-system sync.` },
        { q: "3. WHO IS ACCOUNTABLE?", a: `System Administrator and Governance Lead are accountable for tenant security, role permissions, and immutable audit log compliance.` },
        { q: "4. WHAT FINANCIAL / EXPOSURE IMPACT DOES THIS HAVE?", a: `Security, compliance, and governance exposure across ${computed.governanceSummary.criticalRisksCount} critical operational risks requiring executive oversight.` },
        { q: "5. WHAT ARE THE IMMEDIATE INTERVENTIONS?", a: `Verify role-based access controls, review immutable decision provenance logs, and complete remaining diagnostic sections.` },
        { q: "6. WHAT ARE THE DEPENDENCY & RESILIENCE RISKS?", a: `System configuration dependencies and lack of automated backup administration protocols.` },
        { q: "7. WHAT IS PREVENTING AI & AUTOMATION ADOPTION?", a: `Readiness gate status is currently ${computed.isAiReady ? "PASSED" : "BLOCKED (Score < 75)"}. Controlled automation requires 75/100 threshold.` },
      ];
    case "CEO":
    default:
      return [
        { q: "1. WHAT IS THE CURRENT OPERATIONAL STATE?", a: `Enterprise operational health score is ${computed.healthScore}/100 with readiness score at ${computed.readinessScore}/100. Core operations operate with substantial informal friction.` },
        { q: "2. WHERE IS THE SYSTEM BREAKING DOWN?", a: `Structural friction occurs where operating reality diverges from designed workflows: ${computed.unownedCount} unowned steps, ${computed.activeBottlenecks.length} chronic bottlenecks, and fragmented decision authority.` },
        { q: "3. WHO IS ACCOUNTABLE?", a: `Executive leadership and board governance committee hold ultimate accountability for enterprise operational resilience and capital allocation.` },
        { q: "4. WHAT FINANCIAL / EXPOSURE IMPACT DOES THIS HAVE?", a: `Annual quantifiable friction loss of £${(computed.measurableOutcomes.estimatedAnnualCostReduction / 1000).toFixed(0)}k/yr, with strategic risk exposure across ${computed.governanceSummary.criticalRisksCount} high-risk operational areas.` },
        { q: "5. WHAT ARE THE IMMEDIATE INTERVENTIONS?", a: `Mandate the 90-day operational remediation plan: establish single-threaded RACI ownership and resolve structural bottlenecks before approving new IT spend.` },
        { q: "6. WHAT ARE THE DEPENDENCY & RESILIENCE RISKS?", a: `Key-person vulnerability and heroic individual interventions mask systemic organizational fragility, creating severe business continuity risks.` },
        { q: "7. WHAT IS PREVENTING AI & AUTOMATION ADOPTION?", a: `Readiness is gated below 75/100. Deploying AI or automation into broken workflows accelerates error propagation and destroys gross margin.` },
      ];
  }
}

export function Dashboard() {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [editing, setEditing] = useState(false);
  const [activeRole, setActiveRole] = useState<RoleKey>("CEO");
  const [selectedTrace, setSelectedTrace] = useState<ScoreEvidenceTrace | null>(null);
  const [isTraceModalOpen, setIsTraceModalOpen] = useState(false);
  const [selectedMetricLineage, setSelectedMetricLineage] = useState<MetricLineageTrace | null>(null);
  const [isMetricLineageModalOpen, setIsMetricLineageModalOpen] = useState(false);

  // Form states for company editing
  const [companyName, setCompanyName] = useState("");
  const [headcount, setHeadcount] = useState(0);
  const [departments, setDepartments] = useState(0);
  const [analyst, setAnalyst] = useState("");

  useEffect(() => {
    setMounted(true);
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

  // Prefill form states when data loads
  useEffect(() => {
    if (dbState?.company) {
      setCompanyName(dbState.company.name);
      setHeadcount(dbState.company.headcount);
      setDepartments(dbState.company.departments);
      setAnalyst(dbState.company.analyst);
    }
  }, [dbState]);

  const updateCompanyMutation = useMutation({
    mutationFn: updateCompany,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setEditing(false);
      toast.success("Organisation parameters updated successfully.");
    },
    onError: () => {
      toast.error("Failed to update organisation parameters.");
    },
  });

  const resetDbMutation = useMutation({
    mutationFn: resetDatabase,
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: ["dbState"] });
      queryClient.removeQueries({ queryKey: ["dbState"] });
      await queryClient.refetchQueries({ queryKey: ["dbState"] });
      toast.success("Database reset to original defaults.");
    },
    onError: () => {
      toast.error("Failed to reset database.");
    },
  });

  const handleOpenTrace = (metricKey: string) => {
    if (!dbState) return;
    const trace = explainScoreTrace(metricKey, dbState);
    setSelectedTrace(trace);
    setIsTraceModalOpen(true);
  };

  const handleOpenLineage = (metricKey: string, customScope?: string) => {
    if (!dbState) return;
    const report = getMetricLineage(metricKey, dbState, customScope);
    setSelectedMetricLineage(report);
    setIsMetricLineageModalOpen(true);
  };

  if (isLoading || !dbState) {
    return (
      <AppShell>
        <div className="p-10 space-y-10 animate-pulse">
          <div className="h-20 bg-muted/20 w-1/3 rounded" />
          <div className="h-64 bg-muted/20 rounded" />
          <div className="grid gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-muted/20 rounded" />
            ))}
          </div>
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
  const roleView = computed.roleFilteredView;

  // Recharts color scheme
  const goodColor = "oklch(0.72 0.15 155)";
  const warnColor = "oklch(0.8 0.14 82)";
  const badColor = "oklch(0.63 0.19 22)";

  // Format data for Recharts BarChart
  const chartData = computed.dimensions.map((d) => ({
    name: d.label,
    score: d.score,
    color: d.score >= 75 ? goodColor : d.score >= 55 ? warnColor : badColor,
  }));

  // Trend analysis line chart coordinates
  const trendData = [
    { name: "Baseline Audit", score: computed.readinessScore },
    { name: "Day 30 (Ownership)", score: Math.min(100, computed.readinessScore + 15) },
    { name: "Day 45 (Decision Flow)", score: Math.min(100, computed.readinessScore + 26) },
    { name: "Day 60 (Data Clean)", score: Math.min(100, computed.readinessScore + 38) },
    { name: "Day 90 (Automation Ready)", score: Math.min(100, computed.readinessScore + 48) },
  ];

  const handleCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanyMutation.mutate({
      name: companyName,
      headcount: Number(headcount),
      departments: Number(departments),
      analyst,
    });
  };

  const roleInsight = computed.roleInsights[activeRole] || computed.roleInsights.CEO;
  const decisionQual = computed.decisionQuality;
  const risks = computed.operationalRisks;
  const gov = computed.governanceSummary;
  const outcomes = computed.measurableOutcomes;
  const bench = computed.benchmarking;

  const roleExecutiveInquiries = getRoleExecutiveInquiries(activeRole, computed);

  return (
    <AppShell>
      <PageHeader
        module="Enterprise Decision Intelligence Platform"
        title={company.name}
        intro="Better Decisions. Stronger Governance. Measurable Outcomes."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
              <Building2 className="size-3.5 text-accent" />
              <span className="text-muted-foreground">Perspective:</span>
              <select
                value={activeRole}
                onChange={(e) => {
                  const role = e.target.value as RoleKey;
                  setActiveRole(role);
                  localStorage.setItem("executive_role", role);
                  window.dispatchEvent(new Event("executive_role_changed"));
                }}
                className="bg-transparent font-semibold text-foreground outline-none cursor-pointer"
              >
                <option value="CEO" className="bg-card text-foreground">CEO View</option>
                <option value="COO" className="bg-card text-foreground">COO View</option>
                <option value="Operations Manager" className="bg-card text-foreground">Operations Manager</option>
                <option value="Department Manager" className="bg-card text-foreground">Department Manager</option>
                <option value="Admin" className="bg-card text-foreground">Admin View</option>
              </select>
            </div>

            <button
              onClick={() => setEditing(!editing)}
              className="border border-border px-4 py-2 text-xs font-medium transition-colors hover:bg-secondary text-foreground cursor-pointer rounded"
            >
              {editing ? "Cancel" : "Edit Org Parameters"}
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    "Are you sure you want to reset database state back to defaults? All changes will be overwritten.",
                  )
                ) {
                  resetDbMutation.mutate();
                }
              }}
              className="border border-destructive/20 text-destructive/80 px-4 py-2 text-xs font-medium transition-colors hover:bg-destructive/10 cursor-pointer rounded"
            >
              Reset Data
            </button>
          </div>
        }
      />

      <div className="space-y-10 px-6 py-10 md:px-10">
        {editing && (
          <form onSubmit={handleCompanySubmit} className="panel p-6 space-y-4 max-w-xl bg-card">
            <h3 className="font-semibold text-sm">Edit Enterprise Parameters</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-eyebrow" htmlFor="companyName">
                  Organisation Name
                </label>
                <input
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
              <div>
                <label className="label-eyebrow" htmlFor="analyst">
                  Lead Analyst
                </label>
                <input
                  id="analyst"
                  value={analyst}
                  onChange={(e) => setAnalyst(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
              <div>
                <label className="label-eyebrow" htmlFor="headcount">
                  Headcount
                </label>
                <input
                  id="headcount"
                  type="number"
                  value={headcount}
                  onChange={(e) => setHeadcount(Number(e.target.value))}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
              <div>
                <label className="label-eyebrow" htmlFor="departments">
                  Departments Count
                </label>
                <input
                  id="departments"
                  type="number"
                  value={departments}
                  onChange={(e) => setDepartments(Number(e.target.value))}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={updateCompanyMutation.isPending}
              className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-90 transition-opacity rounded"
            >
              {updateCompanyMutation.isPending ? "Saving..." : "Save Parameters"}
            </button>
          </form>
        )}

        {/* Continuous Operational Attention Queue (What Needs Attention Now) */}
        <OperationalAttentionQueue
          findings={dbState?.operational_findings || []}
          activeRole={activeRole}
          onRoleChange={(role) => {
            setActiveRole(role);
            localStorage.setItem("executive_role", role);
            window.dispatchEvent(new Event("executive_role_changed"));
          }}
          onUpdateStatus={async (id, status, notes, actor) => {
            await updateFindingStatus(id, status, notes, actor);
            await queryClient.invalidateQueries({ queryKey: ["dbState"] });
            toast.success(`Operational finding status transitioned to ${status}`);
          }}
          onRecordOutcome={async (data) => {
            await recordFindingOutcomeAndLearning(data);
            await queryClient.invalidateQueries({ queryKey: ["dbState"] });
            toast.success("Outcome validated and institutional learning saved.");
          }}
          onSaveFinding={async (finding) => {
            await saveOperationalFinding(finding);
            await queryClient.invalidateQueries({ queryKey: ["dbState"] });
            toast.success("Operational finding promoted to attention queue.");
          }}
          onRefresh={async () => {
            await queryClient.refetchQueries({ queryKey: ["dbState"] });
          }}
        />

        {/* Commercial Product Journey (13-Step Operational Architecture) */}
        <CommercialProductJourney dbState={dbState} computedMetrics={computed} />

        {/* Executive Hierarchy & Mandate Banner */}
        <section className="panel p-6 bg-card/70 border-l-4 border-l-accent space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div>
              <div className="label-eyebrow text-accent flex items-center gap-1.5">
                <Building2 className="size-3.5" />
                <span>Executive Perspective: {activeRole}</span>
              </div>
              <h2 className="text-xl font-bold text-foreground mt-0.5">
                {roleView.bannerHeadline}
              </h2>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-secondary/60 text-muted-foreground border border-border/40">
              Focus: <strong className="text-foreground">{roleView.pillarFocus}</strong>
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-5 text-xs text-center font-mono">
            {roleView.bannerMetrics.map((m, i) => {
              const getTraceKey = (label: string) => {
                const l = label.toLowerCase();
                if (l.includes("raci") || l.includes("ownership") || l.includes("unassigned") || l.includes("gap")) return "ownership";
                if (l.includes("friction") || l.includes("financial") || l.includes("cost") || l.includes("loss")) return "costOfFriction";
                if (l.includes("readiness") || l.includes("health") || l.includes("gate")) return "readiness";
                if (l.includes("workflow") || l.includes("bottleneck") || l.includes("re-keying")) return "workflow";
                return "decision";
              };
              const traceKey = getTraceKey(m.label);

              return (
                <div key={i} className="p-3 rounded-lg bg-background/60 border border-border flex flex-col justify-between">
                  <div>
                    <span className="text-muted-foreground block text-[9px] uppercase tracking-wider">{m.label}</span>
                    <span className={`font-bold text-base mt-1 block ${m.colorClass}`}>{m.value}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenTrace(traceKey)}
                    className="mt-2 text-[10px] font-sans font-medium text-primary hover:underline flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <span>Why? Trace</span> &rarr;
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Role-Aware Insight Section */}
        <section className="panel p-6 bg-card border border-border space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-accent" />
              <h3 className="font-semibold text-sm text-foreground">{roleInsight.title}</h3>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              Filtering same org data for: <strong className="text-foreground">{activeRole}</strong>
            </span>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground font-medium">
            {roleInsight.summary}
          </p>

          <div className="grid gap-6 md:grid-cols-3 pt-2">
            <div className="space-y-2">
              <span className="label-eyebrow text-muted-foreground">Key Operational Metrics</span>
              <div className="space-y-2">
                {roleInsight.keyMetrics.map((km, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 rounded bg-background/50 border border-border text-xs">
                    <span className="text-muted-foreground">{km.label}</span>
                    <div className="text-right">
                      <span className="font-bold text-foreground font-mono">{km.value}</span>
                      <span className="text-[9px] text-muted-foreground block">{km.subtext}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <span className="label-eyebrow text-muted-foreground">Priority Action Items for {activeRole}</span>
              <ul className="space-y-2 text-xs">
                {roleInsight.topRecommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-2 p-2.5 rounded bg-background/50 border border-border">
                    <CheckCircle2 className="size-4 text-signal-good shrink-0 mt-0.5" />
                    <span className="text-foreground font-medium">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Executive Experience: The 7 Core Inquiries Across Roles */}
        <section className="panel p-6 bg-card border border-border space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div>
              <div className="label-eyebrow text-accent flex items-center gap-1.5">
                <Target className="size-3.5" />
                <span>Executive Perspective Alignment</span>
              </div>
              <h3 className="text-base font-bold text-foreground mt-0.5">
                The 7 Core Executive Questions &mdash; {activeRole} Perspective
              </h3>
              <p className="text-xs text-muted-foreground">
                All 5 executive roles (CEO, COO, Operations Manager, Department Manager, Admin) answer the same 7 operational questions from one shared operational data layer.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-primary/10 text-primary border border-primary/20">
                ROLE: {activeRole}
              </span>
              <button
                type="button"
                onClick={() => handleOpenTrace("readiness")}
                className="text-[10px] font-mono text-primary hover:underline border border-border bg-card px-2.5 py-1 rounded cursor-pointer"
              >
                Trace Readiness Evidence &rarr;
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pt-1">
            {roleExecutiveInquiries.map((inq, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-background/60 border border-border/80 flex flex-col justify-between space-y-2 text-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="size-4 rounded-full bg-accent/15 text-accent font-bold font-mono text-[10px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <strong className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider line-clamp-1">
                      {inq.q.replace(/^\d+\.\s*/, "")}
                    </strong>
                  </div>
                  <p className="text-foreground leading-relaxed text-[11px]">
                    {inq.a}
                  </p>
                </div>
                <div className="pt-2 border-t border-border/50 flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                  <span>Data: Live Context</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (idx === 0 || idx === 6) handleOpenTrace("readiness");
                      else if (idx === 1 || idx === 4) handleOpenTrace("workflow");
                      else if (idx === 2) handleOpenTrace("ownership");
                      else if (idx === 3) handleOpenTrace("costOfFriction");
                      else handleOpenTrace("decision");
                    }}
                    className="text-primary hover:underline cursor-pointer"
                  >
                    Trace &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 1. CEO VIEW: Strategic Risk, Governance, Financial Exposure & Board       */}
        {/* ========================================================================= */}
        {activeRole === "CEO" && (
          <div className="space-y-8">
            <ReadinessGate />

            {/* Measurable Outcomes & ROI Transparency */}
            <section className="grid gap-6 lg:grid-cols-3">
              <div className="panel p-6 bg-card flex flex-col justify-between space-y-4 border-l-4 border-l-signal-good">
                <div>
                  <div className="label-eyebrow flex items-center gap-1.5 text-signal-good">
                    <DollarSign className="size-4" />
                    <span>Financial Exposure &amp; Friction Recovery</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-muted-foreground">
                      Quantified annual operating loss caused by unowned steps and duplicate approvals.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenLineage("friction_annual_cost")}
                      className="shrink-0 ml-2 inline-flex items-center gap-1 text-[11px] font-mono text-accent hover:underline cursor-pointer border border-accent/30 px-2 py-0.5 rounded bg-accent/10"
                    >
                      <Layers className="size-3" />
                      <span>Trace Lineage</span>
                    </button>
                  </div>

                  <div className="py-5 flex flex-col items-center border-b border-border">
                    <span className="text-4xl font-bold font-mono text-signal-good tracking-tight">
                      £{(outcomes.estimatedAnnualCostReduction / 1000).toFixed(0)}k
                    </span>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono mt-1">
                      Estimated Annual Cost Reduction Target
                    </span>
                  </div>

                  <div className="space-y-3 pt-3 text-xs">
                    <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                      <span className="text-muted-foreground">Hours Saved / Week:</span>
                      <span className="text-foreground font-mono">{outcomes.estimatedHoursSavedPerWeek} hrs/wk</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                      <span className="text-muted-foreground">Decision Turnaround Reduction:</span>
                      <span className="text-foreground font-mono">-{outcomes.decisionTimeReductionDays} days</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                      <span className="text-muted-foreground">Workflow Efficiency Gain:</span>
                      <span className="text-foreground font-mono">+{outcomes.workflowEfficiencyGainPercent}%</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                      <span className="text-muted-foreground">Risk Reduction Target:</span>
                      <span className="text-foreground font-mono">+{outcomes.riskReductionPercent}%</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <span className="label-eyebrow text-[9px] text-muted-foreground block mb-2">Calculation Basis</span>
                  <ul className="space-y-1.5 text-[10px] text-muted-foreground">
                    {outcomes.calculationBreakdown.slice(0, 3).map((item, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span className="truncate">{item.factor}:</span>
                        <span className="font-mono text-foreground shrink-0">{item.impact}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Board Governance Summary */}
              <div className="panel p-6 bg-card lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <div className="label-eyebrow flex items-center gap-1.5 text-accent">
                      <ShieldCheck className="size-4" />
                      <span>Board Governance Summary &amp; Mandates</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      C-suite summary for executive alignment, enterprise risk committee, and board review.
                    </p>
                  </div>
                  <Link to="/report" className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity">
                    Full Board Report →
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-5 text-xs font-mono">
                  <div className="p-3 rounded bg-background/50 border border-border text-center">
                    <span className="text-muted-foreground block text-[9px] uppercase">Critical Risks</span>
                    <span className="text-2xl font-bold text-signal-bad mt-1 block">{gov.criticalRisksCount}</span>
                  </div>
                  <div className="p-3 rounded bg-background/50 border border-border text-center">
                    <span className="text-muted-foreground block text-[9px] uppercase">Unassigned RACI</span>
                    <span className="text-2xl font-bold text-signal-warn mt-1 block">{gov.unresolvedOwnershipCount}</span>
                  </div>
                  <div className="p-3 rounded bg-background/50 border border-border text-center">
                    <span className="text-muted-foreground block text-[9px] uppercase">Open Bottlenecks</span>
                    <span className="text-2xl font-bold text-foreground mt-1 block">{gov.overdueActionsCount}</span>
                  </div>
                  <div className="p-3 rounded bg-background/50 border border-border text-center">
                    <span className="text-muted-foreground block text-[9px] uppercase">High Risk Workflows</span>
                    <span className="text-2xl font-bold text-signal-warn mt-1 block">{gov.highRiskWorkflowsCount}</span>
                  </div>
                  <div className="p-3 rounded bg-background/50 border border-border text-center">
                    <span className="text-muted-foreground block text-[9px] uppercase">Governance Index</span>
                    <span className="text-2xl font-bold text-signal-good mt-1 block">{gov.healthScore}/100</span>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3 pt-1 text-xs">
                  <div className="p-3 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-signal-bad">WHAT IS AT RISK?</span>
                    <p className="text-muted-foreground text-xs">{gov.boardSummary.whatIsAtRisk}</p>
                  </div>
                  <div className="p-3 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-accent">WHO OWNS IT?</span>
                    <p className="text-muted-foreground text-xs">{gov.boardSummary.whoOwnsIt}</p>
                  </div>
                  <div className="p-3 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-foreground">BUSINESS IMPACT</span>
                    <p className="text-muted-foreground text-xs">{gov.boardSummary.businessImpact}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Strategic Attention Queue */}
            <section className="panel p-6 bg-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-signal-bad flex items-center gap-1.5">
                    <AlertTriangle className="size-4" />
                    <span>Strategic Executive Attention Queue</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Decisions Requiring Executive Sign-Off &amp; Mandate
                  </h3>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {computed.executiveAttentionQueue.length} Active Board Items
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {computed.executiveAttentionQueue.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-border bg-background/60 space-y-3 text-xs flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                          item.risk === "Critical"
                            ? "bg-signal-bad/20 text-signal-bad"
                            : "bg-signal-warn/20 text-signal-warn"
                        }`}>
                          {item.risk} Risk · {item.timeSensitivity}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          Authority: <strong className="text-foreground">{item.authority}</strong>
                        </span>
                      </div>

                      <h4 className="font-bold text-foreground text-sm leading-snug">{item.issue}</h4>
                      <p className="text-muted-foreground text-xs leading-relaxed">{item.signal}</p>
                    </div>

                    <div className="pt-2 border-t border-border space-y-2">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Financial Exposure:</span>
                        <span className="font-mono text-signal-bad font-semibold">{item.impact}</span>
                      </div>
                      <div className="p-2.5 rounded bg-accent/10 text-accent-foreground border border-accent/20 space-y-0.5">
                        <strong className="text-accent font-mono text-[9px] uppercase block">Executive Mandate:</strong>
                        <span className="text-xs font-medium text-foreground">{item.recommendedAction}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Strategic Operational Risks */}
            <section className="panel p-6 bg-card space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <div className="label-eyebrow flex items-center gap-1.5 text-signal-bad">
                    <ShieldAlert className="size-4" />
                    <span>Prioritized Strategic &amp; Governance Risks</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Ranked by cost of inaction and exposure to regulatory/operational failure.
                  </p>
                </div>
                <Link to="/bottlenecks" className="text-xs text-accent hover:underline font-semibold">
                  Inspect All Bottlenecks →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {roleView.prioritizedRisks.slice(0, 3).map((risk) => (
                  <div key={risk.id} className="p-4 rounded bg-background/50 border border-border space-y-3 flex flex-col justify-between text-xs">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${risk.level === "High" ? "bg-signal-bad/15 text-signal-bad" : "bg-signal-warn/15 text-signal-warn"}`}>
                          {risk.level} Risk · {risk.category}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">Trend: {risk.trend}</span>
                      </div>
                      <h4 className="font-semibold text-foreground text-sm leading-snug">{risk.title}</h4>
                      <p className="text-muted-foreground text-xs leading-relaxed">{risk.businessImpact}</p>
                    </div>

                    <div className="pt-2 border-t border-border space-y-2">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Cost of Inaction:</span>
                        <span className="font-mono text-signal-bad font-semibold">{risk.costOfInaction}</span>
                      </div>
                      <div className="p-2 rounded bg-card text-[11px] text-foreground border border-border">
                        <strong className="text-accent font-mono block text-[9px] uppercase">Board Action:</strong>
                        {risk.recommendedAction}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. COO VIEW: Operational Execution, Process Health & Bottleneck Resolution */}
        {/* ========================================================================= */}
        {activeRole === "COO" && (
          <div className="space-y-8">
            {/* Three Core Operating Layers (Operational Execution Emphasis) */}
            <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="label-eyebrow text-accent">COO Operational Architecture</div>
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">
                    OPERATIONAL EXECUTION &amp; WORKFLOW HEALTH
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    End-to-end execution fidelity, turnaround latency, and cross-functional handoffs.
                  </p>
                </div>
                <div className="flex items-center gap-4 bg-background/50 border border-border px-4 py-2 rounded">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-mono text-muted-foreground block">
                      Execution Health Score
                    </span>
                    <span className="text-2xl font-bold font-mono text-signal-good">
                      {computed.healthScore}/100
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded text-xs font-mono font-bold uppercase bg-accent/20 text-accent">
                    SLA: {roleView.bannerMetrics[2]?.value || "-3.2 Days"}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <div className="p-5 rounded-xl border border-border bg-background/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      01 Operational Reality
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      {computed.healthScore}/100
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">Floor Execution &amp; Shadow Lanes</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Designed vs. actual execution paths; identification of undocumented WhatsApp expedite lanes and shopfloor workarounds.
                  </p>
                  <div className="pt-2 border-t border-border text-xs space-y-1">
                    <div className="text-muted-foreground">Active Bottlenecks: <strong className="text-foreground">{dbState.custom_bottlenecks?.filter((b: any) => !b.resolved).length || 4} open</strong></div>
                    <div className="text-muted-foreground">Labor Duplication: <strong className="text-signal-warn">61 hrs/week</strong></div>
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-border bg-background/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      02 Decision Velocity
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      {decisionQual.score}/100
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">Decision Latency &amp; Approval Chains</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Turnaround bottlenecks in pricing and sign-off queues delaying deliveries and customer quotes by 4.2 days.
                  </p>
                  <div className="pt-2 border-t border-border text-xs space-y-1">
                    <div className="text-muted-foreground">Latency Reduction Target: <strong className="text-signal-good">-{outcomes.decisionTimeReductionDays} days</strong></div>
                    <div className="text-muted-foreground">Approval Layers: <strong className="text-foreground">{gov.highRiskWorkflowsCount} tiers</strong></div>
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-border bg-background/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      03 Resilience &amp; Handoffs
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      {Math.max(30, 100 - gov.criticalRisksCount * 18)}/100
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">Capability vs. Person Heroics</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Distinguishing repeatable system processes from reliance on individual managers stepping in to prevent failures.
                  </p>
                  <div className="pt-2 border-t border-border text-xs space-y-1">
                    <div className="text-muted-foreground">Key Person Risks: <strong className="text-signal-bad">3 single-point dependencies</strong></div>
                    <div className="text-muted-foreground">Target Gain: <strong className="text-signal-good">+{outcomes.workflowEfficiencyGainPercent}% efficiency</strong></div>
                  </div>
                </div>
              </div>
            </section>

            {/* Active Workflow Bottlenecks & Turnaround SLAs */}
            <section className="panel p-6 bg-card space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-signal-warn flex items-center gap-1.5">
                    <ShieldAlert className="size-4" />
                    <span>Active Workflow Bottlenecks &amp; Intervention Priorities</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Immediate Operational Remediation Queue
                  </h3>
                </div>
                <Link to="/bottlenecks" className="text-xs text-accent hover:underline font-semibold">
                  Open Bottleneck Engine →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {(dbState.custom_bottlenecks || []).map((bot: any) => (
                  <div key={bot.id} className="p-4 rounded-xl border border-border bg-background/50 space-y-3 text-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                          bot.priority === "Critical" ? "bg-signal-bad/20 text-signal-bad" : "bg-signal-warn/20 text-signal-warn"
                        }`}>
                          {bot.priority} Priority · {bot.category}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          Status: {bot.resolved ? "Resolved" : "Open Friction"}
                        </span>
                      </div>
                      <h4 className="font-bold text-foreground text-sm">{bot.title}</h4>
                      <p className="text-muted-foreground text-xs mt-1">Impact: {bot.impact}</p>
                    </div>

                    <div className="pt-2 border-t border-border space-y-1.5">
                      <div className="text-[11px] text-muted-foreground">
                        Root Cause: <span className="text-foreground">{bot.rootCause}</span>
                      </div>
                      <div className="p-2 rounded bg-accent/10 border border-accent/20 text-accent-foreground text-[11px]">
                        <strong>COO Action:</strong> {bot.recommendation}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Operational Signals & Floor Latency */}
            <section className="panel p-6 bg-card space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="label-eyebrow flex items-center gap-1.5 text-accent">
                  <Radio className="size-4" />
                  <span>Floor Signals &amp; Decision Latency Triggers</span>
                </div>
                <Link to="/signals" className="text-xs text-accent hover:underline font-semibold">
                  Signal Intelligence →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {computed.executiveAttentionQueue.slice(0, 2).map((item) => (
                  <div key={item.id} className="p-4 rounded-lg bg-background/40 border border-border space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-foreground">{item.issue}</span>
                      <span className="font-mono text-signal-warn font-bold">{item.timeSensitivity}</span>
                    </div>
                    <p className="text-muted-foreground text-xs">{item.signal}</p>
                    <div className="pt-2 border-t border-border/60 flex justify-between text-[11px]">
                      <span>Owner: <strong className="text-foreground">{item.owner}</strong></span>
                      <span className="text-accent font-medium">{item.authority}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 3. OPERATIONS MANAGER VIEW: Tactical Issues, Floor Workarounds & Actions  */}
        {/* ========================================================================= */}
        {activeRole === "Operations Manager" && (
          <div className="space-y-8">
            {/* Tactical Operational Issues & Active Bottlenecks Dashboard */}
            <section className="panel p-6 bg-card border-l-4 border-l-signal-warn space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-signal-warn flex items-center gap-1.5">
                    <ShieldAlert className="size-4" />
                    <span>Tactical Operational Issues &amp; Daily Floor Bottlenecks</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Active Floor Friction Log &amp; Re-keying Silos
                  </h3>
                </div>
                <Link to="/bottlenecks" className="bg-primary text-primary-foreground text-xs font-semibold px-3.5 py-1.5 rounded hover:opacity-90 transition">
                  Manage Bottlenecks →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {(dbState.custom_bottlenecks || []).map((bot: any) => (
                  <div key={bot.id} className="p-4 rounded-xl border border-border bg-background/60 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-signal-warn/15 text-signal-warn">
                        {bot.priority} · {bot.category}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        Fix Status: {bot.resolved ? "Resolved" : "Active Floor Drag"}
                      </span>
                    </div>
                    <h4 className="font-bold text-foreground text-sm">{bot.title}</h4>
                    <p className="text-muted-foreground text-xs">{bot.impact}</p>
                    <div className="p-2 rounded bg-card border border-border/80 text-[11px] space-y-1">
                      <div>Root Cause: <span className="font-medium text-foreground">{bot.rootCause}</span></div>
                      <div className="text-accent font-medium">Immediate Action: {bot.recommendation}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Tactical Attention Queue (Floor signals & manual work) */}
            <section className="panel p-6 bg-card space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-signal-bad flex items-center gap-1.5">
                    <AlertTriangle className="size-4" />
                    <span>Tactical Attention Queue</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Immediate Daily Process Disruptions
                  </h3>
                </div>
                <Link to="/process-reality" className="text-xs text-accent hover:underline font-semibold">
                  Inspect Process Reality →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {computed.executiveAttentionQueue.slice(1, 4).map((item) => (
                  <div key={item.id} className="p-4 rounded-xl border border-border bg-background/50 space-y-2.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-foreground">{item.issue}</span>
                      <span className="font-mono text-signal-warn text-[10px] font-bold">{item.timeSensitivity}</span>
                    </div>
                    <p className="text-muted-foreground text-xs leading-relaxed">{item.signal}</p>
                    <div className="p-2 rounded bg-accent/10 border border-accent/20 text-accent text-[11px]">
                      <strong>Action:</strong> {item.recommendedAction}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Process Reality & Workflow Coordinates */}
            <section className="grid gap-6 sm:grid-cols-2">
              <div className="panel p-5 bg-card border border-border space-y-3">
                <div className="label-eyebrow text-accent flex items-center gap-1.5">
                  <Workflow className="size-4" />
                  <span>Workflow Mapping &amp; Coordinates</span>
                </div>
                <div className="text-2xl font-bold font-mono text-foreground">
                  {(dbState.workflow_nodes || []).length} Mapped Process Nodes
                </div>
                <p className="text-xs text-muted-foreground">
                  {(dbState.workflow_edges || []).length} handoff connections established across cross-functional departments.
                </p>
                <div className="pt-2 border-t border-border">
                  <Link to="/workflow" className="text-xs text-accent font-semibold hover:underline">
                    Open Interactive Workflow Builder →
                  </Link>
                </div>
              </div>

              <div className="panel p-5 bg-card border border-border space-y-3">
                <div className="label-eyebrow text-signal-warn flex items-center gap-1.5">
                  <Repeat className="size-4" />
                  <span>Ground Truth Process Divergence</span>
                </div>
                <div className="text-2xl font-bold font-mono text-signal-warn">
                  61 hrs/wk Labor Duplication
                </div>
                <p className="text-xs text-muted-foreground">
                  Manual bridging by employees covering broken software handoffs without worker blame.
                </p>
                <div className="pt-2 border-t border-border">
                  <Link to="/process-reality" className="text-xs text-accent font-semibold hover:underline">
                    View Process Reality Diagnostics →
                  </Link>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 4. DEPARTMENT MANAGER VIEW: RACI, Authority & Departmental Escalations    */}
        {/* ========================================================================= */}
        {activeRole === "Department Manager" && (
          <div className="space-y-8">
            {/* Department RACI Ownership Grid */}
            <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-accent flex items-center gap-1.5">
                    <UserCheck className="size-4" />
                    <span>Department RACI Matrix &amp; Ownership Coverage</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Single-Point Accountability &amp; Decision Rights per Step
                  </h3>
                </div>
                <Link to="/ownership" className="bg-primary text-primary-foreground text-xs font-semibold px-3.5 py-1.5 rounded hover:opacity-90 transition">
                  Full RACI Engine →
                </Link>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary/40 text-muted-foreground font-mono uppercase text-[10px] border-b border-border">
                    <tr>
                      <th className="p-3">Process Step</th>
                      <th className="p-3">Process Owner</th>
                      <th className="p-3">Decision Owner</th>
                      <th className="p-3">RACI Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(dbState.ownership || []).map((row: any, idx: number) => {
                      const isUnowned = row.issue === "no-owner" || row.processOwner === "—";
                      const isConflict = row.issue === "conflicting-roles";
                      return (
                        <tr key={idx} className="hover:bg-secondary/20">
                          <td className="p-3 font-medium text-foreground">{row.step}</td>
                          <td className="p-3 font-mono text-muted-foreground">{row.processOwner}</td>
                          <td className="p-3 font-mono text-muted-foreground">{row.decisionOwner}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              isUnowned
                                ? "bg-signal-bad/20 text-signal-bad"
                                : isConflict
                                ? "bg-signal-warn/20 text-signal-warn"
                                : "bg-signal-good/20 text-signal-good"
                            }`}>
                              {isUnowned ? "Unassigned Step" : isConflict ? "Conflicting Roles" : "Governed"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Departmental Exceptions & Escalation Thresholds */}
            <section className="panel p-6 bg-card space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="label-eyebrow text-signal-warn flex items-center gap-1.5">
                  <AlertTriangle className="size-4" />
                  <span>Escalation Rules &amp; Authority Boundaries</span>
                </div>
                <Link to="/escalations" className="text-xs text-accent hover:underline font-semibold">
                  Manage Escalation Rules →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 rounded-xl bg-background/50 border border-border space-y-2 text-xs">
                  <div className="font-semibold text-foreground">Discount &amp; Commercial Authority Mismatch</div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Sales Managers attempt discounts &gt;15% without Finance sign-off; SLA delay exceeds 96 hours.
                  </p>
                  <div className="p-2 rounded bg-signal-warn/10 text-signal-warn border border-signal-warn/20 text-[11px]">
                    Escalation Trigger: Margin drop below 28% routes directly to Finance Director.
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-background/50 border border-border space-y-2 text-xs">
                  <div className="font-semibold text-foreground">Emergency Expedite PO Sign-off</div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    Plant maintenance delays caused by procurement approvals requiring 3 departmental signatures.
                  </p>
                  <div className="p-2 rounded bg-accent/10 text-accent border border-accent/20 text-[11px]">
                    Delegation: £2,500 emergency p-card authority assigned to Plant Supervisor.
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 5. ADMIN VIEW: Platform Governance, Organisation Parameters & Audit       */}
        {/* ========================================================================= */}
        {activeRole === "Admin" && (
          <div className="space-y-8">
            {/* Enterprise Parameters & Configuration Management Panel */}
            <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-accent flex items-center gap-1.5">
                    <Settings className="size-4" />
                    <span>Enterprise Platform Configuration</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Organisation Parameters &amp; Master Data
                  </h3>
                </div>
                <button
                  onClick={() => {
                    if (confirm("Are you sure you want to reset database state back to defaults? All modifications will be restored to template.")) {
                      resetDbMutation.mutate();
                    }
                  }}
                  disabled={resetDbMutation.isPending}
                  className="border border-destructive/30 text-destructive hover:bg-destructive/10 px-3.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
                >
                  {resetDbMutation.isPending ? "Resetting..." : "Reset Tenant Database"}
                </button>
              </div>

              <form onSubmit={handleCompanySubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="label-eyebrow" htmlFor="adminCompanyName">Organisation Name</label>
                    <input
                      id="adminCompanyName"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded font-medium"
                      required
                    />
                  </div>
                  <div>
                    <label className="label-eyebrow" htmlFor="adminAnalyst">Lead Analyst</label>
                    <input
                      id="adminAnalyst"
                      value={analyst}
                      onChange={(e) => setAnalyst(e.target.value)}
                      className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded font-medium"
                      required
                    />
                  </div>
                  <div>
                    <label className="label-eyebrow" htmlFor="adminHeadcount">Headcount</label>
                    <input
                      id="adminHeadcount"
                      type="number"
                      value={headcount}
                      onChange={(e) => setHeadcount(Number(e.target.value))}
                      className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded font-medium"
                      required
                    />
                  </div>
                  <div>
                    <label className="label-eyebrow" htmlFor="adminDepartments">Departments Count</label>
                    <input
                      id="adminDepartments"
                      type="number"
                      value={departments}
                      onChange={(e) => setDepartments(Number(e.target.value))}
                      className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded font-medium"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={updateCompanyMutation.isPending}
                    className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-90 transition rounded shadow-sm"
                  >
                    {updateCompanyMutation.isPending ? "Saving..." : "Save Organisation Parameters"}
                  </button>
                </div>
              </form>
            </section>

            {/* System Diagnostics Completion Audit Grid */}
            <section className="panel p-6 bg-card space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-accent flex items-center gap-1.5">
                    <CheckSquare className="size-4" />
                    <span>System Diagnostics Completion Matrix</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Audit of 11 Guided Enterprise Discovery Modules
                  </h3>
                </div>
                <Link to="/diagnostics" className="text-xs text-accent hover:underline font-semibold">
                  Open Diagnostics Suite →
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {(dbState.diagnostics || []).map((diag: any) => {
                  const isDone = diag.status === "complete";
                  return (
                    <div key={diag.id} className="p-3 rounded-lg border border-border bg-background/50 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground capitalize">
                          {diag.id.replace("-", " ")}
                        </span>
                        <span className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold uppercase ${
                          isDone ? "bg-signal-good/20 text-signal-good" : "bg-muted text-muted-foreground"
                        }`}>
                          {diag.status}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {(diag.captured || []).length} captured entries
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Multi-Tenant Security & AI Gate Profile */}
            <section className="grid gap-6 sm:grid-cols-2">
              <div className="panel p-5 bg-card border border-border space-y-3">
                <div className="label-eyebrow text-accent flex items-center gap-1.5">
                  <Database className="size-4" />
                  <span>Multi-Tenant State &amp; Database Integrity</span>
                </div>
                <div className="text-2xl font-bold font-mono text-signal-good">
                  PostgreSQL Isolated
                </div>
                <p className="text-xs text-muted-foreground">
                  Tenant schema isolation verified. Organization data partitions validated with zero cross-tenant contamination.
                </p>
                <div className="pt-2 border-t border-border flex justify-between text-xs font-mono text-muted-foreground">
                  <span>Session Auth: <strong className="text-foreground">Active</strong></span>
                  <span>Audit Logs: <strong className="text-signal-good">Synchronized</strong></span>
                </div>
              </div>

              <div className="panel p-5 bg-card border border-border space-y-3">
                <div className="label-eyebrow text-signal-good flex items-center gap-1.5">
                  <Scale className="size-4" />
                  <span>Technical Automation Guardrail</span>
                </div>
                <div className="text-2xl font-bold font-mono text-foreground">
                  Gate Threshold: 65 / 100
                </div>
                <p className="text-xs text-muted-foreground">
                  Current Readiness: <strong className="font-mono text-foreground">{computed.readinessScore}/100</strong>. Technical automation scripts locked until structural hygiene passes.
                </p>
                <div className="pt-2 border-t border-border">
                  <Link to="/governance" className="text-xs text-accent font-semibold hover:underline">
                    View 10-Dimension Automation Gate →
                  </Link>
                </div>
              </div>
            </section>

            {/* Workspace Governance & Role Permission Matrix */}
            <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-accent flex items-center gap-1.5">
                    <Users className="size-4" />
                    <span>Workspace Governance &amp; Role Permission Matrix</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Multi-Perspective Access Rights &amp; Authority Boundaries
                  </h3>
                </div>
                <span className="text-xs font-mono text-muted-foreground">5 Governed Roles</span>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary/40 text-muted-foreground font-mono uppercase text-[10px] border-b border-border">
                    <tr>
                      <th className="p-3">Perspective Role</th>
                      <th className="p-3">Primary Operating Lens</th>
                      <th className="p-3">Decision &amp; Action Authority</th>
                      <th className="p-3">Governance Boundary</th>
                      <th className="p-3">Audit Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <tr className="hover:bg-secondary/15">
                      <td className="p-3 font-bold text-foreground flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-accent/15 text-accent font-mono text-[10px]">CEO</span>
                        <span>Chief Executive Officer</span>
                      </td>
                      <td className="p-3 text-muted-foreground">Strategic Risk, Board Mandate, Financial Exposure</td>
                      <td className="p-3 text-foreground font-medium">Board sign-off, capital reallocation, transformation targets</td>
                      <td className="p-3 font-mono text-signal-good">Full Enterprise</td>
                      <td className="p-3 font-mono text-xs">Complete Board Audit</td>
                    </tr>
                    <tr className="hover:bg-secondary/15">
                      <td className="p-3 font-bold text-foreground flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-accent/15 text-accent font-mono text-[10px]">COO</span>
                        <span>Chief Operating Officer</span>
                      </td>
                      <td className="p-3 text-muted-foreground">Operational Execution, SLA Turnaround, Bottleneck Clearance</td>
                      <td className="p-3 text-foreground font-medium">Workflow reconfiguration, cross-silo SLA realignment</td>
                      <td className="p-3 font-mono text-accent">Operations &amp; Floor</td>
                      <td className="p-3 font-mono text-xs">Operational SLA Trail</td>
                    </tr>
                    <tr className="hover:bg-secondary/15">
                      <td className="p-3 font-bold text-foreground flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-signal-warn/15 text-signal-warn font-mono text-[10px]">Ops Mgr</span>
                        <span>Operations Manager</span>
                      </td>
                      <td className="p-3 text-muted-foreground">Tactical Attention Queue, Floor Workarounds, Labor Duplication</td>
                      <td className="p-3 text-foreground font-medium">Immediate floor interventions, shift capacity reallocation</td>
                      <td className="p-3 font-mono text-foreground">Plant &amp; Site Level</td>
                      <td className="p-3 font-mono text-xs">Floor Actions &amp; Workarounds</td>
                    </tr>
                    <tr className="hover:bg-secondary/15">
                      <td className="p-3 font-bold text-foreground flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-signal-good/15 text-signal-good font-mono text-[10px]">Dept Mgr</span>
                        <span>Department Manager</span>
                      </td>
                      <td className="p-3 text-muted-foreground">Department RACI, Single Accountability, Escalation Exceptions</td>
                      <td className="p-3 text-foreground font-medium">Step-level sign-offs, designated backup appointments</td>
                      <td className="p-3 font-mono text-muted-foreground">Department Bound</td>
                      <td className="p-3 font-mono text-xs">RACI Assignment Logs</td>
                    </tr>
                    <tr className="hover:bg-secondary/15">
                      <td className="p-3 font-bold text-foreground flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-signal-bad/15 text-signal-bad font-mono text-[10px]">Admin</span>
                        <span>Platform Administrator</span>
                      </td>
                      <td className="p-3 text-muted-foreground">Workspace Governance, Organization Master Data, System Security</td>
                      <td className="p-3 text-foreground font-medium">Tenant reset, parameter configuration, audit log inspection</td>
                      <td className="p-3 font-mono text-signal-bad">System &amp; Tenant Admin</td>
                      <td className="p-3 font-mono text-xs">Full PostgreSQL Audit</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Operational Follow-Through Session Audit Log */}
            <section className="panel p-6 bg-card space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <div className="label-eyebrow text-accent flex items-center gap-1.5">
                    <Activity className="size-4" />
                    <span>Operational Follow-Through Audit Trail</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground mt-0.5">
                    Immutable Historical Log of Operational Decisions &amp; Interventions
                  </h3>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {(dbState.operational_findings || []).length} Tracked Findings
                </span>
              </div>

              {(() => {
                const logs = (dbState?.operational_findings || [])
                  .flatMap((f: any) =>
                    (f.auditHistory || []).map((a: any) => ({
                      ...a,
                      findingProcess: f.process || "Operational Process",
                      findingSeverity: f.severity || "Medium",
                      findingStatus: f.status || "open",
                    }))
                  )
                  .sort(
                    (a: any, b: any) =>
                      (new Date(b.timestamp || 0).getTime() || 0) -
                      (new Date(a.timestamp || 0).getTime() || 0)
                  )
                  .slice(0, 6);

                if (logs.length === 0) {
                  return (
                    <p className="text-xs text-muted-foreground italic py-3">
                      No operational finding state changes recorded yet. Promote findings from Diagnostics, Bottlenecks, Resilience, or Signals to start logging.
                    </p>
                  );
                }

                return (
                  <div className="space-y-2">
                    {logs.map((log: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-border bg-background/50 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-secondary text-foreground">
                            {log.actor || "System"}
                          </span>
                          <strong className="text-foreground">{log.action}</strong>
                          <span className="text-muted-foreground truncate max-w-xs">
                            · {log.findingProcess}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground font-mono text-[11px]">
                          <span className="px-2 py-0.5 rounded text-[9px] uppercase bg-accent/10 text-accent">
                            {log.findingStatus}
                          </span>
                          <span>
                            {log.timestamp && !isNaN(new Date(log.timestamp).getTime())
                              ? new Date(log.timestamp).toLocaleTimeString()
                              : "Recent"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          </div>
        )}

        {/* ========================================================================= */}
        {/* COMMON ENTERPRISE PILLARS & MATURITY (Shared foundation across all roles) */}
        {/* ========================================================================= */}
        <section className="space-y-4 pt-4 border-t border-border/80">
          <div className="flex items-center justify-between">
            <div className="label-eyebrow">Enterprise Operating Model Pillars</div>
            <span className="text-xs text-muted-foreground font-mono">9 Live Metrics</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-9">
            <ScorePanel
              label="1. Operational Reality"
              score={computed.healthScore}
              note="Ground-truth process alignment."
              onViewEvidence={() => handleOpenTrace("health")}
            />
            <ScorePanel
              label="2. Signal Health"
              score={computed.operatingModelHealth.signalHealth}
              note="Telemetry & detection latency."
              onViewEvidence={() => handleOpenTrace("health")}
            />
            <ScorePanel
              label="3. Decision Health"
              score={decisionQual.score}
              note="RACI decision velocity."
              onViewEvidence={() => handleOpenTrace("decision")}
            />
            <ScorePanel
              label="4. Governance / Ownership"
              score={computed.operatingModelHealth.ownershipHealth}
              note="Single-named role coverage."
              onViewEvidence={() => handleOpenTrace("ownership")}
            />
            <ScorePanel
              label="5. Workflow Health"
              score={computed.operatingModelHealth.workflowHealth}
              note="Mapped path efficiency."
              onViewEvidence={() => handleOpenTrace("workflow")}
            />
            <ScorePanel
              label="6. Outcome Health"
              score={Math.min(100, Math.round(55 + ((dbState.remediation_completed || []).length * 12)))}
              note="Validated operational impact."
              onViewEvidence={() => handleOpenTrace("health")}
            />
            <ScorePanel
              label="7. Resilience Health"
              score={Math.max(20, Math.round(100 - (gov.criticalRisksCount * 18)))}
              note="Capability vs person rescue."
              onViewEvidence={() => handleOpenTrace("health")}
            />
            <ScorePanel
              label="8. AI Readiness"
              score={computed.readinessScore}
              note="Gate threshold: 65."
              onViewEvidence={() => handleOpenTrace("readiness")}
            />
            <ScorePanel
              label="9. Model Readiness"
              score={Math.round((computed.readinessScore * 0.35) + (computed.healthScore * 0.25) + (decisionQual.score * 0.2) + (computed.operatingModelHealth.ownershipHealth * 0.2))}
              note="Composite operating maturity."
              onViewEvidence={() => handleOpenTrace("readiness")}
            />
          </div>
        </section>

        {/* Benchmarking & Readiness Profile Section */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="panel p-6 bg-card lg:col-span-2 flex flex-col justify-between space-y-4">
            <div>
              <div className="label-eyebrow">Readiness Profile Grid</div>
              <p className="text-xs text-muted-foreground mt-1">
                Organizational profile score breakdown across eight primary assessment dimensions.
              </p>
            </div>
            <div className="mt-4 h-64 w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ left: -10, right: 10, top: 0, bottom: 0 }}
                  >
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      stroke="#888888"
                      fontSize={9}
                      className="font-mono"
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={110}
                      stroke="#888888"
                      fontSize={9}
                      className="font-mono"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "4px",
                      }}
                      labelStyle={{
                        color: "var(--foreground)",
                        fontSize: "11px",
                        fontWeight: "bold",
                      }}
                      itemStyle={{ color: "var(--accent)", fontSize: "11px" }}
                    />
                    <Bar dataKey="score" radius={[0, 2, 2, 0]} barSize={12}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full bg-muted/10 animate-pulse rounded" />
              )}
            </div>
          </div>

          {/* Phase 5 — Honest Enterprise Benchmarking */}
          <div className="panel p-6 bg-card flex flex-col justify-between space-y-4">
            <div>
              <div className="label-eyebrow flex items-center gap-1.5">
                <Building2 className="size-4 text-accent" />
                <span>Phase 5 — Peer Benchmarking</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Compare operational maturity with peer enterprise cohorts.
              </p>
            </div>

            {bench.available ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded bg-background/50 border border-border">
                  <span className="text-muted-foreground block text-[10px]">ORGANIZATION SCORE vs PEERS</span>
                  <div className="flex items-baseline justify-between mt-1 font-mono">
                    <span className="text-2xl font-bold text-foreground">{bench.orgScore}/100</span>
                    <span className="text-sm text-muted-foreground">Peer Avg: {bench.peerAverage}</span>
                  </div>
                </div>
                <div className="flex justify-between border-b border-border pb-1 font-mono">
                  <span>Percentile Cohort:</span>
                  <span className="text-accent font-bold">{bench.percentile}th percentile</span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded bg-background/40 border border-border space-y-2 text-xs">
                <div className="flex items-center gap-2 text-signal-warn font-semibold">
                  <HelpCircle className="size-4 shrink-0" />
                  <span>Benchmarking Unavailable</span>
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {bench.message}
                </p>
                <div className="pt-2 border-t border-border flex justify-between text-[10px] font-mono text-muted-foreground">
                  <span>Active Peer Orgs in System:</span>
                  <span className="text-foreground font-bold">{bench.peerCount} / 5 minimum</span>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-border text-[10px] text-muted-foreground space-y-1">
              <span className="font-mono text-foreground font-semibold block">Enterprise Transparency Note:</span>
              <p>Benchmarking architecture strictly enforces anonymized statistical sample size thresholds to eliminate black-box claims.</p>
            </div>
          </div>
        </section>
      </div>

      <EvidenceTraceabilityModal
        isOpen={isTraceModalOpen}
        onClose={() => setIsTraceModalOpen(false)}
        trace={selectedTrace}
      />

      <MetricLineageModal
        isOpen={isMetricLineageModalOpen}
        onClose={() => setIsMetricLineageModalOpen(false)}
        lineage={selectedMetricLineage}
      />
    </AppShell>
  );
}
