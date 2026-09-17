import React, { useState } from "react";
import {
  DecisionLedgerEntry,
  reconstructDecision,
  DecisionValidationStatus,
} from "@/lib/decision-intelligence/ledger";
import {
  ShieldCheck,
  Clock,
  UserCheck,
  FileText,
  AlertTriangle,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  ChevronRight,
  BookOpen,
  ArrowRight,
  Cpu,
  Layers,
  Building2,
  Scale,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface DecisionLedgerViewProps {
  entries: DecisionLedgerEntry[];
  activeDomain?: string;
  onSelectEntry?: (entry: DecisionLedgerEntry) => void;
}

export function DecisionLedgerView({
  entries,
  activeDomain = "ALL",
}: DecisionLedgerViewProps) {
  const [selectedEntry, setSelectedEntry] = useState<DecisionLedgerEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<DecisionValidationStatus | "ALL">("ALL");
  const [domainFilter, setDomainFilter] = useState<string>(activeDomain);

  const filteredEntries = entries.filter((e) => {
    if (domainFilter !== "ALL" && e.domain !== domainFilter) return false;
    if (statusFilter !== "ALL" && e.validationStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = e.decisionId.toLowerCase().includes(q);
      const matchDec = e.decision.toLowerCase().includes(q);
      const matchContext = e.processContext.toLowerCase().includes(q);
      const matchOwner = e.decisionOwner.toLowerCase().includes(q);
      const matchAuth = e.decisionAuthority.toLowerCase().includes(q);
      if (!matchId && !matchDec && !matchContext && !matchOwner && !matchAuth) return false;
    }
    return true;
  });

  const reconstruction = selectedEntry ? reconstructDecision(selectedEntry) : null;

  return (
    <div className="space-y-6 text-foreground">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="label-eyebrow flex items-center gap-1.5 text-primary">
            <BookOpen className="size-3.5" />
            <span>Operational Decision Ledger</span>
          </div>
          <h3 className="text-base font-bold text-foreground mt-0.5">
            Immutable Decision Provenance &amp; Authority Record
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Preserves what was known at decision time: Authority, Evidence, Conditions, Policy, Action, and Learning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Domain Filter */}
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="border border-border bg-card px-2.5 py-1.5 rounded text-xs text-foreground font-mono outline-none cursor-pointer"
          >
            <option value="ALL">All Contexts</option>
            <option value="Enterprise">Enterprise</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Hospitality">Hospitality</option>
          </select>

          {/* Validation Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="border border-border bg-card px-2.5 py-1.5 rounded text-xs text-foreground font-mono outline-none cursor-pointer"
          >
            <option value="ALL">All Validations</option>
            <option value="VALIDATED">Validated</option>
            <option value="OBSERVED">Observed</option>
            <option value="ESTIMATED">Estimated</option>
            <option value="INSUFFICIENT EVIDENCE">Insufficient Evidence</option>
          </select>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search decisions by ID, process context, owner, or authority..."
          className="w-full bg-card border border-border pl-9 pr-4 py-2 rounded text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
        />
      </div>

      {/* Ledger Table / List */}
      <div className="space-y-3">
        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-border rounded-lg bg-card/40">
            <p className="text-xs text-muted-foreground">No decision ledger entries match the selected filters.</p>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isValidated = entry.validationStatus === "VALIDATED";
            return (
              <div
                key={entry.decisionId}
                onClick={() => setSelectedEntry(entry)}
                className="panel p-4 bg-card border border-border hover:border-primary/60 cursor-pointer transition-all space-y-3 group"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">{entry.decisionId}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-secondary text-muted-foreground">
                      {entry.processContext}
                    </span>
                    {entry.isDemoData && (
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                        DEMO RECORD
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1">
                      <Clock className="size-3" />
                      {new Date(entry.timestamp).toLocaleDateString()}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                        isValidated
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : entry.validationStatus === "OBSERVED"
                          ? "bg-sky-500/10 text-sky-400 border-sky-500/30"
                          : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                      }`}
                    >
                      {entry.validationStatus}
                    </span>
                  </div>
                </div>

                {/* Main Decision Statement */}
                <div>
                  <h4 className="text-sm font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                    {entry.decision}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                    {entry.authorizedAction}
                  </p>
                </div>

                {/* Provenance Micro-strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/40 text-[11px] font-mono text-muted-foreground">
                  <div>
                    <span className="text-[9px] uppercase block text-muted-foreground">Owner:</span>
                    <span className="text-foreground font-medium truncate block">{entry.decisionOwner}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase block text-muted-foreground">Authority:</span>
                    <span className="text-foreground font-medium truncate block">{entry.decisionAuthority}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase block text-muted-foreground">Exposure at Decision:</span>
                    <span className="text-signal-bad font-semibold block">
                      ${entry.financialExposureAtDecisionTime.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-end text-primary font-semibold text-xs">
                    Inspect Provenance &rarr;
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 26-Field Decision Provenance Drilldown Modal */}
      {selectedEntry && reconstruction && (
        <Dialog open={Boolean(selectedEntry)} onOpenChange={(open) => !open && setSelectedEntry(null)}>
          <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto bg-card border-border p-6 shadow-2xl text-foreground">
            <DialogHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-primary">
                      {selectedEntry.decisionId}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">
                      Historical Snapshot Preserved
                    </span>
                    {selectedEntry.isDemoData && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-semibold border border-amber-500/20">
                        DEMO DATA
                      </span>
                    )}
                  </div>
                  <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                    {selectedEntry.decision}
                  </DialogTitle>
                </div>
                <div
                  className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase border ${
                    selectedEntry.validationStatus === "VALIDATED"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  }`}
                >
                  {selectedEntry.validationStatus}
                </div>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-2">
                Decisions are immutable records of operational intent, authority, telemetry, and learning.
                Historical context at decision time is never overwritten by subsequent live changes.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 pt-4 text-xs">
              {/* Provenance Reconstruction Assistant: "The 9 Questions" */}
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
                <h4 className="font-mono font-bold uppercase text-[11px] text-primary flex items-center gap-2">
                  <Cpu className="size-4 text-primary" /> Decision Provenance Reconstruction
                </h4>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <strong className="text-muted-foreground block text-[10px] uppercase">1. Who Made the Decision?</strong>
                    <span className="text-foreground font-medium">
                      {reconstruction.whoMadeIt.decisionOwner} (Process Owner: {reconstruction.whoMadeIt.processOwner})
                    </span>
                  </div>
                  <div>
                    <strong className="text-muted-foreground block text-[10px] uppercase">2. What Authority Did They Have?</strong>
                    <span className="text-foreground font-medium">{reconstruction.whatAuthorityDidTheyHave}</span>
                  </div>
                  <div>
                    <strong className="text-muted-foreground block text-[10px] uppercase">3. What Action Was Authorized?</strong>
                    <span className="text-foreground font-medium">{reconstruction.whatActionWasAuthorized}</span>
                  </div>
                  <div>
                    <strong className="text-muted-foreground block text-[10px] uppercase">4. What Actually Happened?</strong>
                    <span className="text-foreground font-medium">{reconstruction.whatActuallyHappened}</span>
                  </div>
                </div>
              </div>

              {/* 26 Canonical Ledger Dimensions in Structured Cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Evidence & Conditions */}
                <div className="p-4 rounded-lg border border-border bg-background/50 space-y-2">
                  <h5 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="size-3.5 text-accent" /> Telemetry &amp; Evidence at Decision Time
                  </h5>
                  <div className="text-muted-foreground space-y-1">
                    <p><strong>Source: </strong>{selectedEntry.evidenceSource}</p>
                    <ul className="list-disc pl-4 space-y-0.5 mt-1">
                      {selectedEntry.evidenceAvailable.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Conditions Checklist */}
                <div className="p-4 rounded-lg border border-border bg-background/50 space-y-2">
                  <h5 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-signal-good" /> Conditions Required vs Satisfied
                  </h5>
                  <div className="space-y-1 text-muted-foreground">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-foreground block">Required:</span>
                      <ul className="list-disc pl-4 text-xs">
                        {selectedEntry.conditionsRequired.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-1">
                      <span className="text-[10px] uppercase font-bold text-signal-good block">Satisfied:</span>
                      <ul className="list-disc pl-4 text-xs text-signal-good">
                        {selectedEntry.conditionsSatisfied.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Policy & Exposure */}
                <div className="p-4 rounded-lg border border-border bg-background/50 space-y-2">
                  <h5 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="size-3.5 text-primary" /> Governance Policy &amp; Risk at Decision Time
                  </h5>
                  <p className="text-muted-foreground"><strong>Policy: </strong>{selectedEntry.policyGovernanceRule}</p>
                  <p className="text-muted-foreground"><strong>Risk: </strong>{selectedEntry.riskAtDecisionTime}</p>
                  <p className="text-muted-foreground">
                    <strong>Financial Exposure: </strong>
                    <span className="font-mono text-signal-bad font-bold">
                      ${selectedEntry.financialExposureAtDecisionTime.toLocaleString()}
                    </span>
                  </p>
                  <p className="text-muted-foreground"><strong>Intervention Window: </strong>{selectedEntry.interventionWindow}</p>
                </div>

                {/* Outcome & Evidence of Outcome */}
                <div className="p-4 rounded-lg border border-border bg-background/50 space-y-2">
                  <h5 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 text-signal-good" /> Result &amp; Empirical Evidence Artifact
                  </h5>
                  <p className="text-foreground font-medium">{selectedEntry.outcome}</p>
                  <div className="p-2.5 rounded bg-secondary/30 border border-border font-mono text-[11px] text-muted-foreground">
                    <strong className="text-foreground block text-[10px] uppercase">Audit Proof Artifact:</strong>
                    {selectedEntry.evidenceOfOutcome}
                  </div>
                  {selectedEntry.exceptionOverride && (
                    <p className="text-amber-400 font-medium">
                      <strong>Exception Override: </strong>{selectedEntry.overrideReason || "Approved exception."}
                    </p>
                  )}
                </div>
              </div>

              {/* Institutional Learning & Reassessment */}
              <div className="p-4 rounded-lg border border-border bg-secondary/30 space-y-2">
                <h5 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-accent" /> Institutional Learning &amp; Follow-up Reassessment
                </h5>
                <p className="text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Organizational Learning: </strong>
                  {selectedEntry.organizationalLearning}
                </p>
                <p className="text-muted-foreground font-mono text-[11px]">
                  <strong>Follow-up / Reassessment: </strong>
                  {selectedEntry.followUpReassessment}
                </p>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
