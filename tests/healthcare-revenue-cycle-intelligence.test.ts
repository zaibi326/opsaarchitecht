import assert from "node:assert";
import {
  getPatientToCashCases,
  getRevenueCycleExposureSummary,
  executeRevenueCycleIntervention,
  getLeadingVsLaggingBridge,
  getHealthcareValueChainMetrics,
  getLOSScenarios,
  getRevenueCyclePreemptions,
  validateEvidenceIntegrity,
  resolveCaseFinancials,
  recordPatientToCashOutcome,
  getExecutiveRoiReport,
  parseCasesFromCsv,
  exportCasesToCsv,
} from "../src/lib/healthcare/engine";
import {
  SAMPLE_PATIENT_TO_CASH_CASES,
  LEADING_VS_LAGGING_BRIDGE_DATA,
} from "../src/lib/healthcare/cases";
import type { RevenueCycleRiskCategory, PatientToCashCase } from "../src/lib/healthcare/types";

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

// -----------------------------------------------------------------------------
// SUITE 7: STRICT EVIDENCE INTEGRITY GATE (ZERO FAKE SAVINGS GUARANTEE)
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 7: Strict Evidence Validation Gate ---");

// Test 1: Valid proof tokens
const validProof1 = validateEvidenceIntegrity("Payer authorization Auth #994812 confirmed on portal", "VALIDATED");
check("EVID.1: Valid auth token accepted as VALIDATED", validProof1.isValid && validProof1.effectiveStatus === "VALIDATED");

const validProof2 = validateEvidenceIntegrity("Electronic Remittance Advice ERA 835 paid $28,400 voucher #V-442", "VALIDATED");
check("EVID.2: Valid ERA 835 token accepted as VALIDATED", validProof2.isValid && validProof2.effectiveStatus === "VALIDATED");

// Test 2: Negative audit tokens strictly rejected
const badProof1 = validateEvidenceIntegrity("Verbal call notes only with payer rep, awaiting formal docs", "VALIDATED");
check("EVID.3: Verbal call notes strictly coerced to INSUFFICIENT EVIDENCE", !badProof1.isValid && badProof1.effectiveStatus === "INSUFFICIENT EVIDENCE");

const badProof2 = validateEvidenceIntegrity("No written contract on file, assumed covered", "VALIDATED");
check("EVID.4: 'No written contract' strictly coerced to INSUFFICIENT EVIDENCE", !badProof2.isValid && badProof2.effectiveStatus === "INSUFFICIENT EVIDENCE");

// Test 3: Short or blank strings
const shortProof = validateEvidenceIntegrity("Done", "VALIDATED");
check("EVID.5: Short evidence string (<10 chars) coerced to INSUFFICIENT EVIDENCE", !shortProof.isValid && shortProof.effectiveStatus === "INSUFFICIENT EVIDENCE");

const emptyProof = validateEvidenceIntegrity("", "VALIDATED");
check("EVID.6: Empty evidence string coerced to INSUFFICIENT EVIDENCE", !emptyProof.isValid && emptyProof.effectiveStatus === "INSUFFICIENT EVIDENCE");

// Test 4: Financial resolution strictly gives $0 for INSUFFICIENT EVIDENCE
const testCaseInsufficient: PatientToCashCase = {
  ...cases[0],
  id: "TEST-INSUF-01",
  validationStatus: "INSUFFICIENT EVIDENCE",
  evidence: "Verbal call notes only",
  observedImpact: 35000,
};
const resInsufficient = resolveCaseFinancials(testCaseInsufficient);
check("EVID.7: INSUFFICIENT EVIDENCE strictly produces $0 validated impact", resInsufficient.effectiveValidatedImpact === 0);

// Test 5: Financial resolution gives 50% for PARTIALLY VALIDATED
const testCasePartial: PatientToCashCase = {
  ...cases[0],
  id: "TEST-PARTIAL-01",
  validationStatus: "PARTIALLY VALIDATED",
  evidence: "Partial auth #PA-8821 received for 3 of 5 days",
  observedImpact: 40000,
  partialValidationPercent: 50,
};
const resPartial = resolveCaseFinancials(testCasePartial);
check("EVID.8: PARTIALLY VALIDATED produces exact fractional impact ($20,000)", resPartial.effectiveValidatedImpact === 20000);

// -----------------------------------------------------------------------------
// SUITE 8: RECORD OUTCOME & CLOSED-LOOP AUDIT
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 8: Closed-Loop Outcome Recording ---");

const outcomeRun = recordPatientToCashOutcome(
  cases[1].id,
  {
    beforeValue: "Missing prior-auth within 18h of procedure",
    afterValue: "Prior auth #AUTH-9912 obtained with gold card bypass",
    outcome: "Full inpatient authorization secured; peer-to-peer completed",
    evidence: "Payer authorization confirmation #AUTH-9912 in clearinghouse",
    proposedValidationStatus: "VALIDATED",
    observedImpact: 42000,
    potentialDaysInArSaved: 19,
  },
  cases
);

check("OUTCOME.1: Outcome recording succeeded", outcomeRun.success === true);
check("OUTCOME.2: Updated case status is RESOLVED", outcomeRun.updatedCase?.status === "RESOLVED");
check("OUTCOME.3: Validation check succeeded with VALIDATED", outcomeRun.validationCheck.effectiveStatus === "VALIDATED");
check("OUTCOME.4: Validated impact equals observed impact ($42,000)", outcomeRun.updatedCase?.validatedImpact === 42000);
check("OUTCOME.5: Days in A/R saved recorded as 19", outcomeRun.updatedCase?.potentialDaysInArSaved === 19);

// -----------------------------------------------------------------------------
// SUITE 9: EXECUTIVE COMMERCIAL ROI & AUDIT REPORT
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 9: Executive Commercial ROI & Audit Report ---");

const roiReport = getExecutiveRoiReport(outcomeRun.updatedCases);
check("ROI.1: Total estimated exposure is positive", roiReport.totalEstimatedExposure > 0);
check("ROI.2: Total validated impact is positive", roiReport.totalValidatedImpact > 0);
check("ROI.3: Unverified exposure gap is non-negative", roiReport.unverifiedExposureGap >= 0);
check("ROI.4: Preventable denial avoidance rate is calculated", roiReport.preventableDenialAvoidanceRate >= 0 && roiReport.preventableDenialAvoidanceRate <= 100);
check("ROI.5: Top operational causes ranked", roiReport.topOperationalCauses.length > 0);
check("ROI.6: Decision authority performance aggregated", roiReport.authorityPerformance.length > 0);
check("ROI.7: Audited evidence trail generated for all cases", roiReport.auditedEvidenceTrail.length === outcomeRun.updatedCases.length);

// -----------------------------------------------------------------------------
// SUITE 10: CSV INGESTION & EXPORT ROUNDTRIP
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 10: CSV Import & Export ---");

const exportedCsv = exportCasesToCsv(outcomeRun.updatedCases);
check("CSV.1: Exported CSV contains header row", exportedCsv.startsWith('"Case ID","Patient Reference"'));
check("CSV.2: Exported CSV contains all case rows", exportedCsv.split("\n").length >= outcomeRun.updatedCases.length);

const sampleCsv = `Case ID,Patient Reference,Service Line,Risk Category,Operational Cause,Claim Amount,Developing Exposure,Owner,Decision Authority,Required Action,Status,Validation Status,Evidence,Observed Impact
P2C-TEST-CSV-1,PT-TEST-900,Cardiology,DOCUMENTATION_GAP,Incomplete clinical notes,55000,32000,CDI Specialist,Clinical Documentation Director,Submit clarification query,OPEN,VALIDATED,"Payer auth #AU-992 signed by medical director",32000`;

const parsed = parseCasesFromCsv(sampleCsv);
check("CSV.3: CSV import successfully parsed custom case", parsed.success && parsed.cases.length === 1);
check("CSV.4: Imported case has correct ID and patient reference", parsed.cases[0].id === "P2C-TEST-CSV-1" && parsed.cases[0].patientIdentifier === "PT-TEST-900");
check("CSV.5: Imported case verified with strict validation", parsed.cases[0].validatedImpact === 32000);

// -----------------------------------------------------------------------------
// SUITE 11: END-TO-END COMMERCIAL WORKFLOW
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 11: End-to-End Commercial Flow ---");

// Flow: Ingest new case -> Detect risk -> Assign owner & authority -> Intervene -> Record outcome & evidence -> Validate -> Generate ROI
const initialCase = parsed.cases[0];
check("E2E.1: Step 1 - Case ingested with risk detected", initialCase.riskCategory === "DOCUMENTATION_GAP");
check("E2E.2: Step 2 - Operational cause mapped", initialCase.operationalCause === "Incomplete clinical notes");
check("E2E.3: Step 3 - Owner assigned", initialCase.owner === "CDI Specialist");
check("E2E.4: Step 4 - Decision authority established", initialCase.decisionAuthority === "Clinical Documentation Director");

const intervenedResult = executeRevenueCycleIntervention(
  initialCase.id,
  initialCase.decisionAuthority,
  "Authorized query clarification sent to attending physician",
  [initialCase]
);
check("E2E.5: Step 5 - Intervention executed under authority", intervenedResult.success && intervenedResult.intervenedCase?.interventionOutcome.status === "INTERVENTION_EXECUTED");

const verifiedResult = recordPatientToCashOutcome(
  initialCase.id,
  {
    beforeValue: "$32,000 documentation risk",
    afterValue: "Complete CDI note documented with CC/MCC code",
    outcome: "Attending signed physician query response within 4 hours",
    evidence: "Attending signed addendum #ORD-8871 on file with accession #ACC-101",
    proposedValidationStatus: "VALIDATED",
    observedImpact: 32000,
    potentialDaysInArSaved: 14,
  },
  intervenedResult.updatedCases
);
check("E2E.6: Step 6 - Outcome recorded with valid evidence", verifiedResult.success && verifiedResult.updatedCase?.validationStatus === "VALIDATED");
check("E2E.7: Step 7 - Validated impact credited without rubber-stamping", verifiedResult.updatedCase?.validatedImpact === 32000);

const finalReport = getExecutiveRoiReport(verifiedResult.updatedCases);
check("E2E.8: Step 8 - Executive ROI report reflects 100% validated savings", finalReport.totalValidatedImpact === 32000);

console.log("\n==================================================");
console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: 0`);
console.log("==================================================");
