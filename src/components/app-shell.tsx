import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getDbState, logoutUser } from "@/lib/api";
import { computeMetrics, type RoleKey } from "@/lib/scoring";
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
  HeartPulse,
  Target,
  Scale,
  Activity,
  Globe,
  DollarSign,
  Radio,
  LifeBuoy,
  Repeat,
  CheckCircle2,
  AlertTriangle,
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

export interface NavGroup {
  groupName: string;
  items: Array<{
    to: string;
    label: string;
    index: string;
    icon: any;
    badge?: string;
  }>;
}

const navGroups: NavGroup[] = [
  {
    groupName: "Executive",
    items: [
      { to: "/dashboard", label: "Executive Dashboard", index: "01", icon: Layers },
      { to: "/report", label: "Executive Report", index: "02", icon: FileText, badge: "Board" },
    ],
  },
  {
    groupName: "LAYER 1 — OPERATIONAL REALITY",
    items: [
      { to: "/diagnostics", label: "Operational Diagnostics", index: "03", icon: Sparkles },
      { to: "/process-reality", label: "Process Reality", index: "04", icon: Workflow },
      { to: "/workflow", label: "Workflow Mapping", index: "05", icon: Workflow },
      { to: "/signals", label: "Signal Intelligence", index: "06", icon: Radio, badge: "Signals" },
      { to: "/bottlenecks", label: "Bottleneck Detection", index: "07", icon: ShieldAlert },
      { to: "/cost-of-friction", label: "Cost of Friction", index: "08", icon: DollarSign },
    ],
  },
  {
    groupName: "LAYER 2 — DECISION INTELLIGENCE & GOVERNANCE",
    items: [
      { to: "/decision-intelligence", label: "Decision Intelligence", index: "09", icon: Target },
      { to: "/ownership", label: "Ownership & Authority", index: "10", icon: ShieldAlert },
      { to: "/governance", label: "Decision Governance", index: "11", icon: Scale, badge: "Gate" },
      { to: "/escalations", label: "Escalation & Exceptions", index: "12", icon: AlertTriangle },
      { to: "/readiness", label: "AI Readiness", index: "13", icon: CheckSquare },
    ],
  },
  {
    groupName: "LAYER 3 — OUTCOMES, LEARNING & RESILIENCE",
    items: [
      { to: "/recommendations", label: "Action & Intervention", index: "14", icon: CheckSquare },
      { to: "/outcomes", label: "Outcome Validation", index: "15", icon: CheckCircle2, badge: "Loop" },
      { to: "/learning-loop", label: "Learning Loop", index: "16", icon: Repeat },
      { to: "/resilience", label: "Dependency & Resilience", index: "17", icon: LifeBuoy, badge: "Fragility" },
      { to: "/automations", label: "Controlled Automation", index: "18", icon: Cpu },
    ],
  },
  {
    groupName: "DOMAIN INTELLIGENCE",
    items: [
      { to: "/hospitality", label: "Hospitality", index: "19", icon: Building2 },
      { to: "/healthcare", label: "Healthcare", index: "20", icon: HeartPulse },
      { to: "/custom-industry", label: "Custom Industry", index: "21", icon: Activity },
    ],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentPath = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [operatingContext, setOperatingContext] = useState<string>("enterprise");
  const [executiveRole, setExecutiveRole] = useState<RoleKey>("CEO");

  const { data: dbState, isLoading, isFetching, isFetchedAfterMount, isError } = useQuery({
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

  // Context state loading and route synchronization
  useEffect(() => {
    const savedContext = localStorage.getItem("operating_context") || "enterprise";
    setOperatingContext(savedContext);

    const handleContextChange = () => {
      setOperatingContext(localStorage.getItem("operating_context") || "enterprise");
    };

    window.addEventListener("operating_context_changed", handleContextChange);
    return () => window.removeEventListener("operating_context_changed", handleContextChange);
  }, []);

  // Sync operating context based on current route
  useEffect(() => {
    let matchedContext = "enterprise";
    if (currentPath.startsWith("/hospitality")) {
      matchedContext = "hospitality";
    } else if (currentPath.startsWith("/healthcare")) {
      matchedContext = "healthcare";
    } else if (currentPath.startsWith("/custom-industry")) {
      matchedContext = "custom";
    } else {
      matchedContext = localStorage.getItem("operating_context") || "enterprise";
    }

    if (matchedContext !== operatingContext) {
      setOperatingContext(matchedContext);
      localStorage.setItem("operating_context", matchedContext);
    }
  }, [currentPath]);

  // Executive Role synchronization
  useEffect(() => {
    const savedRole = (localStorage.getItem("executive_role") as RoleKey) || "CEO";
    setExecutiveRole(savedRole);

    const handleRoleChange = () => {
      const updated = (localStorage.getItem("executive_role") as RoleKey) || "CEO";
      setExecutiveRole(updated);
    };

    window.addEventListener("executive_role_changed", handleRoleChange);
    return () => window.removeEventListener("executive_role_changed", handleRoleChange);
  }, []);

  // Redirect to login if not authenticated and not on a public/showcase page
  useEffect(() => {
    const isPublicShowcase =
      currentPath.startsWith("/hospitality") ||
      currentPath.startsWith("/healthcare") ||
      currentPath.startsWith("/cost-of-friction") ||
      currentPath.startsWith("/custom-industry") ||
      currentPath.startsWith("/auth") ||
      currentPath.startsWith("/booking") ||
      currentPath === "/";

    if (!isSigningOut && isFetchedAfterMount && !isFetching && !isError && dbState === null && !isPublicShowcase) {
      navigate({ to: "/auth", replace: true });
    }
  }, [dbState, isError, isFetchedAfterMount, isFetching, isSigningOut, currentPath, navigate]);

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

  const { isAiReady, readinessScore } = computeMetrics(dbState as any);

  const handleNavigate = (path: string) => {
    setOpen(false);
    navigate({ to: path });
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <div className="mx-auto flex max-w-[1600px]">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
          <Link
            to="/dashboard"
            className="border-b border-border px-6 py-5 flex items-center justify-between"
          >
            <div>
              <div className="text-sm font-bold tracking-tight text-foreground flex items-center gap-2">
                <span>OpsArchitect AI</span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-accent/20 text-accent uppercase">
                  3-Layer
                </span>
              </div>
              <div className="label-eyebrow mt-1 text-[10px]">Decision Intelligence Platform</div>
            </div>
          </Link>

          {/* Operating Context Selector */}
          <div className="px-4 py-2.5 border-b border-border bg-card/30">
            <div className="label-eyebrow mb-1 text-[9px] flex items-center gap-1.5">
              <Globe className="size-3 text-accent" />
              <span>Operating Context</span>
            </div>
            <select
              value={operatingContext}
              onChange={(e) => {
                const ctx = e.target.value;
                setOperatingContext(ctx);
                localStorage.setItem("operating_context", ctx);
                window.dispatchEvent(new Event("operating_context_changed"));
                toast.info(`Switched domain context to ${ctx.toUpperCase()}`);
                if (ctx === "healthcare") navigate({ to: "/healthcare" });
                else if (ctx === "hospitality") navigate({ to: "/hospitality" });
                else if (ctx === "custom") navigate({ to: "/custom-industry" });
                else navigate({ to: "/dashboard" });
              }}
              className="w-full rounded border border-border bg-background px-2 py-1.5 text-xs text-foreground font-semibold focus:ring-1 focus:ring-accent cursor-pointer"
            >
              <option value="enterprise">Core Enterprise</option>
              <option value="hospitality">Hospitality Intelligence Pack</option>
              <option value="healthcare">Healthcare Intelligence Pack</option>
              <option value="custom">Custom Industry Model Pack</option>
            </select>
          </div>

          {/* Search Trigger Button */}
          <div className="px-4 py-2.5">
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

          {/* Grouped Navigation Links */}
          <nav className="flex-1 overflow-y-auto py-1 space-y-4 px-2">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                <div className="px-3 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70">
                  {group.groupName}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`${item.label}-${item.to}`}
                      to={item.to}
                      activeProps={{
                        className:
                          "bg-sidebar-accent text-sidebar-accent-foreground border-l-accent font-medium shadow-sm",
                      }}
                      inactiveProps={{ className: "border-l-transparent text-muted-foreground" }}
                      className="flex items-center justify-between border-l-2 px-3 py-2 text-xs transition-all hover:text-foreground hover:bg-secondary/30 rounded-r"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon className="size-3.5 shrink-0 opacity-80" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="ml-auto text-[9px] px-1.5 py-0.2 rounded font-mono bg-muted/60 text-muted-foreground shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Theme switcher, Executive Role & Readiness Gate */}
          <div className="border-t border-border px-5 py-3.5 flex flex-col gap-3">
            <div>
              <div className="label-eyebrow mb-1 text-[9px]">Executive Perspective</div>
              <select
                value={executiveRole}
                onChange={(e) => {
                  const role = e.target.value as RoleKey;
                  setExecutiveRole(role);
                  localStorage.setItem("executive_role", role);
                  window.dispatchEvent(new Event("executive_role_changed"));
                  toast.info(`Switched executive perspective to ${role}`);
                }}
                className="w-full rounded border border-border bg-background px-2 py-1 text-xs text-foreground font-medium focus:ring-1 focus:ring-accent cursor-pointer"
              >
                <option value="CEO">CEO — Strategic &amp; Governance</option>
                <option value="COO">COO — Operational Execution</option>
                <option value="Operations Manager">Operations Manager — Tactical</option>
                <option value="Department Manager">Department Manager — RACI Focus</option>
                <option value="Admin">Admin — Platform Governance</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="label-eyebrow text-[9px]">Aesthetics</span>
              <button
                onClick={toggleTheme}
                className="rounded-full p-1.5 border border-border bg-background/40 hover:bg-secondary transition-all cursor-pointer"
                title="Toggle Light / Dark mode"
                aria-label="Toggle Light / Dark mode"
              >
                {theme === "dark" ? (
                  <Sun className="size-3.5 text-amber-400" />
                ) : (
                  <Moon className="size-3.5 text-indigo-600" />
                )}
              </button>
            </div>

            <div>
              <div className="label-eyebrow text-[9px]">Readiness Gate</div>
              <div className="mt-1 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-block size-2 rounded-full animate-pulse ${isAiReady ? "bg-signal-good" : "bg-signal-bad"}`}
                  />
                  <span className="text-xs font-medium">
                    {isAiReady ? "AI Ready" : "Gated (Remediate First)"}
                  </span>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {readinessScore}/100
                </span>
              </div>
            </div>

            <div className="border-t border-border pt-2 flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground text-[9px]">Session</span>
              {dbState?.isGuest ? (
                <Link to="/auth" className="text-[10px] text-accent hover:underline">
                  Sign in
                </Link>
              ) : (
              <button
                disabled={isSigningOut}
                onClick={async () => {
                  if (isSigningOut) return;
                  setIsSigningOut(true);
                  try {
                    await queryClient.cancelQueries();
                    await logoutUser();
                    localStorage.removeItem("session_token");
                    document.cookie = "session_token=; path=/; max-age=0; SameSite=Lax";
                    document.cookie = "session_token=; path=/; max-age=0; SameSite=None; Secure";
                    await navigate({ to: "/", replace: true });
                    queryClient.clear();
                    toast.success("Logged out successfully.");
                  } catch (error) {
                    setIsSigningOut(false);
                    toast.error("Logout failed. Please try again.");
                  }
                }}
                className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
              >
                <LogOut className="size-3" />
                <span>Sign Out</span>
              </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 flex flex-col min-h-screen">
          {/* Mobile Header */}
          <div className="flex flex-col lg:hidden border-b border-border bg-sidebar">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <span className="text-sm font-bold text-foreground flex items-center gap-2">
                <span>OpsArchitect AI</span>
                <span className="text-[10px] font-mono text-accent">3-Layer</span>
              </span>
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
            <div className="flex items-center gap-4 overflow-x-auto px-5 py-3">
              {navGroups.flatMap((g) => g.items).map((item) => (
                <Link
                  key={`${item.label}-${item.to}`}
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

          {dbState?.isGuest && (
            <p className="border-b border-border bg-secondary/40 px-6 py-2 text-xs text-foreground md:px-10">
              You are viewing the demo workspace.{" "}
              <Link to="/auth" className="text-accent underline">
                Sign in
              </Link>{" "}
              to make changes.
            </p>
          )}
          <div className="flex-1 bg-background">{children}</div>
        </main>
      </div>

      {/* Global Command Palette Dialog */}
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search decision objects, healthcare, hospitality, process reality, RACI..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          {navGroups.map((group, i) => (
            <CommandGroup key={i} heading={group.groupName}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem key={`${item.label}-${item.to}`} onSelect={() => handleNavigate(item.to)}>
                    <Icon className="mr-2 size-4 text-accent" />
                    <span>{item.label}</span>
                    <span className="ml-auto text-[10px] font-mono opacity-50">{item.index}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ))}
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
    <header className="border-b border-border px-6 py-7 md:px-10 bg-card/10 backdrop-blur-sm">
      <div className="label-eyebrow text-accent">{module}</div>
      <div className="mt-2.5 flex flex-wrap items-end justify-between gap-6">
        <h1 className="max-w-3xl text-2xl font-bold tracking-tight md:text-3xl text-foreground">
          {title}
        </h1>
        {actions}
      </div>
      <p className="mt-2.5 max-w-3xl text-xs md:text-sm leading-relaxed text-muted-foreground">{intro}</p>
    </header>
  );
}
