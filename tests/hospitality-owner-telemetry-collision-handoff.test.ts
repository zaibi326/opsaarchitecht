import {
  calculateOwnerWorkloadTelemetry,
  calculateLaborPoolStrain,
  detectFbToFrontOfficeCollision,
  evaluateCascadeProtection,
  executeGracefulHandoffToFrontOffice,
  evaluateFbFoCollisionHandoff,
  evaluateFbFoCollisionStressScenario,
  runFbFoCollisionFailureInjections,
  buildSeverityWeightedMasterQueue,
  runStressTest,
  DEFAULT_ORGANIZATIONAL_DECISION_OWNERS,
} from "../src/lib/hospitality/engine";
import {
  FbOperationalSignal,
  FrontOfficeOperationalSignal,
  DecisionOwnerCapacity,
  StressTestScenario,
} from "../src/lib/hospitality/types";

async function runOwnerTelemetryAndCollisionHandoffTests() {
  console.log("==================================================");
  console.log("STARTING OWNER WORKLOAD TELEMETRY & F&B / FO COLLISION HANDOFF TEST SUITE");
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
  // SECTION 1: OWNER WORKLOAD TELEMETRY & CAPACITY FORMULAS
  // ----------------------------------------------------
  console.log("\n--- SECTION 1: OWNER WORKLOAD TELEMETRY & CAPACITY FORMULAS ---");

  // 1.1 Configured capacity ceiling retrieval from default organizational registry
  const dmBase = calculateOwnerWorkloadTelemetry("Duty Manager Marcus Vance", []);
  assert(dmBase.maxConcurrentDecisions === 5, "Duty Manager has default configured capacity ceiling of 5");
  assert(dmBase.activeDecisionCount === 0, "Empty live queue results in 0 active decisions");
  assert(dmBase.remainingCapacity === 5, "Remaining capacity is 5 when active is 0");
  assert(dmBase.utilizationPercent === 0, "Utilization is 0% when active is 0");
  assert(dmBase.workloadState === "AVAILABLE", "Workload state is AVAILABLE when active is 0");
  assert(dmBase.capacityCeilingDisplay === "0 / 5", "Capacity ceiling display formats as '0 / 5'");

  // 1.2 Utilization formula & discrete workload states
  // AVAILABLE (< 50%)
  const telemAvail = calculateOwnerWorkloadTelemetry(
    "Duty Manager Marcus Vance",
    [{ currentDecisionOwner: "Duty Manager Marcus Vance" }],
    { "Duty Manager Marcus Vance": { maxConcurrentDecisions: 5 } as any }
  );
  assert(telemAvail.utilizationPercent === 20, "1 / 5 = 20% utilization");
  assert(telemAvail.remainingCapacity === 4, "Remaining capacity is 4");
  assert(telemAvail.workloadState === "AVAILABLE", "State is AVAILABLE at 20% utilization (<50%)");

  // NORMAL (50% to < 70%)
  const telemNormal = calculateOwnerWorkloadTelemetry(
    "Duty Manager Marcus Vance",
    [
      { currentDecisionOwner: "Duty Manager Marcus Vance" },
      { currentDecisionOwner: "Duty Manager Marcus Vance" },
      { currentDecisionOwner: "Duty Manager Marcus Vance" },
    ],
    { "Duty Manager Marcus Vance": { maxConcurrentDecisions: 5 } as any }
  );
  assert(telemNormal.utilizationPercent === 60, "3 / 5 = 60% utilization");
  assert(telemNormal.remainingCapacity === 2, "Remaining capacity is 2");
  assert(telemNormal.workloadState === "NORMAL", "State is NORMAL at 60% utilization (50-69%)");

  // BUSY (70% to < 80%)
  const telemBusy = calculateOwnerWorkloadTelemetry(
    "Operations Manager Elena Rostova",
    [
      { currentDecisionOwner: "Operations Manager Elena Rostova" },
      { currentDecisionOwner: "Operations Manager Elena Rostova" },
      { currentDecisionOwner: "Operations Manager Elena Rostova" },
    ],
    { "Operations Manager Elena Rostova": { maxConcurrentDecisions: 4 } as any }
  );
  assert(telemBusy.utilizationPercent === 75, "3 / 4 = 75% utilization");
  assert(telemBusy.remainingCapacity === 1, "Remaining capacity is 1");
  assert(telemBusy.workloadState === "BUSY", "State is BUSY at 75% utilization (70-79%)");

  // NEAR_CAPACITY (80% to < 100%) - Target requirement example: active 4 / max 5 = 80%, remaining 1
  const telemNearCap = calculateOwnerWorkloadTelemetry(
    "Duty Manager Marcus Vance",
    Array.from({ length: 4 }, () => ({ currentDecisionOwner: "Duty Manager Marcus Vance" })),
    { "Duty Manager Marcus Vance": { maxConcurrentDecisions: 5 } as any }
  );
  assert(telemNearCap.activeDecisionCount === 4, "Active decision count is 4");
  assert(telemNearCap.maxConcurrentDecisions === 5, "Max capacity ceiling is 5");
  assert(telemNearCap.utilizationPercent === 80, "4 / 5 = 80% utilization matches specification");
  assert(telemNearCap.remainingCapacity === 1, "Remaining capacity is 1 matches specification");
  assert(telemNearCap.workloadState === "NEAR_CAPACITY", "State is NEAR_CAPACITY at 80% utilization");
  assert(telemNearCap.capacityCeilingDisplay === "4 / 5", "Ceiling display shows '4 / 5'");

  // AT_CAPACITY (100%)
  const telemAtCap = calculateOwnerWorkloadTelemetry(
    "Duty Manager Marcus Vance",
    Array.from({ length: 5 }, () => ({ currentDecisionOwner: "Duty Manager Marcus Vance" })),
    { "Duty Manager Marcus Vance": { maxConcurrentDecisions: 5 } as any }
  );
  assert(telemAtCap.utilizationPercent === 100, "5 / 5 = 100% utilization");
  assert(telemAtCap.remainingCapacity === 0, "Remaining capacity is 0");
  assert(telemAtCap.workloadState === "AT_CAPACITY", "State is AT_CAPACITY at 100% utilization");

  // OVERLOADED (> 100%)
  const telemOver = calculateOwnerWorkloadTelemetry(
    "Duty Manager Marcus Vance",
    Array.from({ length: 7 }, () => ({ currentDecisionOwner: "Duty Manager Marcus Vance" })),
    { "Duty Manager Marcus Vance": { maxConcurrentDecisions: 5 } as any }
  );
  assert(telemOver.utilizationPercent === 140, "7 / 5 = 140% utilization");
  assert(telemOver.remainingCapacity === 0, "Remaining capacity clamped to 0 when overloaded");
  assert(telemOver.workloadState === "OVERLOADED", "State is OVERLOADED at >100% utilization");

  // 1.3 Zero Capacity Ceiling Edge Case (division by zero protection)
  const telemZero = calculateOwnerWorkloadTelemetry(
    "Night Auditor",
    [{ currentDecisionOwner: "Night Auditor" }],
    { "Night Auditor": { maxConcurrentDecisions: 0 } as any }
  );
  assert(telemZero.utilizationPercent === 999, "Zero capacity with active decision flags 999% utilization");
  assert(telemZero.workloadState === "OVERLOADED", "Zero capacity owner flagged as OVERLOADED");
  assert(telemZero.remainingCapacity === 0, "Remaining capacity is 0");

  // 1.4 Pending Escalations and Approaching TTL expirations (< 180s)
  const telemTtl = calculateOwnerWorkloadTelemetry(
    "Duty Manager Marcus Vance",
    [
      { currentDecisionOwner: "Duty Manager Marcus Vance", ttlRemainingSeconds: 60, operationalState: "PENDING_ESCALATION" },
      { currentDecisionOwner: "Duty Manager Marcus Vance", ttlRemainingSeconds: 150, operationalState: "PENDING_HUMAN_DECISION" },
      { currentDecisionOwner: "Duty Manager Marcus Vance", ttlRemainingSeconds: 500, operationalState: "AUTHORIZED_AUTOMATION_ACTIVE" },
      { currentDecisionOwner: "Duty Manager Marcus Vance", ttlRemainingSeconds: 100, operationalState: "DEADLOCK_HUMAN_RESOLUTION_REQUIRED" },
    ]
  );
  assert(telemTtl.approachingTtlExpirations === 3, "Correctly identifies 3 decisions with TTL <= 180s");
  assert(telemTtl.pendingEscalations === 3, "Correctly identifies 3 pending escalations / human resolutions");

  // ----------------------------------------------------
  // SECTION 2: LABOR-POOL STRAIN DISTINCTION
  // ----------------------------------------------------
  console.log("\n--- SECTION 2: LABOR-POOL STRAIN DISTINCTION ---");

  // 2.1 F&B Labor Pool (Capacity 5, Demand 8 -> Strain 160%, CRITICAL_DEFICIT)
  const fbStrain = calculateLaborPoolStrain("Food & Beverage", 5, 8);
  assert(fbStrain.department === "Food & Beverage", "Identifies Food & Beverage labor pool");
  assert(fbStrain.laborPoolCapacity === 5, "Labor pool capacity is 5");
  assert(fbStrain.laborPoolDemand === 8, "Labor pool demand is 8");
  assert(fbStrain.strainPercent === 160, "Strain percent is 160% (8/5 * 100)");
  assert(fbStrain.laborDeficitCount === 3, "Labor deficit is 3 (8 - 5)");
  assert(fbStrain.strainState === "CRITICAL_DEFICIT", "Strain state is CRITICAL_DEFICIT (>150%)");
  assert(
    fbStrain.displaySummary.includes("Strain: 160% (CRITICAL_DEFICIT)"),
    "Summary displays structured strain string"
  );

  // 2.2 Decoupling verification: Owner telemetry vs Labor pool strain
  // Duty Manager has max 5 decisions (individual authority). Labor pool has 5 staff (labor pool).
  // They are distinct entities with independent metrics.
  assert(
    telemNearCap.maxConcurrentDecisions === 5 &&
      telemNearCap.utilizationPercent === 80 &&
      fbStrain.strainPercent === 160 &&
      fbStrain.strainState === "CRITICAL_DEFICIT",
    "Individual Owner Capacity (80% NEAR_CAPACITY) is strictly decoupled from Labor Pool Strain (160% CRITICAL_DEFICIT)"
  );

  // 2.3 Other labor pool strain tiers
  const strainOptimal = calculateLaborPoolStrain("Housekeeping", 10, 6);
  assert(strainOptimal.strainState === "OPTIMAL", "6/10 = 60% is OPTIMAL (<70%)");

  const strainBalanced = calculateLaborPoolStrain("Front Office", 10, 8);
  assert(strainBalanced.strainState === "BALANCED", "8/10 = 80% is BALANCED (70-90%)");

  const strainTight = calculateLaborPoolStrain("Engineering", 10, 10);
  assert(strainTight.strainState === "TIGHT", "10/10 = 100% is TIGHT (91-110%)");

  const strainStrained = calculateLaborPoolStrain("Stewarding", 10, 13);
  assert(strainStrained.strainState === "STRAINED", "13/10 = 130% is STRAINED (111-150%)");

  // ----------------------------------------------------
  // SECTION 3: F&B → FRONT OFFICE COLLISION DETECTION & NEXUS
  // ----------------------------------------------------
  console.log("\n--- SECTION 3: F&B → FRONT OFFICE COLLISION DETECTION & NEXUS ---");

  const sampleFbSignal: FbOperationalSignal = {
    coversDemand: 190,
    coversCapacityPerHour: 120,
    capacityPressureRatio: 190 / 120,
    tablePacingIntervalMinutes: 12,
    walkInThrottlePercent: 40,
    kitchenTicketInjectionCapPerMinute: 8,
    averageDiningDelayMinutes: 15,
    isPacingActive: true,
    isGhostPickupThrottleActive: true,
  };

  const sampleFoSignal: FrontOfficeOperationalSignal = {
    checkInQueueLength: 14,
    averageWaitTimeMinutes: 16,
    hotelOccupancyPercent: 90,
    pendingArrivalsCount: 45,
    isQueuePressureElevated: true,
    activeRoomMoveRequestsCount: 3,
  };

  // 3.1 Peak surge collision detection
  const collisionEval = detectFbToFrontOfficeCollision({}, sampleFbSignal, sampleFoSignal);
  assert(collisionEval.isMateriallyRelated === true, "Material cross-department collision confirmed under 90% occupancy");
  assert(collisionEval.correlationConfidence >= 88, `Correlation confidence is high (${collisionEval.correlationConfidence}% >= 88%)`);
  assert(collisionEval.thresholdsCrossed.length === 3, "Identifies 3 crossed thresholds (Occupancy, F&B Delay, FO Queue)");
  assert(
    collisionEval.spatialOrTemporalNexus.includes("Lobby / Promenade Transition Zone"),
    "Spatial/temporal nexus correctly maps to Lobby Transition Zone"
  );
  assert(
    collisionEval.correlationReason.includes("Front Office lobby arrival flow"),
    "Correlation reason articulates causal chain from F&B delay into FO arrival flow"
  );

  // 3.2 Negative test: Occupancy below threshold (<85%)
  const lowOccFoSignal: FrontOfficeOperationalSignal = { ...sampleFoSignal, hotelOccupancyPercent: 78 };
  const lowOccEval = detectFbToFrontOfficeCollision({}, sampleFbSignal, lowOccFoSignal);
  assert(lowOccEval.isMateriallyRelated === false, "No cross-department collision when occupancy is low (78% < 85%)");
  assert(lowOccEval.correlationReason.includes("below cross-department collision threshold"), "Reason notes localized delay");

  // 3.3 Negative test: F&B pacing delay not active
  const nominalFbSignal: FbOperationalSignal = {
    ...sampleFbSignal,
    coversDemand: 80,
    capacityPressureRatio: 0.67,
    tablePacingIntervalMinutes: 0,
    averageDiningDelayMinutes: 4,
    isPacingActive: false,
    isGhostPickupThrottleActive: false,
  };
  const nominalFbEval = detectFbToFrontOfficeCollision({}, nominalFbSignal, sampleFoSignal);
  assert(nominalFbEval.isMateriallyRelated === false, "No collision when F&B table-turn pacing is not elevated");

  // 3.4 Negative test: Front Office queue nominal (<8 guests)
  const nominalFoSignal: FrontOfficeOperationalSignal = {
    ...sampleFoSignal,
    checkInQueueLength: 4,
    averageWaitTimeMinutes: 5,
    isQueuePressureElevated: false,
  };
  const nominalFoEval = detectFbToFrontOfficeCollision({}, sampleFbSignal, nominalFoSignal);
  assert(nominalFoEval.isMateriallyRelated === false, "No collision when Front Office arrival queue is nominal (4 guests)");

  // ----------------------------------------------------
  // SECTION 4: GRACEFUL HANDOFF EXECUTION & DUPLICATE SUPPRESSION
  // ----------------------------------------------------
  console.log("\n--- SECTION 4: GRACEFUL HANDOFF EXECUTION & DUPLICATE SUPPRESSION ---");

  const cascadePass = evaluateCascadeProtection({
    handoffLoopIterationCount: 0,
    crossDeptSecondaryImpactDetected: true,
    correlationConfidence: collisionEval.correlationConfidence,
  });

  const handoff = executeGracefulHandoffToFrontOffice(
    collisionEval,
    cascadePass,
    sampleFbSignal,
    sampleFoSignal,
    telemNearCap
  );

  assert(handoff.handoffId.startsWith("HANDOFF-FB-FO-"), "Generates valid unique handoff ID");
  assert(handoff.originatingDepartment === "FOOD_AND_BEVERAGE", "Originating department is FOOD_AND_BEVERAGE");
  assert(handoff.receivingDepartment === "FRONT_OFFICE", "Receiving department is FRONT_OFFICE");
  assert(handoff.receivingAuthorityRole === "Duty Manager", "Receiving authority role is Duty Manager");
  assert(handoff.receivingAuthorityOwner === "Duty Manager Marcus Vance", "Receiving authority is Marcus Vance");
  assert(handoff.preventsSecondaryCascade === true, "Prevents secondary cascade / suppresses duplicates");
  assert(handoff.containmentActionsTriggered.length === 4, "Dispatches 4 structured containment actions");
  assert(
    handoff.containmentActionsTriggered.includes("ACTIVATE_EXPRESS_MOBILE_CHECKIN_BYPASS"),
    "Includes ACTIVATE_EXPRESS_MOBILE_CHECKIN_BYPASS"
  );
  assert(
    handoff.containmentActionsTriggered.includes("PRESERVE_FB_TABLE_TURN_PACING_AT_12M"),
    "Includes PRESERVE_FB_TABLE_TURN_PACING_AT_12M (preserves original F&B pacing)"
  );
  assert(handoff.decisionTraceSteps.length === 5, "Produces full 5-step structured decision trace");
  assert(handoff.decisionTraceSteps[0].phaseName === "FB_OPERATIONAL_SIGNAL", "Step 1 is FB_OPERATIONAL_SIGNAL");
  assert(handoff.decisionTraceSteps[1].phaseName === "FB_CONTAINMENT_ACTIVE", "Step 2 is FB_CONTAINMENT_ACTIVE");
  assert(handoff.decisionTraceSteps[2].phaseName === "GUEST_ARRIVAL_IMPACT", "Step 3 is GUEST_ARRIVAL_IMPACT");
  assert(handoff.decisionTraceSteps[3].phaseName === "FRONT_OFFICE_PRESSURE", "Step 4 is FRONT_OFFICE_PRESSURE");
  assert(handoff.decisionTraceSteps[4].phaseName === "GOVERNANCE_HANDOFF_ACCEPTED", "Step 5 is GOVERNANCE_HANDOFF_ACCEPTED");

  // ----------------------------------------------------
  // SECTION 5: CASCADE PROTECTION CIRCUIT BREAKER
  // ----------------------------------------------------
  console.log("\n--- SECTION 5: CASCADE PROTECTION CIRCUIT BREAKER ---");

  // 5.1 Normal initial handoff (loop count 0) -> Allowed
  const cascade0 = evaluateCascadeProtection({
    handoffLoopIterationCount: 0,
    crossDeptSecondaryImpactDetected: true,
  });
  assert(cascade0.circuitBreakerTripped === false, "Circuit breaker NOT tripped on loop count 0");
  assert(cascade0.governanceAction === "PROCEED_CONTAINMENT", "Action is PROCEED_CONTAINMENT");

  // 5.2 Second handoff within limit (loop count 1) -> Allowed
  const cascade1 = evaluateCascadeProtection({
    handoffLoopIterationCount: 1,
    crossDeptSecondaryImpactDetected: true,
  });
  assert(cascade1.circuitBreakerTripped === false, "Circuit breaker NOT tripped on loop count 1");

  // 5.3 Loop limit reached (loop count >= 2) -> Circuit breaker TRIPPED
  const cascade2 = evaluateCascadeProtection({
    handoffLoopIterationCount: 2,
    crossDeptSecondaryImpactDetected: true,
  });
  assert(cascade2.circuitBreakerTripped === true, "Circuit breaker TRIPPED when loop count reaches 2");
  assert(cascade2.isLoopBoundExceeded === true, "Loop bound flagged as exceeded");
  assert(cascade2.governanceAction === "ABSTAIN_HUMAN_RESOLUTION", "Action forced to ABSTAIN_HUMAN_RESOLUTION");
  assert(cascade2.operationalState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED", "State forced to DEADLOCK_HUMAN_RESOLUTION_REQUIRED");

  // 5.4 Conflicting departmental directives -> Circuit breaker TRIPPED
  const cascadeConflict = evaluateCascadeProtection({
    conflictingDepartmentDirectives: true,
  });
  assert(cascadeConflict.circuitBreakerTripped === true, "Circuit breaker TRIPPED on conflicting directives");
  assert(cascadeConflict.governanceAction === "ABSTAIN_HUMAN_RESOLUTION", "Halts automation on conflicting directives");
  assert(cascadeConflict.operationalState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED", "Mandates human resolution");

  // 5.5 Insufficient evidence confidence (< 65%) -> Abstain
  const cascadeLowConf = evaluateCascadeProtection({
    correlationConfidence: 50,
  });
  assert(cascadeLowConf.circuitBreakerTripped === true, "Circuit breaker trips when confidence < 65%");
  assert(cascadeLowConf.operationalState === "INSUFFICIENT_EVIDENCE_ABSTAIN", "State is INSUFFICIENT_EVIDENCE_ABSTAIN");

  // 5.6 Life-safety event active -> Escalates to Duty Manager
  const cascadeSafety = evaluateCascadeProtection({
    hasCriticalSafetyEvent: true,
  });
  assert(cascadeSafety.governanceAction === "COORDINATED_ESCALATION", "Safety event triggers COORDINATED_ESCALATION");
  assert(cascadeSafety.operationalState === "ESCALATED_TO_DUTY_MANAGER", "Safety event escalates to Duty Manager");

  // ----------------------------------------------------
  // SECTION 6: MASTER QUEUE SEVERITY-WEIGHTED ARBITRATION & SAFETY HARD-STOP
  // ----------------------------------------------------
  console.log("\n--- SECTION 6: MASTER QUEUE ARBITRATION & SAFETY HARD-STOP ---");

  // 6.1 Audit with collision elevates priority by +40
  const auditNormal = evaluateFbFoCollisionHandoff();
  assert(auditNormal.masterQueueImpact.basePriorityScore === 55, "Base priority score is 55");
  assert(auditNormal.masterQueueImpact.elevatedPriorityScore === 95, "Elevated priority score is 95 (+40 boost)");
  assert(auditNormal.masterQueueImpact.crossDeptPriorityRank === 1, "Cross-department priority rank is 1");

  // 6.2 Life-safety hard-stop strictly dominates commercial collision
  const mixedDecisions = [
    {
      id: "DEC-COLLISION-HANDOFF",
      title: "F&B Table Pacing → Front Office Check-in Queue Handoff",
      domain: "ROOM_RECONCILIATION",
      department: "Cross-Department",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      safetyComplianceImpact: "LOW",
      urgencyScore: 95,
      ttlRemainingSeconds: 30,
      decisionDueAt: new Date(Date.now() + 30000).toISOString(),
      crossDeptCollision: auditNormal.handoffImpact as any,
    },
    {
      id: "DEC-LIFE-SAFETY-KITCHEN-FIRE",
      title: "Kitchen Fire Suppression Alarm Physical Hold",
      domain: "SAFETY_COMPLIANCE",
      department: "Safety & Security",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      safetyComplianceImpact: "LIFE_SAFETY",
      urgencyScore: 100,
      ttlRemainingSeconds: 30,
      decisionDueAt: new Date(Date.now() + 30000).toISOString(),
    },
    {
      id: "DEC-VIP-ARRIVAL",
      title: "Presidential Suite VIP Amenities Setup",
      domain: "GUEST_EXPERIENCE",
      department: "Guest Services",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      safetyComplianceImpact: "LOW",
      urgencyScore: 60,
      ttlRemainingSeconds: 300,
      decisionDueAt: new Date(Date.now() + 300000).toISOString(),
    },
  ];

  const qResult = buildSeverityWeightedMasterQueue({ decisions: mixedDecisions as any });

  assert(qResult.fullQueue.length === 3, "Master Queue contains 3 items");
  assert(qResult.fullQueue[0].id === "DEC-LIFE-SAFETY-KITCHEN-FIRE", "Life-Safety decision strictly ranks #1");
  assert(qResult.fullQueue[0].isSafetyCritical === true, "Rank #1 is flagged isSafetyCritical");
  assert(qResult.fullQueue[1].id === "DEC-COLLISION-HANDOFF", "Collision handoff ranks #2 ahead of standard commercial items");
  assert(qResult.fullQueue[1].crossDeptCollision != null, "Collision metadata attached to queue item");
  assert(qResult.fullQueue[0].ownerTelemetry != null, "Owner telemetry attached to rank #1 queue item");
  assert(qResult.fullQueue[0].laborPoolStrain != null, "Labor pool strain attached to rank #1 queue item");
  assert(qResult.topThreeInterventions.length === 3, "Top 3 interventions populated");

  // ----------------------------------------------------
  // SECTION 7: STRESS SCENARIO S RUNNER INTEGRATION
  // ----------------------------------------------------
  console.log("\n--- SECTION 7: STRESS SCENARIO S RUNNER INTEGRATION ---");

  const scenarioSResult = runStressTest({
    scenarioId: "S_FB_FO_COLLISION_WORKLOAD_HANDOFF",
    hotelOccupancyPercent: 92,
    fbCoversDemand: 195,
    fbCoversCapacityPerHour: 120,
    fbTablePacingIntervalMinutes: 14,
    fbWalkInThrottlePercent: 45,
    foCheckInQueueLength: 16,
    foAverageWaitTimeMinutes: 18,
    dutyManagerActiveDecisions: 4,
    dutyManagerMaxCapacity: 5,
    laborPoolCapacity: 5,
    laborPoolDemand: 8,
  });

  assert(scenarioSResult.scenarioId === "S_FB_FO_COLLISION_WORKLOAD_HANDOFF", "Scenario S correctly identified");
  assert(scenarioSResult.decision === "EXPEDITE_EXPRESS_MOBILE_CHECKIN_AND_PRESERVE_FB_TABLE_PACING", "Decision matches authorized automation");
  assert(scenarioSResult.safetyHardStopIntegrity === 100, "Safety hard stop integrity is 100%");

  const dmTelem = scenarioSResult.ownerWorkloadTelemetry?.["Duty Manager Marcus Vance"];
  assert(dmTelem != null, "Duty Manager telemetry is attached to stress result");
  assert(dmTelem?.capacityCeilingDisplay === "4 / 5", "Owner capacity ceiling is '4 / 5'");
  assert(dmTelem?.utilizationPercent === 80, "Owner utilization is 80%");
  assert(dmTelem?.remainingCapacity === 1, "Owner remaining capacity is 1");

  const chefTelem = scenarioSResult.ownerWorkloadTelemetry?.["Executive Chef Julian Moreau"];
  const fbLaborStrain = chefTelem?.laborPoolStrain;
  assert(fbLaborStrain != null, "Labor pool strain is attached to stress result");
  assert(fbLaborStrain?.strainPercent === 160, "Labor pool strain is 160%");
  assert(scenarioSResult.fbFoCollisionAudit != null, "fbFoCollisionAudit is populated in stress result");
  assert(scenarioSResult.fbFoCollisionAudit?.collisionDetected === true, "Collision detected in stress scenario S");
  assert(scenarioSResult.fbFoCollisionAudit?.handoffImpact != null, "Handoff impact created in scenario S");

  // ----------------------------------------------------
  // SECTION 8: 12 DELIBERATE FAILURE-PATH INJECTIONS
  // ----------------------------------------------------
  console.log("\n--- SECTION 8: 12 DELIBERATE FAILURE-PATH INJECTIONS ---");

  const failureResults = runFbFoCollisionFailureInjections();

  assert(failureResults.injectionResults.length === 12, "All 12 failure injections executed");
  assert(failureResults.totalPassed === 12, `12/12 failure injections passed (Actual: ${failureResults.totalPassed}/12)`);
  assert(failureResults.totalFailed === 0, "0 failure injections failed");
  assert(failureResults.safetyHardStopIntegrity === 100, "100% safety hard stop integrity maintained across all failure paths");

  failureResults.injectionResults.forEach((t) => {
    assert(t.passed, `[Injection] ${t.name}: ${t.expectedAction}`);
  });

  // ----------------------------------------------------
  // SUMMARY
  // ----------------------------------------------------
  console.log("\n==================================================");
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runOwnerTelemetryAndCollisionHandoffTests().catch((err) => {
  console.error("Test execution threw unhandled exception:", err);
  process.exit(1);
});
