import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/server-functions";
import { computeMetrics } from "@/lib/scoring";

const nav = [
  { to: "/dashboard", label: "Executive Dashboard", index: "00" },
  { to: "/diagnostics", label: "Operational Diagnostics", index: "01" },
  { to: "/workflow", label: "Workflow Mapping", index: "02" },
  { to: "/ownership", label: "Ownership Engine", index: "03" },
  { to: "/bottlenecks", label: "Bottleneck Detection", index: "04" },
  { to: "/readiness", label: "AI Readiness", index: "05" },
  { to: "/recommendations", label: "Recommendations", index: "06" },
  { to: "/blueprint", label: "Automation Blueprint", index: "07" },
  { to: "/report", label: "Executive Report", index: "08" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const { isAiReady, readinessScore } = dbState 
    ? computeMetrics(dbState) 
    : { isAiReady: false, readinessScore: 38 };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
          <Link to="/dashboard" className="border-b border-border px-6 py-6">
            <div className="text-sm font-semibold tracking-tight text-foreground">
              OpsArchitect AI
            </div>
            <div className="label-eyebrow mt-1">Operational Diagnostics</div>
          </Link>

          <nav className="flex-1 overflow-y-auto py-4">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{
                  className:
                    "bg-sidebar-accent text-sidebar-accent-foreground border-l-accent",
                }}
                inactiveProps={{ className: "border-l-transparent text-muted-foreground" }}
                className="flex items-baseline gap-3 border-l-2 px-6 py-2.5 text-sm transition-colors hover:text-foreground hover:bg-secondary/30"
              >
                <span className="font-mono text-[10px] opacity-60">{item.index}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="border-t border-border px-6 py-5">
            <div className="label-eyebrow">Readiness gate</div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`inline-block size-2 rounded-full ${isAiReady ? "bg-signal-good" : "bg-signal-bad"}`}
              />
              <span className="text-sm font-medium">
                {isAiReady ? "AI Ready" : "Not Ready for AI"}
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-muted-foreground">
              Score {readinessScore} / 100
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="flex items-center gap-4 overflow-x-auto border-b border-border px-5 py-3 lg:hidden">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{ className: "text-foreground" }}
                inactiveProps={{ className: "text-muted-foreground" }}
                className="shrink-0 text-xs whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  module,
  title,
  intro,
  actions,
}: {
  module: string;
  title: string;
  intro: string;
  actions?: ReactNode;
}) {
  return (
    <header className="border-b border-border px-6 py-10 md:px-10">
      <div className="label-eyebrow">{module}</div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <h1 className="max-w-3xl text-3xl font-semibold md:text-4xl">{title}</h1>
        {actions}
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">{intro}</p>
    </header>
  );
}