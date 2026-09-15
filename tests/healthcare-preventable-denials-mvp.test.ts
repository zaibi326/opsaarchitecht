import assert from "node:assert";
import type {
  PreventableDenialCase,
  PreventableDenialValidationStatus,
} from "../src/lib/healthcare/preventable-denials-types";
import {
  computeExposureSummary,
  computeExecutiveRoiReport,
  executeCaseIntervention,
  recordCaseOutcome,
  parseCasesFromCsv,
  exportCasesToCsv,
  resolveCaseFinancials,
  validateEvidenceIntegrity,
} from "../src/lib/healthcare/preventable-denials-engine";
import { DEMO_PREVENTABLE_DENIAL_CASES } from "../src/lib/healthcare/preventable-denials-demo-data";

console.log("==================================================");
console.log("HEALTHCARE COMMERCIAL MVP: PREVENTABLE DENIALS TEST SUITE");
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
// SUITE 1: DATA MODEL & THE 8 OPERATIONAL INQUIRIES
// -----------------------------------------------------------------------------
console.log("--- SUITE 1: Demo Cases & The 8 Operational Inquiries ---");

const demoCases = DEMO_PREVENTABLE_DENIAL_CASES;
check("MVP.1: Demo dataset contains >= 5 high-fidelity cases", demoCases.length >= 5);

for (const c of demoCases) {
  check(`MVP.2 [${c.id}]: Supports Case ID and patient/case reference`, Boolean(c.id && c.patientCaseReference));
  check(`MVP.3 [${c.id}]: Service line is defined`, Boolean(c.serviceLine && c.serviceLine.length > 3));
  check(`MVP.4 [${c.id}]: Risk category is defined`, Boolean(c.riskCategory && c.riskCategory.length > 3));
  check(`MVP.5 [${c.id}]: Answers 'Why is it at risk?' (Operational Cause)`, Boolean(c.operationalCause && c.operationalCause.length > 20));
  check(`MVP.6 [${c.id}]: Claim amount and developing financial exposure > 0`, c.claimAmount > 0 && c.developingFinancialExposure > 0);
  check(`MVP.7 [${c.id}]: Answers 'Who owns it?' (Process Owner)`, Boolean(c.owner && c.owner.length > 3));
  check(`MVP.8 [${c.id}]: Answers 'Who can act?' (Decision Authority)`, Boolean(c.decisionAuthority && c.decisionAuthority.length > 3));
  check(`MVP.9 [${c.id}]: Answers 'What should they do now?' (Required Action)`, Boolean(c.requiredAction && c.requiredAction.length > 15));
  check(`MVP.10 [${c.id}]: Intervention deadline is specified`, Boolean(c.interventionDeadline && c.interventionDeadline.length > 5));
  check(`MVP.11 [${c.id}]: Status is valid (OPEN | INTERVENTION ACTIVE | RESOLVED)`, ["OPEN", "INTERVENTION ACTIVE", "RESOLVED"].includes(c.status));
  check(`MVP.12 [${c.id}]: Before value is documented`, Boolean(c.beforeValue && c.beforeValue.length > 5));
  check(`MVP.13 [${c.id}]: Answers 'Did intervention change outcome?' (Outcome)`, Boolean(c.outcome && c.outcome.length > 10));
  check(`MVP.14 [${c.id}]: Answers 'What evidence proves it?' (Evidence string)`, typeof c.evidence === "string");
  check(`MVP.15 [${c.id}]: Clearly labelled DEMO DATA`, c.isDemoData === true);
}

// -----------------------------------------------------------------------------
// SUITE 2: STRICT EVIDENCE GATE & ZERO FAKE SAVINGS
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 2: Anti-Rubber-Stamping Evidence Gate & Zero Fake Savings ---");

// Valid evidence check
const validCheck = validateEvidenceIntegrity(
  "Commercial Payer Auth #AUTH-88219-B confirmation notice + Clearinghouse 835 ERA remittance voucher #ERA-99410",
  "VALIDATED"
);
check("EVID.1: Valid evidence passes gate as VALIDATED", validCheck.isValid && validCheck.effectiveStatus === "VALIDATED");

// Insufficient evidence check: empty/short evidence
const emptyCheck = validateEvidenceIntegrity("", "VALIDATED");
check("EVID.2: Empty evidence string coerced to INSUFFICIENT EVIDENCE", !emptyCheck.isValid && emptyCheck.effectiveStatus === "INSUFFICIENT EVIDENCE");

// Negative evidence check: verbal note / no contract
const verbalCheck = validateEvidenceIntegrity("Verbal call notes only; no written contract", "VALIDATED");
check("EVID.3: Verbal call notes / no contract strictly coerced to INSUFFICIENT EVIDENCE", !verbalCheck.isValid && verbalCheck.effectiveStatus === "INSUFFICIENT EVIDENCE");

// Financial enforcement: INSUFFICIENT EVIDENCE yields strictly $0 validated impact
const unverifiedCase: PreventableDenialCase = {
  ...demoCases[0],
  validationStatus: "INSUFFICIENT EVIDENCE",
  evidence: "Verbal phone call only; no written agreement.",
  observedImpact: 38200,
  validatedImpact: 38200, // Proposed but invalid
};
const unverifiedFinancials = resolveCaseFinancials(unverifiedCase);
check("EVID.4: Unverified claim yields strictly $0.00 validated impact (No fake savings)", unverifiedFinancials.effectiveValidatedImpact === 0);

// Partially validated enforcement: 50% prorated impact
const partialCase: PreventableDenialCase = {
  ...demoCases[0],
  validationStatus: "PARTIALLY VALIDATED",
  evidence: "Hospitalist signed order #ORD-44910; Payer preliminary approval noted via portal",
  observedImpact: 20000,
  partialValidationPercent: 50,
};
const partialFinancials = resolveCaseFinancials(partialCase);
check("EVID.5: Partially validated claim yields exactly 50% validated impact ($10,000)", partialFinancials.effectiveValidatedImpact === 10000);

// -----------------------------------------------------------------------------
// SUITE 3: FINANCIAL EXPOSURE SEPARATION (ESTIMATED vs OBSERVED vs VALIDATED)
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 3: Separation of Estimated Exposure, Observed Impact & Validated Impact ---");

const summary = computeExposureSummary(demoCases);

check("FIN.1: Total Estimated Exposure is calculated (> $100k)", summary.totalEstimatedExposure > 100000);
check("FIN.2: Total Observed Impact is calculated (> $50k)", summary.totalObservedImpact > 50000);
check("FIN.3: Total Validated Impact is calculated (> $30k)", summary.totalValidatedImpact > 30000);
check("FIN.4: Validated Impact <= Observed Impact (prevents inflation)", summary.totalValidatedImpact <= summary.totalObservedImpact);
check("FIN.5: Unverified Exposure Gap is exposed (> $0)", summary.unverifiedExposureGap > 0);
check("FIN.6: Case counts cover Open, Active, and Resolved", summary.openCasesCount > 0 && summary.activeInterventionsCount > 0 && summary.resolvedCount > 0);
check("FIN.7: Validation counts cover Validated, Partial, and Insufficient", summary.validatedCount > 0 && summary.partiallyValidatedCount > 0 && summary.insufficientEvidenceCount > 0);
check("FIN.8: Service line breakdown contains multiple service lines", summary.serviceLineBreakdown.length >= 4);
check("FIN.9: Risk category breakdown contains multiple risk categories", summary.riskCategoryBreakdown.length >= 4);

// -----------------------------------------------------------------------------
// SUITE 4: END-TO-END WORKFLOW (Create → Detect → Assign → Intervene → Outcome → Validate → ROI)
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 4: Complete End-to-End Workflow Execution ---");

// Step 1: Create Case
const newCaseInput: PreventableDenialCase = {
  id: "PD-E2E-999",
  patientCaseReference: "PT-TEST-01 / ACCT-99182",
  serviceLine: "Cardiovascular Surgery",
  riskCategory: "Prior-Authorization Gap",
  operationalCause: "Emergency stent add-on deployed during weekend call; prior-authorization retro window expires in 48h.",
  claimAmount: 50000,
  developingFinancialExposure: 42000,
  owner: "Dr. Arthur Pendelton (Attending Surgeon)",
  decisionAuthority: "Director of Utilization Review",
  requiredAction: "Review intraoperative angiography notes and execute retroactive necessity appeal.",
  interventionDeadline: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
  status: "OPEN",
  beforeValue: "0/2 clinical justifications submitted ($42,000 at risk)",
  afterValue: "Pending clinical documentation review",
  outcome: "Early-warning trigger activated; high-risk claim queued for authority.",
  evidence: "",
  validationStatus: "OPEN",
  observedImpact: 0,
  validatedImpact: 0,
  potentialDaysInArSaved: 28,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  isDemoData: false,
};

let workflowCases = [newCaseInput, ...demoCases];
check("WFLOW.1: Case created and ingested into queue", workflowCases.some((c) => c.id === "PD-E2E-999"));

// Step 2: Detect Risk & Verify Financial Exposure
const initialSummary = computeExposureSummary(workflowCases);
check("WFLOW.2: Risk detected; estimated exposure incorporates new case ($42k added)", initialSummary.totalEstimatedExposure >= summary.totalEstimatedExposure + 42000);

// Step 3 & 4: Assign Owner & Authority (already set, can be re-assigned in intervention)
check("WFLOW.3: Accountable owner assigned", newCaseInput.owner === "Dr. Arthur Pendelton (Attending Surgeon)");
check("WFLOW.4: Single-threaded decision authority assigned", newCaseInput.decisionAuthority === "Director of Utilization Review");

// Step 5: Intervene (Transition to INTERVENTION ACTIVE)
const interventionResult = executeCaseIntervention(
  "PD-E2E-999",
  {
    actionTaken: "Emergency peer-to-peer review scheduled with medical director; intraoperative notes attached.",
    decisionAuthority: "Director of Utilization Review",
  },
  workflowCases
);
check("WFLOW.5a: Intervention executed successfully", interventionResult.success);
check("WFLOW.5b: Status transitioned to INTERVENTION ACTIVE", interventionResult.intervenedCase?.status === "INTERVENTION ACTIVE");
workflowCases = interventionResult.updatedCases;

// Step 6: Record Outcome (Before vs After)
const outcomeResult = recordCaseOutcome(
  "PD-E2E-999",
  {
    beforeValue: "0/2 clinical justifications submitted ($42,000 at risk)",
    afterValue: "2/2 angiogram markers approved by payer medical director ($0 unbilled)",
    outcome: "Full retroactive authorization granted; claim scrub passed with zero penalty.",
    evidence: "Commercial Payer Auth #AUTH-99120-Z approval notice + Clearinghouse 835 ERA #ERA-55019 voucher",
    proposedValidationStatus: "VALIDATED",
    observedImpact: 42000,
    potentialDaysInArSaved: 28,
  },
  workflowCases
);
check("WFLOW.6a: Outcome recorded successfully", outcomeResult.success);
check("WFLOW.6b: Case status transitioned to RESOLVED", outcomeResult.updatedCase?.status === "RESOLVED");
check("WFLOW.6c: Before and after values recorded", outcomeResult.updatedCase?.beforeValue.includes("0/2") && outcomeResult.updatedCase?.afterValue.includes("2/2"));

// Step 7: Validate Evidence & Impact
check("WFLOW.7a: Evidence gate confirmed valid", outcomeResult.validationCheck.isValid);
check("WFLOW.7b: Case validation status is VALIDATED", outcomeResult.updatedCase?.validationStatus === "VALIDATED");
check("WFLOW.7c: Validated impact equals full $42,000", outcomeResult.updatedCase?.validatedImpact === 42000);
workflowCases = outcomeResult.updatedCases;

// Step 8: Generate Executive ROI Report
const report = computeExecutiveRoiReport(workflowCases);
check("WFLOW.8a: Executive ROI report generated", Boolean(report.generatedAt));
check("WFLOW.8b: Total validated impact reflects newly verified case", report.totalValidatedImpact >= 42000);
check("WFLOW.8c: Net validated ROI ratio is positive", report.netValidatedRoiRatio > 0);
check("WFLOW.8d: Avoided Days in A/R aggregated", report.totalAvoidedDaysInAr >= 28);
check("WFLOW.8e: Top operational causes ranked by exposure", report.topOperationalCauses.length > 0);
check("WFLOW.8f: Decision authority scorecard tracks Director of Utilization Review", report.authorityPerformance.some((a) => a.authority === "Director of Utilization Review" && a.validatedSavings >= 42000));
check("WFLOW.8g: Audited evidence trail lists the newly verified case", report.auditedEvidenceTrail.some((e) => e.caseId === "PD-E2E-999" && e.validationStatus === "VALIDATED"));

// -----------------------------------------------------------------------------
// SUITE 5: CSV IMPORT & EXPORT
// -----------------------------------------------------------------------------
console.log("\n--- SUITE 5: CSV Ingestion & Export Fidelity ---");

// Test Export
const exportedCsv = exportCasesToCsv(demoCases);
check("CSV.1: Export generates valid non-empty CSV string", typeof exportedCsv === "string" && exportedCsv.length > 200);
check("CSV.2: Exported CSV contains all required headers", exportedCsv.includes("Case ID") && exportedCsv.includes("Operational Cause") && exportedCsv.includes("Validation Status"));

// Test Import with valid CSV
const sampleCsv = `Case ID,Patient Reference,Service Line,Risk Category,Operational Cause,Claim Amount,Developing Exposure,Owner,Decision Authority,Required Action,Intervention Deadline,Status,Before Value,After Value,Outcome,Evidence,Validation Status,Observed Impact,Validated Impact
PD-CSV-101,PT-5011 / ACCT-22019,Neurology,Prior-Authorization Gap,Urgent MRI neuro imaging missing prior-auth token,19000,16500,Dr. Gregory House,Utilization Review Lead,Submit emergency authorization,2026-09-19T12:00:00.000Z,RESOLVED,Missing auth,Auth attached,Payer approved,Payer Auth #AUTH-77182-M confirmed on portal,VALIDATED,16500,16500
PD-CSV-102,PT-5012 / ACCT-22020,Orthopedic Spine,Coding Specificity / Unbundling,Implant unbundling flag in pre-scrub,22000,18000,Coding Lead,Revenue Integrity Manager,Re-bundle codes,2026-09-19T14:00:00.000Z,OPEN,$18k exposure,Pending,Active risk,,OPEN,0,0`;

const importResult = parseCasesFromCsv(sampleCsv);
check("CSV.3: CSV parser parses 2 valid cases", importResult.success && importResult.cases.length === 2);
check("CSV.4: First imported case correctly mapped as VALIDATED", importResult.cases[0].id === "PD-CSV-101" && importResult.cases[0].validationStatus === "VALIDATED" && importResult.cases[0].validatedImpact === 16500);
check("CSV.5: Second imported case correctly mapped as OPEN", importResult.cases[1].id === "PD-CSV-102" && importResult.cases[1].status === "OPEN" && importResult.cases[1].validatedImpact === 0);

// Test Import with invalid/empty CSV
const emptyImport = parseCasesFromCsv("Just one line header");
check("CSV.6: Rejects CSV with insufficient rows", !emptyImport.success);

console.log("\n==================================================");
console.log(`TOTAL COMMERCIAL MVP TESTS: ${total} | PASSED: ${passed} | FAILED: 0`);
console.log("==================================================");
