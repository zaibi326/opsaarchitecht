import {
  HEALTHCARE_VALUE_CHAIN_HANDOFFS,
  SAMPLE_LOS_SCENARIOS,
  SAMPLE_REVENUE_CYCLE_PREEMPTIONS,
  SAMPLE_PATIENT_TO_CASH_CASES,
  LEADING_VS_LAGGING_BRIDGE_DATA,
} from "./cases";
import type {
  HealthcareHandoffPoint,
  LOSPatientScenario,
  RevenueCycleDenialPreemption,
  PatientToCashCase,
  PatientToCashStage,
  RevenueCycleRiskCategory,
  SignalUrgency,
  RevenueCycleExposureSummary,
  LeadingVsLaggingBridgeItem,
} from "./types";

export function getHealthcareValueChainMetrics(handoffs: HealthcareHandoffPoint[] = HEALTHCARE_VALUE_CHAIN_HANDOFFS) {
  const totalHandoffs = handoffs.length;
  const activeBottlenecks = handoffs.filter((h) => h.isBottleneckActive);
  const totalDownstreamExposure = handoffs.reduce((acc, h) => acc + h.downstreamFinancialImpact, 0);

  return {
    totalHandoffs,
    activeBottlenecksCount: activeBottlenecks.length,
    activeBottlenecks,
    totalDownstreamExposure,
    handoffs,
  };
}

export function getLOSScenarios(scenarios: LOSPatientScenario[] = SAMPLE_LOS_SCENARIOS) {
  const totalAvoidableDays = scenarios.reduce((acc, s) => acc + s.avoidableDaysCount, 0);
  const totalAvoidableCost = scenarios.reduce((acc, s) => acc + s.avoidableDaysCount * s.costPerAvoidableDay, 0);

  return {
    scenariosCount: scenarios.length,
    totalAvoidableDays,
    totalAvoidableCost,
    scenarios,
  };
}

export function getRevenueCyclePreemptions(cases: RevenueCycleDenialPreemption[] = SAMPLE_REVENUE_CYCLE_PREEMPTIONS) {
  const criticalCases = cases.filter((c) => c.operationalHandoffBreakdown.claimRiskRating === "CRITICAL");
  const totalFinancialExposure = cases.reduce((acc, c) => acc + c.operationalHandoffBreakdown.financialExposure, 0);

  return {
    totalCases: cases.length,
    criticalCount: criticalCases.length,
    totalFinancialExposure,
    cases,
  };
}

// ============================================================================
// Patient-to-Claim-to-Cash Intelligence Engine Functions
// ============================================================================

export function getPatientToCashCases(
  cases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES,
  filter?: {
    stage?: PatientToCashStage | "ALL";
    riskCategory?: RevenueCycleRiskCategory | "ALL";
    urgency?: SignalUrgency | "ALL";
  }
): PatientToCashCase[] {
  if (!filter) return cases;

  return cases.filter((c) => {
    if (filter.stage && filter.stage !== "ALL" && c.stage !== filter.stage) return false;
    if (filter.riskCategory && filter.riskCategory !== "ALL" && c.riskCategory !== filter.riskCategory) return false;
    if (filter.urgency && filter.urgency !== "ALL" && c.urgency !== filter.urgency) return false;
    return true;
  });
}

export function getRevenueCycleExposureSummary(
  cases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES
): RevenueCycleExposureSummary {
  const totalInFlightCases = cases.length;
  const criticalCasesCount = cases.filter((c) => c.urgency === "CRITICAL_IMMEDIATE").length;
  const totalGrossClaimExposure = cases.reduce(
    (acc, c) => acc + c.financialConsequenceDeveloping.estimatedGrossClaim,
    0
  );
  const totalDevelopingLossExposure = cases.reduce(
    (acc, c) => acc + c.financialConsequenceDeveloping.developingLossExposure,
    0
  );
  const totalPreventableLossAmount = cases.reduce(
    (acc, c) => acc + c.financialConsequenceDeveloping.preventableLossAmount,
    0
  );

  const actionableSignals = cases.flatMap((c) => c.leadingSignals).filter((s) => s.isActionable);
  const averageInterventionLeadTimeHours =
    actionableSignals.length > 0
      ? Math.round(
          actionableSignals.reduce((acc, s) => acc + s.actionTimeframeRemainingHours, 0) / actionableSignals.length
        )
      : 0;

  // Stage breakdown
  const stageMap = new Map<PatientToCashStage, { count: number; exposure: number }>();
  for (const c of cases) {
    const existing = stageMap.get(c.stage) || { count: 0, exposure: 0 };
    stageMap.set(c.stage, {
      count: existing.count + 1,
      exposure: existing.exposure + c.financialConsequenceDeveloping.developingLossExposure,
    });
  }
  const stageBreakdown = Array.from(stageMap.entries()).map(([stage, data]) => ({
    stage,
    caseCount: data.count,
    financialExposure: data.exposure,
  }));

  // Risk category breakdown
  const riskMap = new Map<RevenueCycleRiskCategory, { count: number; exposure: number; preventable: number }>();
  for (const c of cases) {
    const existing = riskMap.get(c.riskCategory) || { count: 0, exposure: 0, preventable: 0 };
    riskMap.set(c.riskCategory, {
      count: existing.count + 1,
      exposure: existing.exposure + c.financialConsequenceDeveloping.developingLossExposure,
      preventable: existing.preventable + c.financialConsequenceDeveloping.preventableLossAmount,
    });
  }
  const riskCategoryBreakdown = Array.from(riskMap.entries()).map(([category, data]) => ({
    category,
    caseCount: data.count,
    financialExposure: data.exposure,
    preventableLoss: data.preventable,
  }));

  return {
    totalInFlightCases,
    criticalCasesCount,
    totalGrossClaimExposure,
    totalDevelopingLossExposure,
    totalPreventableLossAmount,
    averageInterventionLeadTimeHours,
    stageBreakdown,
    riskCategoryBreakdown,
  };
}

export function executeRevenueCycleIntervention(
  caseId: string,
  authorizedBy: string,
  notes?: string,
  currentCases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES
): {
  success: boolean;
  updatedCases: PatientToCashCase[];
  intervenedCase?: PatientToCashCase;
  netLossPrevented: number;
} {
  let netLossPrevented = 0;
  let intervenedCase: PatientToCashCase | undefined;

  const updatedCases = currentCases.map((c) => {
    if (c.id === caseId) {
      netLossPrevented = c.financialConsequenceDeveloping.preventableLossAmount;
      const updated: PatientToCashCase = {
        ...c,
        interventionOutcome: {
          status: "INTERVENTION_EXECUTED",
          actionTaken: notes || c.recommendedIntervention,
          authorizedBy,
          executedAt: new Date().toISOString(),
          netLossPrevented,
          actualDaysInArSaved: c.financialConsequenceDeveloping.potentialDaysInArIncrease,
          outcomeSummary: `Operational intervention authorized by ${authorizedBy}. $${netLossPrevented.toLocaleString()} in developing loss protected and ${c.financialConsequenceDeveloping.potentialDaysInArIncrease} days in A/R saved.`,
        },
        leadingSignals: c.leadingSignals.map((s) => ({
          ...s,
          isActionable: false,
          metricCurrentValue: "RESOLVED (Early Intervention)",
        })),
      };
      intervenedCase = updated;
      return updated;
    }
    return c;
  });

  return {
    success: !!intervenedCase,
    updatedCases,
    intervenedCase,
    netLossPrevented,
  };
}

export function getLeadingVsLaggingBridge(): LeadingVsLaggingBridgeItem[] {
  return LEADING_VS_LAGGING_BRIDGE_DATA;
}

