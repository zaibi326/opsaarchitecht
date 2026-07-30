import { createFileRoute, Link } from "@tanstack/react-router";

const TITLE = "Book a Strategy Session — OpsArchitect AI";
const DESC =
  "Speak with an operating-model architect about structure, ownership and AI readiness before you automate.";

export const Route = createFileRoute("/strategy-session")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: StrategySession,
});

function StrategySession() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-20">
        <Link to="/" className="label-eyebrow hover:text-foreground">
          ← OpsArchitect AI
        </Link>
        <h1 className="mt-6 text-3xl font-semibold md:text-4xl">Book a strategy session</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          A 60-minute working session with an operating-model architect. We review your current
          structure, ownership and decision flow — and tell you plainly whether AI belongs anywhere
          in your next twelve months.
        </p>

        <form
          className="panel mt-10 space-y-5 p-6 md:p-8"
          onSubmit={(e) => e.preventDefault()}
        >
          {[
            { id: "name", label: "Full name", type: "text" },
            { id: "role", label: "Role", type: "text" },
            { id: "company", label: "Organisation", type: "text" },
            { id: "email", label: "Work email", type: "email" },
          ].map((f) => (
            <div key={f.id}>
              <label htmlFor={f.id} className="label-eyebrow">
                {f.label}
              </label>
              <input
                id={f.id}
                type={f.type}
                className="mt-2 w-full border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
          ))}
          <div>
            <label htmlFor="context" className="label-eyebrow">
              What prompted this?
            </label>
            <textarea
              id="context"
              rows={4}
              className="mt-2 w-full resize-none border border-input bg-background px-4 py-3 text-sm outline-none focus:border-accent"
            />
          </div>
          <button className="bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
            Request session
          </button>
        </form>
      </div>
    </div>
  );
}