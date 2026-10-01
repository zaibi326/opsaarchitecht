import {
  validateAndCalculateOwnerWorkload,
  calculateOwnerWorkloadTelemetry,
  buildSeverityWeightedMasterQueue,
  propagateCrossDepartmentOperationalUpdate,
  DEFAULT_DEPARTMENT_OPERATIONAL_STATES,
} from "../src/lib/hospitality/engine";
import {
  HospitalityDepartment,
  CrossDeptPropagationParams,
  MasterQueueItem,
} from "../src/lib/hospitality/types";

async function runHospitalityWorkloadAndCrossDeptTests() {
  console.log("==================================================");
  console.log("HOSPITALITY INTELLIGENCE: WORKLOAD NaN FIX & CROSS-DEPT PROPAGATION");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName} ${detail ? `- ${detail}` : ""}`);
      failed++;
    }
  }

  // ====================================================
  // PART 1: SECTION 5 - REGRESSION TEST NaN BUG (CASES A - J)
  // ====================================================
  console.log("\n--- [PART 1] OWNER WORKLOAD CALCULATION & CAPACITY VALIDATION (CASES A - J) ---");

  // Case A: active=0, capacity=5
  const resA = validateAndCalculateOwnerWorkload({ activeLoad: 0, authorizedCapacity: 5 });
  assert(
    resA.isCapacityConfigured === true &&
    resA.utilizationPercent === 0 &&
    resA.remainingCapacity === 5 &&
    resA.workloadState === "AVAILABLE" &&
    !isNaN(resA.utilizationPercent!) &&
    !isNaN(resA.remainingCapacity),
    "Case A: active=0, capacity=5 -> util: 0%, rem: 5, state: AVAILABLE, no NaN",
    JSON.stringify(resA)
  );

  // Case B: active=1, capacity=5
  const resB = validateAndCalculateOwnerWorkload({ activeLoad: 1, authorizedCapacity: 5 });
  assert(
    resB.isCapacityConfigured === true &&
    resB.utilizationPercent === 20 &&
    resB.remainingCapacity === 4 &&
    resB.workloadState === "AVAILABLE" &&
    !isNaN(resB.utilizationPercent!) &&
    !isNaN(resB.remainingCapacity),
    "Case B: active=1, capacity=5 -> util: 20%, rem: 4, state: AVAILABLE, no NaN",
    JSON.stringify(resB)
  );

  // Case C: active=4, capacity=5
  const resC = validateAndCalculateOwnerWorkload({ activeLoad: 4, authorizedCapacity: 5 });
  assert(
    resC.isCapacityConfigured === true &&
    resC.utilizationPercent === 80 &&
    resC.remainingCapacity === 1 &&
    resC.workloadState === "NEAR_CAPACITY" &&
    !isNaN(resC.utilizationPercent!) &&
    !isNaN(resC.remainingCapacity),
    "Case C: active=4, capacity=5 -> util: 80%, rem: 1, state: NEAR_CAPACITY, no NaN",
    JSON.stringify(resC)
  );

  // Case D: active=5, capacity=5
  const resD = validateAndCalculateOwnerWorkload({ activeLoad: 5, authorizedCapacity: 5 });
  assert(
    resD.isCapacityConfigured === true &&
    resD.utilizationPercent === 100 &&
    resD.remainingCapacity === 0 &&
    resD.workloadState === "AT_CAPACITY" &&
    !isNaN(resD.utilizationPercent!) &&
    !isNaN(resD.remainingCapacity),
    "Case D: active=5, capacity=5 -> util: 100%, rem: 0, state: AT_CAPACITY, no NaN",
    JSON.stringify(resD)
  );

  // Case E: active=7, capacity=5
  const resE = validateAndCalculateOwnerWorkload({ activeLoad: 7, authorizedCapacity: 5 });
  assert(
    resE.isCapacityConfigured === true &&
    resE.utilizationPercent === 140 &&
    resE.remainingCapacity === 0 &&
    resE.workloadState === "OVERLOADED" &&
    !isNaN(resE.utilizationPercent!) &&
    !isNaN(resE.remainingCapacity),
    "Case E: active=7, capacity=5 -> util: 140%, rem: 0, state: OVERLOADED, no negative rem",
    JSON.stringify(resE)
  );

  // Case F: capacity=null
  const resF = validateAndCalculateOwnerWorkload({ activeLoad: 4, authorizedCapacity: null });
  assert(
    resF.isCapacityConfigured === false &&
    resF.workloadState === "CONFIG_UNAVAILABLE" &&
    resF.utilizationPercent === null &&
    resF.remainingCapacity === 0 &&
    resF.capacityCeilingDisplay === "Unavailable" &&
    resF.statusSummary.includes("Unavailable"),
    "Case F: capacity=null -> explicit CONFIG_UNAVAILABLE, util: null, ceiling: 'Unavailable', no NaN",
    JSON.stringify(resF)
  );

  // Case G: capacity=undefined
  const resG = validateAndCalculateOwnerWorkload({ activeLoad: 2, authorizedCapacity: undefined });
  assert(
    resG.isCapacityConfigured === false &&
    resG.workloadState === "CONFIG_UNAVAILABLE" &&
    resG.utilizationPercent === null &&
    resG.remainingCapacity === 0 &&
    resG.capacityCeilingDisplay === "Unavailable",
    "Case G: capacity=undefined -> explicit CONFIG_UNAVAILABLE, no NaN, no fabricated values",
    JSON.stringify(resG)
  );

  // Case H: capacity=0 (Safe zero-division handling)
  const resH1 = validateAndCalculateOwnerWorkload({ activeLoad: 0, authorizedCapacity: 0 });
  assert(
    resH1.isCapacityConfigured === true &&
    resH1.utilizationPercent === 0 &&
    resH1.remainingCapacity === 0 &&
    resH1.workloadState === "AVAILABLE" &&
    !isNaN(resH1.utilizationPercent!) &&
    Number.isFinite(resH1.utilizationPercent!),
    "Case H.1: active=0, capacity=0 -> util: 0%, no Infinity, no NaN",
    JSON.stringify(resH1)
  );

  const resH2 = validateAndCalculateOwnerWorkload({ activeLoad: 3, authorizedCapacity: 0 });
  assert(
    resH2.isCapacityConfigured === true &&
    resH2.utilizationPercent === 999 &&
    resH2.remainingCapacity === 0 &&
    resH2.workloadState === "OVERLOADED" &&
    !isNaN(resH2.utilizationPercent!) &&
    Number.isFinite(resH2.utilizationPercent!),
    "Case H.2: active=3, capacity=0 -> safely capped to 999% OVERLOADED, no Infinity",
    JSON.stringify(resH2)
  );

  // Case I: Malformed workload inputs
  const resI1 = validateAndCalculateOwnerWorkload({ activeLoad: -3, authorizedCapacity: 5 });
  assert(
    resI1.isCapacityConfigured === true &&
    resI1.activeDecisionCount === 0 &&
    resI1.utilizationPercent === 0 &&
    resI1.remainingCapacity === 5,
    "Case I.1: negative active load clamped safely to 0",
    JSON.stringify(resI1)
  );

  const resI2 = validateAndCalculateOwnerWorkload({ activeLoad: "4" as any, authorizedCapacity: "5" as any });
  assert(
    resI2.isCapacityConfigured === true &&
    resI2.utilizationPercent === 80 &&
    resI2.remainingCapacity === 1,
    "Case I.2: string numbers ('4', '5') safely coerced to numeric 80% / rem 1",
    JSON.stringify(resI2)
  );

  const resI3 = validateAndCalculateOwnerWorkload({ activeLoad: NaN, authorizedCapacity: 5 });
  assert(
    resI3.isCapacityConfigured === false || resI3.activeDecisionCount === 0,
    "Case I.3: activeLoad=NaN handled safely without propagating NaN",
    JSON.stringify(resI3)
  );

  // Case J: Multiple simultaneous parameters via calculateOwnerWorkloadTelemetry
  const telemJ = calculateOwnerWorkloadTelemetry({
    ownerName: "Duty Manager Marcus Vance",
    role: "Duty Manager",
    department: "Front Office",
    activeDecisions: 4,
    configuredCapacity: 5,
    pendingEscalations: 1,
  });
  assert(
    telemJ.activeDecisionCount === 4 &&
    telemJ.maxConcurrentDecisions === 5 &&
    telemJ.utilizationPercent === 80 &&
    telemJ.remainingCapacity === 1 &&
    telemJ.workloadState === "NEAR_CAPACITY" &&
    telemJ.capacityCeilingDisplay === "4 / 5" &&
    telemJ.isCapacityConfigured === true,
    "Case J: calculateOwnerWorkloadTelemetry with 4/5 produces 80%, rem: 1, NEAR_CAPACITY",
    JSON.stringify(telemJ)
  );

  // ====================================================
  // PART 2: MASTER QUEUE DATA PATH & DEC-004 AUDIT
  // ====================================================
  console.log("\n--- [PART 2] MASTER QUEUE FULL DATA PATH AUDIT (DEC-004) ---");

  const sampleDecisions: MasterQueueItem[] = [
    {
      id: "DEC-004",
      title: "Balcony Railing Fastener Integrity Hazard",
      domain: "PHYSICAL_SAFETY",
      entity: "ROOM:Suite 404 Balcony",
      severity: "CRITICAL",
      safetyComplianceImpact: "LIFE_SAFETY",
      guestImpact: 1500,
      financialExposure: 25000,
      urgencyScore: 140,
      evidenceConfidence: 96,
      ownerRole: "Maintenance Supervisor",
      requiredAuthority: "Director of Operations",
      ttlRemainingSeconds: 180,
      ttlTotalSeconds: 300,
      escalationTier: "Tier 2 Operations Manager",
      fallbackEligibility: false,
    },
  ];

  // Test DEC-004 with explicit configured capacity for Maintenance Supervisor
  const mqWithConfig = buildSeverityWeightedMasterQueue({
    decisions: sampleDecisions,
    ownerCapacities: {
      "Maintenance Supervisor": { currentLoad: 4, maxLoad: 5, maxConcurrentDecisions: 5, isOverloaded: false },
      "Director of Operations": { currentLoad: 6, maxLoad: 10, maxConcurrentDecisions: 10, isOverloaded: false },
    },
  });

  const dec004Configured = mqWithConfig.fullQueue.find((d) => d.id === "DEC-004");
  assert(
    dec004Configured !== undefined &&
    dec004Configured.ownerTelemetry !== undefined &&
    dec004Configured.ownerTelemetry.utilizationPercent === 80 &&
    dec004Configured.ownerTelemetry.remainingCapacity === 1 &&
    dec004Configured.ownerTelemetry.capacityCeilingDisplay === "4 / 5" &&
    !isNaN(dec004Configured.ownerTelemetry.utilizationPercent!) &&
    !isNaN(dec004Configured.ownerTelemetry.remainingCapacity!),
    "DEC-004 with configured capacity produces Util: 80%, Rem: 1 (zero NaN)",
    JSON.stringify(dec004Configured?.ownerTelemetry)
  );

  // Test DEC-004 when owner capacity is completely unconfigured / missing
  const mqWithoutConfig = buildSeverityWeightedMasterQueue({
    decisions: sampleDecisions,
    ownerCapacities: {}, // No roles configured
  });

  const dec004Unconfigured = mqWithoutConfig.fullQueue.find((d) => d.id === "DEC-004");
  assert(
    dec004Unconfigured !== undefined &&
    dec004Unconfigured.ownerTelemetry !== undefined &&
    dec004Unconfigured.ownerTelemetry.isCapacityConfigured === false &&
    dec004Unconfigured.ownerTelemetry.workloadState === "CONFIG_UNAVAILABLE" &&
    dec004Unconfigured.ownerTelemetry.utilizationPercent === null &&
    dec004Unconfigured.ownerTelemetry.remainingCapacity === 0 &&
    dec004Unconfigured.ownerTelemetry.capacityCeilingDisplay === "Unavailable" &&
    !isNaN(dec004Unconfigured.ownerTelemetry.remainingCapacity),
    "DEC-004 with missing capacity produces CONFIG_UNAVAILABLE, Util: null, Rem: 0, zero NaN",
    JSON.stringify(dec004Unconfigured?.ownerTelemetry)
  );

  // ====================================================
  // PART 3: CROSS-DEPARTMENT OPERATIONAL DATA PROPAGATION (CAPABILITY M)
  // ====================================================
  console.log("\n--- [PART 3] CROSS-DEPARTMENT OPERATIONAL DATA PROPAGATION ---");

  // 1. F&B Table-Turn Throttle -> Front Office Arrival Surge
  const fbToFoPropagation = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    triggerIntervention: "F&B Table-Turn Pacing & Dining Throttle (16m interval)",
    operationalSignal: "F&B covers demand 195 vs capacity 120/hr, table pacing 16m",
    correlationId: "CORR-TEST-FB-FO-001",
    propagationDepth: 0,
    customMetrics: {
      fbTablePacingIntervalMinutes: 16,
      fbCoversDemand: 195,
      foCheckInQueueLength: 14,
    },
  });

  assert(
    fbToFoPropagation.targetDepartment === "FRONT_OFFICE" &&
    fbToFoPropagation.dependencyType === "FB_TABLE_PACING_TO_FO_ARRIVAL_QUEUE" &&
    fbToFoPropagation.thresholdCrossed === true &&
    fbToFoPropagation.propagationStatus === "PROPAGATED_SUCCESSFULLY",
    "F&B -> FO: Detects real operational dependency and crosses threshold (pacing 16m >= 10m, queue 14 >= 8)",
    JSON.stringify({ target: fbToFoPropagation.targetDepartment, dep: fbToFoPropagation.dependencyType })
  );

  assert(
    fbToFoPropagation.departmentStates.FRONT_OFFICE.queueLength === 14 &&
    fbToFoPropagation.departmentStates.FRONT_OFFICE.avgWaitMinutes === 18 &&
    fbToFoPropagation.departmentStates.FRONT_OFFICE.containmentState === "ACTIVE" &&
    fbToFoPropagation.departmentStates.FRONT_OFFICE.priorityOffset === 40,
    "F&B -> FO: Updates Front Office operational state with priority offset +40 and active containment",
    JSON.stringify(fbToFoPropagation.departmentStates.FRONT_OFFICE)
  );

  assert(
    fbToFoPropagation.decisionTraceSteps.length === 10 &&
    fbToFoPropagation.decisionTraceSteps[0].stage === "SOURCE" &&
    fbToFoPropagation.decisionTraceSteps[3].stage === "DEPENDENCY" &&
    fbToFoPropagation.decisionTraceSteps[4].stage === "TARGET_DEPARTMENT" &&
    fbToFoPropagation.decisionTraceSteps[9].stage === "OUTCOME",
    "F&B -> FO: Complete 10-stage decision trace generated (SOURCE -> ... -> OUTCOME)",
    `Steps count: ${fbToFoPropagation.decisionTraceSteps.length}`
  );

  // 2. Engineering Balcony Railing Hazard (DEC-004) -> Front Office Room Lockout
  const engToFoPropagation = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "ENGINEERING",
    triggerIntervention: "Balcony Railing Fastener Safety Lockout (DEC-004)",
    operationalSignal: "Balcony fastener structural fault: Suite 404 immediate safety hold",
    correlationId: "CORR-TEST-ENG-FO-002",
    propagationDepth: 0,
    customMetrics: {
      engineeringOooHoldRooms: 1,
    },
  });

  assert(
    engToFoPropagation.targetDepartment === "FRONT_OFFICE" &&
    engToFoPropagation.dependencyType === "ENGINEERING_OOO_SAFETY_HOLD_TO_FO_INVENTORY" &&
    engToFoPropagation.departmentStates.FRONT_OFFICE.oooRoomsLocked >= 1 &&
    engToFoPropagation.humanJudgmentRequired === true &&
    engToFoPropagation.escalationAuthority === "General Manager / Director of Operations",
    "Engineering -> FO: Locks FO inventory for Suite 404, preserves 100% human authority & safety hard-stop",
    JSON.stringify({ oooRooms: engToFoPropagation.departmentStates.FRONT_OFFICE.oooRoomsLocked, auth: engToFoPropagation.escalationAuthority })
  );

  // ====================================================
  // PART 4: CASCADE LOOP PROTECTION & IDEMPOTENCY LEDGER
  // ====================================================
  console.log("\n--- [PART 4] CASCADE LOOP PROTECTION & IDEMPOTENCY LEDGER ---");

  // Depth 0: Allowed
  const depth0Result = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    triggerIntervention: "Pacing Test Depth 0",
    operationalSignal: "Pacing 12m",
    correlationId: "CORR-DEPTH-0",
    propagationDepth: 0,
    customMetrics: { fbTablePacingIntervalMinutes: 12, foCheckInQueueLength: 10 },
  });
  assert(depth0Result.circuitBreakerTripped === false, "Depth 0 propagation passes without tripping circuit breaker");

  // Depth 1: Allowed
  const depth1Result = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    triggerIntervention: "Pacing Test Depth 1",
    operationalSignal: "Pacing 12m",
    correlationId: "CORR-DEPTH-1",
    propagationDepth: 1,
    customMetrics: { fbTablePacingIntervalMinutes: 12, foCheckInQueueLength: 10 },
  });
  assert(depth1Result.circuitBreakerTripped === false, "Depth 1 single-hop propagation passes without tripping circuit breaker");

  // Depth 2: Circuit breaker TRIPPED!
  const depth2Result = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    triggerIntervention: "Pacing Test Depth 2",
    operationalSignal: "Pacing 12m",
    correlationId: "CORR-DEPTH-2",
    propagationDepth: 2,
    customMetrics: { fbTablePacingIntervalMinutes: 12, foCheckInQueueLength: 10 },
  });
  assert(
    depth2Result.circuitBreakerTripped === true &&
    depth2Result.propagationStatus === "CASCADE_LOOP_CIRCUIT_BREAKER_TRIPPED" &&
    depth2Result.humanJudgmentRequired === true &&
    depth2Result.decisionTraceSteps.some((s) => s.stage === "ACTION" && s.detail.includes("halted automated cascade")),
    "Depth 2 cascade trips circuit breaker to ABSTAIN / HUMAN_RESOLUTION_REQUIRED, halting infinite loops",
    JSON.stringify({ status: depth2Result.propagationStatus, breaker: depth2Result.circuitBreakerTripped })
  );

  // Duplicate Event Idempotency Ledger
  const firstEvent = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    triggerIntervention: "Idempotency Test Event",
    operationalSignal: "First occurrence",
    correlationId: "CORR-IDEMPOTENT-LEDGER-TEST-999",
    propagationDepth: 0,
  });
  assert(firstEvent.isDuplicateEvent === false, "First event with unique correlation ID is accepted and propagated");

  const duplicateEvent = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    triggerIntervention: "Idempotency Test Event Duplicate",
    operationalSignal: "Replayed occurrence",
    correlationId: "CORR-IDEMPOTENT-LEDGER-TEST-999",
    propagationDepth: 0,
  });
  assert(
    duplicateEvent.isDuplicateEvent === true &&
    duplicateEvent.propagationStatus === "DUPLICATE_EVENT_SUPPRESSED" &&
    duplicateEvent.decisionTraceSteps.some((s) => s.stage === "OUTCOME" && s.detail.includes("suppressed")),
    "Duplicate event with identical correlation ID is rejected & suppressed by idempotency ledger",
    JSON.stringify({ dup: duplicateEvent.isDuplicateEvent, status: duplicateEvent.propagationStatus })
  );

  // ====================================================
  // PART 5: DEC-007 SCARCE LABOR DYNAMIC RECALCULATION
  // ====================================================
  console.log("\n--- [PART 5] DEC-007 SCARCE LABOR DYNAMIC RECALCULATION ---");

  // When scarce labor is arbitrated / reallocated:
  // Front Office labor pool has Demand 8, Capacity 5 -> 160% strain
  const dec007Propagation = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FRONT_OFFICE",
    triggerIntervention: "Cross-Departmental Scarce Labor Deadlock Arbitration (DEC-007)",
    operationalSignal: "FO/HK/FB contention on 5 runners: FO demand 8 vs capacity 5",
    correlationId: "CORR-DEC007-DYNAMIC-CALC",
    propagationDepth: 0,
    customMetrics: {
      foLaborDemand: 8,
      foLaborCapacity: 5,
    },
  });

  const foStrainTelem = dec007Propagation.departmentStates.FRONT_OFFICE.laborPoolStrain;
  assert(
    foStrainTelem !== undefined &&
    foStrainTelem.laborPoolDemand === 8 &&
    foStrainTelem.laborPoolCapacity === 5 &&
    foStrainTelem.strainPercent === 160 &&
    foStrainTelem.strainState === "CRITICAL_DEFICIT" &&
    !isNaN(foStrainTelem.strainPercent),
    "DEC-007: Dynamic recalculation produces exact (8/5)*100 = 160% strain, no stale 175% values",
    JSON.stringify(foStrainTelem)
  );

  // Test dynamic labor strain adjustment when capacity changes to 4, demand 7 -> 175%
  const dynamicLaborTest = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FRONT_OFFICE",
    triggerIntervention: "Dynamic Labor Shift Test",
    operationalSignal: "4 runners available, 7 demand",
    correlationId: "CORR-DYNAMIC-LABOR-TEST",
    propagationDepth: 0,
    customMetrics: {
      foLaborDemand: 7,
      foLaborCapacity: 4,
    },
  });

  const shiftedStrain = dynamicLaborTest.departmentStates.FRONT_OFFICE.laborPoolStrain;
  assert(
    shiftedStrain !== undefined &&
    shiftedStrain.strainPercent === 175 &&
    shiftedStrain.laborDeficitCount === 3,
    "DEC-007: Dynamic labor reallocation correctly recalculates to 175% (7/4) with deficit 3",
    JSON.stringify(shiftedStrain)
  );

  // ====================================================
  // SUMMARY
  // ====================================================
  console.log("\n==================================================");
  console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runHospitalityWorkloadAndCrossDeptTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
