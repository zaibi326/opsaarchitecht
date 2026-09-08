import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/api";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  Sparkles,
  Workflow,
  ShieldAlert,
  ShieldCheck,
  CheckSquare,
  TrendingUp,
  Layers,
  FileText,
  Lock,
  ArrowRight,
  ChevronRight,
  Info,
  CheckCircle2,
  Sliders,
  X,
  Search,
  Building2,
  Target,
  Scale,
  HeartPulse,
} from "lucide-react";

export const Route = createFileRoute("/modules")({
  head: () => ({
    meta: [
      { title: "Platform Modules — OpsArchitect AI" },
      {
        name: "description",
        content:
          "Explore the 8 enterprise operational modules powering OpsArchitect AI: Operational Diagnostics, Workflow Mapping, RACI Ownership, Bottlenecks, AI Readiness, Recommendations, Blueprint, and Executive Reports.",
      },
    ],
  }),
  component: ModulesPage,
});

const ALL_MODULES = [
  {
    n: "01",
    title: "Operational Diagnostics",
    path: "/diagnostics",
    icon: Sparkles,
    badge: "Layer 1: Core Enterprise",
    desc: "Structured AI-guided discovery interviews capturing organizational departments, roles, decision flows, and recurring operational pain points.",
    outcome:
      "Quantifies baseline operational friction, maps departmental handoffs, and establishes empirical diagnostic benchmarks.",
  },
  {
    n: "02",
    title: "Process Reality Assessment",
    path: "/process-reality",
    icon: Workflow,
    badge: "Layer 1: Process Reality",
    desc: "Designed Process vs. Actual Process comparison, identifying manual workarounds, shadow lanes, and employee compensation for broken workflows without worker blame.",
    outcome:
      "Exposes where official workflows fail on the floor and quantifies the annual labor cost spent manually bridging broken handoffs.",
  },
  {
    n: "03",
    title: "Workflow Mapping",
    path: "/workflow",
    icon: Workflow,
    badge: "Layer 1: Coordinates",
    desc: "Interactive visual process mapping with coordinate tracking, handoff delay flags, and multi-system data sync visualization.",
    outcome:
      "Exposes hidden approval dead-ends, manual re-keying steps, and information latency across cross-functional workflows.",
  },
  {
    n: "04",
    title: "Ownership & Decision Rights",
    path: "/ownership",
    icon: ShieldAlert,
    badge: "Layer 1: RACI Engine",
    desc: "Empirical RACI matrix audit identifying unassigned process steps, ambiguous decision makers, and accountability overlaps.",
    outcome:
      "Eliminates unowned operational steps, clarifies single-point accountability, and resolves governance bottlenecks.",
  },
  {
    n: "05",
    title: "Decision Intelligence & Authority Alignment",
    path: "/decision-intelligence",
    icon: Target,
    badge: "Central Intelligence",
    desc: "Structured Decision Objects, Signal-to-Authority alignment diagnostic, Accountability vs Authority risk radar, and interactive Cross-Functional Impact Chains.",
    outcome:
      "Eliminates 'Signal without Authority' loops and aligns decision rights directly with operational accountability.",
  },
  {
    n: "06",
    title: "Bottleneck Detection",
    path: "/bottlenecks",
    icon: ShieldCheck,
    badge: "Layer 1: Root Cause",
    desc: "Automated KPI impact scoring, friction frequency analysis, and root cause diagnosis across all workflow stages.",
    outcome:
      "Ranks capacity bottlenecks by severity and financial impact, enabling targeted high-ROI operational fixes.",
  },
  {
    n: "07",
    title: "Risk-Based Automation Gate",
    path: "/governance",
    icon: Scale,
    badge: "Crown Jewel: DO NOT AUTOMATE",
    desc: "10-dimension risk evaluation gate (Green/Yellow/Red) and 'DO NOT AUTOMATE YET' dossiers that protect capital by blocking premature automation.",
    outcome:
      "Enforces 'Don't Automate Chaos' by ensuring organizational remediations are completed before any technical automation begins.",
  },
  {
    n: "08",
    title: "AI Readiness Assessment",
    path: "/readiness",
    icon: CheckSquare,
    badge: "Progressive Scoring",
    desc: "Multi-factor AI readiness checklist evaluating process documentation cleanliness, RACI clarity, and API integration maturity.",
    outcome:
      "Calculates an objective, benchmarked AI Readiness Index (0-100) before high-risk automation investments are made.",
  },
  {
    n: "09",
    title: "Healthcare Decision Intelligence",
    path: "/healthcare",
    icon: HeartPulse,
    badge: "Domain: Healthcare Intelligence",
    desc: "11-step clinical/financial value chain handoff mapping, Length of Stay (LOS) multi-role alignment scenario, and pre-service denial pre-emption.",
    outcome:
      "Surfaces tomorrow's clinical denial and avoidable days while operational decisions remain actionable.",
  },
  {
    n: "10",
    title: "Hospitality Intelligence",
    path: "/hospitality",
    icon: Building2,
    badge: "Domain: Hospitality Intelligence",
    desc: "Real-world operational friction models, 4-state human judgment gate, and live multi-variable stress testing lab.",
    outcome:
      "Prevents automating chaos by enforcing physical readiness reconciliation, F&B load checks, and context-aware revenue governance.",
  },
  {
    n: "11",
    title: "Executive Operational Report",
    path: "/report",
    icon: FileText,
    badge: "Board-Ready PDF / CSV",
    desc: "Comprehensive C-suite report compiler incorporating overall health score, RACI matrix, bottleneck heatmaps, transparent Cost of Friction, and 90-day intervention plans.",
    outcome:
      "Delivers a boardroom-ready operational decision instrument for CEOs, COOs, CFOs, and Board Directors.",
  },
] as const;

function ModulesPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [lockedModalModule, setLockedModalModule] = useState<{ title: string; n: string } | null>(null);

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const isLoggedIn = !!dbState?.authenticated;

  const filteredModules = ALL_MODULES.filter(
    (m) =>
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.outcome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.badge.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const renderContent = () => (
    <div className="space-y-10 pb-16">
      {/* Header Banner */}
      <div className="border-b border-border bg-card/20 py-10 px-6 md:px-10">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent font-mono text-[11px] font-semibold uppercase tracking-wider">
            <Layers className="size-3.5" />
            <span>Platform Overview — 8 Enterprise Modules</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Enterprise Operational Modules
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            OpsArchitect AI follows a strict operational hierarchy: structure and RACI accountability first, AI readiness second, and automation last. Explore all 8 core modules designed for executive governance.
          </p>

          {/* Search bar */}
          <div className="pt-4 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Filter operational modules by keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded border border-input bg-background/80 pl-9 pr-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none transition-colors"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Unauthenticated Onboarding Helper Banner */}
      {!isLoggedIn && (
        <div className="mx-auto max-w-6xl px-6">
          <div className="relative overflow-hidden rounded-xl border border-accent/30 bg-gradient-to-r from-accent/10 via-card to-card p-6 md:p-8 shadow-xl">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-accent text-xs font-mono font-semibold uppercase tracking-wider">
                  <Info className="size-4" />
                  <span>Executive Guidance</span>
                </div>
                <h2 className="text-lg font-bold text-foreground">
                  Unlock Deep Operational Insights for Your Enterprise
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Complete our 3-step baseline assessment (takes ~3 minutes) to quantify your organization's friction cost, RACI ownership gaps, and live AI readiness index across all 8 modules.
                </p>
              </div>

              <Link
                to="/"
                search={{ assessment: "start" }}
                className="shrink-0 rounded bg-accent px-5 py-3 text-xs font-bold text-accent-foreground shadow-lg hover:bg-accent/90 transition-all flex items-center gap-2 cursor-pointer hover:scale-105"
              >
                <Sliders className="size-4" />
                <span>Start 3-Step Assessment</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Grid of 8 Modules */}
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {filteredModules.map((m) => {
            const Icon = m.icon;

            return (
              <div
                key={m.n}
                className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-6 md:p-8 shadow-sm transition-all duration-300 hover:border-accent/60 hover:shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  {/* Top line: Module number, Icon, Badge */}
                  <div className="flex items-center justify-between border-b border-border/60 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent group-hover:bg-accent group-hover:text-accent-foreground transition-all duration-300">
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <span className="font-mono text-xs text-accent font-bold">Module {m.n}</span>
                        <div className="text-[10px] text-muted-foreground font-mono">{m.badge}</div>
                      </div>
                    </div>

                    {!isLoggedIn && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-medium text-amber-400">
                        <Lock className="size-3" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-base font-bold text-foreground group-hover:text-accent transition-colors flex items-center gap-2">
                      <span>{m.title}</span>
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{m.desc}</p>
                  </div>

                  {/* Expected Business Outcome */}
                  <div className="rounded-lg border border-border/70 bg-secondary/40 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-accent">
                      <CheckCircle2 className="size-3" />
                      <span>Expected Business Outcome</span>
                    </div>
                    <p className="text-xs text-foreground/90 leading-relaxed">{m.outcome}</p>
                  </div>
                </div>

                {/* Footer Action / Button */}
                <div className="mt-6 border-t border-border/60 pt-4 flex items-center justify-between">
                  {isLoggedIn ? (
                    <button
                      onClick={() => navigate({ to: m.path })}
                      className="w-full flex items-center justify-between rounded border border-accent/30 bg-accent/10 px-4 py-2.5 text-xs font-semibold text-accent hover:bg-accent hover:text-accent-foreground transition-all cursor-pointer"
                    >
                      <span>Explore Module {m.n}</span>
                      <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  ) : (
                    <div className="w-full space-y-2">
                      <p className="text-[11px] text-amber-400/90 font-medium flex items-center gap-1.5">
                        <Lock className="size-3 shrink-0" />
                        <span>Complete the 3-step assessment to unlock detailed insights.</span>
                      </p>
                      <button
                        onClick={() => setLockedModalModule({ title: m.title, n: m.n })}
                        className="w-full flex items-center justify-center gap-2 rounded border border-border bg-secondary/60 px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent hover:text-accent-foreground transition-all cursor-pointer"
                      >
                        <span>Preview Lock Requirements</span>
                        <ChevronRight className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Locked Module Context Modal for /modules page */}
      {lockedModalModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl space-y-5 relative">
            <button
              onClick={() => setLockedModalModule(null)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground p-1 rounded"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-amber-400 font-mono text-[10px] uppercase tracking-wider font-semibold">
                <Lock className="size-3" />
                <span>Module {lockedModalModule.n} Locked</span>
              </div>
              <h3 className="text-lg font-bold text-foreground">
                {lockedModalModule.title}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Complete the 3-step assessment to unlock detailed insights, personalized RACI matrices, financial friction models, and exportable executive reports.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs space-y-1.5 text-muted-foreground">
              <div className="font-semibold text-foreground">Assessment Highlights:</div>
              <ul className="space-y-1 list-disc list-inside text-[11px]">
                <li>Takes approximately 3 minutes</li>
                <li>Zero mandatory sign-up required upfront</li>
                <li>Instant dynamic live operational score</li>
              </ul>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  setLockedModalModule(null);
                  navigate({ to: "/", search: { assessment: "start" } });
                }}
                className="flex-1 rounded bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow hover:opacity-90 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Start 3-Step Assessment</span>
                <ArrowRight className="size-3.5" />
              </button>
              <button
                onClick={() => setLockedModalModule(null)}
                className="rounded border border-border px-3 py-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (isLoggedIn) {
    return (
      <AppShell>
        <PageHeader
          module="PLATFORM ARCHITECTURE"
          title="Executive Platform Modules Overview"
          intro="Comprehensive breakdown of OpsArchitect AI's 8 operational modules. Maintain continuous governance across diagnostic discovery, process mapping, RACI ownership, and AI readiness."
        />
        {renderContent()}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Public Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/40 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5 cursor-pointer">
            <div className="p-1.5 rounded bg-accent/10 border border-accent/20">
              <Layers className="size-5 text-accent" />
            </div>
            <span className="text-sm font-bold tracking-tight text-foreground font-sans">
              OpsArchitect AI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-muted-foreground font-sans">
            <Link to="/" className="hover:text-accent transition-colors">
              Home &amp; Philosophy
            </Link>
            <Link to="/" search={{ assessment: "start" }} className="hover:text-accent transition-colors">
              Assessment Engine
            </Link>
            <Link to="/modules" className="text-accent font-semibold">
              Platform Modules
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              search={{ assessment: "start" }}
              className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold rounded hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span>Start Assessment</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {renderContent()}

      {/* Public Footer */}
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-10 text-xs text-muted-foreground border-t border-border">
        <span>OpsArchitect AI — Operational Diagnostics &amp; AI Readiness</span>
        <div className="flex flex-wrap gap-6">
          <Link to="/" className="hover:text-accent transition-colors">
            Home
          </Link>
          <Link to="/" search={{ assessment: "start" }} className="hover:text-accent transition-colors">
            Assessment Engine
          </Link>
          <Link to="/modules" className="text-accent">
            Platform Modules
          </Link>
          <Link to="/strategy-session" className="hover:text-accent transition-colors">
            1-on-1 Executive Review
          </Link>
        </div>
      </footer>
    </div>
  );
}
