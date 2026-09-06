import {
  HEALTHCARE_VALUE_CHAIN_HANDOFFS,
  SAMPLE_LOS_SCENARIOS,
  SAMPLE_REVENUE_CYCLE_PREEMPTIONS,
} from "./cases";
import type { HealthcareHandoffPoint, LOSPatientScenario, RevenueCycleDenialPreemption } from "./types";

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
