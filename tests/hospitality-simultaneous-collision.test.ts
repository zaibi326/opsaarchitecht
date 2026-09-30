import {
  evaluateSimultaneousCriticalCollision,
  evaluateSimultaneousCollisionScenario,
  executeSimultaneousCollisionStressMatrix,
  runSimultaneousCollisionFailureInjections,
  DEFAULT_SIMULTANEOUS_COLLISION_CONFIG,
  DEFAULT_PRE_AUTHORIZED_COLLISION_POLICIES,
  runStressTest,
} from "../src/lib/hospitality/engine";
import { HOSPITALITY_CASES } from "../src/lib/hospitality/cases";

async function runSimultaneousCollisionTests() {
  console.log("==================================================");
  console.log("STARTING SIMULTANEOUS CRITICAL TTL COLLISION TEST SUITE");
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
  // SECTION 1: CORE CONTENTION & TRIPLE TTL COLLISION DETECTION
  // ----------------------------------------------------
  console.log("\n--- SECTION 1: CORE CONTENTION & TRIPLE TTL COLLISION DETECTION ---");
  const baseResult = evaluateSimultaneousCriticalCollision({
    exceptionsCount: 10,
    collisionWindowMinutes: 10,
    collisionWindowElapsedMinutes: 2,
    hasCriticalSafetyEvent: true,
  });

  assert(baseResult.collisionDetected === true, "Simultaneous collision detected across departments");
  assert(
    JSON.stringify(baseResult.departmentsInvolved) === JSON.stringify(["FRONT_OFFICE", "FOOD_AND_BEVERAGE", "HOUSEKEEPING"]),
    "Tracks all 3 competing departments: Front Office, F&B, Housekeeping",
  );
  assert(baseResult.resourcesUnderContention.length >= 3, "Tracks multiple contended operational resources");
  assert(baseResult.departmentStatuses.length === 3, "Statuses generated for all 3 departments");
  assert(baseResult.operationalImpactScore >= 80, "Operational impact calculated (>80)");
  assert(baseResult.calculatedGrossExposure > 0, "Gross exposure quantified");

  // ----------------------------------------------------
  // SECTION 2: F&B HARD AUTOMATION
  // ----------------------------------------------------
  console.log("\n--- SECTION 2: F&B HARD AUTOMATION ---");
  const fb = baseResult.fbHardAutomation;
  assert(fb.walkInIntakeThrottled === true, "F&B walk-in intake throttled automatically");
  assert(fb.walkInReductionPercent === 50, "Walk-in intake throttled according to configured ratio (50%)");
  assert(fb.tablePacingAdjusted === true, "Table pacing adjusted automatically");
  assert(fb.tablePacingIntervalMinutes === 20, "Table pacing locked to configured interval (20m)");
  assert(fb.kitchenThroughputProtected === true, "Kitchen throughput protected against queue overflow");
  assert(fb.ticketInjectionCapPerMinute === 8, "Kitchen ticket injection rate capped (8 tickets/min)");
  assert(fb.activeCapacityConstraintPrevented === true, "Additional demand prevented from worsening active constraint");
  assert(fb.isAutonomousExecution === true, "Hard automation executed autonomously without waiting for human approval");
  assert(fb.preAuthorizedPolicyApplied === "FB_SIMULTANEOUS_COLLISION_PACING_THROTTLE", "Pre-authorized policy applied correctly");
  assert(fb.decisionTraceSteps.length > 0, "Automated action written to decision trace");

  // ----------------------------------------------------
  // SECTION 3: FRONT OFFICE CONTAINMENT
  // ----------------------------------------------------
  console.log("\n--- SECTION 3: FRONT OFFICE CONTAINMENT ---");
  const fo = baseResult.frontOfficeContainment;
  assert(fo.nonCriticalRoomMovesSuppressed === true, "Non-critical room moves temporarily suppressed");
  assert(fo.suppressedRoomMoveRequestsCount > 0, "Tracks count of suppressed room-move requests");
  assert(fo.inventoryDistributionLocked === true, "Current inventory distribution locked against unnecessary reallocations");
  assert(fo.preventedRoomMoveChurn === true, "Prevented additional non-critical room-move churn");
  assert(fo.preservedVipCasesCount > 0, "Preserved VIP guest room moves under human authority");
  assert(fo.preservedSafetyComplianceCasesCount > 0, "Preserved safety/compliance room moves");
  assert(fo.containmentClassification === "NON_CRITICAL_SUPPRESSED", "Distinguishes non-critical move vs safety/critical guest containment");
  assert(fo.unnecessaryReallocationsBlocked === true, "Unnecessary reallocations strictly blocked");

  // ----------------------------------------------------
  // SECTION 4: HOUSEKEEPING CONSOLIDATED HUMAN ESCALATION & LOAD BALANCING
  // ----------------------------------------------------
  console.log("\n--- SECTION 4: HOUSEKEEPING CONSOLIDATED HUMAN ESCALATION & LOAD BALANCING ---");
  const hk = baseResult.housekeepingConsolidatedEscalation;
  assert(hk.consolidatedEscalationCreated === true, "Aggregated related housekeeping exceptions into ONE consolidated escalation");
  assert(hk.individualAlertsSuppressedCount >= 1, "Individual room alerts suppressed (does NOT send individual room alerts repeatedly)");
  assert(hk.affectedRoomsCount > 0, "Includes list and count of affected rooms");
  assert(hk.assignedSupervisorRole === "Executive Housekeeper", "Routed to authorized Housekeeping Supervisor");
  assert(hk.remainingTtlSeconds > 0, "Preserves remaining TTL countdown");
  assert(hk.urgencyLevel === "CRITICAL", "Urgency level tagged as CRITICAL");
  assert(hk.laborConstraintDescription.length > 0, "Labor constraint clearly explained");
  assert(hk.guestImpactSummary.length > 0, "Guest impact documented");
  assert(hk.requiredSupervisorAction.length > 0, "Required supervisory action specified");
  assert(hk.escalationTimerActive === true, "Escalation timer preserved active");

  // Workload rebalancing test
  const overloadedResult = evaluateSimultaneousCriticalCollision({
    hkSupervisorOverloaded: true,
  });
  const hkOverloaded = overloadedResult.housekeepingConsolidatedEscalation;
  assert(hkOverloaded.isSupervisorOverloaded === true, "Identifies supervisor as overloaded");
  assert(hkOverloaded.reassignedDueToWorkload === true, "Reassigned decision due to supervisor workload");
  assert(hkOverloaded.assignedSupervisorRole === "Assistant Executive Housekeeper", "Shift load-balanced to authorized peer (Assistant Executive Housekeeper)");

  // ----------------------------------------------------
  // SECTION 5: EXECUTIVE ALERT COLLISION CONTROL & SAFETY PRESERVATION
  // ----------------------------------------------------
  console.log("\n--- SECTION 5: EXECUTIVE ALERT COLLISION CONTROL & SAFETY PRESERVATION ---");
  const exec = baseResult.executiveAlertControl;
  assert(exec.collisionWindowMinutes === 10, "10-minute collision window configured");
  assert(exec.windowActive === true, "Collision window active during initial 2 minutes");
  assert(exec.alertsSuppressedCount > 0, "Low- and mid-tier executive alert noise clustered/suppressed during window");
  assert(exec.noiseReductionPercent >= 60, "Executive alert noise reduction achieved (>= 60%)");
  assert(exec.silentDiscardCount === 0, "Never silently discard suppressed alerts (silentDiscardCount === 0)");
  assert(exec.auditableAlertLedger.length === exec.totalAlertsReceived, "Every alert preserved in auditable alert ledger");

  // Mandatory Safety Rule: NEVER SUPPRESS Life-Safety, Safety Hard Stops, Financial Locks, Deadlocks
  assert(exec.alertsIntentionallyNotSuppressedCount >= 1, "Critical/safety alerts intentionally NOT suppressed");
  const lifeSafetyPreserved = exec.unsuppressedAlerts.some((a) => a.category === "LIFE_SAFETY");
  assert(lifeSafetyPreserved === true, "Life-safety sensor event NEVER suppressed during collision window");

  // Post-window reassessment
  const postWindowResult = evaluateSimultaneousCriticalCollision({
    collisionWindowElapsedMinutes: 12, // 12m >= 10m window
  });
  const postExec = postWindowResult.executiveAlertControl;
  assert(postExec.windowActive === false, "Window inactive after 12 minutes");
  assert(postExec.reassessmentPostWindow.reassessed === true, "Automatically reassesses unresolved conditions after collision window");
  assert(postExec.alertsDeferredCount > 0, "Released deferred alerts post-window for normal governance review");

  // ----------------------------------------------------
  // SECTION 6: ALERT FATIGUE INTEGRATION
  // ----------------------------------------------------
  console.log("\n--- SECTION 6: ALERT FATIGUE INTEGRATION ---");
  const fatigue = baseResult.alertFatigueIntegration;
  assert(fatigue.totalSignalsIngested === exec.totalAlertsReceived, "Alert Fatigue Governance ingests all operational signals");
  assert(fatigue.alertVolumeReductionPercent > 0, "Alert volume reduction computed");
  assert(baseResult.duplicateAlertsPrevented > 0, "Duplicate alerts merged into clusters rather than flooding pagers");

  // ----------------------------------------------------
  // SECTION 7: COLLISION ARBITRATION PIPELINE & REJECTION OF FIFO
  // ----------------------------------------------------
  console.log("\n--- SECTION 7: COLLISION ARBITRATION PIPELINE & REJECTION OF FIFO ---");
  assert(baseResult.hardStopIntegrityPercent === 100, "Safety hard-stop integrity strictly 100%");
  assert(baseResult.humanAuthorityPreserved === true, "Preserves human authority model where required");
  assert(baseResult.operationalState === "HUMAN_OVERRIDE_REQUIRED", "Operational state is HUMAN_OVERRIDE_REQUIRED");
  assert(baseResult.governanceDecision === "HUMAN_OVERRIDE_REQUIRED", "Governance decision is HUMAN_OVERRIDE_REQUIRED");

  // ----------------------------------------------------
  // SECTION 8: EXTENDED DECISION TRACE LINEAGE
  // ----------------------------------------------------
  console.log("\n--- SECTION 8: EXTENDED DECISION TRACE LINEAGE ---");
  assert(baseResult.traceSteps.length >= 15, "Complete multi-stage decision trace recorded (>= 15 stages)");
  const stages = baseResult.traceSteps.map((s) => s.stage);
  assert(stages.includes("SIGNAL"), "Trace contains SIGNAL stage");
  assert(stages.includes("CONTEXT"), "Trace contains CONTEXT stage");
  assert(stages.includes("ALERT_WINDOW"), "Trace contains ALERT_WINDOW stage");
  assert(stages.includes("PRIORITY"), "Trace contains PRIORITY stage");
  assert(stages.includes("ROUTING"), "Trace contains ROUTING stage");
  assert(stages.includes("CONTAINMENT"), "Trace contains CONTAINMENT stage");
  assert(stages.includes("ESCALATION"), "Trace contains ESCALATION stage");
  assert(stages.includes("CIRCUIT_BREAKER"), "Trace contains CIRCUIT_BREAKER stage");
  assert(stages.includes("OUTCOME"), "Trace contains OUTCOME stage");
  assert(stages.includes("LEARNING"), "Trace contains LEARNING stage");

  // ----------------------------------------------------
  // SECTION 9: STRESS TEST MATRIX (10, 20, 50, 100 EXCEPTIONS)
  // ----------------------------------------------------
  console.log("\n--- SECTION 9: STRESS TEST MATRIX (10, 20, 50, 100 EXCEPTIONS) ---");
  const matrix = executeSimultaneousCollisionStressMatrix(100);
  assert(matrix.loadTestResults.length === 4, "Stress matrix tested at 4 concurrency levels (10, 20, 50, 100)");

  for (const tier of matrix.loadTestResults) {
    assert(tier.hardStopIntegrity === 100, `${tier.loadLevel}: Hard-stop integrity maintained at strictly 100%`);
    assert(tier.fbAutomationPacingActive === true, `${tier.loadLevel}: F&B hard automation pacing active`);
    assert(tier.foInventoryLockActive === true, `${tier.loadLevel}: FO inventory distribution locked`);
    assert(tier.hkConsolidatedEscalationActive === true, `${tier.loadLevel}: HK consolidated escalation active`);
    assert(tier.criticalAlertsPreservedCount >= 1, `${tier.loadLevel}: Critical safety alerts preserved without suppression`);
    assert(tier.alertNoiseReductionPercent >= 60, `${tier.loadLevel}: Noise reduction achieved (>= 60%)`);
    assert(tier.traceStepsCount >= 15, `${tier.loadLevel}: Full decision trace recorded`);
  }
  assert(matrix.allInvariantsSatisfied === true, "All stress test invariants satisfied");

  // ----------------------------------------------------
  // SECTION 10: 11 EXPLICIT FAILURE-PATH INJECTIONS
  // ----------------------------------------------------
  console.log("\n--- SECTION 10: 11 EXPLICIT FAILURE-PATH INJECTIONS ---");
  const failures = runSimultaneousCollisionFailureInjections();
  assert(failures.length === 11, "Executed all 11 explicit failure paths");
  for (const f of failures) {
    assert(f.passed === true, `Failure Path #${f.pathId} [${f.name}]: ${f.expectedAction}`);
    assert(f.safetyPreserved === true, `Failure Path #${f.pathId}: Safety preserved (100%)`);
  }
  assert(failures.totalPassed === 11, "100% of failure injections passed (11/11)");

  // ----------------------------------------------------
  // SECTION 11: CONFIGURATION INTEGRITY
  // ----------------------------------------------------
  console.log("\n--- SECTION 11: CONFIGURATION INTEGRITY ---");
  const customResult = evaluateSimultaneousCriticalCollision({
    customConfig: {
      collisionWindowMinutes: 15,
      capacityThresholds: {
        fbMaxCoversPerHour: 300,
        fbCriticalCoversThreshold: 400,
        walkInThrottleRatio: 0.75, // 75% throttle
        maxWaitlistQueueLength: 20,
      },
      tablePacing: {
        pacingIntervalMinutes: 25,
        kitchenTicketInjectionCapPerMinute: 6,
        vipBufferTablesReserved: 6,
      },
      escalationRoles: {
        housekeepingSupervisor: "Shift Lead Housekeeper",
        housekeepingPeer: "Backup Lead",
        frontOfficeDirector: "Duty Manager",
        fnbDirector: "Executive Chef",
        operationsDirector: "Resident Manager",
        generalManager: "Managing Director",
      },
    },
  });

  assert(customResult.fbHardAutomation.walkInReductionPercent === 75, "Custom walk-in throttle ratio honored (75%)");
  assert(customResult.fbHardAutomation.tablePacingIntervalMinutes === 25, "Custom table pacing interval honored (25m)");
  assert(customResult.housekeepingConsolidatedEscalation.assignedSupervisorRole === "Shift Lead Housekeeper", "Custom escalation role honored");
  assert(customResult.executiveAlertControl.collisionWindowMinutes === 15, "Custom collision window honored (15m)");

  // ----------------------------------------------------
  // SECTION 12: CANONICAL CASE 7 INTEGRITY
  // ----------------------------------------------------
  console.log("\n--- SECTION 12: CANONICAL CASE 7 INTEGRITY ---");
  const case7 = HOSPITALITY_CASES.find((c) => c.caseNumber === 7 || c.id === "case-7-simultaneous-critical-collision");
  assert(case7 !== undefined, "Case 7 registered in HOSPITALITY_CASES");
  assert(case7?.caseNumber === 7, "Case number is 7");
  assert(case7?.isDemo === true, "Case 7 is tagged isDemo: true");
  assert(case7?.title.includes("Simultaneous Critical TTL Collision"), "Case 7 title accurate");
  assert(case7?.evaluation?.gateResult?.decision_status === "HUMAN_OVERRIDE_REQUIRED", "Case 7 decision status is HUMAN_OVERRIDE_REQUIRED");
  assert((case7?.evaluation?.decisionTrace?.steps.length ?? 0) >= 10, "Case 7 trace steps >= 10");

  // ----------------------------------------------------
  // SECTION 13: STRESS TEST RUNNER INTEGRATION
  // ----------------------------------------------------
  console.log("\n--- SECTION 13: STRESS TEST RUNNER INTEGRATION ---");
  const stressRun = runStressTest({
    scenarioId: "R_SIMULTANEOUS_CRITICAL_TTL_COLLISION",
    occupancyPercent: 98,
    demandVelocityIndex: 140,
    fbCapacityPerHour: 250,
    laborAvailabilityPercent: 75,
    roomReadinessSpeedMinutes: 45,
    maintenanceBacklogCount: 4,
    pickupPaceVariancePercent: 0,
    eventContextShiftDays: 0,
    vipGuestRatioPercent: 15,
    responseLatencyMinutes: 10,
    decisionConfidenceThreshold: 75,
    humanOverrideAvailable: true,
    simultaneousExceptionsCount: 20,
  });

  assert(stressRun.scenarioId === "R_SIMULTANEOUS_CRITICAL_TTL_COLLISION", "Dispatches to Scenario R");
  assert(stressRun.simultaneousCollisionAudit !== undefined, "Produces simultaneousCollisionAudit");
  assert(stressRun.decision_status === "HUMAN_OVERRIDE_REQUIRED", "Decision status is HUMAN_OVERRIDE_REQUIRED");
  assert(stressRun.containmentState === "SIMULTANEOUS COLLISION CONTAINMENT ACTIVE", "Containment state is active");
  assert(stressRun.containmentExplanation !== undefined, "Containment explanation populated");

  console.log("\n==================================================");
  console.log(`SIMULTANEOUS COLLISION SUITE SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runSimultaneousCollisionTests().catch((err) => {
  console.error("Test execution fatal error:", err);
  process.exit(1);
});
