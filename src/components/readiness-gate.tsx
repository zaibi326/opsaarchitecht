import { type ReactNode, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getDbState } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { READINESS_THRESHOLD } from "@/lib/ops-data";
import { Why75Modal } from "@/components/why-75-modal";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  AlertTriangle,
  UserCheck,
  CheckCircle2,
  Lock,
  XCircle,
  HelpCircle,
} from "lucide-react";

export type ReadinessVerdict =
  | "READY FOR CONTROLLED AUTOMATION"
  | "READY FOR AI ASSISTANCE"
  | "HUMAN-IN-THE-LOOP REQUIRED"
  | "REMEDIATION REQUIRED"
  | "NOT READY FOR AUTOMATION";

export interface VerdictExplanation {
  verdict: ReadinessVerdict;
  headline: string;
  rationale: string;
  colorClass: string;
  badgeBg: string;
  statusDot: string;
  gatingFactors: Array<{
    factor: string;
    status: "PASS" | "WARN" | "FAIL";
    detail: string;
  }>;
}

export function determineReadinessVerdict(
  readinessScore: number,
  ownershipScore: number,
  blockersCount: number,
  criticalRisksCount: number
): VerdictExplanation {
  if (readinessScore >= 75 && blockersCount === 0 && criticalRisksCount === 0) {
    return {
      verdict: "READY FOR CONTROLLED AUTOMATION",
      headline: "Foundations Verified for Governed Automated Execution",
      rationale:
        "The operating model demonstrates verified process clarity, single-named RACI ownership, and high signal reliability. Automated workflows can be safely configured within strict boundary conditions.",
      colorClass: "text-signal-good",
      badgeBg: "bg-signal-good/15 text-signal-good border-signal-good/30",
      statusDot: "bg-signal-good",
      gatingFactors: [
        { factor: "Process Clarity", status: "PASS", detail: "Workflows documented and mapped across all departments." },
        { factor: "Signal Reliability", status: "PASS", detail: "Empirical leading signals with validated sources." },
        { factor: "Decision Clarity", status: "PASS", detail: "Clear decision criteria and guardrails established." },
        { factor: "Ownership Clarity", status: "PASS", detail: "Single named role accountable for every step." },
        { factor: "Authority Clarity", status: "PASS", detail: "Delegated authority limits codified in policy." },
        { factor: "Exception Handling", status: "PASS", detail: "Documented boundary protocols and fallback routes." },
        { factor: "Outcome Measurability", status: "PASS", detail: "Direct financial and operational metrics tracked." },
        { factor: "Resilience", status: "PASS", detail: "Backup roles assigned; no unmitigated hero rescue." },
        { factor: "Risk Level", status: "PASS", detail: "Zero critical operational risk flags active." },
      ],
    };
  }

  if (readinessScore >= 65 && criticalRisksCount <= 1) {
    return {
      verdict: "READY FOR AI ASSISTANCE",
      headline: "Approved for AI Recommendation & Advisory (Human Authorization Mandatory)",
      rationale:
        "Core workflows are understood, but exceptions and high-value decisions still require explicit human approval. The system may assist with data synthesis and recommendations, but cannot trigger autonomous execution.",
      colorClass: "text-accent",
      badgeBg: "bg-accent/15 text-accent border-accent/30",
      statusDot: "bg-accent",
      gatingFactors: [
        { factor: "Process Clarity", status: "PASS", detail: "Core path mapped; minor variance on secondary handoffs." },
        { factor: "Signal Reliability", status: "PASS", detail: "Key signals active; minor latency on manual inputs." },
        { factor: "Decision Clarity", status: "WARN", detail: "Pricing and discount boundaries need strict thresholds." },
        { factor: "Ownership Clarity", status: "PASS", detail: "RACI roles named for primary processes." },
        { factor: "Authority Clarity", status: "WARN", detail: "Escalation paths need formalization." },
        { factor: "Exception Handling", status: "PASS", detail: "Supervised human override active." },
        { factor: "Outcome Measurability", status: "PASS", detail: "Baseline KPIs established." },
        { factor: "Resilience", status: "WARN", detail: "Some single-person dependencies remain." },
        { factor: "Risk Level", status: "PASS", detail: "Exposure is contained within acceptable parameters." },
      ],
    };
  }

  if (readinessScore >= 55 || (readinessScore >= 65 && criticalRisksCount > 1)) {
    return {
      verdict: "HUMAN-IN-THE-LOOP REQUIRED",
      headline: "Autonomous Action Blocked — Mandatory Human Sign-Off at Every Stage",
      rationale:
        "High operational risk or unmitigated approval dependencies prevent autonomous automation. The system must pause for verified human actor sign-off before any state change is executed.",
      colorClass: "text-signal-warn",
      badgeBg: "bg-signal-warn/15 text-signal-warn border-signal-warn/30",
      statusDot: "bg-signal-warn",
      gatingFactors: [
        { factor: "Process Clarity", status: "WARN", detail: "Documented vs actual process variance detected." },
        { factor: "Signal Reliability", status: "WARN", detail: "Detection latency exceeds acceptable SLA." },
        { factor: "Decision Clarity", status: "FAIL", detail: "Conflicting or duplicate approval chains active." },
        { factor: "Ownership Clarity", status: "WARN", detail: "Multiple accountable roles on critical steps." },
        { factor: "Authority Clarity", status: "FAIL", detail: "Signal detected by frontline but authority held elsewhere." },
        { factor: "Exception Handling", status: "WARN", detail: "Informal WhatsApp or spreadsheet workarounds active." },
        { factor: "Outcome Measurability", status: "PASS", detail: "Lagging outcomes captured, leading indicators incomplete." },
        { factor: "Resilience", status: "FAIL", detail: "Capability rescued by individuals working overtime." },
        { factor: "Risk Level", status: "FAIL", detail: "Active critical operational risk exceeds safety threshold." },
      ],
    };
  }

  if (readinessScore >= 40) {
    return {
      verdict: "REMEDIATION REQUIRED",
      headline: "Operating Model Gaps Must Be Remediated Before AI Budget is Allocated",
      rationale:
        "Automation cannot compensate for broken operational processes. Single-named RACI ownership must be established, redundant approvals eliminated, and shadow channels decommissioned first.",
      colorClass: "text-signal-warn",
      badgeBg: "bg-signal-warn/15 text-signal-warn border-signal-warn/30",
      statusDot: "bg-signal-warn",
      gatingFactors: [
        { factor: "Process Clarity", status: "FAIL", detail: "Major steps undocumented or routinely bypassed." },
        { factor: "Signal Reliability", status: "FAIL", detail: "Operational signals lack single source of truth." },
        { factor: "Decision Clarity", status: "FAIL", detail: "Ambiguous decision criteria creating friction." },
        { factor: "Ownership Clarity", status: "FAIL", detail: "Unowned process steps detected in core workflows." },
        { factor: "Authority Clarity", status: "FAIL", detail: "Undefined escalation triggers causing deal latency." },
        { factor: "Exception Handling", status: "FAIL", detail: "Shadow processes handling substantial volume." },
        { factor: "Outcome Measurability", status: "WARN", detail: "Financial cost of inaction not tracked." },
        { factor: "Resilience", status: "FAIL", detail: "Severe key-person fragility without backup roles." },
        { factor: "Risk Level", status: "FAIL", detail: "High probability of operational disruption if automated." },
      ],
    };
  }

  return {
    verdict: "NOT READY FOR AUTOMATION",
    headline: "Critical Operational Fragility — Automated Systems Prohibited",
    rationale:
      "Deploying AI onto this operating model will amplify existing errors and increase operational failure rates. Complete operational stabilization is required.",
    colorClass: "text-signal-bad",
    badgeBg: "bg-signal-bad/15 text-signal-bad border-signal-bad/30",
    statusDot: "bg-signal-bad",
    gatingFactors: [
      { factor: "Process Clarity", status: "FAIL", detail: "Chaos baseline: actual execution diverges completely from documentation." },
      { factor: "Signal Reliability", status: "FAIL", detail: "No automated or reliable telemetry active." },
      { factor: "Decision Clarity", status: "FAIL", detail: "Subjective and unpredictable decision-making." },
      { factor: "Ownership Clarity", status: "FAIL", detail: "Widespread accountability gaps." },
      { factor: "Authority Clarity", status: "FAIL", detail: "Authority disconnected from execution." },
      { factor: "Exception Handling", status: "FAIL", detail: "Zero governance over exception handling." },
      { factor: "Outcome Measurability", status: "FAIL", detail: "No baseline performance metrics established." },
      { factor: "Resilience", status: "FAIL", detail: "Total operational reliance on key individual rescue." },
      { factor: "Risk Level", status: "FAIL", detail: "Extreme operational risk." },
    ],
  };
}

export function ReadinessGate({
  compact = false,
  minScore,
  message,
  children,
}: {
  compact?: boolean;
  minScore?: number;
  message?: string;
  children?: ReactNode;
}) {
  const [isWhy75Open, setIsWhy75Open] = useState(false);
  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  if (isLoading || !dbState) {
    return <div className="panel h-48 animate-pulse bg-muted/20" />;
  }

  const computed = computeMetrics(dbState);
  const { isAiReady, readinessScore, blockers, ownershipScore } = computed;
  const criticalRisksCount = computed.operationalRisks.filter((r) => r.level === "High").length;

  const explanation = determineReadinessVerdict(
    readinessScore,
    ownershipScore,
    blockers.length,
    criticalRisksCount
  );

  // Gate mode: render children only when the score clears the threshold.
  if (children) {
    const threshold = minScore ?? READINESS_THRESHOLD;
    if (readinessScore >= threshold && (explanation.verdict === "READY FOR CONTROLLED AUTOMATION" || explanation.verdict === "READY FOR AI ASSISTANCE")) {
      return <>{children}</>;
    }
    return (
      <>
        <div className="panel p-8 bg-card border border-signal-warn/30 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="size-5 text-signal-warn" />
              <span className="label-eyebrow text-signal-warn">Readiness Gate Enforced</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsWhy75Open(true)}
                className="px-2.5 py-1 rounded text-xs font-mono font-bold uppercase bg-accent/15 text-accent border border-accent/30 hover:bg-accent/25 transition-colors cursor-pointer flex items-center gap-1"
              >
                <HelpCircle className="size-3.5" /> Why 75?
              </button>
              <span className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase border ${explanation.badgeBg}`}>
                {explanation.verdict}
              </span>
            </div>
          </div>

          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {explanation.headline}
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
            {message ?? explanation.rationale}
          </p>

          {blockers.length > 0 && (
            <div className="pt-2">
              <span className="label-eyebrow text-signal-warn mb-2 block">Active Gating Blockers ({blockers.length})</span>
              <ul className="grid gap-2 md:grid-cols-2">
                {blockers.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-xs text-muted-foreground">
                    <span className="mt-1.5 inline-block size-1.5 shrink-0 bg-signal-warn rounded-full" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-border flex flex-wrap gap-3">
            <Link
              to="/recommendations"
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
            >
              <span>Resolve Remediation Items</span>
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to="/readiness"
              className="border border-border text-foreground text-xs font-medium px-4 py-2 rounded hover:bg-secondary transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span>Open What-If Simulator</span>
              <TrendingUp className="size-3.5" />
            </Link>
          </div>
        </div>
        <Why75Modal
          isOpen={isWhy75Open}
          onClose={() => setIsWhy75Open(false)}
          dbState={dbState}
        />
      </>
    );
  }

  return (
    <>
      <div className={`panel relative overflow-hidden ${compact ? "p-6" : "p-8 md:p-10"} bg-card border border-border`}>
        <div className="flex flex-wrap items-start justify-between gap-6 relative z-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="label-eyebrow">Enterprise Automation Gate</span>
              <button
                type="button"
                onClick={() => setIsWhy75Open(true)}
                className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent/15 text-accent border border-accent/30 hover:bg-accent/25 transition-colors cursor-pointer flex items-center gap-1"
              >
                <HelpCircle className="size-3" /> Why 75?
              </button>
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${explanation.badgeBg}`}>
                {explanation.verdict}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <span className={`inline-block size-3 rounded-full animate-pulse ${explanation.statusDot}`} />
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                {explanation.headline}
              </h2>
            </div>

            <p className="mt-3 text-xs md:text-sm leading-relaxed text-muted-foreground">
              {explanation.rationale}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-secondary/30 border border-border p-4 rounded text-right shrink-0">
            <div>
              <span className="label-eyebrow text-[10px]">Readiness Index</span>
              <div className={`font-mono text-4xl font-bold tracking-tight ${explanation.colorClass}`}>
                {readinessScore}
              </div>
              <div className="font-mono text-[9px] text-muted-foreground mt-0.5">
                Target Threshold: {READINESS_THRESHOLD}/100
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 h-1.5 w-full bg-secondary rounded-full overflow-hidden relative z-10">
          <div
            className={`h-full transition-all duration-500 ${explanation.statusDot}`}
            style={{ width: `${Math.min(100, (readinessScore / READINESS_THRESHOLD) * 100)}%` }}
          />
        </div>

        {/* 9-Factor Diagnostic Gating Breakdown */}
        <div className="mt-6 border-t border-border pt-5 relative z-10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="label-eyebrow text-muted-foreground">9-Factor Gate Evaluation Matrix</span>
            <button
              type="button"
              onClick={() => setIsWhy75Open(true)}
              className="text-[11px] font-mono text-primary hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Methodology: Why 75? &rarr;</span>
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {explanation.gatingFactors.map((gf, idx) => (
              <div
                key={idx}
                className="p-3 rounded bg-background/50 border border-border text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">{gf.factor}</span>
                  <span
                    className={`font-mono text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                      gf.status === "PASS"
                        ? "bg-signal-good/15 text-signal-good"
                        : gf.status === "WARN"
                        ? "bg-signal-warn/15 text-signal-warn"
                        : "bg-signal-bad/15 text-signal-bad"
                    }`}
                  >
                    {gf.status}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">{gf.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-border/70 flex flex-wrap gap-3">
            <Link
              to="/readiness"
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
            >
              <span>Open What-If Simulator</span>
              <TrendingUp className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setIsWhy75Open(true)}
              className="border border-border text-xs font-medium px-4 py-2 rounded hover:bg-secondary transition-colors text-foreground flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="size-3.5 text-accent" />
              <span>OpsArchitect 75 Gate Methodology</span>
            </button>
            <Link
              to="/governance"
              className="border border-border text-xs font-medium px-4 py-2 rounded hover:bg-secondary transition-colors text-foreground flex items-center gap-1.5 cursor-pointer"
            >
              <span>Review Decision Governance Gate</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <Why75Modal
        isOpen={isWhy75Open}
        onClose={() => setIsWhy75Open(false)}
        dbState={dbState}
      />
    </>
  );
}
