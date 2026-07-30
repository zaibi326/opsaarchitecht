import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { metrics, principles } from "@/lib/ops-data";

const TITLE = "OpsArchitect AI — Don't Automate Chaos";
const DESC =
  "An AI-powered operational diagnostics and AI readiness platform. Structure, ownership and process first — automation last.";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", replace: true });
  },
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

const sequence = [
  "Structure",
  "Ownership",
  "Process",
  "Readiness",
  "AI",
  "Automation",
];

const modules = [
  { n: "01", title: "Operational Diagnostics", to: "/diagnostics" },
  { n: "02", title: "Workflow Mapping", to: "/workflow" },
  { n: "03", title: "Ownership Engine", to: "/ownership" },
  { n: "04", title: "Bottleneck Detection", to: "/bottlenecks" },
  { n: "05", title: "AI Readiness Assessment", to: "/readiness" },
  { n: "06", title: "AI Recommendations", to: "/recommendations" },
  { n: "07", title: "Automation Blueprint", to: "/blueprint" },
  { n: "08", title: "Executive Report", to: "/report" },
] as const;

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="text-sm font-semibold tracking-tight">OpsArchitect AI</div>
          <nav className="hidden items-center gap-8 text-xs text-muted-foreground md:flex">
            <a href="#philosophy" className="hover:text-foreground">
              Philosophy
            </a>
            <a href="#modules" className="hover:text-foreground">
              Platform
            </a>
            <a href="#principles" className="hover:text-foreground">
              Principles
            </a>
          </nav>
          <Link
            to="/dashboard"
            className="border border-border px-4 py-2 text-xs font-medium transition-colors hover:bg-secondary"
          >
            Client login
          </Link>
        </div>
      </header>

      <section className="hairline-grid border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-36">
          <div className="label-eyebrow">Operational diagnostics &amp; AI readiness</div>
          <h1 className="mt-6 max-w-4xl text-4xl leading-[1.05] font-semibold md:text-6xl">
            Don&apos;t Automate Chaos.
            <br />
            Build Structure First.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            AI should reinforce a great operating model—not automate a broken one.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/diagnostics"
              className="bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Assess Your Organization
            </Link>
            <Link
              to="/strategy-session"
              className="border border-border px-6 py-3 text-sm font-medium transition-colors hover:bg-secondary"
            >
              Book Strategy Session
            </Link>
          </div>

          <div className="mt-20 flex flex-wrap items-center gap-x-4 gap-y-3">
            {sequence.map((step, i) => (
              <div key={step} className="flex items-center gap-4">
                <span
                  className={`font-mono text-xs tracking-widest uppercase ${
                    i >= 4 ? "text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {step}
                </span>
                {i < sequence.length - 1 && (
                  <span className="h-px w-8 bg-border" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="philosophy" className="border-b border-border">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 md:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="label-eyebrow">The position</div>
            <h2 className="mt-4 text-2xl font-semibold md:text-3xl">
              This is not an automation tool.
            </h2>
          </div>
          <div className="space-y-5 text-sm leading-relaxed text-muted-foreground">
            <p>
              Most organisations buy AI to solve a problem that AI cannot solve: unclear ownership,
              inconsistent decision rights, and processes that exist in three contradictory
              versions. Automation applied to that state does not remove the problem. It makes it
              faster, permanent and harder to see.
            </p>
            <p>
              OpsArchitect AI interviews your organisation, maps how work and decisions actually
              move, identifies where accountability breaks, and only then determines whether you are
              ready for AI. If you are not, it says so plainly — and tells you what to fix first.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border md:grid-cols-4">
          {metrics.slice(0, 4).map((m) => (
            <div key={m.key} className="bg-background p-6">
              <div className="font-mono text-3xl">{m.score}</div>
              <div className="mt-2 text-xs text-muted-foreground">{m.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="modules" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="label-eyebrow">The platform</div>
          <h2 className="mt-4 text-2xl font-semibold md:text-3xl">Eight sequential modules</h2>
          <div className="mt-10 grid gap-px bg-border md:grid-cols-2">
            {modules.map((m) => (
              <Link
                key={m.n}
                to={m.to}
                className="group flex items-baseline gap-5 bg-background p-6 transition-colors hover:bg-card"
              >
                <span className="font-mono text-xs text-muted-foreground">{m.n}</span>
                <span className="text-base font-medium group-hover:text-accent">{m.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="principles" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="label-eyebrow">Operating principles</div>
          <ol className="mt-8 space-y-px bg-border">
            {principles.map((p, i) => (
              <li key={p} className="flex gap-6 bg-background py-5">
                <span className="font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-base md:text-lg">{p}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-xs text-muted-foreground">
        <span>OpsArchitect AI — Operational Diagnostics &amp; AI Readiness</span>
        <div className="flex gap-6">
          <Link to="/dashboard" className="hover:text-foreground">
            Dashboard
          </Link>
          <Link to="/strategy-session" className="hover:text-foreground">
            Strategy session
          </Link>
        </div>
      </footer>
    </div>
  );
}
