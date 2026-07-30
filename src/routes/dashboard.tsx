import { createFileRoute } from "@tanstack/react-router";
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
  PieChart,
  Pie,
} from "recharts";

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

  // Recharts color scheme in sync with OKLCH variables
  const goodColor = "oklch(0.72 0.15 155)";
  const warnColor = "oklch(0.8 0.14 82)";
  const badColor = "oklch(0.63 0.19 22)";

  // Format data for Recharts BarChart
  const chartData = computed.dimensions.map((d) => ({
    name: d.label,
    score: d.score,
    color: d.score >= 75 ? goodColor : d.score >= 55 ? warnColor : badColor,
  }));

  // Format data for Recharts PieChart (Ownership breakdown)
  const totalRaci = dbState.ownership.length;
  const noOwnerCount = dbState.ownership.filter((r) => r.issue === "no-owner").length;
  const conflictCount = dbState.ownership.filter((r) => r.issue === "conflicting" || r.issue === "multiple" || r.issue === "missing-accountability").length;
  const clearCount = totalRaci - noOwnerCount - conflictCount;

  const pieData = [
    { name: "Clear Ownership", value: clearCount, color: goodColor },
    { name: "Gaps (No Owner)", value: noOwnerCount, color: badColor },
    { name: "Conflicts/Gaps", value: conflictCount, color: warnColor },
  ].filter((p) => p.value > 0);

  const handleCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanyMutation.mutate({
      name: companyName,
      headcount: Number(headcount),
      departments: Number(departments),
      analyst,
    });
  };

  const executiveSummaryText = `Northwind Group operates an enterprise with ${company.headcount} employees across ${company.departments} departments. Operational diagnostics show a health score of ${computed.healthScore}/100. Throughput issues are not caused by lack of systems (${dbState.diagnostics.find(d => d.id === 'software')?.captured.length || 7} active software packages in use), but rather by unclear ownership at critical checkpoints. Currently, ${noOwnerCount} process steps have no named owner, and duplicate approvals exist. Introducing AI tools in this state would speed up broken loops. We recommend a structured 90-day remediation plan to resolve accountability and master data declarations before activating automation.`;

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
              className="border border-border px-4 py-2 text-xs font-medium transition-colors hover:bg-secondary text-foreground cursor-pointer"
            >
              {editing ? "Cancel Edit" : "Edit Org Details"}
            </button>
            <button
              onClick={() => {
                if (confirm("Are you sure you want to reset the database back to default mock data? All your edits will be overwritten.")) {
                  resetDbMutation.mutate();
                }
              }}
              className="border border-destructive/30 text-destructive/80 px-4 py-2 text-xs font-medium transition-colors hover:bg-destructive/10 cursor-pointer"
            >
              Reset Data
            </button>
          </div>
        }
      />

      <div className="space-y-10 px-6 py-10 md:px-10">
        {editing && (
          <form onSubmit={handleCompanySubmit} className="panel p-6 space-y-4 max-w-xl">
            <h3 className="font-semibold text-sm">Edit Organisation Parameters</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-eyebrow" htmlFor="companyName">Organisation Name</label>
                <input
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                  required
                />
              </div>
              <div>
                <label className="label-eyebrow" htmlFor="analyst">Analyst</label>
                <input
                  id="analyst"
                  value={analyst}
                  onChange={(e) => setAnalyst(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                  required
                />
              </div>
              <div>
                <label className="label-eyebrow" htmlFor="headcount">Headcount</label>
                <input
                  id="headcount"
                  type="number"
                  value={headcount}
                  onChange={(e) => setHeadcount(Number(e.target.value))}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                  required
                />
              </div>
              <div>
                <label className="label-eyebrow" htmlFor="departments">Departments Count</label>
                <input
                  id="departments"
                  type="number"
                  value={departments}
                  onChange={(e) => setDepartments(Number(e.target.value))}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={updateCompanyMutation.isPending}
              className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              {updateCompanyMutation.isPending ? "Saving..." : "Save Parameters"}
            </button>
          </form>
        )}

        <ReadinessGate />

        <section>
          <div className="label-eyebrow">Operating indicators</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {computed.metrics.slice(0, 4).map((m) => (
              <ScorePanel
                key={m.key}
                label={m.label}
                score={m.score}
                delta={m.delta}
                note={m.note}
              />
            ))}
          </div>
        </section>

        {/* Charts & Analytics section */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="panel p-6 flex flex-col justify-between">
            <div>
              <div className="label-eyebrow">Readiness dimensions profile</div>
              <p className="text-xs text-muted-foreground mt-1">
                Visualizing scores across eight assessment pillars.
              </p>
            </div>
            <div className="mt-6 h-64 w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                    <XAxis type="number" domain={[0, 100]} stroke="#686868" fontSize={10} fontClassName="font-mono" />
                    <YAxis dataKey="name" type="category" width={110} stroke="#686868" fontSize={9} fontClassName="font-mono" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "oklch(0.199 0.013 250)", borderColor: "oklch(0.29 0.014 250)", borderRadius: "4px" }}
                      labelStyle={{ color: "white", fontSize: "11px", fontWeight: "bold" }}
                      itemStyle={{ color: "lightgray", fontSize: "11px" }}
                    />
                    <Bar dataKey="score" radius={[0, 2, 2, 0]} barSize={14}>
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

          <div className="panel p-6 flex flex-col justify-between">
            <div>
              <div className="label-eyebrow">RACI Accountability Coverage</div>
              <p className="text-xs text-muted-foreground mt-1">
                Breakdown of ownership status across mapped workflow steps.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-[1fr_130px] items-center gap-4">
              <div className="h-56 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: "oklch(0.199 0.013 250)", borderColor: "oklch(0.29 0.014 250)", borderRadius: "4px" }}
                        itemStyle={{ color: "lightgray", fontSize: "11px" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full bg-muted/10 animate-pulse rounded" />
                )}
              </div>
              <div className="space-y-4">
                {pieData.map((p) => {
                  const percent = Math.round((p.value / totalRaci) * 100) || 0;
                  return (
                    <div key={p.name} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                        <span className="font-mono text-[10px] uppercase text-muted-foreground whitespace-nowrap">{p.name}</span>
                      </div>
                      <div className="font-mono text-lg font-semibold pl-4">
                        {p.value} <span className="text-xs text-muted-foreground font-normal">({percent}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="panel p-6 md:p-8">
            <div className="label-eyebrow">Executive summary</div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {executiveSummaryText}
            </p>
          </div>
          <div className="panel p-6 md:p-8">
            <div className="label-eyebrow">Applied principles</div>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {principles.map((p) => (
                <li key={p} className="flex gap-3">
                  <span className="mt-2 inline-block size-1 shrink-0 bg-accent" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </AppShell>
  );
}