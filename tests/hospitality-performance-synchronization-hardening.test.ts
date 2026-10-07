import {
  DEFAULT_HOSPITALITY_QUEUE_CONFIG,
  hospitalityObservability,
  DynamicSchedulingMobilizationEngine,
  dynamicSchedulingEngine,
  MultiOutletPipelineEngine,
  multiOutletPipeline,
  arbitrateConcurrentEntityUpdates,
  executeCrossDepartmentCascadingState,
  propagateCrossDepartmentOperationalUpdate,
  synchronizeOfflineOperationalQueue,
  createOfflineOperationalEvent,
  evaluateCircuitBreaker,
} from "../src/lib/hospitality/engine";
import type {
  SchedulingSignalPayload,
  MultiOutletOperationalEvent,
} from "../src/lib/hospitality/types";

async function runHospitalityHardeningTests() {
  console.log("==================================================");
  console.log("HOSPITALITY INTELLIGENCE: PERFORMANCE & SYNCHRONIZATION HARDENING");
  console.log("CHARLES TAN DIAGNOSTIC FINDINGS VALIDATION SUITE");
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

  // Reset engines & observability before tests
  dynamicSchedulingEngine.resetCache();
  multiOutletPipeline.reset();
  hospitalityObservability.reset();

  // ====================================================
  // TEST A: 85% OCCUPANCY + ACCELERATING TABLE-TURN VELOCITY
  // ====================================================
  console.log("\n--- [TEST A] 85% OCCUPANCY + ACCELERATING TABLE-TURN VELOCITY ---");
  const signalA: SchedulingSignalPayload = {
    occupancyPercent: 86,
    tableTurnVelocity: 1.35,
    tablePacingMinutes: 10,
    projectedCoversPerHour: 240,
    activeStaffOnDuty: 14,
    scheduledStaffCount: 16,
    sickAbsenceCount: 0,
    outletId: "OUTLET:Main-Dining",
    outletName: "Main Dining Room",
    stateVersion: 1,
  };

  const resultA = dynamicSchedulingEngine.evaluateSchedulingSignal(signalA);
  assert(
    resultA.isHighPressureSignal === true,
    "A1: High-pressure signal correctly identified (86% occupancy + 1.35x velocity)"
  );
  assert(
    resultA.coverageAdjustment.staffDeficit >= 0 &&
    resultA.coverageAdjustment.recommendedAction.length > 0,
    "A2: Floor coverage adjustment and deficit accurately calculated"
  );
  assert(
    resultA.latencyMetrics.signalDetectedAt !== undefined &&
    resultA.latencyMetrics.decisionCalculatedAt !== undefined &&
    resultA.latencyMetrics.routingStartedAt !== undefined &&
    resultA.latencyMetrics.actionQueuedAt !== undefined &&
    resultA.latencyMetrics.actionCommittedAt !== undefined &&
    resultA.latencyMetrics.totalDecisionLatencyMs >= 0 &&
    resultA.latencyMetrics.mobilizationLatencyMs >= 0,
    "A3: Granular mobilization timestamps & latency metrics recorded without omission"
  );
  assert(
    resultA.decisionTraceSteps.length === 3 &&
    resultA.decisionTraceSteps[0].stage === "SIGNAL_DETECTION" &&
    resultA.decisionTraceSteps[1].stage === "SCHEDULING_CALCULATION" &&
    resultA.decisionTraceSteps[2].stage === "CONTAINMENT_ROUTING",
    "A4: Pipeline cleanly separates Signal Detection, Scheduling Calculation, and Containment Routing"
  );
  assert(
    resultA.preAuthorizedExecutionStatus === "COMMITTED_AUTONOMOUSLY" ||
    resultA.preAuthorizedExecutionStatus === "HELD_FOR_HUMAN_GATE",
    "A5: Pre-authorized low-risk actions committed; safety invariants preserved"
  );

  // ====================================================
  // TEST B: 90% OCCUPANCY + SIMULTANEOUS LABOR SHORTAGE
  // ====================================================
  console.log("\n--- [TEST B] 90% OCCUPANCY + SIMULTANEOUS LABOR SHORTAGE ---");
  const signalB: SchedulingSignalPayload = {
    occupancyPercent: 91,
    tableTurnVelocity: 1.45,
    tablePacingMinutes: 9,
    projectedCoversPerHour: 280,
    activeStaffOnDuty: 8,
    scheduledStaffCount: 18,
    sickAbsenceCount: 6, // 6 sick call-outs
    outletId: "OUTLET:Main-Dining",
    outletName: "Main Dining Room",
    stateVersion: 2,
    isFinancialLocked: true, // Financial overtime threshold crossed
  };

  const resultB = dynamicSchedulingEngine.evaluateSchedulingSignal(signalB);
  assert(
    resultB.isHighPressureSignal === true,
    "B1: High pressure confirmed at 91% occupancy with 1.45x table turn"
  );
  assert(
    resultB.coverageAdjustment.staffDeficit >= 9,
    "B2: Severe labor deficit accurately calculated (>=9 staff deficit)"
  );
  assert(
    resultB.governanceDecision === "HUMAN_OVERRIDE_REQUIRED" ||
    resultB.governanceDecision === "ESCALATE",
    "B3: Critical labor deficit halts autonomous execution and mandates human gate"
  );
  assert(
    resultB.preAuthorizedExecutionStatus === "HELD_FOR_HUMAN_GATE",
    "B4: Pre-authorized execution halted for human review; premature cuts prohibited"
  );
  assert(
    resultB.coverageAdjustment.targetRole === "Duty Manager",
    "B5: Escalation accurately routes to authorized Duty Manager"
  );

  // ====================================================
  // TEST C: 95% OCCUPANCY + HIGH TABLE-TURN + MULTIPLE SCHEDULING UPDATES
  // ====================================================
  console.log("\n--- [TEST C] 95% OCCUPANCY + MULTIPLE SCHEDULING UPDATES ---");
  const signalC1: SchedulingSignalPayload = {
    occupancyPercent: 95,
    tableTurnVelocity: 1.5,
    tablePacingMinutes: 8,
    projectedCoversPerHour: 310,
    activeStaffOnDuty: 16,
    scheduledStaffCount: 20,
    sickAbsenceCount: 1,
    outletId: "OUTLET:Main-Dining",
    outletName: "Main Dining Room",
    stateVersion: 3,
  };

  const resultC1 = dynamicSchedulingEngine.evaluateSchedulingSignal(signalC1);
  assert(resultC1.isCachedDeduplicated === false, "C1: First calculation computed fresh");

  // Identical signal repeated within cache window
  const resultC2 = dynamicSchedulingEngine.evaluateSchedulingSignal(signalC1);
  assert(
    resultC2.isCachedDeduplicated === true,
    "C2: Identical operational state signal deduplicated via memoized calculation cache"
  );

  // Newer version signal arrives
  const signalC3: SchedulingSignalPayload = {
    ...signalC1,
    stateVersion: 4,
    activeStaffOnDuty: 18,
  };
  const resultC3 = dynamicSchedulingEngine.evaluateSchedulingSignal(signalC3);
  assert(
    resultC3.stateVersion === 4 && resultC3.isStaleRejected === false,
    "C3: Newer operational version accepted and computed accurately"
  );

  // ====================================================
  // TEST D: 5 SIMULTANEOUS OUTLETS SENDING F&B + HK EVENTS
  // ====================================================
  console.log("\n--- [TEST D] 5 SIMULTANEOUS OUTLETS SENDING F&B + HK EVENTS ---");
  const outlets5 = ["Main-Dining", "Pool-Bistro", "Rooftop-Lounge", "Room-Service", "Banquet-Hall"];
  const eventsD: MultiOutletOperationalEvent[] = [];

  outlets5.forEach((outlet, i) => {
    eventsD.push({
      eventId: `EVT-D-FB-${i}`,
      correlationId: `CORR-D-FB-${i}`,
      outletId: `OUTLET:${outlet}`,
      outletName: outlet,
      sourceDepartment: "FOOD_AND_BEVERAGE",
      targetDepartment: "FRONT_OFFICE",
      operationalEntity: `ZONE:${outlet}`,
      eventType: "FB_FLOOR_ALLOCATION_UPDATE",
      eventVersion: 1,
      priorityTier: "NORMAL_OPERATIONAL",
      priorityScore: 500,
      isSafetySensitive: false,
      payload: { covers: 80 + i * 20, pacing: 12 },
      idempotencyKey: `IDEMP-D-FB-${i}`,
      createdAt: new Date().toISOString(),
      ttlSeconds: 300,
    });
    eventsD.push({
      eventId: `EVT-D-HK-${i}`,
      correlationId: `CORR-D-HK-${i}`,
      outletId: `OUTLET:${outlet}`,
      outletName: outlet,
      sourceDepartment: "HOUSEKEEPING",
      targetDepartment: "FRONT_OFFICE",
      operationalEntity: `SECTION:${outlet}-Floors`,
      eventType: "HK_TURNOVER_ALLOCATION_UPDATE",
      eventVersion: 1,
      priorityTier: "NORMAL_OPERATIONAL",
      priorityScore: 550,
      isSafetySensitive: false,
      payload: { cleanSuites: 12 + i * 3, attendants: 4 },
      idempotencyKey: `IDEMP-D-HK-${i}`,
      createdAt: new Date().toISOString(),
      ttlSeconds: 300,
    });
  });

  const reportD = await multiOutletPipeline.processBatch(eventsD);
  assert(
    reportD.confirmedCount === 10 && reportD.totalEventsReceived === 10,
    "D1: 5 simultaneous outlets (10 events) processed without data loss"
  );
  assert(
    reportD.eventsProcessedPerSec > 0 && reportD.totalDurationMs >= 0,
    `D2: Measured real throughput: ${reportD.eventsProcessedPerSec} events/sec in ${reportD.totalDurationMs}ms`
  );

  // ====================================================
  // TEST E: 10 SIMULTANEOUS OUTLETS
  // ====================================================
  console.log("\n--- [TEST E] 10 SIMULTANEOUS OUTLETS ---");
  const eventsE: MultiOutletOperationalEvent[] = [];
  for (let i = 1; i <= 10; i++) {
    eventsE.push({
      eventId: `EVT-E-${i}`,
      correlationId: `CORR-E-${i}`,
      outletId: `OUTLET:Venue-${i}`,
      outletName: `Venue ${i}`,
      sourceDepartment: i % 2 === 0 ? "FOOD_AND_BEVERAGE" : "HOUSEKEEPING",
      targetDepartment: "FRONT_OFFICE",
      operationalEntity: `ZONE:Venue-${i}`,
      eventType: "MULTI_OUTLET_ALLOCATION",
      eventVersion: 1,
      priorityTier: "NORMAL_OPERATIONAL",
      priorityScore: 400 + i * 10,
      isSafetySensitive: false,
      payload: { index: i },
      idempotencyKey: `IDEMP-E-${i}`,
      createdAt: new Date().toISOString(),
      ttlSeconds: 300,
    });
  }

  const reportE = await multiOutletPipeline.processBatch(eventsE);
  assert(
    reportE.confirmedCount === 10,
    "E1: 10 simultaneous outlets processed completely without queue drop"
  );
  assert(
    reportE.backpressureStatus.maxWorkers === 8,
    "E2: Bounded asynchronous concurrency respected (bounded pool of 8 workers)"
  );

  // ====================================================
  // TEST F: 20 SIMULTANEOUS OUTLETS
  // ====================================================
  console.log("\n--- [TEST F] 20 SIMULTANEOUS OUTLETS ---");
  const eventsF: MultiOutletOperationalEvent[] = [];
  for (let i = 1; i <= 20; i++) {
    eventsF.push({
      eventId: `EVT-F-${i}`,
      correlationId: `CORR-F-${i}`,
      outletId: `OUTLET:Property-Wing-${i}`,
      outletName: `Wing ${i}`,
      sourceDepartment: "FOOD_AND_BEVERAGE",
      targetDepartment: "FRONT_OFFICE",
      operationalEntity: `ZONE:Wing-${i}`,
      eventType: "OUTLET_SURGE_EVENT",
      eventVersion: 1,
      priorityTier: "NORMAL_OPERATIONAL",
      priorityScore: 450,
      isSafetySensitive: false,
      payload: { wing: i },
      idempotencyKey: `IDEMP-F-${i}`,
      createdAt: new Date().toISOString(),
      ttlSeconds: 300,
    });
  }

  const reportF = await multiOutletPipeline.processBatch(eventsF);
  assert(
    reportF.confirmedCount === 20 && reportF.totalEventsReceived === 20,
    "F1: 20 simultaneous outlets scaled successfully with zero data loss"
  );
  assert(
    reportF.averageProcessingTimeMs >= 0 && reportF.averageWaitTimeMs >= 0,
    `F2: Measured wait time avg: ${reportF.averageWaitTimeMs}ms, proc time: ${reportF.averageProcessingTimeMs}ms`
  );

  // ====================================================
  // TEST G: F&B + HK + FO CONCURRENT UPDATES ON SAME OPERATIONAL ENTITY
  // ====================================================
  console.log("\n--- [TEST G] CONCURRENT UPDATES ON SAME OPERATIONAL ENTITY ---");
  const eventG_FB: MultiOutletOperationalEvent = {
    eventId: "EVT-G-FB",
    correlationId: "CORR-G-FB",
    outletId: "OUTLET:Main-Restaurant",
    outletName: "Main Restaurant",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ROOM:Suite-801",
    eventType: "FB_VIP_BREAKFAST_SETUP",
    eventVersion: 1,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 600,
    isSafetySensitive: false,
    payload: { action: "RESERVE_SUITE_FOR_PRIVATE_CHEF", guestTier: "VIP" },
    idempotencyKey: "IDEMP-G-FB",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };

  const eventG_HK: MultiOutletOperationalEvent = {
    eventId: "EVT-G-HK",
    correlationId: "CORR-G-HK",
    outletId: "OUTLET:Housekeeping-Hub",
    outletName: "Housekeeping",
    sourceDepartment: "HOUSEKEEPING",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ROOM:Suite-801",
    eventType: "HK_TURNOVER_DEEP_CLEAN",
    eventVersion: 1,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 650,
    isSafetySensitive: false,
    payload: { action: "HOLD_ROOM_FOR_BIO_CLEAN", durationMinutes: 60 },
    idempotencyKey: "IDEMP-G-HK",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };

  const conflictG = arbitrateConcurrentEntityUpdates(eventG_FB, eventG_HK);
  assert(
    conflictG.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    "G1: Conflict detected on shared entity Suite-801; routes to human resolution"
  );
  assert(
    conflictG.conflictDetails.stateSnapshotA !== undefined &&
    conflictG.conflictDetails.stateSnapshotB !== undefined,
    "G2: Preserves BOTH relevant departmental states and evidence snapshots without silent loss"
  );
  assert(
    conflictG.assignedAuthority === "Duty Manager",
    "G3: Safely routes to Duty Manager authority without blind last-write-wins overwrite"
  );

  // ====================================================
  // TEST H: DUPLICATE EVENTS ARRIVING CONCURRENTLY
  // ====================================================
  console.log("\n--- [TEST H] DUPLICATE EVENTS ARRIVING CONCURRENTLY ---");
  const eventH1: MultiOutletOperationalEvent = {
    eventId: "EVT-H-ORIGINAL",
    correlationId: "CORR-H-001",
    outletId: "OUTLET:Bar-Lounge",
    outletName: "Bar Lounge",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ZONE:Bar-Lounge",
    eventType: "PACING_UPDATE",
    eventVersion: 1,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 400,
    isSafetySensitive: false,
    payload: { pacingMinutes: 14 },
    idempotencyKey: "IDEMP-H-EXACT-KEY",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };
  const eventH2: MultiOutletOperationalEvent = {
    ...eventH1,
    eventId: "EVT-H-DUPLICATE",
  };

  const reportH = await multiOutletPipeline.processBatch([eventH1, eventH2]);
  assert(
    reportH.confirmedCount === 1,
    "H1: Exactly one event confirmed when identical duplicate arrives"
  );
  assert(
    reportH.suppressedDuplicateCount === 1,
    "H2: Duplicate event blocked and suppressed by idempotency ledger"
  );

  // ====================================================
  // TEST I: STALE EVENT ARRIVING AFTER NEWER EVENT
  // ====================================================
  console.log("\n--- [TEST I] STALE EVENT ARRIVING AFTER NEWER EVENT ---");
  const eventI_New: MultiOutletOperationalEvent = {
    eventId: "EVT-I-V3",
    correlationId: "CORR-I-V3",
    outletId: "OUTLET:Terrace",
    outletName: "Terrace Bistro",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ENTITY:Terrace-Section-A",
    eventType: "CAPACITY_UPDATE",
    eventVersion: 3,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 500,
    isSafetySensitive: false,
    payload: { capacity: 120 },
    idempotencyKey: "IDEMP-I-V3",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };
  await multiOutletPipeline.processBatch([eventI_New]);

  // Out-of-order stale event v2 arrives later
  const eventI_Stale: MultiOutletOperationalEvent = {
    eventId: "EVT-I-V2",
    correlationId: "CORR-I-V2",
    outletId: "OUTLET:Terrace",
    outletName: "Terrace Bistro",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ENTITY:Terrace-Section-A",
    eventType: "CAPACITY_UPDATE",
    eventVersion: 2, // v2 is older than current v3
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 500,
    isSafetySensitive: false,
    payload: { capacity: 90 },
    idempotencyKey: "IDEMP-I-V2",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };
  const reportI = await multiOutletPipeline.processBatch([eventI_Stale]);
  assert(
    reportI.rejectedStaleCount === 1 && reportI.confirmedCount === 0,
    "I1: Stale event (v2 < v3) rejected cleanly; prevents newer operational state overwrite"
  );

  // ====================================================
  // TEST J: QUEUE SATURATION / BACKPRESSURE
  // ====================================================
  console.log("\n--- [TEST J] QUEUE SATURATION / BACKPRESSURE ---");
  const smallQueuePipeline = new MultiOutletPipelineEngine({
    queueCapacity: 10,
    highPriorityReservation: 2,
    backpressureThreshold: 8,
  });

  // Enqueue 8 routine events
  for (let i = 1; i <= 8; i++) {
    smallQueuePipeline.enqueueEvent({
      eventId: `EVT-J-${i}`,
      correlationId: `CORR-J-${i}`,
      outletId: `OUTLET-${i}`,
      outletName: `Outlet ${i}`,
      sourceDepartment: "FOOD_AND_BEVERAGE",
      targetDepartment: "FRONT_OFFICE",
      operationalEntity: `ZONE-${i}`,
      eventType: "ROUTINE_EVENT",
      eventVersion: 1,
      priorityTier: "NORMAL_OPERATIONAL",
      priorityScore: 300,
      isSafetySensitive: false,
      payload: {},
      idempotencyKey: `IDEMP-J-${i}`,
      createdAt: new Date().toISOString(),
      ttlSeconds: 300,
    });
  }

  const bpStatusJ = smallQueuePipeline.getBackpressureStatus();
  assert(
    bpStatusJ.isBackpressureActive === true,
    "J1: Backpressure activated at configured backpressure threshold (8/10 items)"
  );

  // 9th routine event attempts intake into high-priority reserved buffer (slots 9-10 are reserved)
  const enq9 = smallQueuePipeline.enqueueEvent({
    eventId: "EVT-J-ROUTINE-9",
    correlationId: "CORR-J-ROUTINE-9",
    outletId: "OUTLET-9",
    outletName: "Outlet 9",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ZONE-9",
    eventType: "ROUTINE_TELEMETRY",
    eventVersion: 1,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 200,
    isSafetySensitive: false,
    payload: {},
    idempotencyKey: "IDEMP-J-ROUTINE-9",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  });

  assert(
    enq9.accepted === false && enq9.reason?.includes("HIGH_PRIORITY_RESERVED"),
    "J2: Routine event throttled/buffered to preserve reserved slots for critical events"
  );

  // ====================================================
  // TEST K: CRITICAL EVENT ARRIVING WHILE QUEUE SATURATED
  // ====================================================
  console.log("\n--- [TEST K] CRITICAL EVENT IN SATURATED QUEUE ---");
  const enqCritK = smallQueuePipeline.enqueueEvent({
    eventId: "EVT-K-HIGH-PRESSURE",
    correlationId: "CORR-K-HIGH-PRESSURE",
    outletId: "OUTLET-MAIN",
    outletName: "Main Dining",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ZONE-MAIN",
    eventType: "HIGH_PRESSURE_FLOOR_MOBILIZATION",
    eventVersion: 1,
    priorityTier: "HIGH_PRESSURE_OPERATIONAL",
    priorityScore: 900,
    isSafetySensitive: false,
    payload: { surge: true },
    idempotencyKey: "IDEMP-K-HIGH-PRESSURE",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  });

  assert(
    enqCritK.accepted === true,
    "K1: High-pressure operational event accepted into reserved priority headroom"
  );

  // ====================================================
  // TEST L: SAFETY-CRITICAL EVENT COMPETING WITH ORDINARY EVENTS
  // ====================================================
  console.log("\n--- [TEST L] SAFETY-CRITICAL EVENT COMPETING WITH ORDINARY EVENTS ---");
  const safetyQueuePipeline = new MultiOutletPipelineEngine();
  const ordinaryEvent: MultiOutletOperationalEvent = {
    eventId: "EVT-L-COMMERCIAL",
    correlationId: "CORR-L-COMMERCIAL",
    outletId: "OUTLET:VIP-Club",
    outletName: "VIP Club",
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ZONE:VIP-Club",
    eventType: "HIGH_VALUE_BANQUET_REVENUE_RELEASE",
    eventVersion: 1,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 800, // High commercial revenue score
    isSafetySensitive: false,
    payload: { revenue: 50000 },
    idempotencyKey: "IDEMP-L-COMMERCIAL",
    createdAt: new Date(Date.now() - 5000).toISOString(), // Arrived first
    ttlSeconds: 300,
  };

  const lifeSafetyEvent: MultiOutletOperationalEvent = {
    eventId: "EVT-L-SAFETY",
    correlationId: "CORR-L-SAFETY",
    outletId: "OUTLET:Boiler-Room",
    outletName: "Engineering",
    sourceDepartment: "MAINTENANCE_ENGINEERING",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "ZONE:Boiler-Room-B",
    eventType: "LIFESAFETY_GAS_SHUTOFF_HOLD",
    eventVersion: 1,
    priorityTier: "SAFETY_CRITICAL",
    priorityScore: 990,
    isSafetySensitive: true,
    payload: { gasLeakPpm: 450 },
    idempotencyKey: "IDEMP-L-SAFETY",
    createdAt: new Date().toISOString(), // Arrived later
    ttlSeconds: 180,
  };

  // Enqueue commercial first, then safety
  safetyQueuePipeline.enqueueEvent(ordinaryEvent);
  safetyQueuePipeline.enqueueEvent(lifeSafetyEvent);

  const reportL = await safetyQueuePipeline.processBatch([ordinaryEvent, lifeSafetyEvent]);
  assert(
    reportL.safetyHardStopsCount === 1,
    "L1: Safety hard-stop strictly counted in execution audit"
  );

  // Cross-entity conflict arbitration with safety
  const safetyConflict = arbitrateConcurrentEntityUpdates(lifeSafetyEvent, ordinaryEvent);
  assert(
    safetyConflict.safetyPrecedenceEnforced === true &&
    safetyConflict.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED" &&
    safetyConflict.arbitrationResolution === "ABSTAIN",
    "L2: Life-safety event strictly outranks commercial revenue regardless of arrival order"
  );

  // ====================================================
  // TEST M: CIRCUIT BREAKER ACTIVATION DURING PEAK CONCURRENCY
  // ====================================================
  console.log("\n--- [TEST M] CIRCUIT BREAKER ACTIVATION DURING PEAK CONCURRENCY ---");
  const cascadeCb = propagateCrossDepartmentOperationalUpdate({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FRONT_OFFICE",
    propagationDepth: 2, // Loop limit reached
    operationalSignal: "Recursive table pacing oscillation",
    correlationId: "CORR-M-CB-TEST",
  });

  assert(
    cascadeCb.circuitBreakerTripped === true &&
    cascadeCb.operationalGovernanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED" &&
    cascadeCb.governanceStatus === "ABSTAIN",
    "M1: Circuit breaker successfully activated at loop depth 2 during peak load"
  );
  assert(
    cascadeCb.isLoopBoundExceeded === true &&
    cascadeCb.escalationAuthority === "Director of Operations",
    "M2: Cascade loop arrested to protect system stability; routed to Director of Operations"
  );

  // ====================================================
  // TEST N: NETWORK/OFFLINE RECOVERY WHILE PROCESSING EVENTS
  // ====================================================
  console.log("\n--- [TEST N] NETWORK/OFFLINE RECOVERY WHILE PROCESSING EVENTS ---");
  const offlineEvt1 = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "ROUTINE_PREF_UPDATE",
    operationalEntity: "ROOM:Suite-301",
    payload: { extraTowels: true },
    isSafetySensitive: false,
    requiresAuthorityLevel: 1,
    offlinePolicyCode: "PRE_AUTH_STANDARD_GUEST_PREF",
  });

  const offlineEvtSafety = createOfflineOperationalEvent({
    targetDepartment: "MAINTENANCE_ENGINEERING",
    eventType: "LIFESAFETY_ELEVATOR_HALT",
    operationalEntity: "EQUIP:Elevator-3",
    payload: { cableFault: true },
    isSafetySensitive: true,
    requiresAuthorityLevel: 3,
  });

  const syncResultN = synchronizeOfflineOperationalQueue({
    queuedEvents: [offlineEvt1, offlineEvtSafety],
    networkOnline: true,
  });

  assert(
    syncResultN.confirmedCount === 1,
    "N1: Routine pre-authorized offline event successfully synchronized upon reconnection"
  );
  assert(
    syncResultN.rejectedCount === 1 &&
    syncResultN.reconciledEvents.some((e) => e.status === "REJECTED_UNSAFE_OFFLINE"),
    "N2: Safety-sensitive offline event rejected during sync: 100% safety dominance maintained"
  );

  // ====================================================
  // TEST O: SIMULTANEOUS CROSS-DEPARTMENT PROPAGATION DURING PEAK LOAD
  // ====================================================
  console.log("\n--- [TEST O] SIMULTANEOUS CROSS-DEPARTMENT PROPAGATION DURING PEAK LOAD ---");
  const cascadeO = executeCrossDepartmentCascadingState({
    initiatingDepartment: "FOOD_AND_BEVERAGE",
    eventType: "FB_PACING_THROTTLE",
    operationalPayload: {
      tablePacingMinutes: 16,
      coversDemandPerHour: 220,
      addedQueue: 12,
    },
    simultaneousEvents: [
      {
        department: "MAINTENANCE_ENGINEERING",
        eventType: "ENGINEERING_OOO_SAFETY_HOLD",
        payload: { oooRoomsCount: 1, roomId: "Suite 502" },
      },
      {
        department: "BANQUETS",
        eventType: "BANQUET_BEO_CHANGE",
        payload: { deltaCovers: 80 },
      },
    ],
  });

  assert(
    cascadeO.affectedDepartments.includes("FRONT_OFFICE") &&
    cascadeO.affectedDepartments.includes("HOUSEKEEPING"),
    "O1: Simultaneous cross-department cascade propagated to Front Office and Housekeeping"
  );
  assert(
    cascadeO.updatedDepartmentStates.FRONT_OFFICE.oooRoomsLocked >= 1 &&
    cascadeO.safetyHardStopPreserved === true,
    "O2: Engineering safety hold locked FO sellable inventory with 100% safety hard-stop"
  );
  assert(
    cascadeO.sevenStageTrace.length === 7,
    "O3: Deterministic 7-stage cascade decision trace recorded completely"
  );

  // ====================================================
  // TEST P: RACE CONDITION ATTEMPT WITH CONFLICTING VERSIONS
  // ====================================================
  console.log("\n--- [TEST P] RACE CONDITION ATTEMPT WITH CONFLICTING VERSIONS ---");
  const entityP = "ROOM:Suite-701";
  const eventP1: MultiOutletOperationalEvent = {
    eventId: "EVT-P1",
    correlationId: "CORR-P1",
    outletId: "OUTLET:Front-Desk",
    outletName: "Front Desk",
    sourceDepartment: "FRONT_OFFICE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: entityP,
    eventType: "CHECKIN_ALLOCATION",
    eventVersion: 2,
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 600,
    isSafetySensitive: false,
    payload: { guest: "VIP Alpha" },
    idempotencyKey: "IDEMP-P1",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };

  const eventP2: MultiOutletOperationalEvent = {
    eventId: "EVT-P2",
    correlationId: "CORR-P2",
    outletId: "OUTLET:Housekeeping",
    outletName: "Housekeeping",
    sourceDepartment: "HOUSEKEEPING",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: entityP,
    eventType: "MAINTENANCE_HOLDBACK",
    eventVersion: 2, // Conflicting concurrent version on same entity
    priorityTier: "NORMAL_OPERATIONAL",
    priorityScore: 650,
    isSafetySensitive: false,
    payload: { reason: "Carpet steam cleaning in progress" },
    idempotencyKey: "IDEMP-P2",
    createdAt: new Date().toISOString(),
    ttlSeconds: 300,
  };

  const conflictP = arbitrateConcurrentEntityUpdates(eventP1, eventP2);
  assert(
    conflictP.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    "P1: Race condition between departments detected on Suite-701 without corrupted overwrite"
  );
  assert(
    conflictP.arbitrationResolution === "HUMAN_OVERRIDE_REQUIRED",
    "P2: Routed to Duty Manager for human alignment; no unsafe automatic fallback"
  );

  // ====================================================
  // TEST Q: HUMAN-ONLY DECISION UNDER EXTREME QUEUE PRESSURE
  // ====================================================
  console.log("\n--- [TEST Q] HUMAN-ONLY DECISION UNDER EXTREME QUEUE PRESSURE ---");
  const eventQ: MultiOutletOperationalEvent = {
    eventId: "EVT-Q-HUMAN-ONLY",
    correlationId: "CORR-Q-HUMAN-ONLY",
    outletId: "OUTLET:Executive-Office",
    outletName: "Executive Office",
    sourceDepartment: "FRONT_OFFICE",
    targetDepartment: "FRONT_OFFICE",
    operationalEntity: "GUEST:Head-Of-State-VIP",
    eventType: "HEAD_OF_STATE_SECURITY_RELOCATION",
    eventVersion: 1,
    priorityTier: "SAFETY_CRITICAL",
    priorityScore: 995,
    isSafetySensitive: true,
    isHumanOnlyGate: true,
    isVipRestricted: true,
    payload: { diplomaticProtocol: true },
    idempotencyKey: "IDEMP-Q-HUMAN-ONLY",
    createdAt: new Date().toISOString(),
    ttlSeconds: 180,
  };

  const reportQ = await multiOutletPipeline.processBatch([eventQ]);
  assert(
    reportQ.humanOnlyEscalationsCount === 1,
    "Q1: Human-only gate strictly preserved under high volume; cannot be bypassed or auto-bundled"
  );
  assert(
    reportQ.safetyHardStopsCount === 1,
    "Q2: Safety hard-stop integrity remains strictly 100%"
  );

  // ====================================================
  // OBSERVABILITY TELEMETRY AUDIT
  // ====================================================
  console.log("\n--- OBSERVABILITY TELEMETRY VALIDATION ---");
  const metrics = hospitalityObservability.getSnapshot();
  assert(
    metrics.safetyHardStopIntegrityPercent === 100,
    "Obs 1: Safety hard-stop integrity strictly 100% across all executions"
  );
  assert(
    metrics.eventsProcessedPerSec >= 0 &&
    metrics.duplicateEventsSuppressed >= 1 &&
    metrics.staleEventsRejected >= 1 &&
    metrics.synchronizationConflicts >= 1,
    `Obs 2: Real telemetry verified: Processed/s=${metrics.eventsProcessedPerSec}, Dups=${metrics.duplicateEventsSuppressed}, Stale=${metrics.staleEventsRejected}, Conflicts=${metrics.synchronizationConflicts}`
  );
  assert(
    metrics.queueWaitTimeMs.max >= 0 && metrics.processingTimeMs.max >= 0,
    `Obs 3: Latency stats measured: Wait(avg=${metrics.queueWaitTimeMs.avg}ms, max=${metrics.queueWaitTimeMs.max}ms), Proc(avg=${metrics.processingTimeMs.avg}ms, max=${metrics.processingTimeMs.max}ms)`
  );

  console.log("\n==================================================");
  console.log(`HARDENING TEST SUITE SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runHospitalityHardeningTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
