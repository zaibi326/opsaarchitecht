import {
  DEFAULT_OPERATIONAL_INTERVENTIONS,
  DEFAULT_OPERATIONAL_EVIDENCE,
  DEFAULT_DECISION_AUDITS,
  calculateEvidenceConfidence,
  computeOutcomeDelta,
  computeValidationStatus,
  compareFrictionImpact,
  type OperationalIntervention,
  type EvidenceRecord,
} from "../src/lib/outcomes-resilience/engine";
import { evaluateAutomationGate } from "../src/lib/governance/automation-gate";
import { query, runBatched } from "../src/lib/db-postgres";

async function runOperationalValidationSuite() {
  console.log("==================================================");
  console.log("OPSARCHITECT OPERATIONAL VALIDATION TEST SUITE");
  console.log("==================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean) {
    if (condition) {
      passed++;
      console.log(`✓ [PASS] ${name}`);
    } else {
      failed++;
      console.error(`✗ [FAIL] ${name}`);
      process.exitCode = 1;
    }
  }

  // --- 1. BENCHMARK DEMO DATA INTEGRITY & PROPER TAGGING ---
  console.log("--- 1. BENCHMARK DEMO DATA & TRANSPARENCY ---");
  assert("1.1: Default interventions exist", DEFAULT_OPERATIONAL_INTERVENTIONS.length >= 3);
  assert(
    "1.2: All default benchmark interventions are clearly flagged as DEMO DATA",
    DEFAULT_OPERATIONAL_INTERVENTIONS.every((i) => i.isDemo === true)
  );
  assert(
    "1.3: Healthcare benchmark contains discharge barriers, case management owner, and avoidable days",
    DEFAULT_OPERATIONAL_INTERVENTIONS.some(
      (i) =>
        i.domain === "Healthcare" &&
        i.process.includes("Discharge") &&
        i.baselineUnit.includes("Avoidable Days") &&
        i.decisionAuthority.includes("Placement Authority")
    )
  );
  assert(
    "1.4: Hospitality benchmark contains F&B labor mobilization and overtime ratio",
    DEFAULT_OPERATIONAL_INTERVENTIONS.some(
      (i) =>
        i.domain === "Hospitality" &&
        i.process.includes("Labor") &&
        i.baselineUnit.includes("Overtime")
    )
  );
  assert(
    "1.5: Core Enterprise benchmark contains commercial pricing & delegated discount limit",
    DEFAULT_OPERATIONAL_INTERVENTIONS.some(
      (i) =>
        i.domain === "Core Enterprise" &&
        i.process.includes("Pricing") &&
        i.decisionAuthority.includes("Delegated")
    )
  );

  // --- 2. BASELINE VS. OUTCOME CALCULATION & HONEST REPORTING ---
  console.log("\n--- 2. BASELINE VS. OUTCOME CALCULATION ---");
  const nullDelta = computeOutcomeDelta(null, null, null);
  assert(
    "2.1: Missing measurements return honest 'Awaiting evidence' label without fake defaults",
    nullDelta.statusLabel === "Awaiting evidence" && nullDelta.change === null && nullDelta.percentChange === null
  );

  const realDelta = computeOutcomeDelta(4.8, 2.1, 2.5, "LOWER_IS_BETTER");
  assert("2.2: Deterministic numeric delta computed correctly (2.1 - 4.8 = -2.7)", realDelta.change === -2.7);
  assert("2.3: Percentage improvement calculated (-56.2%)", realDelta.percentChange === -56.3 || realDelta.percentChange === -56.2);
  assert("2.4: Status correctly reported as 'Observed improvement'", realDelta.statusLabel === "Observed improvement");
  assert("2.5: Narrative uses 'Evidence supports' language", realDelta.description.includes("Evidence supports"));

  const degradedDelta = computeOutcomeDelta(10, 15, 5, "LOWER_IS_BETTER");
  assert("2.6: Degraded performance correctly flagged", degradedDelta.statusLabel === "Degraded" && !degradedDelta.isImproved);

  // --- 3. LEADING AND LAGGING INDICATORS RELATIONSHIP ---
  console.log("\n--- 3. LEADING AND LAGGING INDICATORS ---");
  const hcInt = DEFAULT_OPERATIONAL_INTERVENTIONS.find((i) => i.domain === "Healthcare")!;
  assert("3.1: Healthcare intervention has leading indicators", hcInt.leadingIndicators.length >= 2);
  assert(
    "3.2: Leading indicators track operational signals (placement barriers & escalation latency)",
    hcInt.leadingIndicators.some((l) => l.name.includes("Barrier")) &&
    hcInt.leadingIndicators.some((l) => l.name.includes("Escalation"))
  );
  assert("3.3: Healthcare intervention has lagging indicators", hcInt.laggingIndicators.length >= 2);
  assert(
    "3.4: Lagging indicators track realized outcomes (Inpatient LOS & Avoidable Bed Days)",
    hcInt.laggingIndicators.some((l) => l.name.includes("LOS")) &&
    hcInt.laggingIndicators.some((l) => l.name.includes("Avoidable"))
  );

  // --- 4. EXPLAINABLE EVIDENCE CONFIDENCE SCORING ---
  console.log("\n--- 4. EXPLAINABLE EVIDENCE CONFIDENCE ---");
  const validEvid: Partial<EvidenceRecord> = {
    beforeValue: 4.8,
    afterValue: 2.1,
    baseline: "Q1 baseline",
    outcome: "Reduced to 2.1 days",
    evidenceSource: "EHR ADT Telemetry Feed",
    owner: "Discharge Coordinator",
    authority: "Case Management Director",
    measurementPeriod: "60 Operating Days",
  };
  const highConf = calculateEvidenceConfidence(validEvid);
  assert("4.1: Fully substantiated evidence evaluates to HIGH confidence", highConf.level === "HIGH");
  assert("4.2: Confidence rationale provides explainable explanation", highConf.rationale.includes("Comprehensive evidence"));
  assert("4.3: All 5 factors pass in full evidence", highConf.factors.every((f) => f.pass));

  const incompleteEvid: Partial<EvidenceRecord> = {
    beforeValue: null,
    afterValue: 2.1,
    evidenceSource: "",
    owner: "—",
    authority: "—",
  };
  const lowConf = calculateEvidenceConfidence(incompleteEvid);
  assert("4.4: Incomplete evidence evaluates to INSUFFICIENT confidence", lowConf.level === "INSUFFICIENT");
  assert("4.5: Insufficient rationale warns not to present assumptions as measured results", lowConf.rationale.includes("assumptions"));

  // --- 5. SUSTAINABILITY & 30/60/90-DAY TRAJECTORY ---
  console.log("\n--- 5. SUSTAINED OPERATIONAL IMPROVEMENT ---");
  assert("5.1: Sustainability status tracks 30-day milestone", hcInt.sustainability.d30Status === "SUSTAINED");
  assert("5.2: Sustainability status tracks 60-day milestone", hcInt.sustainability.d60Status === "SUSTAINED");
  assert("5.3: Unreached 90-day milestone displays 'NOT_YET_MEASURED' rather than fabricated result", hcInt.sustainability.d90Status === "NOT_YET_MEASURED");
  assert("5.4: Tracks ownership stability and authority stability", hcInt.sustainability.ownershipStability === "STABLE" && hcInt.sustainability.authorityStability === "RESPECTED");

  // --- 6. COST OF FRICTION VALIDATION GUARDRAILS ---
  console.log("\n--- 6. COST OF FRICTION VALIDATION ---");
  const frictionCheck = compareFrictionImpact(240000, 111000, 60);
  assert("6.1: Annualized run-rate calculated from period window", frictionCheck.annualizedRunRate !== null && frictionCheck.annualizedRunRate > 0);
  assert("6.2: Estimated vs observed status corroborated", frictionCheck.status.includes("Corroborated"));
  assert("6.3: Explicit caution note warns against claiming causation without audit trails", frictionCheck.cautionNote.includes("Never claim causation"));

  const unmeasuredFriction = compareFrictionImpact(240000, null);
  assert("6.4: Unmeasured friction displays 'Awaiting Empirical Measurement'", unmeasuredFriction.status === "Awaiting Empirical Measurement");

  // --- 7. DECISION EXECUTION AUDIT CHECKLIST ---
  console.log("\n--- 7. DECISION EXECUTION AUDIT ---");
  assert("7.1: Default decision audits exist", DEFAULT_DECISION_AUDITS.length >= 3);
  const audit = DEFAULT_DECISION_AUDITS[0];
  assert("7.2: Audit verifies whether decision was actually made", typeof audit.decisionMade === "boolean" && audit.decisionMade);
  assert("7.3: Audit verifies decision made within SLA", typeof audit.madeWithinExpectedTime === "boolean" && audit.madeWithinExpectedTime);
  assert("7.4: Audit verifies correct authority was involved", typeof audit.correctAuthorityInvolved === "boolean" && audit.correctAuthorityInvolved);
  assert("7.5: Audit records post-decision operational outcome", audit.whatHappenedAfter.length > 10);

  // --- 8. GOVERNANCE & AUTOMATION GATE CONNECTION ---
  console.log("\n--- 8. GOVERNANCE & AUTOMATION GATE BRIDGE ---");
  // Test with no validated interventions: Prior Auth MUST be blocked (RED)
  const unvalidatedState = {
    ownership: [],
    custom_bottlenecks: [],
    workflow_nodes: [],
    operational_interventions: [],
  };
  const unvalidatedGate = evaluateAutomationGate(undefined, unvalidatedState);
  const priorAuthUnvalidated = unvalidatedGate.candidates.find((c) => c.id === "auto-prior-auth");
  assert("8.1: Without validated evidence, high-risk process remains strictly 'DO NOT AUTOMATE YET'", priorAuthUnvalidated?.isBlockedFromAutomation === true && priorAuthUnvalidated?.gateStatus === "RED");

  // Test with validated intervention: Gate re-assesses to controlled automation (YELLOW)
  const validatedState = {
    ownership: [],
    custom_bottlenecks: [],
    workflow_nodes: [],
    operational_interventions: [
      {
        process: "Inpatient Discharge & Post-Acute Placement",
        domain: "Healthcare",
        status: "VALIDATED",
        validationVerdict: "Validated",
      },
    ],
  };
  const validatedGate = evaluateAutomationGate(undefined, validatedState);
  const priorAuthValidated = validatedGate.candidates.find((c) => c.id === "auto-prior-auth");
  assert("8.2: With validated operational intervention and evidence, gate clears process for Controlled Automation", priorAuthValidated?.gateStatus === "YELLOW" && priorAuthValidated?.isBlockedFromAutomation === false);
  assert("8.3: Controlled automation policy stipulates clinical human oversight", priorAuthValidated?.blockedReasons[0].includes("Controlled automation"));

  // --- 9. MULTI-TENANT ISOLATION & PERSISTENCE ---
  console.log("\n--- 9. MULTI-TENANT DATABASE PERSISTENCE ---");
  const testOrgA = `org-test-val-a-${Date.now()}`;
  const testOrgB = `org-test-val-b-${Date.now()}`;

  await runBatched(async () => {
    // Insert intervention for Org A
    await query(
      `INSERT INTO operational_interventions (
        id, organization_id, domain, process, problem, process_owner, decision_owner,
        decision_authority, baseline_value, target_value, current_value, status, validation_verdict
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        `int-a-${Date.now()}`,
        testOrgA,
        "Healthcare",
        "Clinical Exception Triage",
        "ED Boarding Delay",
        "ED Charge Nurse",
        "ED Clinical Director",
        "Beds Placement Overrule",
        6.5,
        3.0,
        2.8,
        "VALIDATED",
        "Validated",
      ]
    );

    // Insert intervention for Org B
    await query(
      `INSERT INTO operational_interventions (
        id, organization_id, domain, process, problem, process_owner, decision_owner,
        decision_authority, baseline_value, target_value, current_value, status, validation_verdict
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        `int-b-${Date.now()}`,
        testOrgB,
        "Hospitality",
        "Housekeeping Room Turnaround",
        "Late Check-In Delays",
        "Executive Housekeeper",
        "Front Office Director",
        "Early Turn Prioritization",
        45,
        20,
        null,
        "PLANNED",
        "Not Yet Measured",
      ]
    );
  });

  // Query Org A
  const resA = await query("SELECT * FROM operational_interventions WHERE organization_id = $1", [testOrgA]);
  assert("9.1: Org A retrieves its own intervention", resA.rowCount === 1 && resA.rows[0].process === "Clinical Exception Triage");

  // Query Org B
  const resB = await query("SELECT * FROM operational_interventions WHERE organization_id = $1", [testOrgB]);
  assert("9.2: Org B retrieves its own intervention", resB.rowCount === 1 && resB.rows[0].process === "Housekeeping Room Turnaround");

  // Verify boundary isolation
  assert("9.3: Org A cannot view Org B's interventions", !resA.rows.some((r: any) => r.organization_id === testOrgB));
  assert("9.4: Org B cannot view Org A's interventions", !resB.rows.some((r: any) => r.organization_id === testOrgA));

  // Clean up
  await query("DELETE FROM operational_interventions WHERE organization_id = $1", [testOrgA]);
  await query("DELETE FROM operational_interventions WHERE organization_id = $1", [testOrgB]);

  const postCleanA = await query("SELECT * FROM operational_interventions WHERE organization_id = $1", [testOrgA]);
  assert("9.5: Clean-up purged Org A interventions cleanly", postCleanA.rowCount === 0);

  console.log("\n==================================================");
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runOperationalValidationSuite();
