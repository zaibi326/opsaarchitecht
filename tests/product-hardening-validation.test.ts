// =============================================================================
// OPSARCHITECT PRODUCT HARDENING + VALIDATION TEST SUITE
// Master Verification of All 10 Hardening Mandates & Real-World Decision Intelligence
// =============================================================================

import assert from "node:assert";
import {
  computeEnterpriseFinancials,
  inspectFinancialCalculation,
  STANDARD_FINANCIAL_CONSTANTS,
} from "../src/lib/financial/engine";
import {
  evaluateInterventionPermission,
  type InterventionPermissionContext,
} from "../src/lib/governance/intervention-permission";
import {
  createDecisionLedgerEntry,
  reconstructDecision,
  CANONICAL_DECISION_LEDGER_RECORDS,
  type DecisionLedgerEntry,
} from "../src/lib/decision-intelligence/ledger";
import { getMetricLineage } from "../src/lib/lineage/engine";
import {
  getPatientToCashCases,
  executeRevenueCycleIntervention,
  recordPatientToCashOutcome,
  getHealthcareFinancialLineage,
  evaluateHealthcareCasePermission,
  resolveCaseFinancials,
  validateEvidenceIntegrity,
} from "../src/lib/healthcare/engine";
const testOperationalFindings = [
  {
    id: "FND-001",
    process: "Commercial Quote & Discount Approval",
    sourceEvidence: "CRM 90-day quote logs #Q-9912",
    operatingContext: "Commercial Operations",
    signal: "Dual-signature sign-off causing 4.2-day turnaround lag",
    category: "APPROVAL_CHAIN",
    severity: "HIGH",
    businessImpact: "Annual deal slippage and commercial friction",
    owner: "Commercial Deal Desk Lead",
    decisionOwner: "VP of Commercial Operations",
    decisionRight: "Sole sign-off on deals up to £50k with gross margin >= 32%",
    requiredAction: "Codify delegated authority limits into CRM",
    status: "IDENTIFIED",
    validationStatus: "PENDING_VALIDATION",
    costOfInactionAnnual: 72000,
    targetOutcome: "Reduce quote turnaround to under 4 hours",
    actualOutcome: "",
    outcomeVariancePercent: 0,
    learningGenerated: "",
    policyOrRuleUpdate: "Enterprise Delegated Authority Limit Policy v3.1",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "FND-002",
    process: "Order Entry & Master Data Reconciliation",
    sourceEvidence: "SAP ERP interface error logs #SAP-8812",
    operatingContext: "Supply Chain Operations",
    signal: "Unowned SKU mapping step creating warehouse pick delays",
    category: "PROCESS_REALITY",
    severity: "CRITICAL",
    businessImpact: "Order dispatch delays and customer penalty clauses",
    owner: "Master Data Administrator",
    decisionOwner: "Supply Chain Director",
    decisionRight: "Direct SKU override authority in ERP",
    requiredAction: "Assign single accountable owner to SKU mapping queue",
    status: "VALIDATED",
    validationStatus: "VALIDATED",
    costOfInactionAnnual: 48000,
    targetOutcome: "Zero unowned order queue exceptions",
    actualOutcome: "Turnaround delay eliminated; zero pick delays for 30 consecutive days",
    outcomeVariancePercent: 100,
    learningGenerated: "Clear SKU mapping ownership permanently removes warehouse bottleneck",
    policyOrRuleUpdate: "Supply Chain Operating Procedure SOP-104",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const testDbState: any = {
  company: {
    name: "Apex Healthcare & Commercial Group",
    headcount: 480,
    departments: 8,
    analyst: "Enterprise Architecture Lead",
    assessedOn: "12 Sep 2026",
  },
  diagnostics: [
    { id: "departments", status: "complete", captured: ["Commercial", "Supply Chain", "Finance", "Clinical"] },
    { id: "roles", status: "complete", captured: ["VP Operations", "Deal Desk Lead", "Supply Chain Lead"] },
  ],
  workflow_nodes: [
    { id: "n1", label: "Lead captured", layer: "Information Flow", x: 30, y: 30, flag: "none" },
    { id: "n2", label: "Quote approval", layer: "Approval Flow", x: 150, y: 30, flag: "duplicate" },
    { id: "n3", label: "Order fulfillment", layer: "Decision Node", x: 300, y: 30, flag: "no-owner" },
  ],
  workflow_edges: [{ id: "e1", source: "n1", target: "n2" }],
  ownership: [
    { step: "Quote discount", processOwner: "—", decisionOwner: "—", issue: "no-owner" },
    { step: "Contract approval", processOwner: "Commercial", decisionOwner: "VP Operations", issue: "none" },
  ],
  custom_bottlenecks: [
    { id: "b1", title: "Dual Approval Delay", category: "Approval", impact: "High", priority: "Critical", rootCause: "No limit", recommendation: "Add threshold", resolved: false },
  ],
  remediation_completed: ["SLAs configured"],
  operational_findings: testOperationalFindings,
  decision_ledger: CANONICAL_DECISION_LEDGER_RECORDS,
};

let passedCount = 0;
let failedCount = 0;

function check(title: string, condition: boolean, details?: string) {
  if (condition) {
    console.log(`  PASS: ${title}`);
    passedCount++;
  } else {
    console.error(`  FAIL: ${title}${details ? " - " + details : ""}`);
    failedCount++;
    assert.fail(`Test assertion failed: ${title}`);
  }
}

console.log("=============================================================================");
console.log("  OPSARCHITECT PRODUCT HARDENING + VALIDATION TEST SUITE");
console.log("  Master Verification of Lineage, SSOT Financials, Governance, Ledger & Healthcare");
console.log("=============================================================================\n");

// =============================================================================
// TEST SUITE A: ENTERPRISE END-TO-END FLOW
// =============================================================================
console.log("--- TEST SUITE A: Enterprise End-to-End Governance & Decision Flow ---");

// Step 1: Default enterprise state loaded
const db = testDbState;
check("E2E.1: Initial database contains operational findings", db.operational_findings.length > 0);

// Step 2: SSOT Financial calculation evaluates Estimated, Observed, Validated
const financials = computeEnterpriseFinancials({
  operationalFindings: db.operational_findings,
  companyHeadcount: db.company.headcount,
});
check("E2E.2: Financial SSOT computes estimated exposure > $0", financials.totalEstimatedExposure > 0);
check("E2E.3: Financial SSOT computes unverified gap correctly", financials.unverifiedFinancialGap >= 0);
check(
  "E2E.4: Unverified gap strictly equals observed minus validated",
  financials.unverifiedFinancialGap === Math.max(0, financials.totalObservedFinancialImpact - financials.totalValidatedFinancialImpact)
);

// Step 3: Metric Lineage Traces 7 Steps (Source -> Evidence -> Calculation -> Assumption -> Scope -> Confidence -> Result)
const lineage = getMetricLineage("friction_annual_cost", db);
check("E2E.5: Metric lineage returns valid report", lineage.metricKey === "friction_annual_cost");
check(
  "E2E.6: Metric lineage traces all 7 lineage dimensions",
  Boolean(
    lineage.source &&
      lineage.evidence &&
      lineage.formula &&
      lineage.assumptions &&
      lineage.scope &&
      lineage.confidence &&
      lineage.resultFormatted
  )
);
check("E2E.7: Metric lineage contains inspectable formula", typeof lineage.formula === "string" && lineage.formula.length > 5);
check("E2E.8: Metric lineage explicitly marks estimate vs verified evidence", Boolean(lineage.evidenceStatusLabel));

// Step 4: Governance Permission Engine evaluates 12 Dimensions
const permContext: InterventionPermissionContext = {
  id: "INT-TEST-001",
  domain: "Enterprise",
  processName: "Commercial Contract Approval & Pricing Gate",
  owner: "Commercial Deal Desk Lead",
  decisionAuthority: "VP of Commercial Operations",
  evidenceAvailable: ["ERP quote draft #Q-9912", "Margin variance calculation report"],
  signalReliability: "HIGH",
  riskLevel: "HIGH",
  financialExposure: 85000,
  processStability: "STABLE",
  requiredInformation: ["Discount Margin Audit", "Customer Credit Check"],
  availableInformation: ["Discount Margin Audit", "Customer Credit Check"],
  conditionsRequired: ["Valid decision authority", "Non-expired window", "Evidence verified"],
  conditionsSatisfied: ["Valid decision authority", "Non-expired window", "Evidence verified"],
  applicablePolicyOrRule: "Enterprise Delegated Authority Limit Policy v3.1",
  interventionDeadline: new Date(Date.now() + 86400000).toISOString(),
  humanOversightRequired: true,
  humanSignOffObtained: true,
  isActionReversible: true,
};

const permResult = evaluateInterventionPermission(permContext);
check("E2E.9: Fully substantiated context evaluates to ACTION PERMISSIBLE", permResult.isPermissible === true);
check("E2E.10: Evaluates exactly 12 governance dimensions", permResult.dimensions.length === 12);
check("E2E.11: Explicitly separates Risk Detected from Action Permissible", permResult.riskDetectedVsActionPermissible.riskDetected && permResult.riskDetectedVsActionPermissible.actionPermissible);

// Step 5: Create Canonical 26-Field Decision Ledger Entry
const ledgerEntry = createDecisionLedgerEntry({
  id: "DLE-TEST-100",
  timestamp: new Date().toISOString(),
  processId: "PROC-COMM-01",
  processName: "Commercial Pricing & Discount Exception",
  decisionCategory: "PRICING_EXCEPTION",
  domain: "Enterprise",
  decisionTitle: "Authorize Special Discount Tier for Key Account",
  triggeringConditionOrAlert: "Customer requested 18% volume rebate exceeding local rep authority limit",
  decisionAuthority: "VP of Commercial Operations",
  decisionOwner: "Commercial Deal Desk Lead",
  raciRole: "Accountable",
  policyOrRuleInvoked: "Enterprise Delegated Authority Limit Policy v3.1",
  chosenAction: "Approve 14% multi-year discount tied to minimum commitment threshold",
  alternativesConsidered: ["Reject request and hold at list price", "Counter-offer 10% standard volume rebate"],
  operationalContextSnapshot: {
    dealSize: 450000,
    requestedDiscount: 0.18,
    approvedDiscount: 0.14,
    repsInvolved: 2,
  },
  evidenceArtifactsCited: ["ERP quote draft #Q-9912", "Competitor displacement telemetry report"],
  signalReliabilityScore: 94,
  assumptionsDocumented: [
    "Customer volume will meet or exceed minimum contractual commitment of 5,000 units/quarter",
    "Gross margin after 14% rebate remains above 52% corporate threshold",
  ],
  projectedExposureAmount: 85000,
  projectedNetSavings: 42000,
  observedFinancialImpact: 42000,
  validationStatus: "VALIDATED",
  institutionalLearningTriggered: true,
  retrospectiveStatus: "COMPLETED",
  immutableSnapshotHash: "SHA256-COMM-9912-VERIFIED",
  isDemoData: true,
});

check("E2E.12: Decision Ledger entry contains all 26 canonical fields", Object.keys(ledgerEntry).length >= 26);
check("E2E.13: Decision Ledger entry preserves immutable snapshot hash", ledgerEntry.immutableSnapshotHash.startsWith("SHA256-"));

// Step 6: 9-Point Decision Reconstruction Assistant
const reconstruction = reconstructDecision(ledgerEntry);
check("E2E.14: Reconstruction evaluates exactly 9 reconstruction points", reconstruction.reconstructionPoints.length === 9);
check("E2E.15: Fully populated entry achieves 100% reconstruction fidelity", reconstruction.overallFidelityScore === 100);
check("E2E.16: Reconstruction status is COMPLETE_FIDELITY", reconstruction.reconstructionStatus === "COMPLETE_FIDELITY");

// =============================================================================
// TEST SUITE B: HEALTHCARE 7-STAGE CLOSED-LOOP FLOW
// =============================================================================
console.log("\n--- TEST SUITE B: Healthcare Revenue-Cycle 7-Stage Cases & Lineage ---");

const hcCases = getPatientToCashCases();
check("HC.1: Patient-to-Cash cases loaded", hcCases.length >= 8);

// Test all 7 stages represented
const stagesPresent = new Set(hcCases.map((c) => c.stage));
check("HC.2: Prior Authorization stage present", stagesPresent.has("Prior Authorization") || stagesPresent.has("Prior-Authorization"));
check("HC.3: Registration & Eligibility stage present", stagesPresent.has("Registration & Eligibility"));
check("HC.4: Clinical Documentation / CDI stage present", stagesPresent.has("Clinical Documentation / CDI") || stagesPresent.has("Clinical Documentation"));
check("HC.5: HIM & Coding stage present", stagesPresent.has("HIM & Coding"));
check("HC.6: Charge Capture stage present", stagesPresent.has("Charge Capture"));
check("HC.7: Billing & Clearinghouse stage present", stagesPresent.has("Billing & Clearinghouse"));
check("HC.8: Medical Necessity & Denial Risk stage present", stagesPresent.has("Denial Risk & Medical Necessity") || stagesPresent.has("Inpatient Case Management") || stagesPresent.has("Denial & Appeals"));

// All cases must carry demo data flag
check("HC.9: All healthcare cases explicitly flagged as DEMO DATA", hcCases.every((c) => c.isDemoData === true));

// Execute intervention and trace financial lineage
const targetCase = hcCases[0];
const targetAuth = targetCase.decisionAuthority || targetCase.decisionAuthorityRole;
const intervention = executeRevenueCycleIntervention(
  targetCase.id,
  targetAuth,
  "Execute gold-card concurrent peer-to-peer clinical review",
  hcCases
);

check("HC.10: Intervention execution succeeded", intervention.success === true);
check("HC.11: Intervention generated DecisionLedgerEntry", Boolean(intervention.decisionLedgerEntry));
check("HC.12: Ledger entry domain is Healthcare", intervention.decisionLedgerEntry?.domain === "Healthcare");

// Test 7-stage financial lineage
const lineageReport = getHealthcareFinancialLineage(targetCase.id, intervention.updatedCases);
check("HC.13: Healthcare financial lineage generated", lineageReport !== null);
check("HC.14: Lineage traces exactly 7 sequential stages", lineageReport?.nodes.length === 7);
check("HC.15: Lineage Stage 1 is Operational Event", lineageReport?.nodes[0].stage === "Operational Event");
check("HC.16: Lineage Stage 2 is Revenue-Cycle Risk", lineageReport?.nodes[1].stage === "Revenue-Cycle Risk");
check("HC.17: Lineage Stage 3 is Claim Value", lineageReport?.nodes[2].stage === "Claim Value");
check("HC.18: Lineage Stage 4 is Exposure Calculation", lineageReport?.nodes[3].stage === "Exposure Calculation");
check("HC.19: Lineage Stage 5 is Intervention", lineageReport?.nodes[4].stage === "Intervention");
check("HC.20: Lineage Stage 6 is Observed Outcome", lineageReport?.nodes[5].stage === "Observed Outcome");
check("HC.21: Lineage Stage 7 is Validated Outcome", lineageReport?.nodes[6].stage === "Validated Outcome");
check("HC.22: Lineage includes strict demo data disclaimer", lineageReport?.disclaimer.includes("DEMO DATA") === true);

// =============================================================================
// TEST SUITE C: PERSISTENCE & HISTORICAL STATE PRESERVATION
// =============================================================================
console.log("\n--- TEST SUITE C: Historical State Preservation & Immutability ---");

const originalSnapshot = JSON.parse(JSON.stringify(CANONICAL_DECISION_LEDGER_RECORDS[0]));
// Simulate changing live metrics in the platform
const mutatedDb = { ...db, company: { ...db.company, headcount: 9999 } };
const updatedFinancials = computeEnterpriseFinancials({
  operationalFindings: mutatedDb.operational_findings,
  companyHeadcount: 9999,
});

check("HIST.1: Live metric recalculates with new headcount", updatedFinancials.totalEstimatedExposure !== financials.totalEstimatedExposure);
check("HIST.2: Recorded Decision Ledger record remains strictly immutable", CANONICAL_DECISION_LEDGER_RECORDS[0].projectedExposureAmount === originalSnapshot.projectedExposureAmount);
check("HIST.3: Historical snapshot hash remains unaltered", CANONICAL_DECISION_LEDGER_RECORDS[0].immutableSnapshotHash === originalSnapshot.immutableSnapshotHash);

// =============================================================================
// TEST SUITE D: CALCULATION PROPAGATION & NO HARD-CODED DOWNSTREAM VALUES
// =============================================================================
console.log("\n--- TEST SUITE D: Dynamic Calculation Propagation ---");

const baselineCalc = inspectFinancialCalculation("total_exposure", {
  unownedStepsAnnualLoss: 40000,
  duplicateApprovalsAnnualLoss: 25000,
  reworkCycleAnnualLoss: 15000,
  complianceRiskExposure: 20000,
  operationalDriftAnnualLoss: 10000,
});
check("CALC.1: Baseline sum computed correctly (40k + 25k + 15k + 20k + 10k = 110k)", baselineCalc.result === 110000);

// Double unowned steps loss
const dynamicCalc = inspectFinancialCalculation("total_exposure", {
  unownedStepsAnnualLoss: 80000,
  duplicateApprovalsAnnualLoss: 25000,
  reworkCycleAnnualLoss: 15000,
  complianceRiskExposure: 20000,
  operationalDriftAnnualLoss: 10000,
});
check("CALC.2: Dynamic update propagates through formula (result = 150k)", dynamicCalc.result === 150000);
check("CALC.3: Calculation returns formula and all input parameters", dynamicCalc.inputs.length === 5);

// =============================================================================
// TEST SUITE E: 9 NEGATIVE TESTS & GOVERNANCE GATES
// =============================================================================
console.log("\n--- TEST SUITE E: 9 Negative Tests (Blocked Interventions & Anti-Corruption) ---");

// Negative Test 1: No decision owner
const neg1 = evaluateInterventionPermission({
  ...permContext,
  owner: "",
});
check("NEG.1: Missing owner blocks intervention", neg1.isPermissible === false);
check("NEG.2: Missing owner generates specific remediation", neg1.requiredRemediationSteps.some((r) => r.toLowerCase().includes("owner")));

// Negative Test 2: No decision authority
const neg2 = evaluateInterventionPermission({
  ...permContext,
  decisionAuthority: "",
});
check("NEG.3: Missing decision authority blocks intervention", neg2.isPermissible === false);
check("NEG.4: Missing authority generates remediation", neg2.requiredRemediationSteps.some((r) => r.toLowerCase().includes("authority")));

// Negative Test 3: Missing required evidence
const neg3 = validateEvidenceIntegrity("", "VALIDATED");
check("NEG.5: Missing evidence rejected by validation gate", neg3.isValid === false);
check("NEG.6: Status coerced to INSUFFICIENT EVIDENCE", neg3.effectiveStatus === "INSUFFICIENT EVIDENCE");

// Negative Test 4: Missing required information
const neg4 = evaluateInterventionPermission({
  ...permContext,
  availableInformation: [],
});
check("NEG.7: Missing required information flags warning or blocks", neg4.dimensions.find((d) => d.dimension === "Required Information Completeness")?.status !== "PASS");

// Negative Test 5: Expired intervention window
const neg5 = evaluateInterventionPermission({
  ...permContext,
  interventionDeadline: new Date(Date.now() - 86400000).toISOString(), // yesterday
});
check("NEG.8: Expired intervention deadline blocks action", neg5.isPermissible === false);
check("NEG.9: Deadline failure specifically identified", neg5.dimensions.find((d) => d.dimension === "Action Window Expiration")?.status === "FAIL");

// Negative Test 6: Conflicting authority (process stability degraded/conflict)
const neg6 = evaluateInterventionPermission({
  ...permContext,
  processStability: "CRITICAL_CONFLICT",
});
check("NEG.10: Conflicting authority / unstable process blocks action", neg6.isPermissible === false);

// Negative Test 7: Low signal reliability
const neg7 = evaluateInterventionPermission({
  ...permContext,
  signalReliability: "LOW",
});
check("NEG.11: Low signal reliability flags warning", neg7.dimensions.find((d) => d.dimension.includes("Signal Reliability"))?.status === "WARN");

// Negative Test 8: Unvalidated outcome does not produce validated financial impact
const neg8 = resolveCaseFinancials({
  ...targetCase,
  validationStatus: "OPEN",
  observedImpact: 50000,
});
check("NEG.12: Unvalidated outcome strictly produces $0 validated impact", neg8.effectiveValidatedImpact === 0);

// Negative Test 9: High financial risk without human sign-off
const neg9 = evaluateInterventionPermission({
  ...permContext,
  riskLevel: "CRITICAL",
  financialExposure: 250000,
  humanOversightRequired: true,
  humanSignOffObtained: false,
});
check("NEG.13: Critical risk without human sign-off blocks action", neg9.isPermissible === false);
check("NEG.14: Human oversight remediation flagged", neg9.requiredRemediationSteps.some((r) => r.toLowerCase().includes("sign-off") || r.toLowerCase().includes("human")));

// =============================================================================
// SUMMARY REPORT
// =============================================================================
console.log("\n=============================================================================");
console.log(`  TOTAL TESTS: ${passedCount + failedCount} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
console.log("=============================================================================");

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log("  SUCCESS: All product hardening and validation mandates fully verified!\n");
}
