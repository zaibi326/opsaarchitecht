import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDbState, updateCompany, saveDiagnosticAnswer } from "@/lib/server-functions";
import { metrics, principles } from "@/lib/ops-data";
import { Sparkles, ArrowRight, ShieldCheck, Check, Info, Layers, Workflow } from "lucide-react";
import { toast } from "sonner";

const TITLE = "OpsArchitect AI — Don't Automate Chaos";
const DESC =
  "An AI-powered operational diagnostics and AI readiness platform. Structure, ownership and process first — automation last.";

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

const sequence = ["Structure", "Ownership", "Process", "Readiness", "AI", "Automation"];

const modules = [
  {
    n: "01",
    title: "Operational Diagnostics",
    to: "/diagnostics",
    desc: "Structured AI-guided discovery interviews.",
  },
  {
    n: "02",
    title: "Workflow Mapping",
    to: "/workflow",
    desc: "Process visualisations & coordinate mapping.",
  },
  {
    n: "03",
    title: "Ownership Engine",
    to: "/ownership",
    desc: "RACI accountability conflict resolution.",
  },
  {
    n: "04",
    title: "Bottleneck Detection",
    to: "/bottlenecks",
    desc: "KPI impact checks & root cause analysis.",
  },
  {
    n: "05",
    title: "AI Readiness Assessment",
    to: "/readiness",
    desc: "Progressive readiness scoring & checklists.",
  },
  {
    n: "06",
    title: "AI Recommendations",
    to: "/recommendations",
    desc: "Sequenced transformation roadmap steps.",
  },
  {
    n: "07",
    title: "Automation Blueprint",
    to: "/blueprint",
    desc: "Automation candidates & lock constraints.",
  },
  {
    n: "08",
    title: "Executive Report",
    to: "/report",
    desc: "Board-ready printable document compilation.",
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
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const isLoggedIn = !!dbState?.authenticated;

  // Auto trigger wizard for logged in users with 0 headcount
  useEffect(() => {
    if (dbState?.authenticated && dbState?.company?.headcount === 0) {
      setWizardStep(1);
      setWizardOpen(true);
    }
  }, [dbState]);

  // Sync theme
  useEffect(() => {
    const saved = localStorage.getItem("theme") as "light" | "dark";
    if (saved) {
      setTheme(saved);
      if (saved === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, []);

  // Wizard state values
  const [industry, setIndustry] = useState("Manufacturing");
  const [companySize, setCompanySize] = useState("201-500");
  const [selectedDepts, setSelectedDepts] = useState<string[]>(["Sales", "Finance", "Operations"]);
  const [selectedSystems, setSelectedSystems] = useState<string[]>([
    "Salesforce",
    "SAP B1",
    "Spreadsheets",
  ]);
  const [processState, setProcessState] = useState("tribal");
  const [goals, setGoals] = useState<string[]>([
    "Reduce process delays",
    "Increase accountability",
  ]);

  // Mutations
  const updateCompanyMutation = useMutation({
    mutationFn: updateCompany,
  });

  const saveDiagnosticMutation = useMutation({
    mutationFn: saveDiagnosticAnswer,
  });

  const handleFinishWizard = async () => {
    try {
      // Map company size string to a headcount midpoint number
      let headcount = 350;
      if (companySize === "1-50") headcount = 25;
      else if (companySize === "51-200") headcount = 120;
      else if (companySize === "201-500") headcount = 350;
      else if (companySize === "501-1000") headcount = 750;
      else headcount = 1500;

      // 1. Update company settings
      await updateCompanyMutation.mutateAsync({
        name: dbState?.company?.name || "My Organization",
        headcount,
        departments: selectedDepts.length,
        analyst: `OpsArchitect AI v4 (wizard-setup - ${industry})`,
      });

      // 2. Prefill diagnostics answers for departments and software
      await saveDiagnosticMutation.mutateAsync({
        id: "departments",
        answer: selectedDepts.join(", "),
        status: "complete",
      });

      await saveDiagnosticMutation.mutateAsync({
        id: "software",
        answer: selectedSystems.join(", "),
        status: "complete",
      });

      toast.success("Operational diagnostic configured successfully.");
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setWizardOpen(false);

      // Navigate to diagnostics
      navigate({ to: "/diagnostics" });
    } catch (err) {
      toast.error("An error occurred during onboarding setup.");
      console.error(err);
    }
  };

  const handleToggleDept = (dept: string) => {
    if (selectedDepts.includes(dept)) {
      setSelectedDepts(selectedDepts.filter((d) => d !== dept));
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

  const handleToggleGoal = (goal: string) => {
    if (goals.includes(goal)) {
      setGoals(goals.filter((g) => g !== goal));
    } else {
      setGoals([...goals, goal]);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      <header className="border-b border-border bg-card/25 backdrop-blur-sm sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <Layers className="size-5 text-accent" />
            <span className="text-sm font-semibold tracking-tight">OpsArchitect AI</span>
          </div>
          <nav className="hidden items-center gap-8 text-xs text-muted-foreground md:flex">
            <a href="#philosophy" className="hover:text-foreground transition-colors">
              Philosophy
            </a>
            <a href="#modules" className="hover:text-foreground transition-colors">
              Platform Modules
            </a>
            <a href="#principles" className="hover:text-foreground transition-colors">
              Principles
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to={isLoggedIn ? "/dashboard" : "/auth"}
              className="border border-border px-4 py-1.5 text-xs font-medium transition-colors hover:bg-secondary rounded"
            >
              {isLoggedIn ? "Enterprise Dashboard" : "Sign In / Register"}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hairline-grid border-b border-border relative overflow-hidden">
        {/* Decorative glassmorphic orb */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 size-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

        <div className="mx-auto max-w-6xl px-6 py-20 md:py-32 relative z-10">
          <div className="inline-flex items-center gap-2 border border-accent/20 bg-accent/5 px-3 py-1 rounded-full text-[10px] font-mono text-accent uppercase tracking-widest">
            <Sparkles className="size-3" />
            <span>Operational Intelligence Platform</span>
          </div>

          <h1 className="mt-8 max-w-4xl text-4xl leading-[1.08] font-bold md:text-6xl tracking-tight">
            Structure your operating model.
            <br />
            Then introduce AI.
          </h1>
          <p className="mt-6 max-w-2xl text-base md:text-lg text-muted-foreground leading-relaxed">
            Technology is never a substitute for clear accountability. OpsArchitect maps your
            workflows, highlights RACI ownership conflicts, and guides structural remediation before
            you write automation rules.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4">
            {/* Primary CTA */}
            <button
              onClick={() => {
                if (isLoggedIn) {
                  setWizardStep(1);
                  setWizardOpen(true);
                } else {
                  navigate({ to: "/auth" });
                }
              }}
              className="bg-primary text-primary-foreground px-6 py-3.5 text-sm font-semibold rounded shadow hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Start Operational Assessment</span>
              <ArrowRight className="size-4" />
            </button>
            {/* Secondary CTA */}
            <Link
              to={isLoggedIn ? "/strategy-session" : "/auth"}
              className="border border-border bg-card/50 backdrop-blur-sm px-6 py-3.5 text-sm font-semibold rounded hover:bg-secondary transition-colors text-center animate-fade-in"
            >
              Book Strategy Review
            </Link>
          </div>

          {/* Core differentiator explanation card */}
          <div className="mt-12 max-w-3xl grid gap-4 sm:grid-cols-2 bg-card/30 border border-border p-4 rounded text-xs leading-relaxed text-muted-foreground">
            <div className="flex gap-2">
              <Info className="size-4 text-accent shrink-0 mt-0.5" />
              <div>
                <strong className="text-foreground font-semibold block mb-0.5">
                  Self-Directed Assessment
                </strong>
                Run a 3-step structured diagnostics wizard to benchmark internal workflow silos and
                calculate your AI readiness score instantly.
              </div>
            </div>
            <div className="flex gap-2">
              <ShieldCheck className="size-4 text-accent shrink-0 mt-0.5" />
              <div>
                <strong className="text-foreground font-semibold block mb-0.5">
                  Strategy Review Session
                </strong>
                Collaborate with a senior operations architect to inspect unowned tasks, duplicate
                approvals, and map custom systems contracts.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Philosophy */}
      <section id="philosophy" className="border-b border-border bg-card/10">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-[1fr_1.3fr] items-center">
          <div>
            <div className="label-eyebrow">Operating Principle</div>
            <h2 className="mt-4 text-2xl font-bold md:text-3xl text-foreground">
              Don&apos;t Automate Chaos.
            </h2>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Automating an inefficient process only results in faster mistakes. We enforce a strict
              order of operations.
            </p>
          </div>
          <div className="space-y-6 text-sm leading-relaxed text-muted-foreground border-l border-border pl-6 md:pl-10">
            <p>
              Most organizations buy AI agents to solve problems that are operational in nature:
              unclear authority boundaries, shadow WhatsApp channels, and duplicate customer record
              silos.
            </p>
            <p>
              OpsArchitect AI acts as a diagnostic lens. It evaluates RACI metrics, maps workflow
              handoffs, and requires structural stability before unlocking automation paths.{" "}
              <strong>The operating model comes first. AI is merely the execution.</strong>
            </p>
          </div>
        </div>
      </section>

      {/* Numerical Pillars */}
      <section className="border-b border-border">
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

      {/* Modular Outline */}
      <section id="modules" className="border-b border-border bg-card/5">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="label-eyebrow">Platform Capabilities</div>
          <h2 className="mt-4 text-2xl font-bold md:text-3xl text-foreground">
            Eight sequential modules
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {modules.map((m) => (
              <Link
                key={m.n}
                to={m.to}
                className="group flex gap-4 border border-border bg-card p-5 rounded hover:border-accent/40 hover:shadow-sm transition-all"
              >
                <span className="font-mono text-xs text-muted-foreground mt-0.5">{m.n}</span>
                <div>
                  <h3 className="text-sm font-semibold group-hover:text-accent transition-colors text-foreground">
                    {m.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-2">{m.desc}</p>
                </div>
              </Link>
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
        <div className="flex gap-6">
          <Link to="/dashboard" className="hover:text-foreground transition-colors">
            Dashboard
          </Link>
          <Link to="/strategy-session" className="hover:text-foreground transition-colors">
            Strategy session
          </Link>
        </div>
      </footer>

      {/* 3-Step Interactive Onboarding Wizard Modal */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-card border border-border rounded shadow-2xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="border-b border-border px-6 py-4 flex items-center justify-between bg-secondary/20">
              <div>
                <h3 className="font-bold text-sm tracking-tight text-foreground uppercase">
                  Assessment Onboarding Wizard
                </h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Configure operational diagnostic parameters
                </p>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                Step {wizardStep} of 3
              </span>
            </div>

            {/* Progress indicator */}
            <div className="h-1 bg-secondary w-full">
              <div
                className="h-1 bg-accent transition-all duration-300"
                style={{ width: `${(wizardStep / 3) * 100}%` }}
              />
            </div>

            {/* Step Contents */}
            <div className="flex-1 p-6 overflow-y-auto max-h-[450px]">
              {wizardStep === 1 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Step 1: Organization Parameters
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Specify your industry, team scale, and active departments.
                    </p>
                  </div>

                  <div>
                    <label className="label-eyebrow" htmlFor="industry-select">
                      Industry
                    </label>
                    <select
                      id="industry-select"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="mt-1.5 w-full border border-input bg-background p-2.5 text-xs outline-none focus:border-accent text-foreground rounded"
                    >
                      <option value="Manufacturing">Manufacturing &amp; Logistics</option>
                      <option value="Tech">Technology &amp; SaaS</option>
                      <option value="Finance">Financial Services</option>
                      <option value="Healthcare">Healthcare &amp; Life Sciences</option>
                      <option value="Retail">Retail &amp; Commerce</option>
                      <option value="Professional Services">Professional Services</option>
                    </select>
                  </div>

                  <div>
                    <label className="label-eyebrow" htmlFor="size-select">
                      Company Scale (Headcount)
                    </label>
                    <select
                      id="size-select"
                      value={companySize}
                      onChange={(e) => setCompanySize(e.target.value)}
                      className="mt-1.5 w-full border border-input bg-background p-2.5 text-xs outline-none focus:border-accent text-foreground rounded"
                    >
                      <option value="1-50">1 - 50 employees</option>
                      <option value="51-200">51 - 200 employees</option>
                      <option value="201-500">201 - 500 employees</option>
                      <option value="501-1000">501 - 1,000 employees</option>
                      <option value="1000+">1,000+ employees</option>
                    </select>
                  </div>

                  <div>
                    <label className="label-eyebrow">
                      Active Departments (Select all that apply)
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {availableDepartments.map((dept) => {
                        const active = selectedDepts.includes(dept);
                        return (
                          <button
                            key={dept}
                            onClick={() => handleToggleDept(dept)}
                            className={`flex items-center justify-between border px-3 py-2 text-xs rounded text-left transition-all cursor-pointer ${
                              active
                                ? "bg-accent/10 border-accent/40 text-foreground font-medium"
                                : "border-border hover:bg-secondary/40 text-muted-foreground"
                            }`}
                          >
                            <span>{dept}</span>
                            {active && <Check className="size-3 text-accent" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Step 2: Operational Infrastructure
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Select the software applications and systems of record currently deployed.
                    </p>
                  </div>

                  <div>
                    <label className="label-eyebrow">Existing Software / CRM / ERP</label>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {availableSystems.map((sys) => {
                        const active = selectedSystems.includes(sys);
                        return (
                          <button
                            key={sys}
                            onClick={() => handleToggleSystem(sys)}
                            type="button"
                            className={`px-2.5 py-1.5 border text-[11px] rounded text-center transition-all cursor-pointer truncate ${
                              active
                                ? "bg-accent/10 border-accent/40 text-foreground font-semibold"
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
                    <label className="label-eyebrow">Documentation State</label>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {[
                        { id: "fully", label: "Fully Mapped", sub: "Clean SOPs" },
                        { id: "tribal", label: "Tribal Knowledge", sub: "In heads" },
                        { id: "adhoc", label: "Ad-hoc / Bypassed", sub: "Informal flow" },
                      ].map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setProcessState(item.id)}
                          type="button"
                          className={`p-3 border text-xs rounded text-left transition-all cursor-pointer ${
                            processState === item.id
                              ? "bg-accent/10 border-accent/40 text-foreground font-semibold"
                              : "border-border hover:bg-secondary/40 text-muted-foreground"
                          }`}
                        >
                          <div className="font-semibold">{item.label}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">{item.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Step 3: Strategic Goals
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      Specify what improvements you want the diagnostic engine to target.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {[
                      "Reduce process delays",
                      "Increase accountability",
                      "Prepare data structures for AI",
                      "Reduce manual re-keying & duplication",
                    ].map((g) => {
                      const active = goals.includes(g);
                      return (
                        <button
                          key={g}
                          onClick={() => handleToggleGoal(g)}
                          type="button"
                          className={`flex items-start gap-3 border p-3 rounded text-xs transition-all w-full text-left cursor-pointer ${
                            active
                              ? "bg-accent/10 border-accent/40 text-foreground font-semibold"
                              : "border-border hover:bg-secondary/40 text-muted-foreground"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            readOnly
                            className="mt-0.5 size-4 rounded accent-accent shrink-0"
                          />
                          <span>{g}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="border-t border-border px-6 py-4 bg-secondary/10 flex items-center justify-between">
              <button
                onClick={() => {
                  if (wizardStep === 1) setWizardOpen(false);
                  else setWizardStep((s) => s - 1);
                }}
                className="border border-border px-4 py-2 text-xs font-semibold hover:bg-secondary rounded transition-colors cursor-pointer text-foreground"
              >
                {wizardStep === 1 ? "Cancel" : "Back"}
              </button>

              <button
                onClick={() => {
                  if (wizardStep < 3) setWizardStep((s) => s + 1);
                  else handleFinishWizard();
                }}
                disabled={updateCompanyMutation.isPending || saveDiagnosticMutation.isPending}
                className="bg-primary text-primary-foreground px-5 py-2.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
              >
                <span>{wizardStep === 3 ? "Complete & Launch Diagnostics" : "Next step"}</span>
                {wizardStep < 3 && <ArrowRight className="size-3" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
