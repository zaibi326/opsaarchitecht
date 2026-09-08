import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState } from "@/lib/api";
import {
  DEFAULT_AUTOMATION_CANDIDATES,
  evaluateAutomationGate,
  getDoNotAutomateYetReport,
} from "@/lib/governance/automation-gate";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Cpu,
  HelpCircle,
  FileText,
  DollarSign,
  ArrowRight,
  Scale,
  Sparkles,
  Ban,
} from "lucide-react";

const TITLE = "Governance & Risk-Based Automation Gate — OpsArchitect AI";
const DESC =
  "Risk-Based Automation Gate & Crown-Jewel 'DO NOT AUTOMATE YET' Report. 10-dimension risk evaluation protecting organizations from automating broken processes.";

export const Route = createFileRoute("/governance")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: GovernancePage,
});

function GovernancePage() {
  const [selectedProcessId, setSelectedProcessId] = useState<string>("auto-prior-auth");

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const gateData = evaluateAutomationGate(undefined, dbState);
  const doNotAutomateReport = getDoNotAutomateYetReport(gateData.candidates);

  const selectedProcess =
    gateData.candidates.find((p) => p.id === selectedProcessId) ||
    gateData.candidates[0];

  return (
    <AppShell>
      <PageHeader
        module="Governance & Risk-Based Automation"
        title="Risk-Based Automation Gate & Governance Center"
        intro="Philosophy: DON'T AUTOMATE CHAOS. The platform evaluates 10 operational dimensions and is explicitly designed to recommend NOT automating a process until operating model fundamentals are stabilized."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Scale className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Gate Model:</span>
            <span className="font-semibold text-foreground">10-Dimension Risk Framework</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Summary Metric Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Evaluated Candidates</span>
              <Cpu className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{gateData.totalEvaluated} Processes</div>
            <p className="text-[11px] text-muted-foreground">
              Audited across readiness and operational failure risk.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-bad/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>DO NOT AUTOMATE YET</span>
              <Lock className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">{gateData.blockedCount} Blocked (Red Gate)</div>
            <p className="text-[11px] text-muted-foreground">
              Remediation required before automation can be commissioned.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-good/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Green Gate (Safe to Automate)</span>
              <CheckCircle2 className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">{gateData.greenCount} Approved</div>
            <p className="text-[11px] text-muted-foreground">
              High ownership clarity &amp; low failure consequence.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Human Oversight Policy</span>
              <ShieldCheck className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">100% Governed</div>
            <p className="text-[11px] text-muted-foreground">
              Zero black-box or unsupervised autonomous loops.
            </p>
          </div>
        </section>

        {/* Process Selector & Status Strip */}
        <div className="panel p-6 bg-card border border-border space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="label-eyebrow text-accent">Select Candidate Process</span>
              <h3 className="text-lg font-bold text-foreground mt-1">{selectedProcess.processName}</h3>
              <p className="text-xs text-muted-foreground">
                Department: <strong className="text-foreground">{selectedProcess.department}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              {DEFAULT_AUTOMATION_CANDIDATES.map((proc) => {
                const isSelected = proc.id === selectedProcessId;
                return (
                  <button
                    key={proc.id}
                    onClick={() => setSelectedProcessId(proc.id)}
                    className={`px-3.5 py-2 rounded border text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? "bg-accent text-accent-foreground border-accent shadow-sm"
                        : "bg-background/60 text-muted-foreground border-border hover:text-foreground hover:bg-secondary/60"
                    }`}
                  >
                    <span>{proc.processName.split(" ")[0]}</span>
                    <span
                      className={`size-2 rounded-full ${
                        proc.gateStatus === "RED" ? "bg-signal-bad" : "bg-signal-good"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Differentiator Banner: DO NOT AUTOMATE YET */}
          {selectedProcess.isBlockedFromAutomation ? (
            <div className="rounded-xl border border-signal-bad/40 bg-signal-bad/10 p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-signal-bad/20 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded bg-signal-bad/20 text-signal-bad font-mono text-sm font-bold flex items-center gap-1.5">
                    <Lock className="size-4" />
                    <span>STATUS: DO NOT AUTOMATE YET</span>
                  </div>
                  <span className="font-mono text-muted-foreground">
                    Readiness: {selectedProcess.automationReadinessScore}/100 · Risk: {selectedProcess.automationRiskScore}/100
                  </span>
                </div>

                <span className="px-2.5 py-1 rounded bg-signal-bad text-white font-mono text-[10px] font-bold uppercase">
                  Gated By OpsArchitect
                </span>
              </div>

              <div className="grid gap-6 md:grid-cols-2 pt-1">
                <div className="space-y-2">
                  <strong className="text-signal-bad text-xs uppercase block font-mono">Why Automation Is Blocked:</strong>
                  <ul className="space-y-1.5 text-foreground list-disc list-inside leading-relaxed">
                    {selectedProcess.blockedReasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <strong className="text-accent text-xs uppercase block font-mono">Required Operational Remediation:</strong>
                  <ul className="space-y-1.5 text-foreground list-disc list-inside leading-relaxed">
                    {selectedProcess.requiredRemediations.map((rem, i) => (
                      <li key={i}>{rem}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 border-t border-signal-bad/20 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Human Oversight Policy: <strong className="text-foreground">{selectedProcess.humanOversightPolicy}</strong></span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-signal-good/40 bg-signal-good/10 p-6 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-signal-good font-bold text-sm">
                <CheckCircle2 className="size-4" />
                <span>GATE STATUS: GREEN (AUTOMATION APPROVED TO PROCEED)</span>
              </div>
              <p className="text-foreground">
                All 10 operational dimensions cleared. Ownership, data quality, and human-in-the-loop exception handling are stable.
              </p>
            </div>
          )}

          {/* 10 Evaluation Dimensions Grid */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-foreground">10-Dimension Risk Evaluation Audit</h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {selectedProcess.dimensions.map((dim, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground text-[11px]">{dim.name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                        dim.status === "PASS"
                          ? "bg-signal-good/20 text-signal-good"
                          : dim.status === "WARN"
                          ? "bg-signal-warn/20 text-signal-warn"
                          : "bg-signal-bad/20 text-signal-bad"
                      }`}
                    >
                      {dim.status} ({dim.score})
                    </span>
                  </div>
                  <p className="text-muted-foreground text-[10px] leading-snug">{dim.findings}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Crown-Jewel "DO NOT AUTOMATE YET" Report */}
          <section className="space-y-4 pt-6 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <div className="label-eyebrow text-signal-bad flex items-center gap-1.5">
                  <Ban className="size-3.5" />
                  <span>Section 11 — Crown-Jewel Operational Report</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  “DO NOT AUTOMATE YET” Governance Findings
                </h3>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded bg-signal-bad/10 text-signal-bad border border-signal-bad/30 font-bold">
                {gateData.blockedCount} PROCESSES BLOCKED
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Automating an unowned or fragmented process accelerates operational failure. Below is the explainable audit of blocked candidate workflows, identifying precise gaps in ownership, decision authority, data consistency, and failure consequence.
            </p>

            <div className="space-y-4">
              {doNotAutomateReport.map((rpt) => (
                <div
                  key={rpt.processId}
                  className={`p-5 rounded-xl border ${
                    rpt.status === "DO NOT AUTOMATE YET"
                      ? "border-signal-bad/40 bg-signal-bad/5"
                      : rpt.status === "CONTROLLED AUTOMATION"
                      ? "border-signal-warn/40 bg-signal-warn/5"
                      : "border-signal-good/40 bg-signal-good/5"
                  } space-y-4 text-xs`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
                    <div>
                      <h4 className="font-bold text-sm text-foreground">{rpt.process}</h4>
                      <p className="text-[11px] text-muted-foreground">{rpt.department}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block font-mono">READINESS</span>
                        <span className="font-mono font-bold text-foreground">{rpt.readinessScore}/100</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block font-mono">RISK SCORE</span>
                        <span className="font-mono font-bold text-signal-bad">{rpt.riskScore}/100</span>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-bold px-2.5 py-1 rounded uppercase tracking-wider ${
                          rpt.status === "DO NOT AUTOMATE YET"
                            ? "bg-signal-bad/20 text-signal-bad border border-signal-bad/30"
                            : rpt.status === "CONTROLLED AUTOMATION"
                            ? "bg-signal-warn/20 text-signal-warn border border-signal-warn/30"
                            : "bg-signal-good/20 text-signal-good border border-signal-good/30"
                        }`}
                      >
                        {rpt.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-signal-bad uppercase font-bold">Why Blocked</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.whyBlocked}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Owner Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.ownerGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Decision-Right Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.decisionRightGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Data Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.dataGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Workflow Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.workflowGap}</p>
                    </div>
                    <div className="p-3 bg-card/60 rounded border border-border space-y-1">
                      <span className="text-[10px] font-mono text-accent uppercase font-bold">Regulatory / Risk Gap</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.regulatoryRiskGap}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/50 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-signal-good uppercase font-bold">Required Remediation:</span>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        {rpt.requiredRemediation.map((rem, i) => (
                          <li key={i}>{rem}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold">Reassessment Condition:</span>
                      <p className="text-muted-foreground leading-relaxed">{rpt.reassessmentCondition}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
