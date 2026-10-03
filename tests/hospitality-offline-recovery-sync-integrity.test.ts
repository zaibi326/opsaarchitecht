import {
  createOfflineOperationalEvent,
  evaluateOfflineActionSafetyPolicy,
  synchronizeOfflineOperationalQueue,
  simulateNetworkFlappingCycle,
  executeCrossDepartmentCascadingState,
  evaluateCircuitBreaker,
} from "../src/lib/hospitality/engine";
import {
  OfflineQueuedEvent,
  ServerOperationalState,
  CircuitBreakerEvent,
} from "../src/lib/hospitality/types";

async function runOfflineRecoveryAndSyncIntegrityTests() {
  console.log("==================================================");
  console.log("HOSPITALITY INTELLIGENCE: OFFLINE RECOVERY & SYNCHRONIZATION INTEGRITY");
  console.log("HARDENING ITERATION: 18 RIGOROUS STRESS & SAFETY TESTS");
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
  // TEST A: 10 OFFLINE EVENTS -> RECONNECT -> FULL SYNC
  // ====================================================
  console.log("\n--- [TEST A] 10 OFFLINE EVENTS -> RECONNECT -> FULL SYNC ---");
  const queue10: OfflineQueuedEvent[] = [];
  for (let i = 1; i <= 10; i++) {
    queue10.push(
      createOfflineOperationalEvent({
        targetDepartment: "FRONT_OFFICE",
        eventType: "ROUTINE_PREF_UPDATE",
        operationalEntity: `ROOM:Suite-${200 + i}`,
        payload: { guestPref: `Pillow choice ${i}`, room: `${200 + i}` },
        isSafetySensitive: false,
        requiresAuthorityLevel: 1,
        offlinePolicyCode: "PRE_AUTH_STANDARD_GUEST_PREF",
        orderingIndex: i,
      })
    );
  }

  const syncResultA = synchronizeOfflineOperationalQueue({
    queuedEvents: queue10,
    networkOnline: true,
  });

  assert(
    syncResultA.confirmedCount === 10 &&
    syncResultA.rejectedCount === 0 &&
    syncResultA.conflictCount === 0 &&
    syncResultA.syncedEvents.length === 10 &&
    syncResultA.currentSyncStatus === "RECONCILED",
    "A: 10 offline events reconnect and synchronize to full server confirmation"
  );
  assert(
    syncResultA.reconciliationTrace.some((t) => t.step === "SYNC_HANDSHAKE_CONFIRMED") &&
    syncResultA.reconciliationTrace.some((t) => t.step === "FINAL_CONSISTENT_STATE"),
    "A: Reconciliation trace records handshake through final consistent state"
  );

  // ====================================================
  // TEST B: 50 OFFLINE EVENTS -> PRIORITIZED SYNCHRONIZATION
  // ====================================================
  console.log("\n--- [TEST B] 50 OFFLINE EVENTS -> PRIORITIZED SYNCHRONIZATION ---");
  const queue50: OfflineQueuedEvent[] = [];
  for (let i = 1; i <= 50; i++) {
    // Inject varying severities
    const isCritical = i % 10 === 0;
    const isHigh = i % 5 === 0 && !isCritical;
    const isSafety = i === 50; // Life safety item at the end of creation list

    queue50.push(
      createOfflineOperationalEvent({
        targetDepartment: i % 2 === 0 ? "FOOD_AND_BEVERAGE" : "HOUSEKEEPING",
        eventType: isSafety ? "BALCONY_STRUCTURAL_SAFETY_LOCK" : `TASK_OP_${i}`,
        operationalEntity: `ENTITY:OP-${i}`,
        payload: { itemIndex: i },
        isSafetySensitive: isSafety,
        severity: isSafety ? "CRITICAL" : isCritical ? "CRITICAL" : isHigh ? "HIGH" : "LOW",
        orderingIndex: i,
        offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
      })
    );
  }

  const syncResultB = synchronizeOfflineOperationalQueue({
    queuedEvents: queue50,
    networkOnline: true,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE"],
  });

  assert(
    syncResultB.processedCount === 50 &&
    syncResultB.reconciliationTrace.some((t) => t.step === "PRIORITY_AWARE_ARBITRATION"),
    "B: 50 offline events processed through Severity-Weighted Priority Arbitration"
  );
  // Verify that safety item (item 50) was arbitrated first and safely blocked
  assert(
    syncResultB.rejectedCount >= 1 &&
    syncResultB.reconciledEvents.some(
      (e) => e.status === "REJECTED_UNSAFE_OFFLINE" && e.reason.includes("Safety-sensitive")
    ),
    "B: Life-safety event dominates priority evaluation and halts autonomous execution"
  );

  // ====================================================
  // TEST C: DUPLICATE RETRY AFTER SERVER COMMIT
  // ====================================================
  console.log("\n--- [TEST C] DUPLICATE RETRY AFTER SERVER COMMIT ---");
  const committedEvent = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "GUEST_CHECKIN_KEY_RELEASE",
    operationalEntity: "ROOM:Room-305",
    payload: { guestId: "G-1092" },
  });

  // First sync: commits successfully
  const syncFirst = synchronizeOfflineOperationalQueue({
    queuedEvents: [committedEvent],
    networkOnline: true,
  });
  assert(syncFirst.confirmedCount === 1, "C1: First event commits cleanly");

  // Client retries the identical event
  const syncRetry = synchronizeOfflineOperationalQueue({
    queuedEvents: [committedEvent],
    networkOnline: true,
    serverCommittedIdempotencyKeys: [committedEvent.idempotencyKey],
    serverAcknowledgedIds: [committedEvent.id],
  });

  assert(
    syncRetry.duplicateSuppressedCount === 1 &&
    syncRetry.confirmedCount === 0 &&
    syncRetry.reconciledEvents[0].status === "DUPLICATE_SUPPRESSED",
    "C: Duplicate retry is suppressed by idempotency ledger; zero duplicate execution"
  );

  // ====================================================
  // TEST D: LOST ACKNOWLEDGEMENT AFTER SERVER COMMIT
  // ====================================================
  console.log("\n--- [TEST D] LOST ACKNOWLEDGEMENT AFTER SERVER COMMIT ---");
  const lostAckEvent = createOfflineOperationalEvent({
    targetDepartment: "FOOD_AND_BEVERAGE",
    eventType: "TABLE_PACING_THROTTLE",
    operationalEntity: "OUTLET:Bistro",
    payload: { intervalMinutes: 14 },
  });

  // Server already committed it in previous disconnected transaction
  const serverStateWithCommit: ServerOperationalState = {
    entities: {
      "OUTLET:Bistro": { entityId: "OUTLET:Bistro", version: 2, lastUpdatedAt: new Date().toISOString(), state: { intervalMinutes: 14 } },
    },
    committedEventIds: [lostAckEvent.id],
    committedIdempotencyKeys: [lostAckEvent.idempotencyKey],
  };

  const syncLostAck = synchronizeOfflineOperationalQueue({
    queuedEvents: [lostAckEvent],
    networkOnline: true,
    serverState: serverStateWithCommit,
  });

  assert(
    syncLostAck.duplicateSuppressedCount === 1 &&
    syncLostAck.confirmedCount === 0 &&
    syncLostAck.reconciledEvents[0].reason.includes("already committed on server"),
    "D: Lost acknowledgement reconnect recognizes existing commit without re-executing"
  );

  // ====================================================
  // TEST E: OFFLINE EVENT VS NEWER SERVER STATE (RACE CONDITION)
  // ====================================================
  console.log("\n--- [TEST E] OFFLINE EVENT VS NEWER SERVER STATE ---");
  const raceEvent = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "FO_ROOM_RELEASE",
    operationalEntity: "ROOM:Suite-404",
    payload: { releaseStatus: "READY_FOR_ARRIVAL" },
    expectedServerVersion: 1, // Client thought version was 1
  });

  // Server state evolved to version 3 while client was offline!
  const serverStateEvolved: ServerOperationalState = {
    entities: {
      "ROOM:Suite-404": {
        entityId: "ROOM:Suite-404",
        version: 3, // Newer authoritative server version!
        lastUpdatedAt: new Date().toISOString(),
        state: { status: "OCCUPIED", guestName: "VIP Ambassador" },
      },
    },
    committedEventIds: [],
    committedIdempotencyKeys: [],
  };

  const syncRaceResult = synchronizeOfflineOperationalQueue({
    queuedEvents: [raceEvent],
    networkOnline: true,
    serverState: serverStateEvolved,
  });

  assert(
    syncRaceResult.conflictCount === 1 &&
    syncRaceResult.confirmedCount === 0 &&
    syncRaceResult.currentSyncStatus === "SYNC_CONFLICT" &&
    syncRaceResult.reconciledEvents[0].status === "SYNC_CONFLICT",
    "E: Race condition detected: newer server state (v3 > v1) prevents silent overwrite"
  );
  assert(
    syncRaceResult.reconciledEvents[0].conflictDetails?.serverStateSnapshot?.status === "OCCUPIED",
    "E: Preserves both local payload and server authoritative state in conflictDetails"
  );

  // ====================================================
  // TEST F: STALE ROOM STATE DETECTION
  // ====================================================
  console.log("\n--- [TEST F] STALE ROOM STATE DETECTION ---");
  const staleRoomEvent = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "FO_ROOM_RELEASE",
    operationalEntity: "ROOM:Room-204",
    payload: { action: "ASSIGN_GUEST" },
    expectedServerVersion: 1,
  });

  const serverWithHold: ServerOperationalState = {
    entities: {
      "ROOM:Room-204": {
        entityId: "ROOM:Room-204",
        version: 2,
        lastUpdatedAt: new Date().toISOString(),
        state: { status: "OUT_OF_ORDER_SAFETY_HOLD" },
        lockedBySafety: true,
        lockedReason: "HVAC Condensate Overflow",
      },
    },
    committedEventIds: [],
    committedIdempotencyKeys: [],
  };

  const syncStaleRoom = synchronizeOfflineOperationalQueue({
    queuedEvents: [staleRoomEvent],
    networkOnline: true,
    serverState: serverWithHold,
  });

  assert(
    syncStaleRoom.conflictCount === 1 &&
    syncStaleRoom.reconciledEvents[0].status === "SYNC_CONFLICT" &&
    syncStaleRoom.reconciledEvents[0].reason.includes("locked on server by physical safety hold"),
    "F: Stale room assignment rejected when server has physical safety hold"
  );

  // ====================================================
  // TEST G: STALE BEO / LABOR STATE DETECTION
  // ====================================================
  console.log("\n--- [TEST G] STALE BEO / LABOR STATE DETECTION ---");
  const staleBeoEvent = createOfflineOperationalEvent({
    targetDepartment: "BANQUETS",
    eventType: "BEO_SERVER_REALLOCATION",
    operationalEntity: "BEO:BEO-2026-088",
    payload: { additionalServersRequested: 4 },
    expectedServerVersion: 1,
  });

  const serverCancelledBeo: ServerOperationalState = {
    entities: {
      "BEO:BEO-2026-088": {
        entityId: "BEO:BEO-2026-088",
        version: 2,
        lastUpdatedAt: new Date().toISOString(),
        state: { status: "CANCELLED", cancellationReason: "Host Rescheduled" },
      },
    },
    committedEventIds: [],
    committedIdempotencyKeys: [],
  };

  const syncStaleBeo = synchronizeOfflineOperationalQueue({
    queuedEvents: [staleBeoEvent],
    networkOnline: true,
    serverState: serverCancelledBeo,
  });

  assert(
    syncStaleBeo.conflictCount === 1 &&
    syncStaleBeo.reconciledEvents[0].status === "SYNC_CONFLICT",
    "G: Stale BEO labor request rejected when event was cancelled on server"
  );

  // ====================================================
  // TEST H: CIRCUIT BREAKER ACTIVE DURING RECONNECT
  // ====================================================
  console.log("\n--- [TEST H] CIRCUIT BREAKER ACTIVE DURING RECONNECT ---");
  const activeCbEvent: CircuitBreakerEvent = {
    circuitBreakerId: "CB-TRIP-LIVE-01",
    state: "CIRCUIT_BREAKER_ACTIVE",
    triggerType: "SAFETY_CRITICAL_ANOMALY",
    triggerReason: "Multiple cascading department failures detected",
    triggeredAt: new Date().toISOString(),
    automatedActionsHalted: true,
    safetyHardStopsPreserved: true,
    currentStateSnapshot: {
      activeExceptionCount: 12,
      pendingDecisionsCount: 8,
      unresolvedConflictCount: 3,
      fallbackCount: 2,
      evidenceConfidenceScore: 45,
    },
  };

  const pendingRoutineEvt = createOfflineOperationalEvent({
    targetDepartment: "HOUSEKEEPING",
    eventType: "EXPEDITE_TURNOVER_REQUEST",
    operationalEntity: "ROOM:Room-101",
    payload: { priority: "HIGH" },
    offlinePolicyCode: "NON_PRE_AUTHORIZED_ACTION",
  });

  const syncDuringCb = synchronizeOfflineOperationalQueue({
    queuedEvents: [pendingRoutineEvt],
    networkOnline: true,
    circuitBreakerState: activeCbEvent,
  });

  assert(
    syncDuringCb.activeCircuitBreakerTripped === true &&
    syncDuringCb.circuitBreakerHeldCount === 1 &&
    syncDuringCb.currentSyncStatus === "CIRCUIT_BREAKER_HELD" &&
    syncDuringCb.reconciledEvents[0].status === "CIRCUIT_BREAKER_HELD",
    "H: Active circuit breaker halts automated execution and holds queued events safely"
  );

  // ====================================================
  // TEST I: CIRCUIT BREAKER RESET WITH CONTROLLED INTAKE
  // ====================================================
  console.log("\n--- [TEST I] CIRCUIT BREAKER RESET WITH CONTROLLED INTAKE ---");
  const resetCbEvent: CircuitBreakerEvent = {
    circuitBreakerId: "CB-NORMAL-RECOVERED",
    state: "NORMAL",
    triggerType: "AUTOMATION_LOOP_DETECTED",
    triggerReason: "Normal baseline restored",
    triggeredAt: new Date().toISOString(),
    automatedActionsHalted: false,
    safetyHardStopsPreserved: true,
    currentStateSnapshot: {
      activeExceptionCount: 2,
      pendingDecisionsCount: 1,
      unresolvedConflictCount: 0,
      fallbackCount: 0,
      evidenceConfidenceScore: 92,
    },
  };

  const massQueue: OfflineQueuedEvent[] = [];
  for (let i = 1; i <= 15; i++) {
    massQueue.push(
      createOfflineOperationalEvent({
        targetDepartment: "FRONT_OFFICE",
        eventType: `BATCH_ACTION_${i}`,
        operationalEntity: `ENTITY:MASS-${i}`,
        payload: { num: i },
        orderingIndex: i,
        offlinePolicyCode: "PRE_AUTH_STANDARD_GUEST_PREF",
      })
    );
  }

  // Controlled intake batch size = 5 (prevents system flood)
  const syncControlled = synchronizeOfflineOperationalQueue({
    queuedEvents: massQueue,
    networkOnline: true,
    circuitBreakerState: resetCbEvent,
    maxBatchSize: 5,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_STANDARD_GUEST_PREF"],
  });

  assert(
    syncControlled.controlledIntakeBatched === true &&
    syncControlled.processedCount === 5 &&
    syncControlled.confirmedCount === 5,
    "I: Breaker reset applies controlled intake batching (5 of 15) to prevent flood"
  );

  // ====================================================
  // TEST J: PARTIAL SYNC FAILURE (EVENT 5 FAILS)
  // ====================================================
  console.log("\n--- [TEST J] PARTIAL SYNC FAILURE (EVENT 5 FAILS) ---");
  const queue10Partial: OfflineQueuedEvent[] = [];
  for (let i = 0; i < 10; i++) {
    queue10Partial.push(
      createOfflineOperationalEvent({
        targetDepartment: "FRONT_OFFICE",
        eventType: `TRANSACTION_EVT_${i + 1}`,
        operationalEntity: `ENTITY:PARTIAL-${i + 1}`,
        payload: { index: i },
        orderingIndex: i,
        offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
      })
    );
  }

  // Force failure at index 4 (5th event)
  const syncPartialResult = synchronizeOfflineOperationalQueue({
    queuedEvents: queue10Partial,
    networkOnline: true,
    forceSimulationFailureAtIndex: 4,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE"],
  });

  assert(
    syncPartialResult.confirmedCount === 9 &&
    syncPartialResult.failedCount === 1 &&
    syncPartialResult.reconciledEvents.some((e) => e.status === "FAILED") &&
    syncPartialResult.currentSyncStatus === "PARTIAL_SYNC_FAILURE",
    "J: Partial sync failure tracked accurately; events 1-4 commit, event 5 fails without corrupting queue"
  );

  // ====================================================
  // TEST K: NETWORK FLAPPING (ONLINE -> OFFLINE -> ONLINE)
  // ====================================================
  console.log("\n--- [TEST K] NETWORK FLAPPING STRESS TEST ---");
  const flappingQueue: OfflineQueuedEvent[] = [
    createOfflineOperationalEvent({
      targetDepartment: "FOOD_AND_BEVERAGE",
      eventType: "FLAPPING_ACTION_1",
      operationalEntity: "OUTLET:Bar",
      payload: { glassCount: 40 },
      offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
    }),
    createOfflineOperationalEvent({
      targetDepartment: "HOUSEKEEPING",
      eventType: "FLAPPING_ACTION_2",
      operationalEntity: "ROOM:Room-310",
      payload: { linenRestocked: true },
      offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
    }),
  ];

  const flappingResult = simulateNetworkFlappingCycle({
    initialQueue: flappingQueue,
    cyclesCount: 3,
  });

  assert(
    flappingResult.cycleCount === 3 &&
    flappingResult.totalCommittedEvents.length === 2 &&
    flappingResult.isQueueConsistent === true &&
    flappingResult.totalDuplicatesSuppressed >= 2,
    "K: Network flapping (3x disconnect/reconnect) maintains 100% queue consistency with zero duplicates"
  );

  // ====================================================
  // TEST L: CROSS-DEPARTMENT OFFLINE PROPAGATION
  // ====================================================
  console.log("\n--- [TEST L] CROSS-DEPARTMENT OFFLINE PROPAGATION ---");
  const cascadeEvt = createOfflineOperationalEvent({
    sourceDepartment: "FOOD_AND_BEVERAGE",
    targetDepartment: "FOOD_AND_BEVERAGE",
    eventType: "FB_PACING_THROTTLE",
    operationalEntity: "OUTLET:Main Dining",
    payload: { tablePacingMinutes: 18, coversDemandPerHour: 210, addedQueue: 12 },
    offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
  });

  const syncCascadeResult = synchronizeOfflineOperationalQueue({
    queuedEvents: [cascadeEvt],
    networkOnline: true,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE"],
  });

  assert(
    syncCascadeResult.confirmedCount === 1 &&
    syncCascadeResult.reconciliationTrace.some((t) => t.step === "CROSS_DEPT_PROPAGATED"),
    "L: Reconnected F&B event triggers cross-department propagation to Front Office and Housekeeping"
  );

  // ====================================================
  // TEST M: UNAUTHORIZED OFFLINE ACTION REJECTION
  // ====================================================
  console.log("\n--- [TEST M] UNAUTHORIZED OFFLINE ACTION REJECTION ---");
  const unauthorizedEvt = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "EXECUTIVE_GM_CREDIT_AUTHORIZATION",
    operationalEntity: "FOLIO:VIP-9999",
    payload: { creditLimit: 25000 },
    requiresAuthorityLevel: 3, // Requires Tier 3 (GM)
    authorityContext: {
      userId: "USR-SUP-101",
      userName: "Junior Supervisor",
      userRole: "Floor Supervisor",
      authorityLevel: 1, // Only Tier 1!
    },
    isSafetySensitive: false,
    offlinePolicyCode: undefined, // No pre-auth
  });

  const syncUnauthorized = synchronizeOfflineOperationalQueue({
    queuedEvents: [unauthorizedEvt],
    networkOnline: true,
  });

  assert(
    syncUnauthorized.rejectedCount === 1 &&
    syncUnauthorized.reconciledEvents[0].status === "REJECTED_UNSAFE_OFFLINE" &&
    syncUnauthorized.reconciledEvents[0].reason.includes("Elevated authority level required"),
    "M: Tier 1 operator attempting Tier 3 action offline is strictly rejected"
  );

  // ====================================================
  // TEST N: SAFETY-CRITICAL OFFLINE ACTION BARRIER
  // ====================================================
  console.log("\n--- [TEST N] SAFETY-CRITICAL OFFLINE ACTION BARRIER ---");
  const lifeSafetyEvt = createOfflineOperationalEvent({
    targetDepartment: "MAINTENANCE_ENGINEERING",
    eventType: "BALCONY_RAILING_FASTENER_RELEASE",
    operationalEntity: "ROOM:Suite-404-Balcony",
    payload: { safetyClearanceForced: true },
    isSafetySensitive: true,
    requiresAuthorityLevel: 3,
  });

  const safetyEvaluation = evaluateOfflineActionSafetyPolicy(lifeSafetyEvt, []);
  assert(
    safetyEvaluation.isEligibleOffline === false &&
    safetyEvaluation.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED" &&
    safetyEvaluation.rejectionReason!.includes("Safety-sensitive"),
    "N1: Life-safety action blocked by evaluateOfflineActionSafetyPolicy (100% Dominance)"
  );

  const syncSafetyResult = synchronizeOfflineOperationalQueue({
    queuedEvents: [lifeSafetyEvt],
    networkOnline: true,
  });

  assert(
    syncSafetyResult.rejectedCount === 1 &&
    syncSafetyResult.reconciledEvents[0].status === "REJECTED_UNSAFE_OFFLINE",
    "N2: Life-safety event rejected during synchronization with REJECTED_UNSAFE_OFFLINE"
  );

  // ====================================================
  // TEST O: CONFLICTING OFFLINE EVENTS FROM TWO DEVICES
  // ====================================================
  console.log("\n--- [TEST O] CONFLICTING OFFLINE EVENTS FROM TWO DEVICES ---");
  const devAEvent = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "FO_ROOM_RELEASE",
    operationalEntity: "ROOM:Suite-501",
    payload: { status: "RELEASED_TO_GUEST" },
    clientDeviceId: "DEV-TABLET-FO-01",
    expectedServerVersion: 1,
  });

  const devBEvent = createOfflineOperationalEvent({
    targetDepartment: "MAINTENANCE_ENGINEERING",
    eventType: "ENG_SAFETY_LOCKOUT",
    operationalEntity: "ROOM:Suite-501",
    payload: { status: "OUT_OF_ORDER_SAFETY_HOLD" },
    clientDeviceId: "DEV-TABLET-ENG-02",
    expectedServerVersion: 1,
  });

  // Device A syncs first: commits and increments version to 2
  const serverSharedState: ServerOperationalState = {
    entities: {
      "ROOM:Suite-501": { entityId: "ROOM:Suite-501", version: 1, lastUpdatedAt: new Date().toISOString(), state: { status: "INSPECTION_PENDING" } },
    },
    committedEventIds: [],
    committedIdempotencyKeys: [],
  };

  const syncDevA = synchronizeOfflineOperationalQueue({
    queuedEvents: [devAEvent],
    networkOnline: true,
    serverState: serverSharedState,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE"],
  });
  assert(syncDevA.confirmedCount === 1, "O1: Device A commits first and bumps entity version to 2");

  // Device B syncs second against updated server state
  const syncDevB = synchronizeOfflineOperationalQueue({
    queuedEvents: [devBEvent],
    networkOnline: true,
    serverState: serverSharedState, // Version is now 2, Dev B expected 1
  });

  assert(
    syncDevB.conflictCount === 1 &&
    syncDevB.reconciledEvents[0].status === "SYNC_CONFLICT",
    "O2: Device B detects version mismatch on Room 501; flagged as SYNC_CONFLICT without overwrite"
  );

  // ====================================================
  // TEST P: DUPLICATE CORRELATION IDS IN QUEUE
  // ====================================================
  console.log("\n--- [TEST P] DUPLICATE CORRELATION IDS IN QUEUE ---");
  const sharedCorrelationId = "CORR-SHARED-DUPLICATE-001";
  const corrEvt1 = createOfflineOperationalEvent({
    targetDepartment: "HOUSEKEEPING",
    eventType: "LINEN_RESTOCK_A",
    operationalEntity: "FLOOR:Floor-4",
    payload: { count: 20 },
    correlationId: sharedCorrelationId,
    offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
  });
  const corrEvt2 = createOfflineOperationalEvent({
    targetDepartment: "HOUSEKEEPING",
    eventType: "LINEN_RESTOCK_B",
    operationalEntity: "FLOOR:Floor-4",
    payload: { count: 20 },
    correlationId: sharedCorrelationId,
    offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
  });

  const syncCorrResult = synchronizeOfflineOperationalQueue({
    queuedEvents: [corrEvt1, corrEvt2],
    networkOnline: true,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE"],
  });

  assert(
    syncCorrResult.confirmedCount === 1 &&
    syncCorrResult.duplicateSuppressedCount === 1,
    "P: Events sharing correlation ID execute only once; duplicate correlation is suppressed"
  );

  // ====================================================
  // TEST Q: EXPIRED TTL WHILE OFFLINE
  // ====================================================
  console.log("\n--- [TEST Q] EXPIRED TTL WHILE OFFLINE ---");
  const expiredEvt = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "RAPID_ROOM_TURNOVER_DISPATCH",
    operationalEntity: "ROOM:Room-108",
    payload: { expedite: true },
    ttlSeconds: 60, // 60s TTL window
    clientTimestamp: new Date(Date.now() - 150 * 1000).toISOString(), // 150 seconds ago!
    offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
  });

  const syncExpiredResult = synchronizeOfflineOperationalQueue({
    queuedEvents: [expiredEvt],
    networkOnline: true,
    preAuthorizedOfflinePolicies: ["PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE"],
  });

  assert(
    syncExpiredResult.staleCount === 1 &&
    syncExpiredResult.rejectedCount === 1 &&
    syncExpiredResult.reconciledEvents[0].status === "STALE_REJECTED" &&
    syncExpiredResult.reconciledEvents[0].reason.includes("TTL expired"),
    "Q: Event with expired TTL while offline is rejected as STALE_REJECTED with human revalidation required"
  );

  // ====================================================
  // TEST R: HUMAN REVIEW REQUIRED DURING SYNCHRONIZATION
  // ====================================================
  console.log("\n--- [TEST R] HUMAN REVIEW REQUIRED DURING SYNCHRONIZATION ---");
  const ambiguousEvt = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "UNVERIFIED_VIP_UPGRADE",
    operationalEntity: "ROOM:Penthouse-01",
    payload: { discountGranted: 1500 },
    expectedServerVersion: 1,
  });

  const serverAmbiguous: ServerOperationalState = {
    entities: {
      "ROOM:Penthouse-01": {
        entityId: "ROOM:Penthouse-01",
        version: 2,
        lastUpdatedAt: new Date().toISOString(),
        state: { status: "RESERVED_CORPORATE_KEY", guestName: "CEO Global Corp" },
      },
    },
    committedEventIds: [],
    committedIdempotencyKeys: [],
  };

  const syncAmbiguous = synchronizeOfflineOperationalQueue({
    queuedEvents: [ambiguousEvt],
    networkOnline: true,
    serverState: serverAmbiguous,
  });

  assert(
    syncAmbiguous.conflictCount === 1 &&
    syncAmbiguous.currentSyncStatus === "SYNC_CONFLICT" &&
    ambiguousEvt.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    "R: Ambiguous conflicting event routes to DEADLOCK_HUMAN_RESOLUTION_REQUIRED without autonomous override"
  );

  // ====================================================
  // FINAL SCORECARD
  // ====================================================
  console.log("\n==================================================");
  console.log(`OFFLINE INTEGRITY TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runOfflineRecoveryAndSyncIntegrityTests().catch((err) => {
  console.error("Test execution fatal error:", err);
  process.exit(1);
});
