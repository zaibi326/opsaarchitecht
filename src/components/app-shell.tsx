import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getDbState, logoutUser } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import {
  Sun,
  Moon,
  Search,
  Sparkles,
  ShieldAlert,
  Workflow,
  FileText,
  CheckSquare,
  Layers,
  Cpu,
  LogOut,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";

const nav = [
  { to: "/dashboard", label: "Executive Dashboard", index: "00", icon: Layers },
  { to: "/modules", label: "Platform Modules", index: "01", icon: Layers },
  { to: "/diagnostics", label: "Operational Diagnostics", index: "02", icon: Sparkles },
  { to: "/workflow", label: "Workflow Mapping", index: "03", icon: Workflow },
  { to: "/ownership", label: "Ownership Engine", index: "04", icon: ShieldAlert },
  { to: "/bottlenecks", label: "Bottleneck Detection", index: "05", icon: ShieldAlert },
  { to: "/readiness", label: "AI Readiness", index: "06", icon: CheckSquare },
  { to: "/recommendations", label: "Recommendations", index: "07", icon: CheckSquare },
  { to: "/blueprint", label: "Automation Blueprint", index: "08", icon: Layers },
  { to: "/automations", label: "Automation Engine", index: "09", icon: Cpu },
  { to: "/report", label: "Executive Report", index: "10", icon: FileText },
  { to: "/hospitality", label: "Hospitality Intelligence", index: "11", icon: Building2 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  const { data: dbState, isLoading, isFetching, isFetchedAfterMount } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
    retry: false,
  });

  // Session cookie synchronization
  useEffect(() => {
    try {
      const token = localStorage.getItem("session_token");
      if (token) {
        document.cookie = `session_token=${token}; path=/; max-age=2592000; SameSite=Lax`;
        document.cookie = `session_token=${token}; path=/; max-age=2592000; SameSite=None; Secure`;
      }
    } catch (e) {
      console.warn("Storage sync notice:", e);
    }
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (isFetchedAfterMount && !isFetching && (!dbState || !dbState.authenticated)) {
      navigate({ to: "/auth", replace: true });
    }
  }, [dbState, isFetchedAfterMount, isFetching, navigate]);

  // Theme synchronization
  useEffect(() => {
    const saved = localStorage.getItem("theme") as "light" | "dark";
    if (saved) {
      setTheme(saved);
      if (saved === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } else {
      // Default to dark mode
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
  }, []);

  // Keyboard shortcut listener for Ctrl+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  if (!dbState || !dbState.authenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <span className="text-xs font-mono text-muted-foreground animate-pulse">
          Loading secure session...
        </span>
      </div>
    );
  }

  const { isAiReady, readinessScore, computedBottlenecks } = computeMetrics(dbState as any);


  const handleNavigate = (path: string) => {
    setOpen(false);
    navigate({ to: path });
  };

  // Search items collection
  const modulesSearch = nav;
  const workflowNodesSearch = dbState?.workflow_nodes || [];
  const activeBottlenecksSearch = computedBottlenecks.filter((b) => !b.resolved) || [];
  const ownershipIssuesSearch = dbState?.ownership.filter((r) => r.issue !== "none") || [];
  const recommendationsSearch = dbState?.remediation_completed || [];

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <div className="mx-auto flex max-w-[1600px]">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
          <Link
            to="/dashboard"
            className="border-b border-border px-6 py-6 flex items-center justify-between"
          >
            <div>
              <div className="text-sm font-semibold tracking-tight text-foreground">
                OpsArchitect AI
              </div>
              <div className="label-eyebrow mt-1">Operational Intelligence</div>
            </div>
          </Link>

          {/* Search Trigger Button */}
          <div className="px-4 py-3">
            <button
              onClick={() => setOpen(true)}
              className="flex w-full items-center justify-between rounded border border-border bg-background/50 px-3 py-2 text-xs text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search className="size-3.5" />
                <span>Search platform...</span>
              </span>
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[9px] font-medium opacity-100">
                <span className="text-[10px]">Ctrl</span>K
              </kbd>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto py-2">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  activeProps={{
                    className:
                      "bg-sidebar-accent text-sidebar-accent-foreground border-l-accent font-medium",
                  }}
                  inactiveProps={{ className: "border-l-transparent text-muted-foreground" }}
                  className="flex items-center gap-3 border-l-2 px-6 py-2.5 text-sm transition-all hover:text-foreground hover:bg-secondary/30"
                >
                  <span className="font-mono text-[10px] opacity-60">{item.index}</span>
                  <Icon className="size-4 shrink-0 opacity-80" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Theme switcher, Executive Role & Readiness Gate */}
          <div className="border-t border-border px-6 py-4 flex flex-col gap-4">
            <div>
              <div className="label-eyebrow mb-1">Executive Perspective</div>
              <select
                value={typeof window !== "undefined" ? localStorage.getItem("executive_role") || "CEO" : "CEO"}
                onChange={(e) => {
                  const role = e.target.value;
                  localStorage.setItem("executive_role", role);
                  window.dispatchEvent(new Event("executive_role_changed"));
                  toast.info(`Switched executive view to ${role}`);
                }}
                className="w-full rounded border border-border bg-background px-2.5 py-1.5 text-xs text-foreground font-medium focus:ring-1 focus:ring-accent cursor-pointer"
              >
                <option value="CEO">CEO — Strategic & Governance</option>
                <option value="COO">COO — Operational Execution</option>
                <option value="Operations Manager">Operations Manager — Tactical</option>
                <option value="Department Manager">Department Manager — RACI Focus</option>
                <option value="Admin">Admin — Platform Governance</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className="label-eyebrow">Aesthetics</span>
              <button
                onClick={toggleTheme}
                className="rounded-full p-2 border border-border bg-background/40 hover:bg-secondary transition-all cursor-pointer"
                title="Toggle Light / Dark mode"
                aria-label="Toggle Light / Dark mode"
              >
                {theme === "dark" ? (
                  <Sun className="size-4 text-amber-400" />
                ) : (
                  <Moon className="size-4 text-indigo-600" />
                )}
              </button>
            </div>

            <div>
              <div className="label-eyebrow">Readiness gate</div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block size-2.5 rounded-full animate-pulse ${isAiReady ? "bg-signal-good" : "bg-signal-bad"}`}
                  />
                  <span className="text-sm font-medium">
                    {isAiReady ? "AI Ready" : "Remediation Required"}
                  </span>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {readinessScore}/100
                </span>
              </div>
            </div>

            <div className="border-t border-border pt-3 mt-1 flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground">Session</span>
              <button
                onClick={async () => {
                  try {
                    await logoutUser();
                  } catch (e) {}
                  try {
                    localStorage.removeItem("session_token");
                    document.cookie = "session_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                  } catch (e) {}
                  await queryClient.cancelQueries({ queryKey: ["dbState"] });
                  queryClient.removeQueries({ queryKey: ["dbState"] });
                  toast.success("Logged out successfully.");
                  navigate({ to: "/auth" });
                }}
                className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
              >
                <LogOut className="size-3" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 flex flex-col min-h-screen">
          {/* Mobile Header */}
          <div className="flex flex-col lg:hidden border-b border-border bg-sidebar">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <span className="text-sm font-bold text-foreground">OpsArchitect AI</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setOpen(true)}
                  className="p-2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Search"
                >
                  <Search className="size-4" />
                </button>
                <button
                  onClick={toggleTheme}
                  className="p-2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Theme toggle"
                >
                  {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4 overflow-x-auto px-5 py-3.5">
              {nav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeProps={{
                    className: "text-foreground font-semibold border-b border-accent pb-0.5",
                  }}
                  inactiveProps={{ className: "text-muted-foreground pb-0.5" }}
                  className="shrink-0 text-xs whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-background">{children}</div>
        </main>
      </div>

      {/* Global Command Palette Dialog */}
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search modules, workflows, reports, ownership gaps..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          <CommandGroup heading="Platform Modules">
            {modulesSearch.map((m) => {
              const Icon = m.icon;
              return (
                <CommandItem key={m.to} onSelect={() => handleNavigate(m.to)}>
                  <Icon className="mr-2 size-4 text-accent" />
                  <span>{m.label}</span>
                  <span className="ml-auto text-[10px] font-mono opacity-50">{m.index}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>

          {workflowNodesSearch.length > 0 && (
            <CommandGroup heading="Workflow Steps / Nodes">
              {workflowNodesSearch.map((node) => (
                <CommandItem key={node.id} onSelect={() => handleNavigate("/workflow")}>
                  <Workflow className="mr-2 size-4 text-muted-foreground" />
                  <span>Step: {node.label}</span>
                  <span className="ml-auto text-[9px] border border-border px-1.5 py-0.5 font-mono rounded bg-muted/40 text-muted-foreground">
                    {node.layer}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {activeBottlenecksSearch.length > 0 && (
            <CommandGroup heading="Active Bottlenecks">
              {activeBottlenecksSearch.map((b) => (
                <CommandItem key={b.title} onSelect={() => handleNavigate("/bottlenecks")}>
                  <ShieldAlert className="mr-2 size-4 text-signal-bad" />
                  <span>{b.title}</span>
                  <span className="ml-auto text-[9px] text-signal-bad font-mono">{b.priority}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {ownershipIssuesSearch.length > 0 && (
            <CommandGroup heading="Accountability Gaps">
              {ownershipIssuesSearch.map((r) => (
                <CommandItem key={r.step} onSelect={() => handleNavigate("/ownership")}>
                  <ShieldAlert className="mr-2 size-4 text-signal-warn" />
                  <span>Ownership Gap: {r.step}</span>
                  <span className="ml-auto text-[9px] text-signal-warn font-mono">{r.issue}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          <CommandGroup heading="Executive Report Chapters">
            <CommandItem onSelect={() => handleNavigate("/report")}>
              <FileText className="mr-2 size-4 text-muted-foreground" />
              <span>01 Cover Page</span>
            </CommandItem>
            <CommandItem onSelect={() => handleNavigate("/report")}>
              <FileText className="mr-2 size-4 text-muted-foreground" />
              <span>02 Executive Summary</span>
            </CommandItem>
            <CommandItem onSelect={() => handleNavigate("/report")}>
              <FileText className="mr-2 size-4 text-muted-foreground" />
              <span>03 Diagnostic Area Assessments</span>
            </CommandItem>
            <CommandItem onSelect={() => handleNavigate("/report")}>
              <FileText className="mr-2 size-4 text-muted-foreground" />
              <span>04 RACI Matrix</span>
            </CommandItem>
            <CommandItem onSelect={() => handleNavigate("/report")}>
              <FileText className="mr-2 size-4 text-muted-foreground" />
              <span>05 Bottlenecks &amp; Roadmap</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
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
    <header className="border-b border-border px-6 py-8 md:px-10 bg-card/10 backdrop-blur-sm">
      <div className="label-eyebrow">{module}</div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <h1 className="max-w-3xl text-2xl font-bold tracking-tight md:text-3xl text-foreground">
          {title}
        </h1>
        {actions}
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{intro}</p>
    </header>
  );
}
