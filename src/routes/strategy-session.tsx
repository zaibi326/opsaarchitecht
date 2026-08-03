import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createBooking } from "@/lib/api";
import { toast } from "sonner";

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
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [context, setContext] = useState("");

  const bookingMutation = useMutation({
    mutationFn: async (payload: { name: string; role?: string; company: string; email: string; context?: string }) => {
      return await createBooking(payload);
    },
    onSuccess: () => {
      toast.success(
        "Strategy session request received. An operating-model architect will contact you shortly.",
      );
      setName("");
      setRole("");
      setCompany("");
      setEmail("");
      setContext("");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to submit strategy session request. Please try again.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !company.trim()) {
      toast.error("Please fill in all required fields (Full name, Organisation, and Email).");
      return;
    }
    bookingMutation.mutate({
      name: name.trim(),
      role: role.trim(),
      company: company.trim(),
      email: email.trim(),
      context: context.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-20">
        <Link to="/" className="label-eyebrow hover:text-foreground">
          ← OpsArchitect AI
        </Link>
        <h1 className="mt-6 text-3xl font-semibold md:text-4xl text-foreground">
          Book a strategy session
        </h1>
        <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
          A 60-minute working session with an operating-model architect. We review your current
          structure, ownership and decision flow — and tell you plainly whether AI belongs anywhere
          in your next twelve months.
        </p>

        <form className="panel mt-10 space-y-5 p-6 md:p-8 bg-card" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name" className="label-eyebrow">
              Full name <span className="text-destructive">*</span>
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 w-full border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-accent text-foreground rounded"
              required
            />
          </div>

          <div>
            <label htmlFor="role" className="label-eyebrow">
              Role
            </label>
            <input
              id="role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-2 w-full border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-accent text-foreground rounded"
            />
          </div>

          <div>
            <label htmlFor="company" className="label-eyebrow">
              Organisation <span className="text-destructive">*</span>
            </label>
            <input
              id="company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="mt-2 w-full border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-accent text-foreground rounded"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="label-eyebrow">
              Email <span className="text-destructive">*</span>
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-accent text-foreground rounded"
              required
            />
          </div>

          <div>
            <label htmlFor="context" className="label-eyebrow">
              What challenge are you looking to solve?
            </label>
            <textarea
              id="context"
              rows={4}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              className="mt-2 w-full resize-none border border-input bg-background px-4 py-3 text-sm outline-none focus:border-accent text-foreground rounded"
              placeholder="e.g. Preparing for SAP implementation, mapping workflows..."
            />
          </div>

          <button
            type="submit"
            disabled={bookingMutation.isPending}
            className="bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:opacity-90 transition-opacity rounded cursor-pointer disabled:opacity-50"
          >
            {bookingMutation.isPending ? "Submitting..." : "Request session"}
          </button>
        </form>
      </div>
    </div>
  );
}
