import {
  evaluateDecisionGate,
  evaluateHospitalityCase,
  runStressTest,
  computeOperationalFingerprint,
  classifyFailureMode,
  getHospitalityCasesList,
} from "../src/lib/hospitality/engine";
import { HOSPITALITY_CASES } from "../src/lib/hospitality/cases";

async function runHospitalityTests() {
  console.log("==================================================");
  console.log("STARTING HOSPITALITY DECISION INTELLIGENCE SUITE");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName}`);
      failed++;
    }
  }

  // ----------------------------------------------------
  // TEST PHASE 1: CASE LIBRARY & 10-STAGE DECISION TRACE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 1: CANONICAL CASES & 10-STAGE DECISION TRACE ---");
  const cases = getHospitalityCasesList();
  assert(cases.length === 5, "Loaded all 5 Charles Tan canonical cases");

  cases.forEach((c) => {
    assert(c.caseNumber >= 1 && c.caseNumber <= 5, `Case ${c.caseNumber} has valid numbering`);
    assert(typeof c.title === "string" && c.title.length > 5, `Case ${c.caseNumber} has title`);
    assert(
      ["RECOMMEND", "ESCALATE", "HUMAN_OVERRIDE_REQUIRED", "ABSTAIN"].includes(
        c.evaluation.gateResult.decision_status,
      ),
      `Case ${c.caseNumber} has valid 4-state decision status (${c.evaluation.gateResult.decision_status})`,
    );
    assert(
      c.evaluation.decisionTrace.steps.length === 10,
      `Case ${c.caseNumber} contains full 10-stage Decision Trace`,
    );

    // Verify 10 stages sequence
    const stages = c.evaluation.decisionTrace.steps.map((s) => s.stage);
    const expectedStages = [
      "SIGNAL",
      "CONTEXT",
      "CONFIDENCE",
      "OWNERSHIP",
      "AUTHORITY",
      "DECISION",
      "ACTION",
      "OUTCOME",
      "FEEDBACK",
      "LEARNING",
    ];
    assert(
      JSON.stringify(stages) === JSON.stringify(expectedStages),
      `Case ${c.caseNumber} trace strictly follows Signal -> Context -> Confidence -> Ownership -> Authority -> Decision -> Action -> Outcome -> Feedback -> Learning`,
    );
  });

  // ----------------------------------------------------
  // TEST PHASE 2: CASE 1 — F&B CAPACITY VS HIGH-OCCUPANCY
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 2: CASE 1 — F&B CAPACITY VS HIGH OCCUPANCY ---");
  const case1 = evaluateHospitalityCase("case-1-fb-capacity-vs-occupancy");
  assert(case1.baseline.occupancyPercent === 94, "Case 1 baseline is 94% occupancy");
  assert(case1.evaluation.gateResult.decision_status === "ESCALATE", "Case 1 produces ESCALATE status");
  assert(
    case1.evaluation.costOfInaction.marginImpact.laborOverrunAmount > 0,
    "Case 1 calculates labor overrun from wholesale breakfast surge (+28%)",
  );
  assert(
    case1.evaluation.costOfInaction.guestImpact.vipImpactCount > 0,
    "Case 1 flags VIP / long-stay guests impacted by queue backlog",
  );

  // ----------------------------------------------------
  // TEST PHASE 3: CASE 2 — HOUSEKEEPING VS LATE CHECKOUT / VIP
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 3: CASE 2 — HOUSEKEEPING VS LATE CHECKOUT / VIP ---");
  const case2 = evaluateHospitalityCase("case-2-housekeeping-vs-late-checkout");
  assert(
    case2.evaluation.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Case 2 enforces HUMAN_OVERRIDE_REQUIRED due to 12 late checkouts vs 14 VIP arrivals",
  );
  assert(
    case2.evaluation.gateResult.blockers.some((b) => b.toLowerCase().includes("physical") || b.toLowerCase().includes("pms")),
    "Case 2 identifies physical room turnaround & maintenance blockers",
  );
  assert(
    case2.evaluation.gateResult.decision_owner.includes("Front Office") &&
      case2.evaluation.gateResult.authority_owner.includes("Housekeeper"),
    "Case 2 maps distinct decision owner and cross-department authority owner",
  );

  // ----------------------------------------------------
  // TEST PHASE 4: CASE 3 — GHOST PICKUP / DEMAND ANOMALY
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 4: CASE 3 — GHOST PICKUP / DEMAND ANOMALY ---");
  const case3 = evaluateHospitalityCase("case-3-ghost-pickup-corporate-squeeze");
  assert(
    case3.evaluation.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Case 3 blocks blind automated rate reduction",
  );
  assert(
    case3.evaluation.costOfInaction.estimatedCostOfInaction >= 40000,
    "Case 3 quantifies cost of yield dilution (£42,000)",
  );

  // ----------------------------------------------------
  // TEST PHASE 5: CASE 4 — 4-WAY ROOM STATUS RECONCILIATION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 5: CASE 4 — 4-WAY ROOM STATUS RECONCILIATION ---");
  const case4 = evaluateHospitalityCase("case-4-room-status-reconciliation");
  assert(case4.evaluation.gateResult.decision_status === "ABSTAIN", "Case 4 ABSTAINS when PMS VC conflicts with Engineering lockout");
  assert(
    case4.evaluation.gateResult.confidence_score <= 35,
    "Case 4 confidence drops below 35% on contradictory telemetry",
  );
  assert(
    case4.evaluation.gateResult.human_action_required === true,
    "Case 4 mandates human intervention before room key release",
  );

  // Test dynamic 4-way reconciliation gate helper
  const reconciledGate = evaluateDecisionGate({
    pmsStatus: "VACANT_CLEAN",
    housekeepingStatus: "INSPECTION_PENDING",
    maintenanceStatus: "OPEN_LOCKOUT",
  });
  assert(reconciledGate.decision_status === "ABSTAIN", "Decision gate ABSTAINS on uninspected physical room with open lockout");

  const cleanGate = evaluateDecisionGate({
    pmsStatus: "VACANT_CLEAN",
    housekeepingStatus: "CLEAN_VERIFIED",
    maintenanceStatus: "CLEAR",
    missingContext: false,
    conflictingSignals: false,
  });
  assert(cleanGate.decision_status === "RECOMMEND", "Decision gate RECOMMENDS when all 4 physical signals align cleanly");

  // ----------------------------------------------------
  // TEST PHASE 6: CASE 5 — NO-SHOW POLICY EXCEPTION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 6: CASE 5 — NO-SHOW POLICY EXCEPTION ---");
  const case5 = evaluateHospitalityCase("case-5-no-show-cancellation-context");
  assert(
    case5.evaluation.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Case 5 triggers HUMAN_OVERRIDE_REQUIRED on severe weather corporate MSA exception",
  );
  assert(
    case5.evaluation.costOfInaction.estimatedCostOfInaction >= 40000,
    "Case 5 protects corporate account relationship value (£140,000)",
  );

  // ----------------------------------------------------
  // TEST PHASE 7: FAILURE MODE ENGINE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 7: FAILURE MODE ENGINE ---");
  const fSignal = classifyFailureMode({ hasCorruptSignal: true });
  assert(fSignal === "SIGNAL_FAILURE", "Classifies SIGNAL_FAILURE");

  const fContext = classifyFailureMode({ missingMarketContext: true });
  assert(fContext === "CONTEXT_FAILURE", "Classifies CONTEXT_FAILURE");

  const fOwner = classifyFailureMode({ unassignedOwner: true });
  assert(fOwner === "OWNERSHIP_FAILURE", "Classifies OWNERSHIP_FAILURE");

  const fAuth = classifyFailureMode({ conflictingAuthority: true });
  assert(fAuth === "AUTHORITY_FAILURE", "Classifies AUTHORITY_FAILURE");

  const fSync = classifyFailureMode({ desynchronizedSystems: true });
  assert(fSync === "DATA_SYNC_FAILURE", "Classifies DATA_SYNC_FAILURE");

  const fOverride = classifyFailureMode({ humanOverrideInvoked: true });
  assert(fOverride === "HUMAN_OVERRIDE", "Classifies HUMAN_OVERRIDE");

  const fPolicy = classifyFailureMode({ policyExceptionRequested: true });
  assert(fPolicy === "POLICY_EXCEPTION", "Classifies POLICY_EXCEPTION");

  // ----------------------------------------------------
  // TEST PHASE 8: OPERATIONAL FINGERPRINT
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 8: OPERATIONAL FINGERPRINT ---");
  const fingerprint = computeOperationalFingerprint("test-org-hotel-1");
  assert(typeof fingerprint.metrics.decisionLatencyMinutes === "number", "Tracks decision latency");
  assert(typeof fingerprint.metrics.roomReleaseLatencyMinutes === "number", "Tracks room release latency");
  assert(typeof fingerprint.metrics.fbCapacityPressureIndex === "number", "Tracks F&B capacity pressure");
  assert(Array.isArray(fingerprint.learnedBehaviorRules) && fingerprint.learnedBehaviorRules.length >= 5, "Stores institutional learned rules");

  // ----------------------------------------------------
  // TEST PHASE 9: STRESS TEST SIMULATOR LAB
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 9: STRESS TEST SIMULATOR LAB ---");
  const stressOutput = runStressTest({
    occupancyPercent: 94,
    demandVelocityIndex: 130,
    fbCapacityPerHour: 250,
    laborAvailabilityPercent: 75,
    roomReadinessSpeedMinutes: 50,
    maintenanceBacklogCount: 6,
    pickupPaceVariancePercent: -15,
    eventContextShiftDays: 7,
    vipGuestRatioPercent: 15,
    responseLatencyMinutes: 40,
    decisionConfidenceThreshold: 75,
    humanOverrideAvailable: true,
  });

  assert(stressOutput.current_signal.capacityPressureRatio > 1.2, "Stress test calculates capacity pressure ratio correctly");
  assert(stressOutput.economic_impact.operationalOverrun > 0, "Stress test projects labor and capacity overruns");
  assert(stressOutput.cost_of_inaction.estimatedCostOfInaction > 0, "Stress test computes Cost of Inaction");
  assert(stressOutput.contextual_interpretation.demandType === "DELAYED_DEMAND", "Stress test recognizes DELAYED_DEMAND under event shift");
  assert(stressOutput.human_override.required === true, "Stress test flags mandatory human override under high friction");

  console.log("==================================================");
  console.log(`HOSPITALITY TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runHospitalityTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
