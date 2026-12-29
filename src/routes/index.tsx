import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDbState, signupUser, loginUser } from "@/lib/api";
import { metrics, principles } from "@/lib/ops-data";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Check,
  Info,
  Layers,
  Workflow,
  ShieldAlert,
  Clock,
  TrendingUp,
  Cpu,
  Lock,
  Mail,
  Users,
  Sliders,
  CheckCircle2,
  X,
  HelpCircle,
  Menu,
} from "lucide-react";
import { toast } from "sonner";

const TITLE = "OpsArchitect AI — Enterprise Operational Intelligence & Decision Platform";
const DESC =
  "Better Decisions. Stronger Governance. Measurable Outcomes. Operational risk, RACI accountability, decision quality, and AI readiness in one executive surface.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Landing,
});

const modules = [
  {
    n: "01",
    title: "Operational Diagnostics",
    to: "/diagnostics",
    desc: "Structured AI-guided discovery interviews.",
  },
  {
    n: "02",
    title: "Process Reality",
    to: "/process-reality",
    desc: "Designed vs. Actual execution & employee compensation analysis.",
  },
  {
    n: "03",
    title: "Ownership & Decision Rights",
    to: "/ownership",
    desc: "RACI accountability & single-point owner resolution.",
  },
  {
    n: "04",
    title: "Decision Intelligence",
    to: "/decision-intelligence",
    desc: "Signal-to-Authority alignment & Cross-Functional Impact Chains.",
  },
  {
    n: "05",
    title: "Healthcare Intelligence",
    to: "/healthcare",
    desc: "Clinical value chain handoffs & Length of Stay (LOS) barrier removal.",
  },
  {
    n: "06",
    title: "Hospitality Intelligence",
    to: "/hospitality",
    desc: "Operational friction models & 4-state human judgment gate.",
  },
  {
    n: "07",
    title: "Risk-Based Automation Gate",
    to: "/governance",
    desc: "10-dimension risk evaluation & 'DO NOT AUTOMATE YET' dossiers.",
  },
  {
    n: "08",
    title: "Executive Report",
    to: "/report",
    desc: "Board-level decision instrument with 90-day intervention plan.",
  },
] as const;

const availableDepartments = [
  "Sales",
  "Finance",
  "HR",
  "Operations",
  "Supply Chain",
  "Manufacturing",
  "IT",
  "Procurement",
  "Customer Service",
];

const availableSystems = [
  "Salesforce",
  "SAP B1",
  "HubSpot",
  "Zendesk",
  "BambooHR",
  "Notion",
  "Slack / Teams",
  "Spreadsheets",
];

function Landing() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Onboarding Wizard & Preview state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auto-open assessment wizard if directed via URL search param
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("assessment") === "start") {
        setWizardStep(1);
        setWizardOpen(true);
      }
    }
  }, []);

  // Form inputs for Auth Modal
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Locked Module Explanation Modal state
  const [lockedModuleModal, setLockedModuleModal] = useState<{ open: boolean; title: string; n: string } | null>(null);

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const isLoggedIn = !!dbState?.authenticated;

  // Wizard state values (No free text required!)
  const [companyName, setCompanyName] = useState("Northwind Enterprise");
  const [industry, setIndustry] = useState("Manufacturing & Logistics");
  const [companySize, setCompanySize] = useState("201-500");
  const [selectedDepts, setSelectedDepts] = useState<string[]>(["Sales", "Finance", "Operations", "Supply Chain"]);
  const [selectedSystems, setSelectedSystems] = useState<string[]>([
    "Salesforce",
    "SAP B1",
    "Spreadsheets",
  ]);
  const [documentationState, setDocumentationState] = useState<"clean" | "tribal" | "adhoc">("tribal");
  const [handoffDelay, setHandoffDelay] = useState<number>(45); // slider 0-100%
  const [unownedStepsCount, setUnownedStepsCount] = useState<number>(4);

  // Interactive What-If Simulator state
  const [simOwnerAssigned, setSimOwnerAssigned] = useState(false);
  const [simApprovalEliminated, setSimApprovalEliminated] = useState(false);
  const [simDataSyncStandardized, setSimDataSyncStandardized] = useState(false);

  // Dynamic calculated scores for Step 3 Preview & What-If Simulator
  const baseOwnershipScore = Math.max(30, 85 - unownedStepsCount * 10);
  const baseWorkflowScore = Math.max(25, 100 - handoffDelay);
  const baseReadinessScore = Math.round((baseOwnershipScore * 0.4) + (baseWorkflowScore * 0.4) + (documentationState === "clean" ? 20 : documentationState === "tribal" ? 10 : 5));

  // Simulated metrics
  const simOwnershipScore = Math.min(98, baseOwnershipScore + (simOwnerAssigned ? 28 : 0));
  const simWorkflowScore = Math.min(96, baseWorkflowScore + (simApprovalEliminated ? 24 : 0));
  const simReadinessScore = Math.min(99, baseReadinessScore + (simOwnerAssigned ? 18 : 0) + (simApprovalEliminated ? 12 : 0) + (simDataSyncStandardized ? 15 : 0));
  const isAutomationUnlocked = simReadinessScore >= 75;

  // Financial Time & Cost Loss estimations based on scale
  const headcountNumber = companySize === "1-50" ? 25 : companySize === "51-200" ? 120 : companySize === "201-500" ? 350 : companySize === "501-1000" ? 750 : 1500;
  const estimatedHoursLostPerMonth = Math.round(headcountNumber * (handoffDelay / 100) * 8);
  const estimatedAnnualCostLoss = (estimatedHoursLostPerMonth * 45 * 12).toLocaleString("en-US");

  // Authentication mutation
  const authMutation = useMutation({
    mutationFn: async () => {
      if (isSignUp) {
        return await signupUser({
          email,
          password,
          companyName,
          assessmentData: {
            headcount: headcountNumber,
            departments: selectedDepts,
            systems: selectedSystems,
          },
        });
      } else {
        return await loginUser({ email, password });
      }
    },
    onSuccess: async (res: any) => {
      if (res?.error) {
        toast.error(res.error);
        if (isSignUp && String(res.error).toLowerCase().includes("already exists")) {
          setIsSignUp(false);
        }
        return;
      }
      if (res?.token) {
        try {
          localStorage.setItem("session_token", res.token);
          document.cookie = `session_token=${res.token}; path=/; max-age=2592000; SameSite=Lax`;
          document.cookie = `session_token=${res.token}; path=/; max-age=2592000; SameSite=None; Secure`;
        } catch (e) {
          console.warn("Storage warning:", e);
        }
      }
      await queryClient.cancelQueries({ queryKey: ["dbState"] });
      queryClient.removeQueries({ queryKey: ["dbState"] });
      toast.success(
        isSignUp
          ? "Account created & diagnostic state migrated successfully! Welcome to OpsArchitect AI."
          : "Logged in successfully.",
      );
      setAuthModalOpen(false);
      window.location.href = "/dashboard";
    },
    onError: (err: any) => {
      toast.error(err.message || "Authentication failed. Please check credentials.");
    },
  });

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Please enter both email and password.");
      return;
    }
    authMutation.mutate();
  };

  const handleToggleDept = (dept: string) => {
    if (selectedDepts.includes(dept)) {
      if (selectedDepts.length > 1) {
        setSelectedDepts(selectedDepts.filter((d) => d !== dept));
      }
    } else {
      setSelectedDepts([...selectedDepts, dept]);
    }
  };

  const handleToggleSystem = (sys: string) => {
    if (selectedSystems.includes(sys)) {
      setSelectedSystems(selectedSystems.filter((s) => s !== sys));
    } else {
      setSelectedSystems([...selectedSystems, sys]);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Navigation Bar */}
      <header className="border-b border-border bg-card/40 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5 cursor-pointer">
            <div className="p-1.5 rounded bg-accent/10 border border-accent/20">
              <Layers className="size-5 text-accent" />
            </div>
            <span className="text-sm font-bold tracking-tight text-foreground font-sans">
              OpsArchitect AI
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-medium text-muted-foreground/90 md:flex font-sans">
            <a href="#philosophy" className="hover:text-accent transition-all duration-200 cursor-pointer hover:scale-105">
              Philosophy
            </a>
            <button
              onClick={() => {
                setWizardStep(1);
                setWizardOpen(true);
              }}
              className="hover:text-accent transition-all duration-200 cursor-pointer hover:scale-105"
            >
              Assessment Engine
            </button>
            <Link to="/modules" className="hover:text-accent transition-all duration-200 cursor-pointer hover:scale-105">
              Platform Modules
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold rounded hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <span>Enterprise Dashboard</span>
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <button
                  onClick={() => {
                    setIsSignUp(false);
                    setAuthModalOpen(true);
                  }}
                  className="hidden sm:block border border-border px-3.5 py-1.5 text-xs font-semibold hover:bg-secondary hover:text-foreground rounded transition-colors cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setWizardStep(1);
                    setWizardOpen(true);
                  }}
                  className="bg-accent text-accent-foreground px-4 py-1.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity shadow-sm cursor-pointer"
                >
                  Self-Guided Assessment
                </button>
              </>
            )}

            <button
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Toggle Mobile Navigation"
            >
              {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card/95 backdrop-blur-lg px-6 py-4 space-y-3 animate-in slide-in-from-top-2 duration-200">
            <a
              href="#philosophy"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-xs font-medium text-muted-foreground hover:text-foreground py-1"
            >
              Philosophy
            </a>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setWizardStep(1);
                setWizardOpen(true);
              }}
              className="block w-full text-left text-xs font-medium text-muted-foreground hover:text-foreground py-1"
            >
              Assessment Engine
            </button>
            <Link
              to="/modules"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-xs font-medium text-accent hover:underline py-1 font-semibold"
            >
              Platform Modules
            </Link>
            <Link
              to="/strategy-session"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-xs font-medium text-muted-foreground hover:text-foreground py-1"
            >
              1-on-1 Executive Review
            </Link>
            {!isLoggedIn && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsSignUp(false);
                  setAuthModalOpen(true);
                }}
                className="w-full text-left text-xs font-semibold text-foreground py-1 border-t border-border/60 pt-2"
              >
                Sign In to Platform
              </button>
            )}
          </div>
        )}
      </header>

      {/* Hero Section — Value First */}
      <section className="hairline-grid border-b border-border relative overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[450px] bg-accent/5 rounded-full blur-[140px] pointer-events-none" />

        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28 relative z-10 space-y-8">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 border border-accent/20 bg-accent/5 px-3 py-1 rounded-full text-[10px] font-mono text-accent uppercase tracking-widest">
              <Sparkles className="size-3" />
              <span>OPSARCHITECT AI 2.0 · EXECUTIVE OPERATING INTELLIGENCE</span>
            </div>
            <div className="inline-flex items-center gap-2 border border-signal-bad/30 bg-signal-bad/10 px-3 py-1 rounded-full text-[10px] font-mono text-signal-bad uppercase tracking-wider font-bold">
              <ShieldAlert className="size-3" />
              <span>CORE PRINCIPLE: DON&apos;T AUTOMATE CHAOS</span>
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="max-w-4xl text-4xl leading-[1.08] font-bold md:text-6xl tracking-tight text-foreground font-sans">
              Identify operational risk before it becomes expensive.
            </h1>
            <p className="max-w-3xl text-lg md:text-xl text-foreground/90 font-medium leading-relaxed">
              Diagnose the operating model before investing in AI and automation.
            </p>
            <p className="max-w-3xl text-sm md:text-base text-muted-foreground leading-relaxed">
              OpsArchitect connects operational reality to decisions, authority, action and measurable outcomes before automation is introduced. AI applied to an unexamined operating model simply makes broken processes, missing owners, and unowned handoffs move faster.
            </p>
          </div>

          {/* 20-30 Second Executive Reality Sequence */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2">
            <div className="p-4 rounded-xl bg-card/60 border border-border space-y-1.5 text-xs">
              <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">1. The Problem</span>
              <h3 className="font-bold text-foreground text-sm">Automating Chaos</h3>
              <p className="text-muted-foreground leading-snug">
                Organizations are automating processes they do not fully understand—locking in broken handoffs and friction.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card/60 border border-border space-y-1.5 text-xs">
              <span className="font-mono text-[10px] text-accent uppercase font-bold block">2. What OpsArchitect Does</span>
              <h3 className="font-bold text-foreground text-sm">Operating Model Diagnosis</h3>
              <p className="text-muted-foreground leading-snug">
                Examines Structure → Ownership → Process → Signals → Decisions → Authority → Action → Outcomes → Learning.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card/60 border border-border space-y-1.5 text-xs">
              <span className="font-mono text-[10px] text-signal-warn uppercase font-bold block">3. Business Consequence</span>
              <h3 className="font-bold text-foreground text-sm">Preventable Waste</h3>
              <p className="text-muted-foreground leading-snug">
                Surfaces hidden cost of friction, margin leakage, avoidable delays, and unowned steps before capital is committed.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-card/60 border border-border space-y-1.5 text-xs">
              <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">4. Recommended Action</span>
              <h3 className="font-bold text-foreground text-sm">Fix First, Gate Automation</h3>
              <p className="text-muted-foreground leading-snug">
                Fix ownership, establish decision authority, and measure outcomes before deciding whether automation is appropriate.
              </p>
            </div>
          </div>

          {/* Measurable Executive Outcomes (What the Executive Gets) */}
          <div className="p-5 rounded-xl border border-accent/25 bg-accent/5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-accent/20 pb-2">
              <span className="label-eyebrow text-accent font-bold">What Executive Leadership Receives Instantly</span>
              <span className="font-mono text-[10px] text-muted-foreground">Concrete Decision Deliverables</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-[11px]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>Operational Risks:</strong> Ranked top vulnerabilities across core workflows.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>Ownership Gaps:</strong> Unowned RACI steps causing cross-department drag.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>Decision Bottlenecks:</strong> Authority misalignments delaying commercial deals.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>Cost of Friction:</strong> Defensible $/yr run-rate quantifying delay and rework.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>AI &amp; Automation Readiness:</strong> Directional score &amp; prerequisite gates.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>Priority Interventions:</strong> Specific operational remediations for immediate execution.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>What to Fix First:</strong> High-impact structural fixes prioritized ahead of tech.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-signal-bad shrink-0 mt-0.5" />
                <span className="text-foreground"><strong>What NOT to Automate Yet:</strong> High-risk blocked processes guarded by policy gates.</span>
              </div>
            </div>
          </div>

          {/* Primary & Secondary CTAs with clear executive titles */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                onClick={() => {
                  setWizardStep(1);
                  setWizardOpen(true);
                }}
                className="bg-primary text-primary-foreground px-8 py-4 text-sm font-semibold rounded shadow-lg hover:opacity-90 transition-all flex items-center justify-center gap-2.5 cursor-pointer group"
              >
                <span>Get your operational readiness assessment</span>
                <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <Link
                to="/strategy-session"
                className="border border-border bg-card/60 backdrop-blur-sm px-6 py-4 text-sm font-semibold rounded hover:bg-secondary transition-colors text-center flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="size-4 text-accent" />
                <span>1-on-1 Executive Review</span>
              </Link>
            </div>

            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <Info className="size-3.5 text-accent shrink-0" />
              <span>Takes approximately 3 minutes · Zero text entry required · Instantly calculates operational health, friction cost, and What-If simulation.</span>
            </p>
          </div>

          {/* 6-Stage Differentiation Sequence */}
          <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground uppercase font-mono">
                Platform Differentiation: The Disciplined Path to Automation
              </span>
              <span className="text-[10px] font-mono text-accent font-bold">
                OPERATING MODEL DIAGNOSIS + DECISION READINESS + CONTROLLED AUTOMATION READINESS
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-foreground font-medium pt-1">
              <span className="px-2 py-1 rounded bg-background border border-border">1. Diagnose</span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className="px-2 py-1 rounded bg-background border border-border">2. Fix Ownership</span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className="px-2 py-1 rounded bg-background border border-border">3. Fix Workflow</span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className="px-2 py-1 rounded bg-background border border-border">4. Establish Authority</span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className="px-2 py-1 rounded bg-background border border-border">5. Measure Outcomes</span>
              <ArrowRight className="size-3 text-muted-foreground" />
              <span className="px-2 py-1 rounded bg-accent/20 text-accent border border-accent/40 font-bold">6. Gate Automation</span>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy Section */}
      <section id="philosophy" className="border-b border-border bg-card/10">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="label-eyebrow">Operating Axiom</div>
          <h2 className="mt-4 text-2xl font-bold md:text-3xl text-foreground">
            Don&apos;t Automate Chaos.
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground leading-relaxed">
            Technology is never a substitute for clear accountability. We enforce a strict order of operational maturity.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="panel p-6 bg-card/50 border border-border rounded-lg space-y-3 hover:border-accent/30 transition-all duration-200">
              <div className="size-10 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                <ShieldAlert className="size-5" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">1. The Operational Trap</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Buying AI agents to fix missing RACI process owners, chaotic messaging channels, and un-synced CRM silos only automates mistakes faster.
              </p>
            </div>

            <div className="panel p-6 bg-card/50 border border-border rounded-lg space-y-3 hover:border-accent/30 transition-all duration-200">
              <div className="size-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                <Workflow className="size-5" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">2. Executive Diagnostic Lens</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                OpsArchitect AI evaluates process ownership coverage, quantifies approval delays, and demands structural stability before automation.
              </p>
            </div>

            <div className="panel p-6 bg-card/50 border border-border rounded-lg space-y-3 hover:border-accent/30 transition-all duration-200">
              <div className="size-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="size-5" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">3. Readiness Enforcement</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                No automation workflows unlock until operational readiness clears the strict 75/100 benchmark.
              </p>
            </div>
          </div>

          {/* Three-Layer Enterprise Architecture Diagram */}
          <div className="mt-14 border border-border/80 bg-card/60 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
                  Three-Layer Enterprise Architecture
                </div>
                <div className="text-lg font-bold text-foreground mt-0.5">
                  ONE CORE ENGINE. MULTIPLE OPERATING CONTEXTS.
                </div>
              </div>
              <div className="text-xs font-mono text-muted-foreground bg-secondary/60 px-3 py-1.5 rounded border border-border/40">
                STRUCTURE → OWNERSHIP → PROCESS → SIGNAL → DECISION → AUTHORITY → ACTION → OUTCOME → LEARNING
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Layer 1 */}
              <div className="p-4 rounded-lg bg-background/80 border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent">
                    Layer 1
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/10 text-accent font-mono">
                    Universal Foundation
                  </span>
                </div>
                <div className="text-sm font-bold text-foreground">Core Operating Intelligence</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Operational Diagnostics, Process Reality, Workflow Mapping, Signal Intelligence, Ownership Engine, Decision Rights, Bottleneck Detection, Cost of Friction, and AI Readiness.
                </p>
              </div>

              {/* Layer 2 */}
              <div className="p-4 rounded-lg bg-background/80 border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400">
                    Layer 2
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 font-mono">
                    Domain Extensions
                  </span>
                </div>
                <div className="text-sm font-bold text-foreground">Domain Intelligence</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Inherits common operating architecture with domain-specific signals: Healthcare 11-Step Value Chain &amp; LOS Barrier Removal; Hospitality Labor vs Occupancy &amp; GOP Friction Models.
                </p>
              </div>

              {/* Layer 3 */}
              <div className="p-4 rounded-lg bg-background/80 border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                    Layer 3
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono">
                    Executive / Board
                  </span>
                </div>
                <div className="text-sm font-bold text-foreground">Executive &amp; Governance Intelligence</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Executive Attention Queue, 10-Dimension Risk-Based Automation Gate, &quot;DO NOT AUTOMATE YET&quot; Dossiers, 90-Day Transformation Sequence, and Board-Level Reporting.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Operational Numerical Pillars — Assessment Engine Preview Anchor */}
      <section id="assessment-preview" className="border-b border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border md:grid-cols-4">
          {metrics.slice(0, 4).map((m) => (
            <div key={m.key} className="bg-background p-8 flex flex-col justify-between min-h-36">
              <div className="font-mono text-4xl font-semibold tracking-tight text-foreground">
                {m.score}
              </div>
              <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mt-4">
                {m.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Capabilities */}
      <section id="modules" className="border-b border-border bg-card/5">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="label-eyebrow">Enterprise Capabilities</div>
          <h2 className="mt-4 text-2xl font-bold md:text-3xl text-foreground">
            Eight sequential operational modules
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {modules.map((m) => (
              <div
                key={m.n}
                onClick={() => {
                  if (isLoggedIn) {
                    navigate({ to: m.to });
                  } else {
                    setLockedModuleModal({ open: true, title: m.title, n: m.n });
                  }
                }}
                className="group flex items-start justify-between border border-border bg-card p-6 rounded-lg hover:border-accent/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
              >
                <div className="flex gap-4">
                  <span className="font-mono text-xs text-accent/80 font-bold mt-0.5">{m.n}</span>
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold group-hover:text-accent transition-colors text-foreground flex items-center gap-2">
                      <span>{m.title}</span>
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{m.desc}</p>
                    <div className="pt-2">
                      <span className="inline-flex items-center text-[10px] font-mono text-accent bg-accent/10 border border-accent/20 px-2 py-0.5 rounded opacity-80 group-hover:opacity-100 transition-opacity">
                        Preview Module
                      </span>
                    </div>
                  </div>
                </div>
                <ArrowRight className="size-4 text-muted-foreground group-hover:text-accent group-hover:translate-x-1.5 transition-all shrink-0 mt-1" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Applied Principles list */}
      <section id="principles" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="label-eyebrow">Diagnostic Pillars</div>
          <h2 className="mt-4 text-2xl font-bold md:text-3xl text-foreground">
            Core Operational Tenets
          </h2>
          <ol className="mt-8 space-y-4">
            {principles.map((p, i) => (
              <li
                key={p}
                className="flex gap-4 items-center bg-card/30 border border-border p-4 rounded hover:bg-card/50 transition-colors"
              >
                <span className="font-mono text-xs text-accent font-semibold">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-medium text-foreground">{p}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-10 text-xs text-muted-foreground border-t border-border">
        <span>OpsArchitect AI — Operational Diagnostics &amp; AI Readiness</span>
        <div className="flex flex-wrap gap-6">
          <a href="#philosophy" className="hover:text-accent transition-colors cursor-pointer">
            Philosophy
          </a>
          <a href="#assessment-preview" className="hover:text-accent transition-colors cursor-pointer">
            Assessment Engine
          </a>
          <a href="#modules" className="hover:text-accent transition-colors cursor-pointer">
            Platform Modules
          </a>
          <button
            onClick={() => {
              setWizardStep(1);
              setWizardOpen(true);
            }}
            className="hover:text-accent transition-colors cursor-pointer"
          >
            Self-Guided Assessment
          </button>
          <Link to="/strategy-session" className="hover:text-accent transition-colors cursor-pointer">
            1-on-1 Executive Review
          </Link>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* LOCKED MODULE CONTEXT EXPLANATION MODAL                                  */}
      {/* ========================================================================= */}
      {lockedModuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-card border border-border rounded-lg shadow-2xl p-6 sm:p-8 space-y-6 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setLockedModuleModal(null)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground p-1.5 rounded transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="size-5" />
            </button>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent font-mono text-[11px] uppercase tracking-wider font-semibold">
                <Lock className="size-3.5" />
                <span>Module {lockedModuleModal.n} Access Required</span>
              </div>

              <h3 className="text-xl font-bold text-foreground">
                {lockedModuleModal.title}
              </h3>

              <div className="p-4 bg-muted/30 border border-border rounded-md text-xs leading-relaxed text-muted-foreground space-y-2">
                <p className="font-medium text-foreground">
                  Complete the quick 3-step Operational Assessment to unlock Executive Reports, Recommendations, Ownership Matrix, and AI Insights.
                </p>
                <p className="text-[11px] opacity-80">
                  This short baseline assessment evaluates your RACI matrix and process handoffs to ensure high diagnostic precision.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLockedModuleModal(null);
                  setWizardStep(1);
                  setWizardOpen(true);
                }}
                className="flex-1 bg-primary text-primary-foreground px-5 py-3 text-xs font-semibold rounded hover:opacity-90 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <span>Continue into Step 1 of Assessment</span>
                <ArrowRight className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => setLockedModuleModal(null)}
                className="px-4 py-3 border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary rounded transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3-STEP INTERACTIVE ASSESSMENT WIZARD MODAL (VALUE FIRST)                  */}
      {/* ========================================================================= */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-card border border-border rounded-lg shadow-2xl overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="border-b border-border px-6 py-4 flex items-center justify-between bg-secondary/30">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-accent/10 border border-accent/20 rounded">
                  <Sliders className="size-4 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-tight text-foreground">
                    Interactive Operational Assessment
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Step {wizardStep} of 3 — {wizardStep === 1 ? "Organization Parameters" : wizardStep === 2 ? "Operational Friction & Handoffs" : "Live Value Preview & What-If Simulator"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setWizardOpen(false)}
                className="p-1.5 text-muted-foreground hover:text-foreground rounded transition-colors"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Progress Step Bar */}
            <div className="h-1.5 bg-secondary w-full flex">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${(wizardStep / 3) * 100}%` }}
              />
            </div>

            {/* Step Contents */}
            <div className="p-6 md:p-8 space-y-6 max-h-[600px] overflow-y-auto">
              {/* STEP 1: Company Parameters & Clickable Department Tags */}
              {wizardStep === 1 && (
                <div className="space-y-6 animate-slide-in">
                  <div>
                    <h4 className="text-base font-semibold text-foreground flex items-center gap-2">
                      <span>Step 1: Organization &amp; Department Scope</span>
                      <span className="text-[10px] font-mono bg-accent/10 text-accent px-2 py-0.5 rounded border border-accent/20">Fast Setup</span>
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Configure your enterprise operating parameters. Select active departments and system scope.
                    </p>
                  </div>

                  {/* Executive Onboarding Helper */}
                  <div className="rounded-lg border border-accent/30 bg-accent/5 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-accent text-xs font-mono font-bold">
                        <Sparkles className="size-4" />
                        <span>Executive Onboarding Guidance</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground bg-card border border-border px-2 py-0.5 rounded">
                        <Clock className="size-3 text-accent" />
                        <span>Takes ~3 minutes</span>
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 text-xs">
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <CheckCircle2 className="size-3.5 text-accent" />
                          <span>What You Receive</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Live Readiness Index, annual friction cost calculation, What-If simulator, and customized enterprise blueprint.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <HelpCircle className="size-3.5 text-accent" />
                          <span>Why Complete It</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Exposes unassigned task risks, handoff delays, and RACI overlaps before investing in expensive AI tools.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <ArrowRight className="size-3.5 text-accent" />
                          <span>After Completion</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Unlocks your personalized executive dashboard, governance matrix, and all 8 detailed platform modules.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="company-name" className="label-eyebrow">Organisation Name</label>
                      <input
                        id="company-name"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                        placeholder="e.g. Acme Corp"
                      />
                    </div>

                    <div>
                      <label htmlFor="industry-select" className="label-eyebrow">Industry Sector</label>
                      <select
                        id="industry-select"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded cursor-pointer"
                      >
                        <option value="Manufacturing & Logistics">Manufacturing &amp; Logistics</option>
                        <option value="Technology & SaaS">Technology &amp; SaaS</option>
                        <option value="Financial Services">Financial Services</option>
                        <option value="Healthcare & Life Sciences">Healthcare &amp; Life Sciences</option>
                        <option value="Retail & Commerce">Retail &amp; Commerce</option>
                        <option value="Professional Services">Professional Services</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="company-scale" className="label-eyebrow">Company Scale (Headcount)</label>
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {["1-50", "51-200", "201-500", "501-1000", "1000+"].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setCompanySize(sz)}
                          className={`py-2 text-xs rounded font-medium border text-center transition-all cursor-pointer ${
                            companySize === sz
                              ? "bg-accent/15 border-accent text-accent font-semibold"
                              : "border-border hover:bg-secondary/40 text-muted-foreground"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label-eyebrow flex items-center justify-between">
                      <span>Active Departments (Click tags to select)</span>
                      <span className="text-[10px] text-muted-foreground">{selectedDepts.length} selected</span>
                    </label>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {availableDepartments.map((dept) => {
                        const active = selectedDepts.includes(dept);
                        return (
                          <button
                            key={dept}
                            type="button"
                            onClick={() => handleToggleDept(dept)}
                            className={`px-3 py-1.5 text-xs rounded-full border flex items-center gap-1.5 transition-all cursor-pointer ${
                              active
                                ? "bg-primary text-primary-foreground border-primary font-semibold"
                                : "bg-card border-border hover:border-muted-foreground text-muted-foreground"
                            }`}
                          >
                            <span>{dept}</span>
                            {active ? <Check className="size-3" /> : <span className="text-[10px] opacity-40">+</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Handoffs, Smart Chips & Friction Sliders */}
              {wizardStep === 2 && (
                <div className="space-y-6 animate-slide-in">
                  <div>
                    <h4 className="text-base font-semibold text-foreground flex items-center gap-2">
                      <span>Step 2: Operational Health &amp; Handoff Friction</span>
                      <span className="text-[10px] font-mono bg-accent/10 text-accent px-2 py-0.5 rounded border border-accent/20">No Text Entry Required</span>
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Identify software applications, RACI ownership gaps, and process handoff friction.
                    </p>
                  </div>

                  <div>
                    <label className="label-eyebrow">Deploy Systems of Record (Multi-select cards)</label>
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {availableSystems.map((sys) => {
                        const active = selectedSystems.includes(sys);
                        return (
                          <button
                            key={sys}
                            type="button"
                            onClick={() => handleToggleSystem(sys)}
                            className={`p-2.5 border text-xs rounded text-center transition-all cursor-pointer truncate ${
                              active
                                ? "bg-accent/15 border-accent text-foreground font-semibold"
                                : "border-border hover:bg-secondary/40 text-muted-foreground"
                            }`}
                          >
                            {sys}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="label-eyebrow">Process Documentation State</label>
                    <div className="mt-2 grid grid-cols-3 gap-3">
                      {[
                        { id: "clean", label: "Standardized SOPs", desc: "Clear documented handoffs" },
                        { id: "tribal", label: "Tribal Knowledge", desc: "Processes live in key people's heads" },
                        { id: "adhoc", label: "Ad-hoc / Informal", desc: "Slack/WhatsApp informal approvals" },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setDocumentationState(item.id as any)}
                          className={`p-3 border rounded text-left transition-all cursor-pointer ${
                            documentationState === item.id
                              ? "bg-accent/15 border-accent text-foreground font-semibold"
                              : "border-border hover:bg-secondary/40 text-muted-foreground"
                          }`}
                        >
                          <div className="text-xs font-semibold">{item.label}</div>
                          <div className="text-[10px] text-muted-foreground mt-1 leading-snug">{item.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 panel p-4 bg-background/50 border border-border">
                    <div>
                      <label htmlFor="unowned-steps" className="label-eyebrow flex items-center justify-between">
                        <span>Unowned Steps / Missing RACI Owners</span>
                        <span className="font-mono text-xs font-bold text-amber-500">{unownedStepsCount} steps</span>
                      </label>
                      <input
                        id="unowned-steps"
                        type="range"
                        min={0}
                        max={10}
                        value={unownedStepsCount}
                        onChange={(e) => setUnownedStepsCount(Number(e.target.value))}
                        className="mt-3 w-full accent-accent cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] text-muted-foreground font-mono mt-1">
                        <span>0 (Fully owned)</span>
                        <span>10 (Severe chaos)</span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="handoff-delay" className="label-eyebrow flex items-center justify-between">
                        <span>Handoff Delay Friction</span>
                        <span className="font-mono text-xs font-bold text-signal-bad">{handoffDelay}%</span>
                      </label>
                      <input
                        id="handoff-delay"
                        type="range"
                        min={10}
                        max={90}
                        step={5}
                        value={handoffDelay}
                        onChange={(e) => setHandoffDelay(Number(e.target.value))}
                        className="mt-3 w-full accent-accent cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] text-muted-foreground font-mono mt-1">
                        <span>10% (Fluid)</span>
                        <span>90% (Stalled approvals)</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: LIVE Value Preview & Interactive What-If Simulator */}
              {wizardStep === 3 && (
                <div className="space-y-6 animate-slide-in">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-base font-semibold text-foreground flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                        <span>Step 3: Live Assessment Preview &amp; What-If Simulator</span>
                        <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">LIVE CALCULATED</span>
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        Review your real-time diagnostic benchmarks before saving securely to your company workspace.
                      </p>
                    </div>
                  </div>

                  {/* Primary Calculated Scores Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="panel p-3.5 bg-card border border-border text-center">
                      <div className="text-[10px] font-mono text-muted-foreground uppercase">Ownership Score</div>
                      <div className="text-2xl font-bold font-mono mt-1 text-amber-400">{simOwnershipScore}/100</div>
                    </div>

                    <div className="panel p-3.5 bg-card border border-border text-center">
                      <div className="text-[10px] font-mono text-muted-foreground uppercase">Workflow Health</div>
                      <div className="text-2xl font-bold font-mono mt-1 text-sky-400">{simWorkflowScore}/100</div>
                    </div>

                    <div className="panel p-3.5 bg-card border border-border text-center">
                      <div className="text-[10px] font-mono text-muted-foreground uppercase">AI Readiness</div>
                      <div className={`text-2xl font-bold font-mono mt-1 ${simReadinessScore >= 75 ? "text-emerald-400" : "text-rose-400"}`}>
                        {simReadinessScore}/100
                      </div>
                    </div>

                    <div className="panel p-3.5 bg-card border border-border text-center">
                      <div className="text-[10px] font-mono text-muted-foreground uppercase">Estimated Annual Loss</div>
                      <div className="text-lg font-bold font-mono mt-2 text-rose-400">${estimatedAnnualCostLoss}</div>
                    </div>
                  </div>

                  {/* Interactive What-If Simulator Component */}
                  <div className="panel p-5 bg-card/60 border border-accent/30 rounded-lg space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="size-4 text-accent" />
                        <span className="text-xs font-bold text-foreground">Interactive What-If Improvement Simulator</span>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground">Toggle remediation steps to see dynamic score leaps</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => setSimOwnerAssigned(!simOwnerAssigned)}
                        className={`p-3 border rounded text-left transition-all cursor-pointer flex flex-col justify-between ${
                          simOwnerAssigned
                            ? "bg-accent/15 border-accent text-foreground"
                            : "bg-background/40 border-border text-muted-foreground hover:bg-secondary/30"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>Assign Process Owner</span>
                          {simOwnerAssigned ? <CheckCircle2 className="size-3.5 text-accent" /> : <span className="text-[10px]">+</span>}
                        </div>
                        <div className="text-[10px] font-mono mt-2 text-emerald-400 font-semibold">
                          {simOwnerAssigned ? "Ownership: +28 pts" : "Simulate owner assignment"}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSimApprovalEliminated(!simApprovalEliminated)}
                        className={`p-3 border rounded text-left transition-all cursor-pointer flex flex-col justify-between ${
                          simApprovalEliminated
                            ? "bg-accent/15 border-accent text-foreground"
                            : "bg-background/40 border-border text-muted-foreground hover:bg-secondary/30"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>Eliminate Re-approval Loop</span>
                          {simApprovalEliminated ? <CheckCircle2 className="size-3.5 text-accent" /> : <span className="text-[10px]">+</span>}
                        </div>
                        <div className="text-[10px] font-mono mt-2 text-sky-400 font-semibold">
                          {simApprovalEliminated ? "Workflow: +24 pts" : "Simulate approval reduction"}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSimDataSyncStandardized(!simDataSyncStandardized)}
                        className={`p-3 border rounded text-left transition-all cursor-pointer flex flex-col justify-between ${
                          simDataSyncStandardized
                            ? "bg-accent/15 border-accent text-foreground"
                            : "bg-background/40 border-border text-muted-foreground hover:bg-secondary/30"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>Standardize Data Sync</span>
                          {simDataSyncStandardized ? <CheckCircle2 className="size-3.5 text-accent" /> : <span className="text-[10px]">+</span>}
                        </div>
                        <div className="text-[10px] font-mono mt-2 text-indigo-400 font-semibold">
                          {simDataSyncStandardized ? "AI Readiness: +15 pts" : "Simulate data pipeline"}
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 text-xs border-t border-border">
                      <span className="text-muted-foreground">Automation Readiness Status:</span>
                      <span className={`font-semibold flex items-center gap-1.5 ${isAutomationUnlocked ? "text-emerald-400" : "text-amber-400"}`}>
                        <Cpu className="size-3.5" />
                        <span>{isAutomationUnlocked ? "AUTOMATION UNLOCKED — High Readiness" : "REMEDIATION REQUIRED — Resolve Ownership Gaps First"}</span>
                      </span>
                    </div>
                  </div>

                  {/* Value Unlock Banner */}
                  <div className="p-4 bg-primary/10 border border-primary/30 rounded flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-foreground">Operational Diagnostic Ready</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Create an enterprise account or sign in to save securely to your company workspace and generate full board reports.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="border-t border-border px-6 py-4 bg-secondary/20 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (wizardStep === 1) setWizardOpen(false);
                  else setWizardStep((s) => (s - 1) as any);
                }}
                className="border border-border px-4 py-2 text-xs font-semibold hover:bg-secondary rounded transition-colors cursor-pointer text-foreground"
              >
                {wizardStep === 1 ? "Cancel" : "Back"}
              </button>

              {wizardStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => (s + 1) as any)}
                  className="bg-primary text-primary-foreground px-5 py-2.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next: {wizardStep === 1 ? "Handoff Friction" : "Live Preview"}</span>
                  <ArrowRight className="size-3.5" />
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignUp(true);
                      setAuthModalOpen(true);
                    }}
                    className="bg-accent text-accent-foreground px-5 py-2.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Unlock Full Report &amp; Save Progress</span>
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* AUTHENTICATION GATE MODAL (REGISTER / SIGN IN)                            */}
      {/* ========================================================================= */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-lg shadow-2xl p-8 space-y-6 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground p-1"
            >
              <X className="size-4" />
            </button>

            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-accent font-semibold text-xs font-mono uppercase tracking-wider">
                <ShieldCheck className="size-4" />
                <span>Enterprise Portal</span>
              </div>
              <h2 className="text-xl font-bold text-foreground">
                {isSignUp ? "Create Account & Unlock Report" : "Sign In to OpsArchitect AI"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isSignUp
                  ? "Save your live diagnostic assessment securely to your company workspace and open your executive dashboard."
                  : "Access your saved organization diagnostics and automation blueprints."}
              </p>
            </div>

            {/* Auth Toggle Tabs */}
            <div className="flex border-b border-border">
              <button
                type="button"
                onClick={() => setIsSignUp(true)}
                className={`flex-1 pb-2.5 text-xs font-semibold text-center border-b-2 transition-all cursor-pointer ${
                  isSignUp ? "border-accent text-accent" : "border-transparent text-muted-foreground"
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => setIsSignUp(false)}
                className={`flex-1 pb-2.5 text-xs font-semibold text-center border-b-2 transition-all cursor-pointer ${
                  !isSignUp ? "border-accent text-accent" : "border-transparent text-muted-foreground"
                }`}
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="label-eyebrow flex items-center gap-1.5">
                  <Mail className="size-3.5" />
                  <span>Email</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="label-eyebrow flex items-center gap-1.5">
                  <Lock className="size-3.5" />
                  <span>Password</span>
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>

              {isSignUp && (
                <div>
                  <label htmlFor="auth-cname" className="label-eyebrow flex items-center gap-1.5">
                    <Users className="size-3.5" />
                    <span>Organisation Name</span>
                  </label>
                  <input
                    id="auth-cname"
                    type="text"
                    placeholder="Acme Corp"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authMutation.isPending}
                className="mt-6 w-full bg-primary text-primary-foreground py-2.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{authMutation.isPending ? "Connecting..." : isSignUp ? "Create Account & Save" : "Access Platform"}</span>
                <ArrowRight className="size-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
