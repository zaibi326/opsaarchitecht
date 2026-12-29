import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import {
  DEFAULT_FRICTION_BREAKDOWN,
  getCostOfFrictionSummary,
} from "@/lib/cost-of-friction/engine";
import {
  DollarSign,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Calculator,
  HelpCircle,
  FileSpreadsheet,
  ArrowRight,
  TrendingDown,
} from "lucide-react";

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

export function CostOfFrictionPage() {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const frictionSummary = getCostOfFrictionSummary(undefined, dbState);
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
        intro="Where is capital leaking through structural operational defects? Transparent calculations showing formula, empirical inputs, labor duplication, decision delay, and failure to automate safely."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Calculator className="size-3.5 text-signal-bad" />
            <span className="text-muted-foreground">Audit Model:</span>
            <span className="font-semibold text-foreground">Defensible Audit Standard</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-signal-bad/40 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Annual Operational Friction</span>
              <DollarSign className="size-4 text-signal-bad" />
            </div>
            <div className="text-3xl font-bold font-mono text-signal-bad">
              ${(frictionSummary.totalEstimatedAnnualFriction / 1000).toFixed(0)}k / yr
            </div>
            <p className="text-[11px] text-muted-foreground">
              Total measured cost of operational friction across all categories.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Calculation Confidence</span>
              <ShieldCheck className="size-4 text-signal-good" />
            </div>
            <div className="text-3xl font-bold font-mono text-signal-good">
              {frictionSummary.confidenceScore}% Defensible
            </div>
            <p className="text-[11px] text-muted-foreground">
              Derived from system audit timestamps and empirical labor data.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Largest Friction Driver</span>
              <AlertTriangle className="size-4 text-signal-warn" />
            </div>
            <div className="text-xl font-bold text-foreground">
              Decision Delay
            </div>
            <p className="text-[11px] text-muted-foreground">
              $72,000/yr lost from 4.2 days quote turnaround lag.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Remediation Target</span>
              <TrendingDown className="size-4 text-accent" />
            </div>
            <div className="text-xl font-bold text-accent">
              -$182k in 90 Days
            </div>
            <p className="text-[11px] text-muted-foreground">
              Target reduction without buying new software licenses.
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
                        Measurement: <strong>{item.measurementType}</strong> · Evidence Quality: <strong className="text-accent">{item.evidenceQuality}</strong>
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
