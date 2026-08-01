import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScorePanel } from "@/components/score-panel";
import { ReadinessGate } from "@/components/readiness-gate";
import { getDbState, updateCompany, resetDatabase } from "@/lib/server-functions";
import { computeMetrics } from "@/lib/scoring";
import { principles } from "@/lib/ops-data";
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
import { DollarSign, Clock, Layers, Award, TrendingUp, HelpCircle } from "lucide-react";

const TITLE = "Executive Dashboard — OpsArchitect AI";
const DESC =
  "Operational health, ownership, workflow maturity, data quality and AI readiness in one executive surface.";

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

function Dashboard() {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [editing, setEditing] = useState(false);

  // Form states for company editing
  const [companyName, setCompanyName] = useState("");
  const [headcount, setHeadcount] = useState(0);
  const [departments, setDepartments] = useState(0);
  const [analyst, setAnalyst] = useState("");

  useEffect(() => {
    setMounted(true);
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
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

  const computed = computeMetrics(dbState);
  const { company } = dbState;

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

  // Trend analysis line chart coordinates (simulating progress phases)
  const trendData = [
    { name: "Day 0 (Audit)", score: computed.readinessScore },
    { name: "Day 30 (Fixes)", score: Math.min(100, computed.readinessScore + 14) },
    { name: "Day 45 (Align)", score: Math.min(100, computed.readinessScore + 28) },
    { name: "Day 60 (Sync)", score: Math.min(100, computed.readinessScore + 39) },
    { name: "Day 90 (Deploy)", score: Math.min(100, computed.readinessScore + 48) },
  ];

  const totalRaci = dbState.ownership.length;
  const noOwnerCount = dbState.ownership.filter((r) => r.issue === "no-owner").length;

  const handleCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanyMutation.mutate({
      name: companyName,
      headcount: Number(headcount),
      departments: Number(departments),
      analyst,
    });
  };

  // Mock financial impact calculations from bottlenecks
  const activeCount = computed.computedBottlenecks.filter((b) => !b.resolved).length;
  const financialLeakageValue = activeCount * 35000; // estimated annual leakage of £35k per active bottleneck

  const executiveSummaryText = `${company.name} operates an enterprise scale organization of ${company.headcount} employees. Diagnostics indicate an Operational Health Score of ${computed.healthScore}/100. Throughput constraints are primarily caused by accountability gaps (${noOwnerCount} steps in RACI unowned) rather than system limitations. Automating at this stage would solidify duplicate workflows. We recommend executing the 90-day transformation sequence before deploying AI.`;

  return (
    <AppShell>
      <PageHeader
        module="Module 00 — Executive Dashboard"
        title={company.name}
        intro={`${company.headcount} employees · ${company.departments} departments · assessed on ${company.assessedOn} by ${company.analyst}.`}
        actions={
          <div className="flex gap-3">
            <button
              onClick={() => setEditing(!editing)}
              className="border border-border px-4 py-2 text-xs font-medium transition-colors hover:bg-secondary text-foreground cursor-pointer rounded"
            >
              {editing ? "Cancel" : "Edit Org Details"}
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    "Are you sure you want to reset the database back to default mock data? All your edits will be overwritten.",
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

      <div className="space-y-8 px-6 py-10 md:px-10">
        {editing && (
          <form onSubmit={handleCompanySubmit} className="panel p-6 space-y-4 max-w-xl bg-card">
            <h3 className="font-semibold text-sm">Edit Organisation Parameters</h3>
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
                  Analyst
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

        {/* Six Executive KPIs */}
        <section className="space-y-4">
          <div className="label-eyebrow">Enterprise Core KPIs</div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <ScorePanel
              label="Operational Health"
              score={computed.healthScore}
              note="Process structure compliance index."
            />
            <ScorePanel
              label="Ownership Health"
              score={computed.ownershipScore}
              note="Percentage of steps with named owners."
            />
            <ScorePanel
              label="Decision Speed"
              score={computed.decisionScore}
              note="Reflected from approval chain reviews."
            />
            <ScorePanel
              label="Workflow Efficiency"
              score={computed.workflowScore}
              note="Penalty score from delay flags."
            />
            <ScorePanel
              label="AI Readiness"
              score={computed.readinessScore}
              note="Global average across 8 pillars."
            />
            <ScorePanel
              label="Automation Potential"
              score={computed.automationScore}
              note="Latent value unlocked by fixes."
            />
          </div>
        </section>

        {/* Charts Section: Trend Analysis & Financial Impact */}
        <section className="grid gap-6 lg:grid-cols-3">
          {/* Trend Analysis */}
          <div className="panel p-6 bg-card flex flex-col justify-between lg:col-span-2">
            <div>
              <div className="label-eyebrow flex items-center gap-1.5">
                <TrendingUp className="size-4 text-accent" />
                <span>90-Day Transition Trend Analysis</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Projected AI readiness score improvements across the implementation milestones.
              </p>
            </div>
            <div className="mt-6 h-64 w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ left: -15, right: 15, top: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                    <XAxis dataKey="name" stroke="#888888" fontSize={9} fontClassName="font-mono" />
                    <YAxis
                      domain={[0, 100]}
                      stroke="#888888"
                      fontSize={9}
                      fontClassName="font-mono"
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
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="oklch(0.62 0.13 230)"
                      strokeWidth={2.5}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full bg-muted/10 animate-pulse rounded" />
              )}
            </div>
          </div>

          {/* Financial Impact tracker */}
          <div className="panel p-6 bg-card flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <div className="label-eyebrow flex items-center gap-1.5">
                  <DollarSign className="size-4 text-signal-bad" />
                  <span>Financial Leakage Tracker</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Estimated annual financial loss caused by active bottlenecks.
                </p>
              </div>

              <div className="py-6 flex flex-col items-center">
                <span className="text-4xl font-bold font-mono text-signal-bad tracking-tight">
                  £{(financialLeakageValue / 1000).toFixed(0)}k
                </span>
                <span className="text-[10px] text-muted-foreground uppercase font-mono mt-1">
                  Estimated annual leakage
                </span>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                  <span className="text-muted-foreground">Active Bottlenecks:</span>
                  <span className="text-foreground font-mono">{activeCount} items</span>
                </div>
                <div className="flex justify-between border-b border-border pb-1.5 font-medium">
                  <span className="text-muted-foreground">Avg Leak / bottleneck:</span>
                  <span className="text-foreground font-mono">£35,000 / yr</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <Link
                to="/bottlenecks"
                className="bg-primary text-primary-foreground text-center py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity cursor-pointer block"
              >
                Inspect Bottlenecks
              </Link>
            </div>
          </div>
        </section>

        {/* Readiness dimension profile */}
        <section className="grid gap-6 lg:grid-cols-3">
          <div className="panel p-6 bg-card lg:col-span-2 flex flex-col justify-between">
            <div>
              <div className="label-eyebrow">Readiness Profile Grid</div>
              <p className="text-xs text-muted-foreground mt-1">
                Organizational profile score breakdown across eight primary assessment dimensions.
              </p>
            </div>
            <div className="mt-6 h-64 w-full">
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
                      fontClassName="font-mono"
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={110}
                      stroke="#888888"
                      fontSize={9}
                      fontClassName="font-mono"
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

          <div className="panel p-6 bg-card flex flex-col justify-between">
            <div>
              <div className="label-eyebrow">Executive Summary</div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground font-medium">
                {executiveSummaryText}
              </p>
            </div>
            <div className="pt-4 border-t border-border space-y-2">
              <Link
                to="/report"
                className="bg-primary text-primary-foreground text-center py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity block cursor-pointer"
              >
                Compile Board Report
              </Link>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
