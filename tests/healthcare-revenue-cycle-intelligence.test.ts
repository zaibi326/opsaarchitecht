import assert from "node:assert";
import {
  getPatientToCashCases,
  getRevenueCycleExposureSummary,
  executeRevenueCycleIntervention,
  getLeadingVsLaggingBridge,
  getHealthcareValueChainMetrics,
  getLOSScenarios,
  getRevenueCyclePreemptions,
} from "../src/lib/healthcare/engine";
import {
  SAMPLE_PATIENT_TO_CASH_CASES,
  LEADING_VS_LAGGING_BRIDGE_DATA,
} from "../src/lib/healthcare/cases";
import type { RevenueCycleRiskCategory } from "../src/lib/healthcare/types";

console.log("==================================================");
console.log("HEALTHCARE REVENUE CYCLE INTELLIGENCE TEST SUITE");
console.log("==================================================\n");

let passed = 0;
let total = 0;

function check(desc: string, condition: boolean, details?: string) {
  total++;
  try {
    assert(condition, details || `Assertion failed: ${desc}`);
    console.log(`✓ [PASS] ${desc}`);
    passed++;
  } catch (err: any) {
    console.error(`✗ [FAIL] ${desc}: ${err.message}`);
    throw err;
  }
}

// -----------------------------------------------------------------------------
// SUITE 1: DATA COMPLETENESS & 9 CORE DECISION INTELLIGENCE DIMENSIONS
// -----------------------------------------------------------------------------
console.log("--- SUITE 1: 9 Core Decision Intelligence Dimensions ---");

const cases = getPatientToCashCases();
check("P2C.1: Sample patient-to-cash cases count >= 5", cases.length >= 5);

for (const c of cases) {
  check(`P2C.2 [${c.id}]: Operational condition is clearly identified`, typeof c.operationalCondition === "string" && c.operationalCondition.length > 20);
  check(`P2C.3 [${c.id}]: Specific workflow/handoff breakdown location documented`, typeof c.workflowBreakdownLocation === "string" && c.workflowBreakdownLocation.includes("→"));
  check(`P2C.4 [${c.id}]: Decision owner role is clearly defined`, typeof c.decisionOwnerRole === "string" && c.decisionOwnerRole.length > 3);
  check(`P2C.5 [${c.id}]: Decision authority to act role is clearly defined`, typeof c.decisionAuthorityRole === "string" && c.decisionAuthorityRole.length > 3);
  check(`P2C.6 [${c.id}]: Available evidence and telemetry contains multiple data points`, Array.isArray(c.evidenceAvailable) && c.evidenceAvailable.length >= 2);
  check(`P2C.7 [${c.id}]: Recommended early action/intervention is actionable`, typeof c.recommendedIntervention === "string" && c.recommendedIntervention.length > 20);
  check(`P2C.8 [${c.id}]: Developing financial consequence is quantified`, c.financialConsequenceDeveloping.estimatedGrossClaim > 0 && c.financialConsequenceDeveloping.developingLossExposure > 0);
  check(`P2C.9 [${c.id}]: Potential Days in A/R increase is quantified`, c.financialConsequenceDeveloping.potentialDaysInArIncrease > 0);
  check(`P2C.10 [${c.id}]: Downstream patient impact is articulated`, typeof c.downstreamImpact.patientImpact === "string" && c.downstreamImpact.patientImpact.length > 15);
  check(`P2C.11 [${c.id}]: Downstream operational impact is articulated`, typeof c.downstreamImpact.operationalImpact === "string" && c.downstreamImpact.operationalImpact.length > 15);
  check(`P2C.12 [${c.id}]: Leading signals present with positive action window`, c.leadingSignals.length > 0 && c.leadingSignals.every((s) => s.actionTimeframeRemainingHours > 0));
  check(`P2C.13 [${c.id}]: Lagging indicators present with monetary damage`, c.laggingIndicatorsIfUnresolved.length > 0 && c.laggingIndicatorsIfUnresolved.every((l) => l.financialImpactAmount > 0));
  check(`P2C.14 [${c.id}]: Initial status is PENDING_INTERVENTION`, c.interventionOutcome.status === "PENDING_INTERVENTION");
}

// -----------------------------------------------------------------------------
// SUITE 2: REVENUE CYCLE RISK TAXONOMY & CONNECTIVITY
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 2: Revenue Cycle Risk Categories Coverage ---");

const categoriesPresent = new Set(cases.map((c) => c.riskCategory));
check("RISK.1: Documentation gap risk category covered", categoriesPresent.has("DOCUMENTATION_GAP"));
check("RISK.2: Authorization delay risk category covered", categoriesPresent.has("AUTHORIZATION_DELAY"));
check("RISK.3: Eligibility/Registration risk category covered", categoriesPresent.has("ELIGIBILITY_REGISTRATION"));
check("RISK.4: Billing delay/clearinghouse risk category covered", categoriesPresent.has("BILLING_DELAY"));
check("RISK.5: Claim denial/medical necessity risk category covered", categoriesPresent.has("CLAIM_DENIAL_RISK"));

// -----------------------------------------------------------------------------
// SUITE 3: REVENUE CYCLE EXPOSURE SUMMARY AGGREGATIONS
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 3: Financial Exposure & Preventable Loss Metrics ---");

const summary = getRevenueCycleExposureSummary(cases);
check("EXP.1: In-flight cases count matches total cases", summary.totalInFlightCases === cases.length);
check("EXP.2: Critical cases detected (> 0)", summary.criticalCasesCount > 0);
check("EXP.3: Total gross claim exposure exceeds $100,000", summary.totalGrossClaimExposure > 100000);
check("EXP.4: Total developing loss exposure exceeds $50,000", summary.totalDevelopingLossExposure > 50000);
check("EXP.5: Total preventable loss amount exceeds $50,000", summary.totalPreventableLossAmount > 50000);
check("EXP.6: Preventable loss is less than or equal to developing exposure", summary.totalPreventableLossAmount <= summary.totalDevelopingLossExposure);
check("EXP.7: Average intervention lead time is positive and realistic", summary.averageInterventionLeadTimeHours > 0 && summary.averageInterventionLeadTimeHours <= 72);
check("EXP.8: Stage breakdown covers multiple value stream stages", summary.stageBreakdown.length >= 4);
check("EXP.9: Risk category breakdown covers multiple risk types", summary.riskCategoryBreakdown.length >= 4);

// -----------------------------------------------------------------------------
// SUITE 4: INTERACTIVE EARLY INTERVENTION & CLOSED-LOOP OUTCOME
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 4: Early Intervention Execution & Authority Logging ---");

const targetCase = cases[0];
const interventionResult = executeRevenueCycleIntervention(
  targetCase.id,
  targetCase.decisionAuthorityRole,
  "Emergency peer-to-peer clinical review conducted",
  cases
);

check("INT.1: Intervention execution returned success", interventionResult.success === true);
check("INT.2: Intervened case status changed to INTERVENTION_EXECUTED", interventionResult.intervenedCase?.interventionOutcome.status === "INTERVENTION_EXECUTED");
check("INT.3: Decision authority role recorded on intervention", interventionResult.intervenedCase?.interventionOutcome.authorizedBy === targetCase.decisionAuthorityRole);
check("INT.4: Net loss prevented equals case preventable loss amount", interventionResult.netLossPrevented === targetCase.financialConsequenceDeveloping.preventableLossAmount);
check("INT.5: Leading signals converted to non-actionable / resolved", interventionResult.intervenedCase?.leadingSignals.every((s) => !s.isActionable) === true);
check("INT.6: Actual Days in A/R saved recorded", (interventionResult.intervenedCase?.interventionOutcome.actualDaysInArSaved ?? 0) > 0);
check("INT.7: Non-intervened cases remain unchanged", interventionResult.updatedCases.find((c) => c.id !== targetCase.id)?.interventionOutcome.status === "PENDING_INTERVENTION");

// -----------------------------------------------------------------------------
// SUITE 5: LEADING SIGNALS VS LAGGING INDICATORS BRIDGE
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 5: Leading Signals vs Lagging Indicators Bridge ---");

const bridge = getLeadingVsLaggingBridge();
check("BRIDGE.1: Bridge items cover all 8 revenue cycle risk dimensions", bridge.length === 8);

const requiredRisks: RevenueCycleRiskCategory[] = [
  "DOCUMENTATION_GAP",
  "AUTHORIZATION_DELAY",
  "ELIGIBILITY_REGISTRATION",
  "CODING_PROBLEM",
  "BILLING_DELAY",
  "CLAIM_DENIAL_RISK",
  "DELAYED_PAYMENT",
  "INCREASING_AR",
];

for (const reqRisk of requiredRisks) {
  const item = bridge.find((b) => b.riskCategory === reqRisk);
  check(`BRIDGE.2 [${reqRisk}]: Present with leading and lagging mapping`, !!item && !!item.leadingSignal && !!item.laggingIndicator);
  if (item) {
    check(`BRIDGE.3 [${reqRisk}]: Leading signal defines action window`, item.leadingSignal.actionWindow.length > 5);
    check(`BRIDGE.4 [${reqRisk}]: Lagging indicator quantifies financial damage`, item.laggingIndicator.financialDamage.length > 5);
    check(`BRIDGE.5 [${reqRisk}]: Decision authority identified`, item.decisionAuthority.length > 3);
  }
}

// -----------------------------------------------------------------------------
// SUITE 6: ZERO REGRESSION ON EXISTING HEALTHCARE FUNCTIONS
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 6: Backward Compatibility Verification ---");

const existingValueChain = getHealthcareValueChainMetrics();
check("BACK.1: 11-step value chain handoffs intact", existingValueChain.totalHandoffs === 11);
check("BACK.2: Active bottlenecks count intact", existingValueChain.activeBottlenecksCount === 4);
check("BACK.3: Total downstream exposure intact", existingValueChain.totalDownstreamExposure > 0);

const existingLOS = getLOSScenarios();
check("BACK.4: LOS scenarios intact", existingLOS.scenariosCount > 0 && existingLOS.totalAvoidableDays > 0);

const existingPreemptions = getRevenueCyclePreemptions();
check("BACK.5: Existing denial preemptions intact", existingPreemptions.totalCases > 0 && existingPreemptions.criticalCount > 0);

console.log("\n==================================================");
console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: 0`);
console.log("==================================================");
