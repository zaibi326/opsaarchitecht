import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MetricLineageTrace } from "@/lib/lineage/engine";
import {
  FileText,
  Cpu,
  Layers,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Database,
  HelpCircle,
  Clock,
  DollarSign,
  Scale,
  CheckCircle2,
} from "lucide-react";

interface MetricLineageModalProps {
  isOpen: boolean;
  onClose: () => void;
  lineage?: MetricLineageTrace | null;
  report?: MetricLineageTrace | null;
}

export function MetricLineageModal({ isOpen, onClose, lineage: propLineage, report }: MetricLineageModalProps) {
  const lineage = propLineage || report;
  if (!lineage) return null;

  const isVerified = lineage.evidenceStatus === "VERIFIED";
  const isEstimate = lineage.evidenceStatus === "ESTIMATE_ONLY";
  const isUnavailable = lineage.evidenceStatus === "EVIDENCE_UNAVAILABLE";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto bg-card border-border p-6 shadow-2xl text-foreground">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Metric &amp; Calculation Lineage
                </span>
                <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  Scope: {lineage.scope}
                </span>
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-3">
                {lineage.metricLabel}
                <span className="font-mono text-2xl font-black text-primary">
                  {lineage.resultFormatted}
                </span>
              </DialogTitle>
            </div>

            {/* Evidence Status Badge */}
            <div
              className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider border flex items-center gap-1.5 ${
                isVerified
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : isEstimate
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  : "bg-rose-500/10 text-rose-400 border-rose-500/30"
              }`}
            >
              {isVerified ? (
                <ShieldCheck className="size-3.5 text-emerald-400" />
              ) : isEstimate ? (
                <AlertTriangle className="size-3.5 text-amber-400" />
              ) : (
                <AlertTriangle className="size-3.5 text-rose-400" />
              )}
              <span>{lineage.evidenceStatusLabel}</span>
            </div>
          </div>

          <DialogDescription className="text-xs text-muted-foreground mt-2">
            7-Step Auditable Provenance: Source → Evidence → Calculation → Assumption → Scope → Confidence → Result.
            OpsArchitect AI guarantees calculations are inspectable with zero unexplained magic numbers.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-4 text-xs">
          {/* Decision Support Note */}
          {lineage.decisionSupportNote && (
            <div className="rounded-lg border border-border/80 bg-secondary/30 p-3.5 flex items-start gap-2.5">
              <Sparkles className="size-4 text-accent shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Auditor Note: </strong>
                {lineage.decisionSupportNote}
              </p>
            </div>
          )}

          {/* 1. SOURCE & EVIDENCE */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="p-3.5 rounded-lg border border-border bg-background/50 space-y-1">
              <div className="label-eyebrow text-muted-foreground flex items-center gap-1">
                <Database className="size-3.5 text-primary" />
                <span>1. Source of Truth</span>
              </div>
              <p className="font-semibold text-foreground text-xs">{lineage.source}</p>
            </div>

            <div className="p-3.5 rounded-lg border border-border bg-background/50 space-y-1">
              <div className="label-eyebrow text-muted-foreground flex items-center gap-1">
                <FileText className="size-3.5 text-accent" />
                <span>2. Underlying Evidence</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{lineage.evidence}</p>
            </div>
          </div>

          {/* 2. FORMULA */}
          <div className="rounded-lg border border-border/80 bg-background/90 p-4 font-mono text-xs space-y-1.5">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1.5">
              <Cpu className="size-3.5 text-primary" /> 3. Applied Mathematical Formula
            </div>
            <code className="text-primary font-semibold block overflow-x-auto whitespace-pre-wrap text-[11px] bg-secondary/30 p-2.5 rounded border border-border/40">
              {lineage.formula}
            </code>
          </div>

          {/* 3. INPUTS */}
          <div>
            <h4 className="label-eyebrow text-muted-foreground mb-2 flex items-center gap-1.5">
              <Layers className="size-3.5 text-primary" />
              <span>4. Operational Inputs ({lineage.inputs.length})</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {lineage.inputs.map((inp, idx) => (
                <div key={idx} className="flex justify-between items-center p-2.5 rounded bg-background/50 border border-border">
                  <div>
                    <span className="font-medium text-foreground block">{inp.name}</span>
                    {inp.sourceEntity && (
                      <span className="text-[10px] text-muted-foreground block">{inp.sourceEntity}</span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-foreground text-xs">{inp.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 4. ASSUMPTIONS */}
          {lineage.assumptions.length > 0 && (
            <div>
              <h4 className="label-eyebrow text-muted-foreground mb-2 flex items-center gap-1.5">
                <Scale className="size-3.5 text-accent" />
                <span>5. Documented Assumptions ({lineage.assumptions.length})</span>
              </h4>
              <ul className="space-y-1.5 rounded-lg border border-border bg-background/40 p-3">
                {lineage.assumptions.map((asm, i) => (
                  <li key={i} className="flex items-start gap-2 text-muted-foreground text-xs">
                    <span className="font-mono text-primary font-bold">•</span>
                    <span>{asm}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 5. SCOPE, CONFIDENCE & RESULT */}
          <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-border">
            <div className="p-2.5 rounded bg-secondary/20 border border-border text-center">
              <span className="text-[10px] uppercase font-mono text-muted-foreground block">6. Scope</span>
              <span className="font-bold text-foreground font-mono mt-0.5 block">{lineage.scope}</span>
            </div>
            <div className="p-2.5 rounded bg-secondary/20 border border-border text-center">
              <span className="text-[10px] uppercase font-mono text-muted-foreground block">7. Confidence</span>
              <span className="font-bold text-foreground font-mono mt-0.5 block">{lineage.confidence}</span>
            </div>
            <div className="p-2.5 rounded bg-secondary/20 border border-border text-center">
              <span className="text-[10px] uppercase font-mono text-muted-foreground block">8. Final Result</span>
              <span className="font-bold text-primary font-mono mt-0.5 block">{lineage.resultFormatted}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
