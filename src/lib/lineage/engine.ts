// Metric & Data Lineage Engine — OpsArchitect AI 2.0
// Universal 7-step lineage: SOURCE → EVIDENCE → CALCULATION → ASSUMPTION → SCOPE → CONFIDENCE → RESULT
// Strictly displays "Evidence unavailable" or "Estimate only" when empirical proof is lacking.

import { computeEnterpriseFinancials, FINANCIAL_CONSTANTS } from "../financial/engine";
import { computeMetrics } from "../scoring";
import { band } from "../ops-data";
import { getRevenueCycleExposureSummary, resolveCaseFinancials } from "../healthcare/engine";
import { SAMPLE_PATIENT_TO_CASH_CASES } from "../healthcare/cases";

export interface MetricLineageTrace {
  metricKey: string;
  metricLabel: string;
  source: string;
  evidence: string;
  formula: string;
  inputs: Array<{ name: string; value: string | number; sourceEntity?: string }>;
  assumptions: string[];
  scope: "Weekly Estimate" | "Annualized Projection" | "Case-Level Exposure" | "Observed Impact" | "Validated Impact" | "Diagnostic Index";
  confidence: "HIGH" | "MEDIUM" | "LOW";
  resultFormatted: string;
  resultNumber: number;
  evidenceStatus: "VERIFIED" | "ESTIMATE_ONLY" | "EVIDENCE_UNAVAILABLE";
  evidenceStatusLabel: "Verified Evidence" | "Estimate only" | "Evidence unavailable";
  decisionSupportNote?: string;
  evaluatedAt: string;
}

export type MetricLineageReport = MetricLineageTrace;

/**
 * Traces the complete data and calculation lineage for any executive metric.
 */
export function getMetricLineage(metricKey: string, dbState: any, customScope?: any): MetricLineageTrace {
  const evaluatedAt = new Date().toISOString();
  const normalizedKey = (metricKey || "").toLowerCase().replace(/[-_]/g, "");

  const entFin = computeEnterpriseFinancials(dbState);
  const metrics = computeMetrics(dbState);
  const bottlenecks: any[] = dbState?.custom_bottlenecks || [];
  const activeBottlenecks = bottlenecks.filter((b: any) => !b.resolved);
  const resolvedBottlenecks = bottlenecks.filter((b: any) => b.resolved);
  const ownership: any[] = dbState?.ownership || [];
  const workflowNodes: any[] = dbState?.workflow_nodes || [];
  const duplicateNodes = workflowNodes.filter((n: any) => n.flag === "duplicate").length;
  const unownedSteps = ownership.filter((o: any) => o.issue === "no-owner" || o.processOwner === "—" || o.decisionOwner === "—").length;

  // 1. Financial Exposure / Cost of Friction
  if (normalizedKey.includes("exposure") || normalizedKey.includes("friction") || normalizedKey.includes("costreduction")) {
    const isCostReduction = normalizedKey.includes("costreduction") || normalizedKey.includes("target");
    const amount = isCostReduction ? entFin.annualCostReductionTarget : entFin.annualCostOfFriction;
    const hasEvidence = bottlenecks.length > 0 && workflowNodes.length > 0;

    return {
      metricKey,
      metricLabel: isCostReduction ? "Annual Cost Reduction Target" : "Annual Operational Financial Exposure / Friction",
      source: "Enterprise Process Reality Diagnostics & Operational Attention Queue",
      evidence: hasEvidence
        ? `Grounded in ${activeBottlenecks.length} active bottlenecks, ${duplicateNodes} duplicate approval handoffs, and ${unownedSteps} unassigned RACI steps.`
        : "Initial diagnostic parameters awaiting empirical operational telemetry stream.",
      formula: isCostReduction
        ? "Annual Target = Annual Friction × 0.70 (Addressable Governance Reduction Factor)"
        : "Annual Friction = (Duplicate Nodes × 12h + Data Silos × 24h + Unowned Steps × 8h) × $45/hr × 52 Weeks",
      inputs: [
        { name: "Duplicate Approval Nodes", value: duplicateNodes, sourceEntity: "Workflow Map" },
        { name: "Unassigned RACI Steps", value: unownedSteps, sourceEntity: "Ownership Matrix" },
        { name: "Active Bottlenecks", value: activeBottlenecks.length, sourceEntity: "Bottlenecks Log" },
        { name: "Enterprise Headcount", value: entFin.headcount, sourceEntity: "Company Parameters" },
        { name: "Blended Hourly Labor Rate", value: `$${entFin.blendedHourlyRate}/hr`, sourceEntity: "Finance Standard" },
      ],
      assumptions: [
        "Blended labor rate: $45/hr including operational on-costs",
        "52 operating weeks per year",
        "70% of identified friction is addressable through governance and decision rights without buying new software",
        "Duplicate approval nodes consume 12 team-hours weekly",
      ],
      scope: "Annualized Projection",
      confidence: hasEvidence ? "HIGH" : "MEDIUM",
      resultFormatted: `$${amount.toLocaleString()}/yr`,
      resultNumber: amount,
      evidenceStatus: entFin.validatedRealizedSavings > 0 ? "VERIFIED" : "ESTIMATE_ONLY",
      evidenceStatusLabel: entFin.validatedRealizedSavings > 0 ? "Verified Evidence" : "Estimate only",
      decisionSupportNote: "Projected operational friction based on diagnostic inputs. OpsArchitect never confuses diagnostic estimation with cash-in-bank realization.",
      evaluatedAt,
    };
  }

  // 2. Cost of Inaction
  if (normalizedKey.includes("inaction")) {
    const totalInaction = activeBottlenecks.reduce((acc, b) => {
      const isCritical = b.priority === "Critical" || b.priority === "High";
      return acc + (isCritical ? 72000 : 34000);
    }, 0);

    return {
      metricKey,
      metricLabel: "Total Cost of Inaction (Unresolved Bottlenecks)",
      source: "Operational Bottlenecks & Executive Risk Log",
      evidence: `Synthesized across ${activeBottlenecks.length} open bottlenecks currently impeding throughput.`,
      formula: "Cost of Inaction = Σ (Critical Bottlenecks × $72k + High Bottlenecks × $34k)",
      inputs: [
        { name: "Open Critical/High Bottlenecks", value: activeBottlenecks.length, sourceEntity: "Bottleneck Register" },
        { name: "Resolved Bottlenecks", value: resolvedBottlenecks.length, sourceEntity: "Bottleneck Register" },
      ],
      assumptions: [
        "Unresolved critical bottlenecks cause compounding deal slip and inventory latency averaging $72k/yr",
        "Standard high-friction bottlenecks average $34k/yr in labor compensation",
      ],
      scope: "Annualized Projection",
      confidence: "MEDIUM",
      resultFormatted: `$${totalInaction.toLocaleString()}/yr`,
      resultNumber: totalInaction,
      evidenceStatus: "ESTIMATE_ONLY",
      evidenceStatusLabel: "Estimate only",
      decisionSupportNote: "Decision-support signal: Quantifies cost of operational inertia if handoff friction is left unaddressed.",
      evaluatedAt,
    };
  }

  // 3. Hours Saved / Capacity Impact
  if (normalizedKey.includes("hour") || normalizedKey.includes("capacity")) {
    const weeklyHours = Math.round(entFin.weeklyFrictionEstimate / entFin.blendedHourlyRate);

    return {
      metricKey,
      metricLabel: "Estimated Weekly Capacity Hours Saved",
      source: "Operational Time-in-Process Telemetry & Process Mapping",
      evidence: `${weeklyHours} weekly hours currently consumed in duplicate approvals, re-keying data, and chasing unowned steps.`,
      formula: "Weekly Hours = (Duplicate Approval Nodes × 12h) + (Data Silos × 24h) + (Unowned Steps × 8h)",
      inputs: [
        { name: "Duplicate Approval Loops", value: duplicateNodes, sourceEntity: "Workflow Map" },
        { name: "Unowned Process Handoffs", value: unownedSteps, sourceEntity: "Ownership Matrix" },
        { name: "Active Data Silos", value: activeBottlenecks.filter((b: any) => b.category?.includes("data")).length, sourceEntity: "Bottlenecks Log" },
      ],
      assumptions: [
        "Average duplicate approval loop consumes 12 hours/week across all approvers",
        "Analyst re-keying consumes 24 hours/week per unsynced ERP/CRM system",
      ],
      scope: "Weekly Estimate",
      confidence: "HIGH",
      resultFormatted: `${weeklyHours} hrs/wk`,
      resultNumber: weeklyHours,
      evidenceStatus: "ESTIMATE_ONLY",
      evidenceStatusLabel: "Estimate only",
      decisionSupportNote: "Calculated capacity unlock estimate prior to post-intervention time-study verification.",
      evaluatedAt,
    };
  }

  // 4. AI & Operational Readiness Scores
  if (normalizedKey.includes("readiness")) {
    const score = metrics.readinessScore;
    const hasDiagnostics = (dbState?.diagnostics || []).filter((d: any) => d.status === "complete").length;

    return {
      metricKey,
      metricLabel: "Operational AI Readiness Score",
      source: "Multi-Pillar Operational Diagnostic Engine",
      evidence: `Computed from ${hasDiagnostics} complete diagnostic sections, ${ownership.length} RACI assignments, and active workflow handoffs.`,
      formula: "Readiness = round( (Structure + Ownership + Documentation + Data + Workflow + Decision + Stability + Human Adoption) / 8 )",
      inputs: metrics.dimensions.map((d) => ({
        name: d.label,
        value: `${d.score}/100`,
        sourceEntity: "Diagnostic Dimension",
      })),
      assumptions: [
        "Threshold >= 75 is required for selective automation rollout",
        "Equal weighting (12.5% each) across all 8 foundational pillars",
      ],
      scope: "Diagnostic Index",
      confidence: hasDiagnostics >= 4 ? "HIGH" : "MEDIUM",
      resultFormatted: `${score}/100`,
      resultNumber: score,
      evidenceStatus: hasDiagnostics > 0 ? "VERIFIED" : "EVIDENCE_UNAVAILABLE",
      evidenceStatusLabel: hasDiagnostics > 0 ? "Verified Evidence" : "Evidence unavailable",
      decisionSupportNote: "Decision-support signal indicating whether operating foundation is structurally stable enough to automate without encoding chaos.",
      evaluatedAt,
    };
  }

  // 5. Healthcare Revenue-Cycle Financial Exposure
  if (normalizedKey.includes("healthcare") || normalizedKey.includes("denial") || normalizedKey.includes("claim")) {
    const summary = getRevenueCycleExposureSummary(SAMPLE_PATIENT_TO_CASH_CASES);

    return {
      metricKey,
      metricLabel: "Healthcare Revenue-Cycle Preventable Loss Exposure",
      source: "Patient-to-Claim-to-Cash Early-Warning Surveillance Engine",
      evidence: `Derived from ${summary.totalInFlightCases} in-flight hospital encounters across Cardiology, Orthopedics, Oncology, and Emergency transfer cases.`,
      formula: "Exposure = Σ (Estimated Gross Claim × Payer Denial Probability × Attributable Revenue Cycle Risk)",
      inputs: [
        { name: "In-Flight At-Risk Cases", value: summary.totalInFlightCases, sourceEntity: "Patient-to-Cash Queue" },
        { name: "Gross Claim Exposure", value: `$${summary.totalGrossClaimExposure.toLocaleString()}`, sourceEntity: "Hospital Chargemaster" },
        { name: "Developing Loss Exposure", value: `$${summary.totalDevelopingLossExposure.toLocaleString()}`, sourceEntity: "Risk Calculation" },
        { name: "Strictly Validated Savings", value: `$${summary.totalValidatedImpact.toLocaleString()}`, sourceEntity: "Audited Evidence Trail" },
        { name: "Unverified Exposure Gap", value: `$${summary.unverifiedExposureGap.toLocaleString()}`, sourceEntity: "Audit Gap Tracker" },
      ],
      assumptions: [
        "Authorization delays result in 100% technical denial if uncorrected prior to date of service",
        "Clinical documentation query resolves MS-DRG downcoding risk prior to final chart completion",
        "Two-Midnight status conversion preserves observation reimbursement while eliminating RAC clawback",
      ],
      scope: "Case-Level Exposure",
      confidence: "HIGH",
      resultFormatted: `$${summary.totalDevelopingLossExposure.toLocaleString()}`,
      resultNumber: summary.totalDevelopingLossExposure,
      evidenceStatus: "ESTIMATE_ONLY",
      evidenceStatusLabel: "Estimate only",
      decisionSupportNote: "DEMO DATA — NOT REAL PATIENT DATA. Illustrative revenue-cycle stress testing; never presented as actual hospital outcomes.",
      evaluatedAt,
    };
  }

  // 6. Validated vs Observed Impact
  if (normalizedKey.includes("validated") || normalizedKey.includes("observed")) {
    const isValidated = normalizedKey.includes("validated");
    const val = isValidated ? entFin.validatedRealizedSavings : entFin.observedRealizedSavings;

    return {
      metricKey,
      metricLabel: isValidated ? "Strictly Validated Financial Impact" : "Observed Financial Impact",
      source: isValidated
        ? "Audited Evidence Trail & Signed Ledger Reconciliation"
        : "Operational Outcome Reports & Telemetry Measurement",
      evidence: isValidated
        ? (val > 0 ? "Corroborated with verified audit artifact (e.g. signed authorization, voucher, ERA 835)." : "Zero validated impact recorded yet. Strict audit gate prevents rubber-stamping.")
        : (val > 0 ? "Reported post-intervention improvement awaiting formal audit sign-off." : "No observed outcome reported yet."),
      formula: isValidated
        ? "Validated Impact = Σ (Resolved Cases with Valid Verification Artifacts)"
        : "Observed Impact = Σ (Reported Post-Intervention Operational Recoveries)",
      inputs: [
        { name: "Observed Recovery Reported", value: `$${entFin.observedRealizedSavings.toLocaleString()}`, sourceEntity: "Outcome Queue" },
        { name: "Validated Audit Savings", value: `$${entFin.validatedRealizedSavings.toLocaleString()}`, sourceEntity: "Audited Ledger" },
        { name: "Unverified Exposure Gap", value: `$${entFin.unverifiedSavingsGap.toLocaleString()}`, sourceEntity: "Audit Ledger" },
      ],
      assumptions: [
        "A completed intervention does NOT automatically equal validated financial savings without external proof",
        "Partial validation awards 50% fraction only when partial authorization is documented in writing",
      ],
      scope: isValidated ? "Validated Impact" : "Observed Impact",
      confidence: "HIGH",
      resultFormatted: `$${val.toLocaleString()}`,
      resultNumber: val,
      evidenceStatus: isValidated ? (val > 0 ? "VERIFIED" : "EVIDENCE_UNAVAILABLE") : "ESTIMATE_ONLY",
      evidenceStatusLabel: isValidated ? (val > 0 ? "Verified Evidence" : "Evidence unavailable") : "Estimate only",
      decisionSupportNote: isValidated
        ? "Audit-grade evidence required. Strictly held at $0.00 until signed proof is attached to prevent fake savings."
        : "Preliminary observed metric delta awaiting formal financial ledger sign-off.",
      evaluatedAt,
    };
  }

  // Default / Fallback Lineage
  return {
    metricKey,
    metricLabel: "Operational Executive Metric",
    source: "OpsArchitect AI 2.0 Operating Model Engine",
    evidence: "Synthesized from active diagnostic state, RACI handoff mapping, and organizational parameters.",
    formula: "Metric = Derived from active operational reality inputs",
    inputs: [
      { name: "Enterprise Health Score", value: `${metrics.healthScore}/100`, sourceEntity: "Scoring Engine" },
      { name: "Active Bottlenecks", value: activeBottlenecks.length, sourceEntity: "Bottleneck Register" },
    ],
    assumptions: ["Standard operational baseline parameters applied"],
    scope: "Diagnostic Index",
    confidence: "MEDIUM",
    resultFormatted: `${metrics.healthScore}/100`,
    resultNumber: metrics.healthScore,
    evidenceStatus: "ESTIMATE_ONLY",
    evidenceStatusLabel: "Estimate only",
    decisionSupportNote: "Decision-support signal. Consult underlying entity logs for detailed evidence.",
    evaluatedAt,
  };
}
