import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScorePanel } from "@/components/score-panel";
import { ReadinessGate } from "@/components/readiness-gate";
import { getDbState, updateCompany, resetDatabase } from "@/lib/api";
import { computeMetrics, type RoleKey } from "@/lib/scoring";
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
  component: Dashboard,
});

export function Dashboard() {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [editing, setEditing] = useState(false);
  const [activeRole, setActiveRole] = useState<RoleKey>("CEO");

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
  const { company } = dbState;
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

        <ReadinessGate />

        {/* OPERATING MODEL HEALTH & READINESS — Executive Summary */}
        <section className="panel p-6 bg-card border-l-4 border-l-accent space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="label-eyebrow text-accent">Core Product Architecture</div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                OPERATING MODEL HEALTH &amp; READINESS
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Better Decisions. Stronger Governance. Measurable Outcomes.
              </p>
            </div>
            <div className="flex items-center gap-4 bg-background/50 border border-border px-4 py-2 rounded">
              <div className="text-right">
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">
                  Overall Readiness Score
                </span>
                <span className="text-2xl font-bold font-mono text-signal-good">
                  {computed.readinessScore}/100
                </span>
              </div>
              <span className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase ${
                computed.operatingModelHealth.riskLevel === "CRITICAL"
                  ? "bg-signal-bad/20 text-signal-bad"
                  : computed.operatingModelHealth.riskLevel === "HIGH"
                  ? "bg-signal-warn/20 text-signal-warn"
                  : "bg-signal-good/20 text-signal-good"
              }`}>
                Risk: {computed.operatingModelHealth.riskLevel}
              </span>
            </div>
          </div>

          {/* Three Core Operating Layers Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground">Three Core Operating Layers</span>
              <span className="text-[10px] font-mono text-muted-foreground">Governed Operating Model</span>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              {/* Layer 01: Operational Reality */}
              <div className="p-5 rounded-xl border border-border bg-background/50 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      01 Operational Reality
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      Health: {computed.healthScore}/100
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">
                    What is actually happening inside the organization
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Designed vs. actual execution, operational signals, bottlenecks, and unblamed worker workarounds.
                  </p>
                </div>

                <div className="pt-2 border-t border-border space-y-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Key Risks:</span>
                    <span className="text-signal-warn font-medium text-[11px]">
                      Undocumented workarounds in Sales Ops &amp; shadow WhatsApp expedite lanes.
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Active Issues:</span>
                    <span className="text-foreground font-mono text-[11px]">
                      {dbState.custom_bottlenecks?.filter((b: any) => !b.resolved).length || 4} active workflow friction bottlenecks
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Recommended Action:</span>
                    <span className="text-accent font-medium text-[11px]">
                      Decommission shadow lanes; declare SAP master data authority.
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] font-mono text-muted-foreground">
                    <span>Trend: <strong className="text-foreground">Stable</strong></span>
                    <span>Owner: <strong className="text-foreground">Operations Lead</strong></span>
                  </div>
                  <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/60">
                    Evidence: 3,200 orders audited; 61 hrs/wk labor duplication measured.
                  </div>
                </div>
              </div>

              {/* Layer 02: Decision Intelligence & Governance */}
              <div className="p-5 rounded-xl border border-border bg-background/50 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      02 Decision Intelligence &amp; Governance
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      Health: {decisionQual.score}/100
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">
                    Convert operational signals into governed decisions
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Decision ownership, authority boundaries, escalation thresholds, and human override gates.
                  </p>
                </div>

                <div className="pt-2 border-t border-border space-y-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Key Risks:</span>
                    <span className="text-signal-bad font-medium text-[11px]">
                      Dual controller pricing approvals adding 4.2 days quote turnaround delay.
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Active Issues:</span>
                    <span className="text-foreground font-mono text-[11px]">
                      3 authority mismatches where signal owners lack sign-off rights
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Recommended Action:</span>
                    <span className="text-accent font-medium text-[11px]">
                      Publish delegated spend authority matrix with CRM margin floor guardrails.
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] font-mono text-muted-foreground">
                    <span>Trend: <strong className="text-signal-good">Improving (+15%)</strong></span>
                    <span>Owner: <strong className="text-foreground">Finance Controller</strong></span>
                  </div>
                  <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/60">
                    Evidence: Historical quote log of 140 commercial bids per quarter.
                  </div>
                </div>
              </div>

              {/* Layer 03: Outcomes, Learning & Resilience */}
              <div className="p-5 rounded-xl border border-border bg-background/50 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent">
                      03 Outcomes, Learning &amp; Resilience
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      Health: {Math.max(30, 100 - gov.criticalRisksCount * 18)}/100
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm">
                    Close the loop between decision, action &amp; real outcome
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Outcome validation, organizational learning, and distinguishing real capability from individual hero rescue.
                  </p>
                </div>

                <div className="pt-2 border-t border-border space-y-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Key Risks:</span>
                    <span className="text-signal-warn font-medium text-[11px]">
                      Single-person dependency on Senior Controller; tribal warehouse routing knowledge.
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Active Issues:</span>
                    <span className="text-foreground font-mono text-[11px]">
                      3 process rescue points; 2 lack designated backup ownership
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-mono">Recommended Action:</span>
                    <span className="text-accent font-medium text-[11px]">
                      Assign Assistant Controller backup authority; digitize shop-floor SOPs.
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] font-mono text-muted-foreground">
                    <span>Trend: <strong className="text-signal-warn">Action Required</strong></span>
                    <span>Owner: <strong className="text-foreground">COO &amp; HR Office</strong></span>
                  </div>
                  <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/60">
                    Evidence: Validated post-decision outcome tracking and variance audit.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Executive Attention Queue */}
        <section className="panel p-6 bg-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div>
              <div className="label-eyebrow text-signal-bad flex items-center gap-1.5">
                <AlertTriangle className="size-4" />
                <span>Executive Attention Queue</span>
              </div>
              <h3 className="text-base font-bold text-foreground mt-0.5">
                What requires executive decision now?
              </h3>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              {computed.executiveAttentionQueue.length} Time-Sensitive Items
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
                      Owner: <strong className="text-foreground">{item.owner}</strong>
                    </span>
                  </div>

                  <h4 className="font-bold text-foreground text-sm leading-snug">{item.issue}</h4>
                  <p className="text-muted-foreground text-xs leading-relaxed">{item.signal}</p>
                </div>

                <div className="pt-2 border-t border-border space-y-2">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Decision Authority:</span>
                    <span className="font-mono text-accent font-semibold">{item.authority}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Potential Impact:</span>
                    <span className="font-mono text-signal-bad font-semibold">{item.impact}</span>
                  </div>
                  <div className="p-2.5 rounded bg-accent/10 text-accent-foreground border border-accent/20 space-y-0.5">
                    <strong className="text-accent font-mono text-[9px] uppercase block">Recommended Action:</strong>
                    <span className="text-xs font-medium text-foreground">{item.recommendedAction}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Executive Hierarchy Banner */}
        <section className="panel p-6 bg-card/60 border-l-4 border-l-accent space-y-3">
          <div className="flex items-center justify-between">
            <span className="label-eyebrow text-accent">Executive Decision Hierarchy — {activeRole} View</span>
            <span className="text-[10px] font-mono text-muted-foreground">
              {roleView.bannerHeadline}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-5 text-xs text-center font-mono">
            {roleView.bannerMetrics.map((m, i) => (
              <div key={i} className="p-2.5 rounded bg-background/50 border border-border">
                <span className="text-muted-foreground block text-[9px] uppercase">{m.label}</span>
                <span className={`font-bold mt-1 block ${m.colorClass}`}>{m.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Nine Decision Intelligence Pillars */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="label-eyebrow">Enterprise Operating Model Pillars</div>
            <span className="text-xs text-muted-foreground font-mono">9 Live Metrics</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-9">
            <ScorePanel
              label="1. Operational Reality"
              score={computed.healthScore}
              note="Ground-truth process alignment."
            />
            <ScorePanel
              label="2. Signal Health"
              score={computed.operatingModelHealth.signalHealth}
              note="Telemetry & detection latency."
            />
            <ScorePanel
              label="3. Decision Health"
              score={decisionQual.score}
              note="RACI decision velocity."
            />
            <ScorePanel
              label="4. Governance / Ownership"
              score={computed.operatingModelHealth.ownershipHealth}
              note="Single-named role coverage."
            />
            <ScorePanel
              label="5. Workflow Health"
              score={computed.operatingModelHealth.workflowHealth}
              note="Mapped path efficiency."
            />
            <ScorePanel
              label="6. Outcome Health"
              score={Math.min(100, Math.round(55 + (dbState.remediation_completed.length * 12)))}
              note="Validated operational impact."
            />
            <ScorePanel
              label="7. Resilience Health"
              score={Math.max(20, Math.round(100 - (gov.criticalRisksCount * 18)))}
              note="Capability vs person rescue."
            />
            <ScorePanel
              label="8. AI Readiness"
              score={computed.readinessScore}
              note="Gate threshold: 65."
            />
            <ScorePanel
              label="9. Model Readiness"
              score={Math.round((computed.readinessScore * 0.35) + (computed.healthScore * 0.25) + (decisionQual.score * 0.2) + (computed.operatingModelHealth.ownershipHealth * 0.2))}
              note="Composite operating maturity."
            />
          </div>
        </section>

        {/* Role-Aware Insight Section */}
        <section className="panel p-6 bg-card border border-border space-y-4">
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
              <span className="label-eyebrow text-muted-foreground">Key Metrics</span>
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
              <span className="label-eyebrow text-muted-foreground">Priority Executive Action Items</span>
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

        {/* Decision Quality & Driver Analysis */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="panel p-6 bg-card lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="label-eyebrow flex items-center gap-1.5">
                  <Target className="size-4 text-accent" />
                  <span>Phase 3 — Decision Quality Score Breakdown</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Derived from live RACI decision clarity, approval chain friction, and decision meetings.
                </p>
              </div>
              <div className="text-right">
                <span className="text-3xl font-bold font-mono text-foreground">{decisionQual.score}</span>
                <span className="text-xs text-muted-foreground font-mono"> / 100</span>
              </div>
            </div>

            <div>
              <span className="label-eyebrow mb-3 block">What is affecting this score?</span>
              <div className="grid gap-3 sm:grid-cols-3">
                {decisionQual.drivers.map((driver, idx) => (
                  <div key={idx} className="p-3 rounded bg-background/60 border border-border space-y-1 text-xs">
                    <span className="font-semibold text-foreground block">{driver.title}</span>
                    <p className="text-muted-foreground text-[11px]">{driver.impact}</p>
                    <span className={`font-mono text-[10px] font-bold block pt-1 ${driver.scoreImpact >= 0 ? "text-signal-good" : "text-signal-bad"}`}>
                      {driver.scoreImpact >= 0 ? `+${driver.scoreImpact}` : driver.scoreImpact} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-border">
              <span className="label-eyebrow mb-2 block">Top Decision Risks & Recommended Actions</span>
              <div className="space-y-2">
                {decisionQual.topRisks.map((risk, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between p-3 rounded bg-background/40 border border-border text-xs gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className={`size-4 shrink-0 ${risk.level === "High" ? "text-signal-bad" : "text-signal-warn"}`} />
                      <div>
                        <span className="font-semibold text-foreground">{risk.title}</span>
                        <span className="text-muted-foreground block text-[11px]">{risk.recommendation}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${risk.level === "High" ? "bg-signal-bad/10 text-signal-bad" : "bg-signal-warn/10 text-signal-warn"}`}>
                      {risk.level} Risk
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded bg-accent/10 border border-accent/20 flex items-center justify-between text-xs text-accent-foreground">
              <span className="font-medium">{decisionQual.expectedImprovement}</span>
              <Link to="/ownership" className="font-semibold underline text-accent hover:opacity-80">
                Fix RACI Ownership →
              </Link>
            </div>
          </div>

          {/* Measurable Outcomes & ROI Transparency */}
          <div className="panel p-6 bg-card flex flex-col justify-between space-y-4">
            <div>
              <div className="label-eyebrow flex items-center gap-1.5">
                <DollarSign className="size-4 text-signal-good" />
                <span>Phase 10 — Measurable Outcomes</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Estimated impact based on real operational inputs.
              </p>

              <div className="py-4 flex flex-col items-center border-b border-border">
                <span className="text-4xl font-bold font-mono text-signal-good tracking-tight">
                  £{(outcomes.estimatedAnnualCostReduction / 1000).toFixed(0)}k
                </span>
                <span className="text-[10px] text-muted-foreground uppercase font-mono mt-1">
                  Estimated Annual Cost Reduction
                </span>
              </div>

              <div className="space-y-3 pt-3 text-xs">
                <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                  <span className="text-muted-foreground">Hours Saved / Week:</span>
                  <span className="text-foreground font-mono">{outcomes.estimatedHoursSavedPerWeek} hrs/wk</span>
                </div>
                <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                  <span className="text-muted-foreground">Decision Latency Reduction:</span>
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
              <span className="label-eyebrow text-[9px] text-muted-foreground block mb-2">Calculation Methodology</span>
              <ul className="space-y-1.5 text-[10px] text-muted-foreground">
                {outcomes.calculationBreakdown.slice(0, 2).map((item, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span className="truncate">{item.factor}:</span>
                    <span className="font-mono text-foreground shrink-0">{item.impact}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Operational Risks Matrix */}
        <section className="panel p-6 bg-card space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <div className="label-eyebrow flex items-center gap-1.5">
                <ShieldAlert className="size-4 text-signal-bad" />
                <span>Phase 4 — Operational Risk Engine</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Identified from live RACI matrix and diagnostic assessment data.
              </p>
            </div>
            <Link to="/bottlenecks" className="text-xs text-accent hover:underline font-semibold">
              Manage All Risks →
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {roleView.prioritizedRisks.map((risk) => (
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
                    <span className="text-muted-foreground">Owner:</span>
                    <span className="font-mono text-foreground font-medium">{risk.owner}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Cost of Inaction:</span>
                    <span className="font-mono text-signal-bad font-semibold">{risk.costOfInaction}</span>
                  </div>
                  <div className="p-2 rounded bg-card text-[11px] text-foreground border border-border">
                    <strong className="text-accent font-mono block text-[9px] uppercase">Recommended Action:</strong>
                    {risk.recommendedAction}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Board Governance Summary */}
        <section className="panel p-6 bg-card space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <div className="label-eyebrow flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-accent" />
                <span>Phase 6 — Board Governance Summary</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Executive view for board review, executive alignment, and operational governance.
              </p>
            </div>
            <Link to="/report" className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity">
              Full Board Report →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-5 text-xs font-mono">
            <div className="p-3 rounded bg-background/50 border border-border text-center">
              <span className="text-muted-foreground block text-[9px] uppercase">Critical Risks</span>
              <span className="text-2xl font-bold text-signal-bad mt-1 block">{gov.criticalRisksCount}</span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border text-center">
              <span className="text-muted-foreground block text-[9px] uppercase">Unresolved RACI Gaps</span>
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

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 pt-2 text-xs">
            <div className="p-3 rounded bg-background/40 border border-border space-y-1">
              <span className="label-eyebrow text-signal-bad">WHAT IS AT RISK?</span>
              <p className="text-muted-foreground text-xs">{gov.boardSummary.whatIsAtRisk}</p>
            </div>
            <div className="p-3 rounded bg-background/40 border border-border space-y-1">
              <span className="label-eyebrow text-accent">WHO OWNS IT?</span>
              <p className="text-muted-foreground text-xs">{gov.boardSummary.whoOwnsIt}</p>
            </div>
            <div className="p-3 rounded bg-background/40 border border-border space-y-1">
              <span className="label-eyebrow text-signal-good">WHAT HAS BEEN DONE?</span>
              <p className="text-muted-foreground text-xs">{gov.boardSummary.whatHasBeenDone}</p>
            </div>
            <div className="p-3 rounded bg-background/40 border border-border space-y-1">
              <span className="label-eyebrow text-signal-warn">WHAT REMAINS?</span>
              <p className="text-muted-foreground text-xs">{gov.boardSummary.whatRemains}</p>
            </div>
            <div className="p-3 rounded bg-background/40 border border-border space-y-1">
              <span className="label-eyebrow text-foreground">BUSINESS IMPACT</span>
              <p className="text-muted-foreground text-xs">{gov.boardSummary.businessImpact}</p>
            </div>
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

          {/* Phase 5 — Honest Enterprise Benchmarking (No Fake Data) */}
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
    </AppShell>
  );
}
