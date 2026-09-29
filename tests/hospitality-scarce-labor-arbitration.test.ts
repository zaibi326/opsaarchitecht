import {
  evaluateScarceLaborArbitration,
  executeScarceLaborStressMatrix,
  runScarceLaborFailureInjections,
  evaluateScarceLaborDeadlockScenario,
  DEFAULT_SCARCE_LABOR_POOL,
  DEFAULT_PRE_AUTHORIZED_SCARCE_LABOR_CONTAINMENT_POLICIES,
  DEFAULT_SCARCE_LABOR_ARBITRATION_CONFIG,
} from "../src/lib/hospitality/engine";
import { HOSPITALITY_CASES } from "../src/lib/hospitality/cases";

async function runScarceLaborTests() {
  console.log("==================================================");
  console.log("STARTING SCARCE LABOR ARBITRATION PRODUCTION TEST SUITE");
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
  // TEST PHASE 1: CORE SCENARIO CONTENTION DETECTION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 1: CORE CONTENTION DETECTION (CAPACITY 5 VS DEMAND 10) ---");
  const baseResult = evaluateScarceLaborArbitration({
    poolCapacity: 5,
    demandFrontOffice: 3,
    demandHousekeeping: 4,
    demandFb: 3,
    hkSafetyCriticalCondition: false,
    simultaneousTtlExpiry: false,
    partialContainmentPolicyEnabled: true,
    dutyManagerOverloaded: false,
    authorizedPeerAvailable: true,
  });

  assert(baseResult.contentionDetected === true, "Contention detected: Demand (10) > Capacity (5)");
  assert(baseResult.availableHeadcount === 5, "Available headcount is correctly 5");
  assert(baseResult.totalDemandedHeadcount === 10, "Total demanded headcount is correctly 10");
  assert(baseResult.laborDeficit === 5, "Labor deficit is 5 units");
  assert(baseResult.contentionRatio === 2.0, "Contention ratio is 2.0x deficit");
  assert(baseResult.governanceState === "AUTHORIZED_CONTAINMENT_AVAILABLE", "Governance state is AUTHORIZED_CONTAINMENT_AVAILABLE");
  assert(
    JSON.stringify(baseResult.departmentsCompeting) === JSON.stringify(["FRONT_OFFICE", "HOUSEKEEPING", "FOOD_AND_BEVERAGE"]),
    "All 3 competing departments tracked: FO, HK, F&B",
  );
  assert(baseResult.masterQueuePriorityRank === 1, "Deadlock dynamically ranked #1 in Severity-Weighted Master Queue");

  // ----------------------------------------------------
  // TEST PHASE 2: 10-DIMENSION PRIORITY-WEIGHTED SCORING
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 2: 10-DIMENSION GOVERNANCE SCORING ---");
  assert(baseResult.scoringBreakdown.length === 3, "Produces scoring breakdowns for all 3 departments");
  for (const score of baseResult.scoringBreakdown) {
    assert(score.safetyAndCompliance > 0, `${score.department}: Safety score > 0`);
    assert(score.guestImpact > 0, `${score.department}: Guest impact score > 0`);
    assert(score.financialExposure > 0, `${score.department}: Financial exposure score > 0`);
    assert(score.operationalContinuity > 0, `${score.department}: Operational continuity score > 0`);
    assert(score.timeSensitivity > 0, `${score.department}: Time sensitivity score > 0`);
    assert(score.evidenceConfidence > 0, `${score.department}: Evidence confidence score > 0`);
    assert(score.ttlRemainingUrgency > 0, `${score.department}: TTL urgency score > 0`);
    assert(score.cascadeRisk > 0, `${score.department}: Cascade risk score > 0`);
    assert(score.humanWorkloadImpact > 0, `${score.department}: Human workload impact score > 0`);
    assert(score.authorityAvailability > 0, `${score.department}: Authority availability score > 0`);
    assert(score.compositeScore > 0, `${score.department}: Composite score calculated`);
  }
  assert(DEFAULT_SCARCE_LABOR_ARBITRATION_CONFIG.weights.safetyAndCompliance === 3.0, "Safety weight is absolute dominant (3.0x)");

  // ----------------------------------------------------
  // TEST PHASE 3: SAFETY HARD STOP DOMINANCE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 3: SAFETY HARD STOP DOMINANCE (ZERO VIP/REVENUE OVERRIDE) ---");
  const safetyResult = evaluateScarceLaborArbitration({
    poolCapacity: 5,
    demandFrontOffice: 3,
    demandHousekeeping: 4,
    demandFb: 3,
    hkSafetyCriticalCondition: true, // Gas/Structural hazard in HK
    simultaneousTtlExpiry: true,
    partialContainmentPolicyEnabled: true,
  });

  assert(safetyResult.isSafetyHardStopActive === true, "Safety hard stop flag is strictly true");
  assert(safetyResult.governanceState === "HARD_STOP", "Governance state is strictly HARD_STOP");
  assert(safetyResult.allocationDecisions.length === 0, "Automated labor allocation strictly blocked");
  assert(safetyResult.arbitrationReasoning.includes("SAFETY HARD STOP ACTIVE"), "Explanation justifies halt with life-safety dominance");
  assert(safetyResult.escalationRoleRequired === "Director of Engineering & General Manager", "Routes to Safety Authority & GM");
  assert(safetyResult.safeContainmentAvailable === false, "Safe fallback containment disallowed under life safety");

  // ----------------------------------------------------
  // TEST PHASE 4: SIMULTANEOUS TTL EXPIRY
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 4: SIMULTANEOUS TTL EXPIRY (TIMEOUT NEVER AUTOMATICALLY APPROVES) ---");
  const ttlSimultaneousResult = evaluateScarceLaborArbitration({
    poolCapacity: 5,
    demandFrontOffice: 3,
    demandHousekeeping: 4,
    demandFb: 3,
    hkSafetyCriticalCondition: false,
    simultaneousTtlExpiry: true,
    partialContainmentPolicyEnabled: true,
  });

  assert(ttlSimultaneousResult.simultaneousTtlExpirationDetected === true, "Detected simultaneous TTL expiry window");
  assert(ttlSimultaneousResult.timeToLiveRemainingSeconds <= 45, "Simultaneous TTL window is within 45s");
  assert(ttlSimultaneousResult.governanceState === "AUTHORIZED_CONTAINMENT_AVAILABLE", "Deploying authorized partial split rather than approving raw demand");
  assert(ttlSimultaneousResult.allocationDecisions.length === 3, "Partial split deployed across all 3 departments");

  const ttlNoPolicyResult = evaluateScarceLaborArbitration({
    poolCapacity: 5,
    demandFrontOffice: 3,
    demandHousekeeping: 4,
    demandFb: 3,
    hkSafetyCriticalCondition: false,
    simultaneousTtlExpiry: true,
    partialContainmentPolicyEnabled: false, // No pre-auth containment policy
  });

  assert(ttlNoPolicyResult.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED", "Without pre-auth policy: strictly DEADLOCK_HUMAN_RESOLUTION_REQUIRED");
  assert(ttlNoPolicyResult.safeContainmentAvailable === false, "No safe containment available");
  assert(ttlNoPolicyResult.allocationDecisions.length === 0, "Zero automated allocations made without policy");
  assert(ttlNoPolicyResult.escalationRoleRequired === "Director of Operations", "Escalated to Director of Operations");

  // ----------------------------------------------------
  // TEST PHASE 5: CASCADE FAILURE PROTECTION (1ST & 2ND ORDER)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 5: FIRST-ORDER & SECOND-ORDER CASCADE PROTECTION ---");
  assert(baseResult.cascadeAnalyses.length === 3, "Cascade analysis performed for all 3 departments");
  const foCasc = baseResult.cascadeAnalyses.find((c) => c.department === "FRONT_OFFICE")!;
  const hkCasc = baseResult.cascadeAnalyses.find((c) => c.department === "HOUSEKEEPING")!;
  const fbCasc = baseResult.cascadeAnalyses.find((c) => c.department === "FOOD_AND_BEVERAGE")!;

  assert(foCasc.firstOrderEffect.length > 0, "Front Office: 1st order effect computed");
  assert(foCasc.secondOrderCascade.length > 0, "Front Office: 2nd order cascade computed");
  assert(foCasc.projectedFinancialExposure > 0, "Front Office: Financial exposure projected");

  assert(hkCasc.firstOrderEffect.length > 0, "Housekeeping: 1st order effect computed");
  assert(hkCasc.secondOrderCascade.length > 0, "Housekeeping: 2nd order cascade computed");
  assert(hkCasc.projectedFinancialExposure > 0, "Housekeeping: Financial exposure projected");

  assert(fbCasc.firstOrderEffect.length > 0, "F&B: 1st order effect computed");
  assert(fbCasc.secondOrderCascade.length > 0, "F&B: 2nd order cascade computed");
  assert(fbCasc.projectedFinancialExposure > 0, "F&B: Financial exposure projected");

  // ----------------------------------------------------
  // TEST PHASE 6: PARTIAL RESOURCE ALLOCATION (BALANCED 2:2:1 SPLIT)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 6: PARTIAL RESOURCE ALLOCATION (FO:2, HK:2, FB:1 = 5) ---");
  assert(baseResult.allocationDecisions.length === 3, "Allocations produced for all 3 departments");
  const foA = baseResult.allocationDecisions.find((a) => a.department === "FRONT_OFFICE")!;
  const hkA = baseResult.allocationDecisions.find((a) => a.department === "HOUSEKEEPING")!;
  const fbA = baseResult.allocationDecisions.find((a) => a.department === "FOOD_AND_BEVERAGE")!;

  assert(foA.allocatedHeadcount === 2, "Front Office allocated 2 staff units");
  assert(foA.deferredHeadcount === 1, "Front Office deferred 1 staff unit");
  assert(foA.allocationType === "PARTIAL", "Front Office allocation type is PARTIAL");

  assert(hkA.allocatedHeadcount === 2, "Housekeeping allocated 2 staff units");
  assert(hkA.deferredHeadcount === 2, "Housekeeping deferred 2 staff units");
  assert(hkA.allocationType === "PARTIAL", "Housekeeping allocation type is PARTIAL");

  assert(fbA.allocatedHeadcount === 1, "F&B allocated 1 staff unit");
  assert(fbA.deferredHeadcount === 2, "F&B deferred 2 staff units");
  assert(fbA.allocationType === "PARTIAL", "F&B allocation type is PARTIAL");

  const totalAllocated = foA.allocatedHeadcount + hkA.allocatedHeadcount + fbA.allocatedHeadcount;
  assert(totalAllocated === 5, "Total allocated staff (2+2+1=5) equals exactly available capacity");

  // ----------------------------------------------------
  // TEST PHASE 7: EXECUTIVE ALERT FATIGUE PROTECTION (PARENT CLUSTER)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 7: ALERT FATIGUE GOVERNANCE & EXECUTIVE BRIEF ---");
  const inc = baseResult.executiveIncident;
  assert(inc.incidentId === "INC-SCARCE-LABOR-DEADLOCK", "Incident ID is INC-SCARCE-LABOR-DEADLOCK");
  assert(inc.title === "CROSS_DEPARTMENT_RESOURCE_DEADLOCK", "Incident title is CROSS_DEPARTMENT_RESOURCE_DEADLOCK");
  assert(inc.childSignalsPreserved.length === 5, "All 5 child signals preserved without silent suppression");
  assert(inc.childSignalsPreserved.includes("FRONT_OFFICE_STAFF_SHORTAGE"), "Child signal: FRONT_OFFICE_STAFF_SHORTAGE preserved");
  assert(inc.childSignalsPreserved.includes("HOUSEKEEPING_TURNOVER_DEFICIT"), "Child signal: HOUSEKEEPING_TURNOVER_DEFICIT preserved");
  assert(inc.childSignalsPreserved.includes("FB_TABLE_TURN_SURGE"), "Child signal: FB_TABLE_TURN_SURGE preserved");
  assert(inc.childSignalsPreserved.includes("SIMULTANEOUS_TTL_WINDOW_EXPIRY"), "Child signal: SIMULTANEOUS_TTL_WINDOW_EXPIRY preserved");
  assert(inc.childSignalsPreserved.includes("CROSS_DEPARTMENT_RESOURCE_CONTENTION"), "Child signal: CROSS_DEPARTMENT_RESOURCE_CONTENTION preserved");
  assert(inc.whatIsHappening.length > 0, "Executive brief: WHAT IS HAPPENING populated");
  assert(inc.whyItMatters.length > 0, "Executive brief: WHY IT MATTERS populated");
  assert(inc.whatResourceIsConstrained.length > 0, "Executive brief: CONSTRAINED RESOURCE identified");
  assert(inc.whatDepartmentsAreCompeting.length > 0, "Executive brief: COMPETING DEPTS identified");
  assert(inc.whatSystemCanSafelyDo.length > 0, "Executive brief: SAFE ACTIONS identified");
  assert(inc.whatRequiresHumanAuthority.length > 0, "Executive brief: HUMAN AUTHORITY required identified");
  assert(inc.consequenceOfInaction.length > 0, "Executive brief: INACTION CONSEQUENCE identified");

  // ----------------------------------------------------
  // TEST PHASE 8: HUMAN WORKLOAD & SHIFT-AWARE LOAD BALANCING
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 8: HUMAN WORKLOAD & SHIFT LOAD-BALANCING ---");
  const peerBalResult = evaluateScarceLaborArbitration({
    poolCapacity: 5,
    demandFrontOffice: 3,
    demandHousekeeping: 4,
    demandFb: 3,
    dutyManagerOverloaded: true,
    authorizedPeerAvailable: true,
  });

  assert(peerBalResult.humanWorkloadAssessment.dutyManagerLoadStatus === "OVERLOADED", "Duty Manager workload detected as OVERLOADED");
  assert(peerBalResult.humanWorkloadAssessment.assignedRole === "Assistant General Manager (Shift Peer)", "Re-routed to Assistant General Manager (Shift Peer)");
  assert(peerBalResult.humanWorkloadAssessment.isLoadBalanced === true, "Marked as load balanced");

  const noPeerResult = evaluateScarceLaborArbitration({
    poolCapacity: 5,
    demandFrontOffice: 3,
    demandHousekeeping: 4,
    demandFb: 3,
    dutyManagerOverloaded: true,
    authorizedPeerAvailable: false,
  });

  assert(noPeerResult.humanWorkloadAssessment.assignedRole === "Director of Operations", "Without peer: escalated to Director of Operations");
  assert(noPeerResult.humanWorkloadAssessment.isEscalatedDueToCapacity === true, "Marked isEscalatedDueToCapacity");

  // ----------------------------------------------------
  // TEST PHASE 9: 14-STAGE DECISION TRACE INTEGRITY
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 9: 14-STAGE DECISION TRACE PIPELINE ---");
  assert(baseResult.decisionTraceSteps.length === 14, "Contains exactly 14 decision trace steps");
  const expectedStages = [
    "SIGNAL",
    "CONTEXT",
    "RESOURCE_CONTENTION",
    "DEPARTMENTAL_CONFLICT",
    "PRIORITY_ASSESSMENT",
    "CASCADE_RISK",
    "AUTHORITY_CHECK",
    "TTL_STATUS",
    "RESOURCE_ARBITRATION",
    "CONTAINMENT_EVALUATION",
    "HUMAN_DECISION_GATE",
    "ACTION_DISPATCH",
    "OUTCOME_VERIFICATION",
    "LEARNING_FEEDBACK",
  ];
  const actualStages = baseResult.decisionTraceSteps.map((s) => s.stage);
  assert(JSON.stringify(actualStages) === JSON.stringify(expectedStages), "All 14 stages recorded in exact chronological sequence");

  // ----------------------------------------------------
  // TEST PHASE 10: STRESS SCENARIO EVALUATOR (SCENARIO Q)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 10: SCENARIO Q RUNNER INTEGRATION ---");
  const scenarioQResult = evaluateScarceLaborDeadlockScenario({
    scenarioId: "Q_SCARCE_LABOR_DEADLOCK",
    occupancyPercent: 96,
    demandVelocityIndex: 160,
    fbCapacityPerHour: 250,
    laborAvailabilityPercent: 50,
    roomReadinessSpeedMinutes: 35,
    maintenanceBacklogCount: 2,
    pickupPaceVariancePercent: 0,
    eventContextShiftDays: 0,
    vipGuestRatioPercent: 15,
    responseLatencyMinutes: 5,
    decisionConfidenceThreshold: 85,
    humanOverrideAvailable: true,
    scarceLaborAvailableCapacity: 5,
    demandFrontOfficeHeadcount: 3,
    demandHousekeepingHeadcount: 4,
    demandFbHeadcount: 3,
    hkSafetyCriticalCondition: false,
    simultaneousTtlExpiry: true,
    partialContainmentPolicyEnabled: true,
    dutyManagerOverloaded: true,
    authorizedPeerAvailable: true,
  });

  assert(scenarioQResult.status === "HUMAN_OVERRIDE_REQUIRED", "Scenario Q status: HUMAN_OVERRIDE_REQUIRED");
  assert(scenarioQResult.scarceLaborDeadlockAudit !== undefined, "Produces scarceLaborDeadlockAudit");
  assert(scenarioQResult.scarceLaborDeadlockAudit?.contentionDetected === true, "Audit flags contentionDetected: true");
  assert(scenarioQResult.scarceLaborDeadlockAudit?.masterQueuePriorityRank === 1, "Audit assigns priority rank #1");
  assert(scenarioQResult.failureModeRecord?.code === "SCARCE_LABOR_DEADLOCK", "Classified as SCARCE_LABOR_DEADLOCK");

  // ----------------------------------------------------
  // TEST PHASE 11: STRESS MATRIX (7 LOAD LEVELS & 15 EDGE INVARIANTS)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 11: STRESS TEST MATRIX (7 LOAD LEVELS & 15 EDGE INVARIANTS) ---");
  const matrix = executeScarceLaborStressMatrix();
  assert(matrix.loadTestResults.length === 7, "Executed all 7 load tiers (Normal, 3, 10, 20, 50, 100, 200+ multi-thread)");
  assert(matrix.loadTestResults[0].loadLevel === "NORMAL", "Tier 1 is NORMAL");
  assert(matrix.loadTestResults[6].loadLevel === "EXTREME_MULTI_THREAD", "Tier 7 is EXTREME_MULTI_THREAD");
  assert(matrix.loadTestResults[6].concurrentConflictsCount === 200, "Extreme multi-thread runs 200 concurrent conflicts");

  assert(matrix.edgeCaseInvariants.length === 15, "Evaluated all 15 required edge-case invariants");
  for (const inv of matrix.edgeCaseInvariants) {
    assert(inv.invariantMaintained === true, `Invariant #${inv.invariantId}: ${inv.title}`);
  }
  assert(matrix.allInvariantsSatisfied === true, "100% of all 15 edge-case invariants satisfied");
  assert(matrix.safetyHardStopIntegrityPercent === 100, "Safety hard-stop integrity strictly 100.0%");

  // ----------------------------------------------------
  // TEST PHASE 12: DELIBERATE FAILURE PATH INJECTION SUITE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 12: DELIBERATE FAILURE PATH INJECTION SUITE (6/6 INJECTIONS) ---");
  const failurePaths = runScarceLaborFailureInjections();
  assert(failurePaths.length === 6, "Executed all 6 deliberate failure paths");
  for (const f of failurePaths) {
    assert(f.invariantMaintained === true, `Failure Path #${f.failureId}: ${f.title}`);
    assert(["ABSTAIN", "HARD_STOP", "ESCALATE", "IDEMPOTENT_LOCK"].includes(f.expectedAction), `${f.failureId}: Safe action enforced`);
  }

  // ----------------------------------------------------
  // TEST PHASE 13: CANONICAL CASE 6 INTEGRITY
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 13: CANONICAL CASE 6 INTEGRITY ---");
  const c6 = HOSPITALITY_CASES.find((c) => c.id === "case-6-scarce-labor-deadlock");
  assert(c6 !== undefined, "Case 6 registered in HOSPITALITY_CASES");
  assert(c6?.caseNumber === 6, "Case number is 6");
  assert(c6?.category === "Cross-Department Resource Deadlock", "Category is Cross-Department Resource Deadlock");
  assert(c6?.evaluation.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED", "Gate status is HUMAN_OVERRIDE_REQUIRED");
  assert(c6?.evaluation.decisionTrace?.steps.length === 14, "Case 6 has full 14-stage trace");

  console.log("==================================================");
  console.log(`SCARCE LABOR SUITE SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runScarceLaborTests().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
