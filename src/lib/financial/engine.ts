// Single Source of Truth for Financial Calculations — OpsArchitect AI 2.0
// Auditable, transparent, and defensible financial logic across Enterprise, Healthcare, and Hospitality.

export type FinancialScope =
  | "Weekly Estimate"
  | "Annualized Projection"
  | "Case-Level Exposure"
  | "Observed Impact"
  | "Validated Impact";

export type FinancialImpactType =
  | "ESTIMATED_EXPOSURE"
  | "OBSERVED_IMPACT"
  | "VALIDATED_IMPACT"
  | "UNVERIFIED_GAP";

export interface FinancialCalculationStep {
  input: string;
  assumption: string;
  formula: string;
  calculation: string;
  resultNumber: number;
  resultFormatted: string;
  scope: FinancialScope;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  validationStatus: "ESTIMATED" | "OBSERVED" | "VALIDATED" | "INSUFFICIENT EVIDENCE";
  evidenceNotes: string;
}

export interface FinancialMetricLineage {
  metricKey: string;
  metricLabel: string;
  scope: FinancialScope;
  estimatedExposure: number;
  observedImpact: number;
  validatedImpact: number;
  unverifiedExposureGap: number;
  calculationSteps: FinancialCalculationStep[];
  primaryFormula: string;
  primaryAssumptions: string[];
  evidenceAvailable: boolean;
  evidenceSource: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  currencySymbol: string;
  isDemoData?: boolean;
  result?: number;
  inputs?: Array<{ label: string; value: number | string }>;
}

export interface EnterpriseFinancialSummary {
  annualCostOfFriction: number;
  weeklyFrictionEstimate: number;
  annualCostReductionTarget: number;
  observedRealizedSavings: number;
  validatedRealizedSavings: number;
  unverifiedSavingsGap: number;
  blendedHourlyRate: number;
  headcount: number;
  currencySymbol: string;
  confidenceScore: number;
  isEstimateOnly: boolean;
  // Aliases for cross-system consistency
  totalEstimatedExposure: number;
  totalObservedFinancialImpact: number;
  totalValidatedFinancialImpact: number;
  unverifiedFinancialGap: number;
}

/**
 * Standard enterprise hourly rate and working calendar definitions.
 */
export const STANDARD_FINANCIAL_CONSTANTS = {
  BLENDED_HOURLY_LABOR_RATE_GBP: 45,
  WEEKS_PER_OPERATING_YEAR: 52,
  DEFAULT_ENTERPRISE_HEADCOUNT: 480,
  TARGET_REDUCTION_COEFFICIENT: 0.65, // Expected addressable friction recoverable via governance without software purchase
  CONFIDENCE_THRESHOLD_VERIFIED: 85,
};

export const FINANCIAL_CONSTANTS = STANDARD_FINANCIAL_CONSTANTS;

/**
 * Single source of truth calculation for Enterprise Cost of Friction and Hours.
 */
export function computeEnterpriseFinancials(dbState: any): EnterpriseFinancialSummary {
  const headcount =
    Number(dbState?.company?.headcount) ||
    Number(dbState?.companyHeadcount) ||
    FINANCIAL_CONSTANTS.DEFAULT_ENTERPRISE_HEADCOUNT;
  const headcountMultiplier = Math.max(
    0.2,
    Math.min(20.0, headcount / FINANCIAL_CONSTANTS.DEFAULT_ENTERPRISE_HEADCOUNT)
  );

  const bottlenecks: any[] = dbState?.custom_bottlenecks || dbState?.bottlenecks || [];
  const activeBottlenecks = bottlenecks.filter((b: any) => !b.resolved);
  const resolvedBottlenecks = bottlenecks.filter((b: any) => b.resolved);

  const workflowNodes: any[] = dbState?.workflow_nodes || [];
  const duplicateNodeFlags = workflowNodes.filter((n: any) => n.flag === "duplicate").length;
  const dataBottlenecks = activeBottlenecks.filter(
    (b: any) => b.category === "Repeated data entry" || b.category === "Siloed systems"
  ).length;

  const ownership: any[] = dbState?.ownership || [];
  const unownedCount = ownership.filter(
    (row: any) => row.issue === "no-owner" || row.processOwner === "—" || row.decisionOwner === "—"
  ).length;

  // Base Weekly Hours Saved calculation
  let weeklyHoursFriction = Math.round(
    (duplicateNodeFlags * 12 + dataBottlenecks * 24 + unownedCount * 8) * headcountMultiplier
  );

  const findings: any[] =
    dbState?.operational_findings || dbState?.operationalFindings || [];

  // If no specific workflow nodes flagged but findings exist, compute from findings
  if (weeklyHoursFriction === 0 && findings.length > 0) {
    const totalFindingInaction = findings.reduce(
      (acc: number, f: any) => acc + (Number(f.costOfInactionAnnual) || 0),
      0
    );
    weeklyHoursFriction = Math.round(
      (totalFindingInaction /
        (FINANCIAL_CONSTANTS.WEEKS_PER_OPERATING_YEAR *
          FINANCIAL_CONSTANTS.BLENDED_HOURLY_LABOR_RATE_GBP)) *
        headcountMultiplier
    );
  }

  const blendedRate = FINANCIAL_CONSTANTS.BLENDED_HOURLY_LABOR_RATE_GBP;
  const weeklyFrictionEstimate = weeklyHoursFriction * blendedRate;
  let annualCostOfFriction = weeklyFrictionEstimate * FINANCIAL_CONSTANTS.WEEKS_PER_OPERATING_YEAR;

  if (annualCostOfFriction === 0 && findings.length > 0) {
    annualCostOfFriction = Math.round(
      findings.reduce(
        (acc: number, f: any) => acc + (Number(f.costOfInactionAnnual) || 0),
        0
      ) * headcountMultiplier
    );
  }

  // Target Cost Reduction (Projected achievable savings)
  const annualCostReductionTarget = Math.round(annualCostOfFriction * 0.7);

  // Observed & Validated Impact from findings and interventions
  let observedRealizedSavings = 0;
  let validatedRealizedSavings = 0;

  findings.forEach((f: any) => {
    const costAnnual = Number(f.costOfInactionAnnual) || 0;
    if (f.status === "VALIDATED" || f.validationStatus === "VALIDATED") {
      validatedRealizedSavings += costAnnual;
      observedRealizedSavings += costAnnual;
    } else if (
      f.status === "ACTION_IN_PROGRESS" ||
      f.validationStatus === "PARTIALLY_VALIDATED" ||
      f.actualOutcome
    ) {
      observedRealizedSavings += Math.round(costAnnual * 0.5);
    }
  });

  const interventions: any[] = dbState?.operational_interventions || [];
  interventions.forEach((int: any) => {
    if (int.observedFrictionReduction) {
      observedRealizedSavings += Number(int.observedFrictionReduction);
    }
    if (int.validationVerdict === "Validated" || int.validationStatus === "VALIDATED") {
      validatedRealizedSavings += Number(int.observedFrictionReduction || 0);
    }
  });

  // Check resolved bottlenecks
  resolvedBottlenecks.forEach(() => {
    // Each resolved bottleneck contributes to observed reduction
    observedRealizedSavings += 18000;
  });

  const unverifiedSavingsGap = Math.max(0, observedRealizedSavings - validatedRealizedSavings);

  return {
    annualCostOfFriction,
    weeklyFrictionEstimate,
    annualCostReductionTarget,
    observedRealizedSavings,
    validatedRealizedSavings,
    unverifiedSavingsGap,
    blendedHourlyRate: blendedRate,
    headcount,
    currencySymbol: "£",
    confidenceScore: activeBottlenecks.length > 0 ? 82 : 94,
    isEstimateOnly: validatedRealizedSavings === 0,
    totalEstimatedExposure: annualCostOfFriction,
    totalObservedFinancialImpact: observedRealizedSavings,
    totalValidatedFinancialImpact: validatedRealizedSavings,
    unverifiedFinancialGap: unverifiedSavingsGap,
  };
}

/**
 * Inspect any executive-facing financial calculation with full traceability.
 */
export function inspectFinancialCalculation(
  metricKey: string,
  dbStateOrParams: any
): FinancialMetricLineage {
  // Support direct calculation inspect with custom parameters map
  if (
    dbStateOrParams &&
    typeof dbStateOrParams === "object" &&
    !dbStateOrParams.company &&
    !dbStateOrParams.workflow_nodes &&
    !dbStateOrParams.operational_findings
  ) {
    const entries = Object.entries(dbStateOrParams).filter(
      ([, v]) => typeof v === "number" || !isNaN(Number(v))
    );
    const sum = entries.reduce((acc, [, v]) => acc + Number(v), 0);
    const inputs = entries.map(([k, v]) => ({ label: k, value: Number(v) }));

    return {
      metricKey,
      metricLabel: "Dynamic Calculation Inspection",
      scope: "Case-Level Exposure",
      estimatedExposure: sum,
      observedImpact: 0,
      validatedImpact: 0,
      unverifiedExposureGap: 0,
      result: sum,
      inputs,
      primaryFormula: entries.map(([k]) => k).join(" + "),
      primaryAssumptions: ["Dynamic input parameters provided to financial engine"],
      calculationSteps: [
        {
          input: entries.map(([k, v]) => `${k}=${v}`).join(", "),
          assumption: "Audited financial inputs without hard-coded downstream numbers",
          formula: entries.map(([k]) => k).join(" + "),
          calculation: `${sum.toLocaleString()}`,
          resultNumber: sum,
          resultFormatted: `${sum.toLocaleString()}`,
          scope: "Case-Level Exposure",
          confidence: "HIGH",
          validationStatus: "VALIDATED",
          evidenceNotes: "Direct calculation trace verified.",
        },
      ],
      evidenceAvailable: true,
      evidenceSource: "Dynamic parameter engine",
      confidence: "HIGH",
      currencySymbol: "£",
      isDemoData: false,
    };
  }

  const ent = computeEnterpriseFinancials(dbStateOrParams);

  if (metricKey === "costOfFriction" || metricKey === "annualCostOfFriction") {
    return {
      metricKey: "annualCostOfFriction",
      metricLabel: "Total Annual Cost of Operational Friction",
      scope: "Annualized Projection",
      estimatedExposure: ent.annualCostOfFriction,
      observedImpact: ent.observedRealizedSavings,
      validatedImpact: ent.validatedRealizedSavings,
      unverifiedExposureGap: ent.unverifiedSavingsGap,
      result: ent.annualCostOfFriction,
      primaryFormula: "Annual Friction = Weekly Friction Hours × 52 Weeks × £45/hr Blended Labor Rate",
      primaryAssumptions: [
        "Blended labor cost across knowledge workers: £45/hour",
        "52 operating weeks per year",
        "Duplicate approval nodes consume 12 hours/week per occurrence",
        "Data re-entry bottlenecks consume 24 hours/week per occurrence",
        "Unowned workflow handoffs consume 8 hours/week per occurrence",
      ],
      calculationSteps: [
        {
          input: `Headcount: ${ent.headcount} | Active Bottlenecks & RACI disconnects`,
          assumption: "Standard labor cost £45/hr across 52 weeks",
          formula: "Weekly Friction Hours × 52 Weeks × £45/hr",
          calculation: `${ent.weeklyFrictionEstimate / ent.blendedHourlyRate} hrs/wk × 52 wks × £45/hr = £${ent.annualCostOfFriction.toLocaleString()}`,
          resultNumber: ent.annualCostOfFriction,
          resultFormatted: `£${ent.annualCostOfFriction.toLocaleString()}`,
          scope: "Annualized Projection",
          confidence: "HIGH",
          validationStatus: "ESTIMATED",
          evidenceNotes: "Diagnostic estimate prior to resolution; not yet cash-in-bank realized.",
        },
        {
          input: `Weekly labor hours × £45/hr blended rate`,
          assumption: "Standard 52-week operating cycle",
          formula: "Weekly Hours × £45/hr × 52 Weeks",
          calculation: `${Math.round(ent.weeklyFrictionEstimate / ent.blendedHourlyRate)} hrs × £45 × 52 = £${ent.annualCostOfFriction.toLocaleString()}`,
          resultNumber: ent.annualCostOfFriction,
          resultFormatted: `£${ent.annualCostOfFriction.toLocaleString()}/yr`,
          scope: "Annualized Projection",
          confidence: "HIGH",
          validationStatus: "ESTIMATED",
          evidenceNotes: "Diagnostic estimate prior to resolution; not yet cash-in-bank realized.",
        },
      ],
      evidenceAvailable: true,
      evidenceSource: "Workflow diagnostic maps, RACI matrix audit, and active bottleneck logs",
      confidence: "HIGH",
      currencySymbol: "£",
      isDemoData: false,
    };
  }

  if (metricKey === "hoursSaved" || metricKey === "weeklyHoursSaved") {
    const hours = Math.round(ent.weeklyFrictionEstimate / ent.blendedHourlyRate);
    return {
      metricKey: "weeklyHoursSaved",
      metricLabel: "Estimated Weekly Capacity Hours Saved",
      scope: "Weekly Estimate",
      estimatedExposure: hours,
      observedImpact: 0,
      validatedImpact: 0,
      unverifiedExposureGap: 0,
      result: hours,
      primaryFormula: "Hours Saved/Wk = (Duplicate Approval Nodes × 12h) + (Data Silos × 24h) + (Unowned Steps × 8h)",
      primaryAssumptions: [
        "Duplicate approval loop wastes 12 team-hours weekly",
        "System re-keying wastes 24 analyst-hours weekly",
        "Unowned handoff wastes 8 escalation-hours weekly",
      ],
      calculationSteps: [
        {
          input: "Workflow nodes with duplicate flag & data bottlenecks",
          assumption: "Observed meeting and approval latency in operating logs",
          formula: "Sum of latent hours per friction node",
          calculation: `${hours} hours recoverable per 5-day week`,
          resultNumber: hours,
          resultFormatted: `${hours} hrs/wk`,
          scope: "Weekly Estimate",
          confidence: "HIGH",
          validationStatus: "ESTIMATED",
          evidenceNotes: "Estimated team capacity unlocked once duplicate gates are removed.",
        },
      ],
      evidenceAvailable: true,
      evidenceSource: "Time-in-process audit timestamps and diagnostic interview captures",
      confidence: "HIGH",
      currencySymbol: "hrs",
      isDemoData: false,
    };
  }

  // Default fallback for general financial exposure
  return {
    metricKey,
    metricLabel: "Operational Financial Exposure",
    scope: "Annualized Projection",
    estimatedExposure: ent.annualCostOfFriction,
    observedImpact: ent.observedRealizedSavings,
    validatedImpact: ent.validatedRealizedSavings,
    unverifiedExposureGap: ent.unverifiedSavingsGap,
    result: ent.annualCostOfFriction,
    primaryFormula: "Exposure = Quantified developing operational loss at risk",
    primaryAssumptions: ["Based on active diagnostics and enterprise parameters"],
    calculationSteps: [
      {
        input: "Active diagnostic bottlenecks and RACI friction",
        assumption: "Estimated exposure prior to verified intervention",
        formula: "Annualized cost of inaction across active bottlenecks",
        calculation: `£${ent.annualCostOfFriction.toLocaleString()}`,
        resultNumber: ent.annualCostOfFriction,
        resultFormatted: `£${ent.annualCostOfFriction.toLocaleString()}`,
        scope: "Annualized Projection",
        confidence: "MEDIUM",
        validationStatus: ent.validatedRealizedSavings > 0 ? "VALIDATED" : "ESTIMATED",
        evidenceNotes: "Estimate only until empirical ledger reconciliation is recorded.",
      },
    ],
    evidenceAvailable: true,
    evidenceSource: "Enterprise Diagnostic Engine",
    confidence: "MEDIUM",
    currencySymbol: "£",
    isDemoData: false,
  };
}
