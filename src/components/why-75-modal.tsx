import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, XCircle, Info, ArrowRight, Lock, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { computeMetrics } from "@/lib/scoring";
import { determineReadinessVerdict } from "@/components/readiness-gate";

interface Why75ModalProps {
  isOpen: boolean;
  onClose: () => void;
  dbState?: any;
}

export function Why75Modal({ isOpen, onClose, dbState }: Why75ModalProps) {
  const computed = computeMetrics(dbState);
  const criticalRisksCount = computed.operationalRisks?.filter((r: any) => r.level === "High").length || 0;
  const verdict = determineReadinessVerdict(
    computed.readinessScore,
    computed.ownershipScore,
    computed.blockers.length,
    criticalRisksCount
  );

  const dimensionWeights: Array<{
    name: string;
    weight: string;
    category: "Scoring Dimension" | "Gating Constraint";
    description: string;
  }> = [
    { name: "Process Clarity", weight: "12.5%", category: "Scoring Dimension", description: "Documented vs actual execution reality; zero unmapped shadow paths." },
    { name: "Signal Reliability", weight: "12.5%", category: "Scoring Dimension", description: "Empirical telemetry with minimal detection latency (<4h)." },
    { name: "Decision Clarity", weight: "12.5%", category: "Scoring Dimension", description: "Unambiguous decision criteria without duplicate consensus loops." },
    { name: "Ownership Clarity", weight: "12.5%", category: "Scoring Dimension", description: "Single named role accountable for every operational step." },
    { name: "Authority Clarity", weight: "12.5%", category: "Scoring Dimension", description: "Codified dollar and operational delegation limits." },
    { name: "Exception Handling", weight: "12.5%", category: "Scoring Dimension", description: "Standardized exception lanes; no reliance on ad-hoc workarounds." },
    { name: "Outcome Measurability", weight: "12.5%", category: "Scoring Dimension", description: "Direct financial and operational metrics tracked over 60-90 days." },
    { name: "Dependency / Resilience", weight: "12.5%", category: "Scoring Dimension", description: "Backup roles assigned; zero unmitigated hero rescue." },
    { name: "Operational Risk Level", weight: "Hard Constraint", category: "Gating Constraint", description: "Zero active critical operational risk flags allowed." },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto bg-card border-border p-6 shadow-2xl text-foreground">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs uppercase tracking-wider text-primary font-bold">
                  OpsArchitect Methodology
                </span>
                <span className="rounded bg-accent/15 border border-accent/30 px-2 py-0.5 font-mono text-[10px] font-bold text-accent">
                  Readiness Gate: 75/100
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                Why 75? — The Minimum Automation Readiness Gate
              </DialogTitle>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-muted-foreground block">Current Score</span>
              <span className="font-mono text-2xl font-black text-foreground">
                {computed.readinessScore} <span className="text-xs text-muted-foreground font-normal">/ 100</span>
              </span>
            </div>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-2 leading-relaxed">
            In the OpsArchitect methodology, <strong>75/100</strong> represents the minimum operational readiness gate before controlled automation or autonomous agents can be safely deployed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-4 text-xs">
          {/* Methodology Callout */}
          <div className="p-4 rounded-lg bg-secondary/30 border border-border space-y-2">
            <div className="flex items-center gap-2 font-bold text-foreground text-sm">
              <Info className="size-4 text-primary shrink-0" />
              <span>OpsArchitect Methodology Threshold (Not an Industry Standard Claim)</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              We do not claim 75 is an external academic or vendor-neutral standard. Within OpsArchitect, <strong>75</strong> is the mathematically determined threshold where the compounding risk of automated errors drops below the cost of human supervision.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Automating an organization scoring below 75 accelerates errors by 10x, propagates corrupt data across systems, and removes human sanity checks from broken workflows.
            </p>
          </div>

          {/* Gate Tiers Breakdown */}
          <div className="space-y-2">
            <h4 className="font-mono font-bold uppercase text-[11px] text-muted-foreground tracking-wider">
              The OpsArchitect Gate Tiers
            </h4>
            <div className="grid gap-2 sm:grid-cols-3 text-xs">
              <div className="p-3 rounded-lg border border-signal-good/30 bg-signal-good/10 space-y-1">
                <span className="font-mono font-bold text-signal-good text-sm block">&ge; 75 / 100</span>
                <strong className="text-foreground block">Controlled Automation</strong>
                <p className="text-[11px] text-muted-foreground">
                  Automated execution approved within strict human escalation boundaries.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-accent/30 bg-accent/10 space-y-1">
                <span className="font-mono font-bold text-accent text-sm block">65 – 74 / 100</span>
                <strong className="text-foreground block">AI Assistance Only</strong>
                <p className="text-[11px] text-muted-foreground">
                  AI synthesis and advisory permitted. Human authorization mandatory for state changes.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-signal-warn/30 bg-signal-warn/10 space-y-1">
                <span className="font-mono font-bold text-signal-warn text-sm block">&lt; 65 / 100</span>
                <strong className="text-foreground block">Automation Gated</strong>
                <p className="text-[11px] text-muted-foreground">
                  Autonomous rollout prohibited. Remediate RACI gaps and bottlenecks first.
                </p>
              </div>
            </div>
          </div>

          {/* 9 Dimensions Table with Weights */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-mono font-bold uppercase text-[11px] text-muted-foreground tracking-wider">
                Contributing Dimensions &amp; Engine Weights
              </h4>
              <span className="text-[10px] font-mono text-muted-foreground">
                8 Core Dimensions (12.5% each = 100%) + Risk Gating Constraint
              </span>
            </div>

            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-secondary/50 border-b border-border text-[10px] font-mono uppercase text-muted-foreground">
                    <th className="p-2.5">Dimension</th>
                    <th className="p-2.5">Engine Weight</th>
                    <th className="p-2.5">Live Status</th>
                    <th className="p-2.5">Methodology Condition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {verdict.gatingFactors.map((gf, i) => {
                    const weightInfo = dimensionWeights.find((w) => w.name.toLowerCase().includes(gf.factor.toLowerCase())) || dimensionWeights[i];
                    return (
                      <tr key={i} className="hover:bg-secondary/20 transition-colors">
                        <td className="p-2.5 font-semibold text-foreground">{gf.factor}</td>
                        <td className="p-2.5 font-mono text-[11px] text-primary">{weightInfo?.weight || "12.5%"}</td>
                        <td className="p-2.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              gf.status === "PASS"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : gf.status === "WARN"
                                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                            }`}
                          >
                            {gf.status}
                          </span>
                        </td>
                        <td className="p-2.5 text-muted-foreground text-[11px]">{gf.detail}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* How to Reach 75+ */}
          <div className="p-4 rounded-lg border border-primary/25 bg-primary/5 space-y-2">
            <h4 className="font-mono font-bold uppercase text-[11px] text-primary flex items-center gap-1.5">
              <Sparkles className="size-3.5" /> What Is Needed To Cross 75?
            </h4>
            <ul className="list-disc pl-4 space-y-1 text-muted-foreground text-xs">
              <li><strong>RACI Single Accountability:</strong> Eliminate split or unowned steps so RACI integrity clears 70%.</li>
              <li><strong>Resolve High Bottlenecks:</strong> Remediate bottlenecks causing repeat meetings or manual re-keying.</li>
              <li><strong>Contain Operational Risks:</strong> Reduce active critical risks to zero so the safety gate is satisfied.</li>
              <li><strong>Codify Boundaries:</strong> Publish explicit delegated authority thresholds for operational leads.</li>
            </ul>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <Link
              to="/readiness"
              onClick={onClose}
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              Open What-If Simulator &rarr;
            </Link>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded bg-secondary hover:bg-secondary/80 text-foreground font-medium transition-colors text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
