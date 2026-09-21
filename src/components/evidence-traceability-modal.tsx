import React, { useState } from "react";
import { ScoreEvidenceTrace } from "@/lib/findings/types";
import { bandBadge, bandClass } from "@/lib/ops-data";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  ArrowRight,
  ShieldAlert,
  Cpu,
  Sparkles,
  UserCheck,
  TrendingDown,
  TrendingUp,
  Target,
  HelpCircle,
  Clock,
  Layers,
  Info,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Why75Modal } from "@/components/why-75-modal";

interface EvidenceTraceabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  trace: ScoreEvidenceTrace | null;
  dbState?: any;
}

export function EvidenceTraceabilityModal({
  isOpen,
  onClose,
  trace,
  dbState,
}: EvidenceTraceabilityModalProps) {
  const [isWhy75Open, setIsWhy75Open] = useState(false);

  if (!trace) return null;

  const isReadinessTrace = trace.metricKey === "readinessScore" || trace.metricKey.toLowerCase().includes("readiness");

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto bg-card border-border p-6 shadow-2xl text-foreground">
          <DialogHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    Score Explainability &amp; Evidence
                  </span>
                  <span className="rounded bg-primary/10 border border-primary/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    {trace.methodologyLabel || "OpsArchitect methodology"}
                  </span>
                  <span className="rounded bg-secondary border border-border px-2 py-0.5 font-mono text-[10px] font-bold text-foreground">
                    {trace.classification || "CALCULATED SCORE"}
                  </span>
                </div>
                <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-3">
                  {trace.metricLabel}
                  <span className={`font-mono text-2xl font-black ${bandClass[trace.band]}`}>
                    {trace.currentScore}
                    {typeof trace.currentScore === "number" && (
                      <span className="text-xs text-muted-foreground font-normal">/100</span>
                    )}
                  </span>
                </DialogTitle>
              </div>

              <div className="flex items-center gap-2">
                <div className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider border ${bandBadge[trace.band]}`}>
                  {trace.band === "good" ? "Passing Threshold" : trace.band === "warn" ? "Action Required" : "Critical Friction"}
                </div>
                {isReadinessTrace && (
                  <button
                    type="button"
                    onClick={() => setIsWhy75Open(true)}
                    className="px-2.5 py-1 rounded text-xs font-mono font-bold uppercase bg-accent/15 text-accent border border-accent/30 hover:bg-accent/25 transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <HelpCircle className="size-3.5" /> Why 75?
                  </button>
                )}
              </div>
            </div>
            <DialogDescription className="text-xs text-muted-foreground mt-2">
              Every score in OpsArchitect is mathematically explainable and traceable to measured operational telemetry, verified RACI assignments, and active bottlenecks.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 pt-4 text-xs">
            {/* 1. Threshold & Why It Matters Banner */}
            {trace.threshold && (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="label-eyebrow text-primary flex items-center gap-1">
                    <Target className="size-3.5" /> OpsArchitect Threshold Target: {trace.threshold}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">
                    Methodology Standard
                  </span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Why this threshold matters: </strong>
                  {trace.whyThresholdMatters || "Establishes the minimum verified baseline required for reliable, governed execution."}
                </p>
              </div>
            )}

            {/* 2. Plain English Synthesis */}
            <div className="rounded-lg border border-border bg-secondary/30 p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground mb-1">
                    Plain-English Operational Diagnosis
                  </h4>
                  <p className="text-sm leading-relaxed text-muted-foreground">{trace.plainEnglishExplanation}</p>
                </div>
              </div>
            </div>

            {/* 3. Mathematical Formula Applied */}
            <div className="rounded-lg border border-border/80 bg-background/90 p-3.5 font-mono text-xs">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold mb-1 flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-primary" /> Calculation Logic &amp; Mathematical Weighting
              </div>
              <code className="text-primary font-semibold block overflow-x-auto whitespace-pre-wrap">
                {trace.mathematicalFormula}
              </code>
            </div>

            {/* 4. Contributing Calculation Factors Breakdown */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  Calculation Factors ({trace.factors.length})
                </h4>
                <span className="text-[10px] font-mono text-muted-foreground">Weighted Impact</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {trace.factors.map((f, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border p-3 flex flex-col justify-between ${
                      f.isPositive
                        ? "border-emerald-500/20 bg-emerald-950/10"
                        : "border-rose-500/25 bg-rose-950/15"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-foreground">{f.name}</span>
                      <span
                        className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded ${
                          f.isPositive ? "text-emerald-400 bg-emerald-500/10" : "text-rose-400 bg-rose-500/10"
                        }`}
                      >
                        {f.impactScore > 0 ? `+${f.impactScore}` : f.impactScore} ({f.weightPercent}%)
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{f.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. What Is Lowering The Score vs What Would Improve It */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Lowering */}
              <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-950/15 space-y-2">
                <h5 className="font-bold text-rose-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingDown className="size-3.5 text-rose-400" /> What Is Lowering This Score?
                </h5>
                <ul className="space-y-1.5 text-muted-foreground">
                  {(trace.loweringFactors || []).slice(0, 3).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5" />
                      <div>
                        <strong className="text-foreground">{item.issue}: </strong>
                        <span>{item.impactText}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Improving */}
              <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-950/15 space-y-2">
                <h5 className="font-bold text-emerald-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="size-3.5 text-emerald-400" /> What Would Improve It?
                </h5>
                <ul className="space-y-1.5 text-muted-foreground">
                  {(trace.improvingFactors || []).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0 mt-1.5" />
                      <div>
                        <strong className="text-foreground">{item.action}</strong>
                        <span className="block text-[10px] text-emerald-400 font-mono mt-0.5">
                          Potential lift: {item.potentialLiftText}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 6. Grounded Contributing Evidence */}
            {trace.contributingEvidence.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-primary" /> Measured Evidence from Operational Reality
                </h4>
                <div className="space-y-2">
                  {trace.contributingEvidence.map((ev, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-3 p-3 rounded-lg border border-border/80 bg-secondary/20 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{ev.source}</span>
                          <span
                            className={`font-mono text-[10px] px-1.5 py-0.2 rounded font-bold uppercase ${
                              ev.severity === "Critical"
                                ? "bg-rose-500/20 text-rose-400"
                                : "bg-amber-500/20 text-amber-400"
                            }`}
                          >
                            {ev.severity}
                          </span>
                          <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border">
                            {ev.type || "MEASURED EVIDENCE"}
                          </span>
                        </div>
                        <p className="text-muted-foreground">{ev.finding}</p>
                      </div>
                      {ev.linkTo && (
                        <Link
                          to={ev.linkTo as any}
                          onClick={onClose}
                          className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline mt-0.5"
                        >
                          Inspect <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. Governance & RACI Authority Conflicts */}
            {(trace.ownershipGapsIdentified.length > 0 || trace.decisionAuthorityConflicts.length > 0) && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-950/15 p-3.5 text-xs">
                <div className="flex items-center gap-2 font-bold text-amber-300 mb-2">
                  <ShieldAlert className="h-4 w-4 text-amber-400" />
                  <span>Governance &amp; Decision Authority Flags ({trace.ownershipGapsIdentified.length + trace.decisionAuthorityConflicts.length})</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-muted-foreground">
                  {trace.ownershipGapsIdentified.map((gap, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="truncate">{gap}</span>
                    </div>
                  ))}
                  {trace.decisionAuthorityConflicts.map((conf, i) => (
                    <div key={i} className="flex items-center gap-2 text-rose-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" />
                      <span className="truncate">{conf}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. Recommendation & Institutional Logic */}
            <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-2">
              <span className="label-eyebrow text-primary">Deterministic Recommendation Triggered</span>
              <p className="text-sm font-semibold text-foreground">{trace.recommendationTriggered}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground font-medium">Why: </strong>
                {trace.recommendationWhy}
              </p>
            </div>

            {/* 9. Related Owner & Concrete Action */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-lg border border-border bg-secondary/30">
              <div>
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">
                  Designated Accountability Owner:
                </span>
                <span className="font-semibold text-foreground mt-0.5 block">
                  {trace.relatedOwner || "Chief Operating Officer"}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono text-muted-foreground block">
                  Immediate Required Action:
                </span>
                <span className="font-medium text-foreground mt-0.5 block">
                  {trace.relatedAction || "Prioritize in weekly attention review."}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border text-[11px] text-muted-foreground font-mono">
              <span>Evaluated: {new Date(trace.evaluatedAt).toLocaleTimeString()} &bull; {trace.methodologyLabel}</span>
              <button
                onClick={onClose}
                className="px-4 py-1.5 rounded bg-secondary hover:bg-secondary/80 text-foreground font-medium transition-colors"
              >
                Close Trace
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Why 75 Modal */}
      <Why75Modal
        isOpen={isWhy75Open}
        onClose={() => setIsWhy75Open(false)}
        dbState={dbState}
      />
    </>
  );
}
