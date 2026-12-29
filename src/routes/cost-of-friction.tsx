import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import { SampleNotice } from "@/components/sample-notice";
import { SaveStatus } from "@/components/save-status";
import { useOrgDocument } from "@/hooks/use-org-document";
import {
  FRICTION_CATEGORIES,
  getCostOfFrictionSummary,
  type FrictionCostEntry,
} from "@/lib/cost-of-friction/engine";
import {
  DollarSign,
  Clock,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Calculator,
  Plus,
  HelpCircle,
  FileSpreadsheet,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

const TITLE = "Cost of Friction — Layer 1 Operational Reality";
const DESC =
  "Defensible & Transparent Cost of Operational Friction: Decision Delay, Labor Duplication, Rework, Exception Handling, and Revenue Leakage.";

export const Route = createFileRoute("/cost-of-friction")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: CostOfFrictionPage,
});

const EMPTY_DRAFT = { name: "", category: FRICTION_CATEGORIES[0], hoursPerWeek: "", hourlyCost: "", otherAnnualCost: "" };

export function CostOfFrictionPage() {
  const queryClient = useQueryClient();
  const { value: entries, save, status, reload } = useOrgDocument<FrictionCostEntry[]>("friction_costs", () => []);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const frictionSummary = getCostOfFrictionSummary(undefined, { ...dbState, friction_costs: entries });
  const largest = frictionSummary.breakdown.reduce((a, b) => (b.amount > a.amount ? b : a));

  const store = async (next: FrictionCostEntry[]) => {
    const saved = await save(next);
    // Other pages show this total, so refresh what they read.
    if (saved) await queryClient.invalidateQueries({ queryKey: ["dbState"] });
    return saved;
  };

  const addCost = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: FrictionCostEntry = {
      id: `cost-${Date.now()}`,
      name: draft.name.trim(),
      category: draft.category,
      hoursPerWeek: Number(draft.hoursPerWeek) || 0,
      hourlyCost: Number(draft.hourlyCost) || 0,
      otherAnnualCost: Number(draft.otherAnnualCost) || 0,
    };
    if (entry.hoursPerWeek * entry.hourlyCost + entry.otherAnnualCost <= 0) {
      toast.error("Enter hours and an hourly cost, or a yearly cost.");
      return;
    }
    setSelectedCategory("ALL");
    if (await store([...entries, entry])) setDraft(EMPTY_DRAFT);
  };
  const items = frictionSummary.breakdown;

  const filteredItems = items.filter((item) => {
    if (selectedCategory === "ALL") return true;
    return item.category === selectedCategory;
  });

  const categories = Array.from(new Set(items.map((i) => i.category)));

  return (
    <AppShell>
      <PageHeader
        module="Layer 1 — Operational Reality"
        title="Cost of Friction Intelligence"
        intro="Where is capital leaking through structural operational defects? Enter the hours and rates you know, and see the yearly cost with its formula."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Calculator className="size-3.5 text-signal-bad" />
            <span className="text-muted-foreground">Figures:</span>
            <span className="font-semibold text-foreground">
              {frictionSummary.isExample ? "Example" : "Entered by your team"}
            </span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {frictionSummary.isExample && (
          <SampleNotice>
            These costs are not your company's. Add your first cost below and your own figures replace them here, on the
            dashboard and in the report.
          </SampleNotice>
        )}

        <form onSubmit={addCost} className="panel p-5 bg-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-foreground">Add a cost</h2>
            <SaveStatus status={status} onRetry={reload} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 text-xs">
            <label className="text-muted-foreground lg:col-span-2">
              What takes the time or money?
              <input
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Re-typing orders into the ERP"
                className="mt-1 w-full rounded border border-input bg-background px-2 py-1.5 text-foreground outline-none focus:border-accent"
              />
            </label>
            <label className="text-muted-foreground">
              Category
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value as FrictionCostEntry["category"] })}
                className="mt-1 w-full rounded border border-input bg-background px-2 py-1.5 text-foreground outline-none focus:border-accent"
              >
                {FRICTION_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {(
              [
                ["hoursPerWeek", "Hours per week"],
                ["hourlyCost", "Cost per hour ($)"],
                ["otherAnnualCost", "Other yearly cost ($)"],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="text-muted-foreground">
                {label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={draft[field]}
                  onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                  className="mt-1 w-full rounded border border-input bg-background px-2 py-1.5 text-foreground outline-none focus:border-accent"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={status !== "saved" && status !== "demo"}
            className="inline-flex items-center gap-1 rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="size-3.5" /> Add cost
          </button>
          {entries.length > 0 && (
            <ul className="divide-y divide-border text-xs">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-foreground">{entry.name}</span>
                  <button
                    type="button"
                    onClick={() => store(entries.filter((x) => x.id !== entry.id))}
                    aria-label={`Remove ${entry.name}`}
                    className="text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="panel p-5 bg-card border border-signal-bad/40 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Annual Operational Friction</span>
              <DollarSign className="size-4 text-signal-bad" />
            </div>
            <div className="text-3xl font-bold font-mono text-signal-bad">
              ${(frictionSummary.totalEstimatedAnnualFriction / 1000).toFixed(0)}k / yr
            </div>
            <p className="text-[11px] text-muted-foreground">
              {frictionSummary.isExample ? "Example total." : `Total of what your team entered (${entries.length}).`}
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Largest Friction Driver</span>
              <AlertTriangle className="size-4 text-signal-warn" />
            </div>
            <div className="text-xl font-bold text-foreground">
              {largest.label ?? largest.category}
            </div>
            <p className="text-[11px] text-muted-foreground">
              ${largest.amount.toLocaleString()}/yr
            </p>
          </div>
        </section>

        {/* Category Filters */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground">Category:</span>
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedCategory === "ALL"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              All ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  selectedCategory === cat
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Breakdown Items List */}
        <div className="space-y-4">
          {filteredItems.map((item, idx) => {
            const isExpanded = expandedIndex === idx;
            return (
              <div
                key={idx}
                className="panel bg-card border border-border overflow-hidden transition-all"
              >
                <div
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="p-5 flex items-center justify-between cursor-pointer hover:bg-secondary/20 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="px-2.5 py-1 rounded bg-secondary text-foreground text-xs font-mono font-bold">
                      {item.category}
                    </span>
                    <div>
                      <h4 className="font-bold text-foreground text-sm">
                        {item.input}
                      </h4>
                      <span className="text-xs text-muted-foreground">
                        {frictionSummary.isExample ? "Example" : "Estimate from your entry"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right font-mono">
                      <span className="text-lg font-bold text-signal-bad block">
                        ${item.amount.toLocaleString()}/yr
                      </span>
                      <span className="text-[10px] text-muted-foreground">Annual Drag</span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-border bg-background/50 space-y-4 text-xs">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <span className="label-eyebrow text-muted-foreground">Calculation Formula</span>
                        <div className="p-3 rounded bg-card border border-border font-mono text-[11px] text-foreground">
                          {item.formula}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="label-eyebrow text-muted-foreground">Detailed Math Verification</span>
                        <div className="p-3 rounded bg-card border border-border font-mono text-[11px] text-foreground">
                          {item.calculation || "Detailed audit schedule attached."}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="label-eyebrow text-muted-foreground">Documented Assumptions</span>
                      <ul className="grid gap-1.5 sm:grid-cols-2">
                        {item.assumptions.map((assump, aIdx) => (
                          <li
                            key={aIdx}
                            className="flex items-start gap-2 text-muted-foreground text-[11px]"
                          >
                            <span className="inline-block size-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                            <span>{assump}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 flex justify-between items-center border-t border-border/70">
                      <span className="text-[11px] text-muted-foreground">
                        Data Tier: <strong className="text-foreground">{item.dataTier || "CALCULATED VALUES"}</strong>
                      </span>
                      <Link
                        to="/bottlenecks"
                        className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>View Related Bottleneck &amp; Remediation</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
