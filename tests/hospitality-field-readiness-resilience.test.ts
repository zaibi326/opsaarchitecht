import {
  validateAndCalculateOwnerWorkload,
  recalculateOwnerWorkloadOnQueueChange,
  executeCrossDepartmentCascadingState,
  createOfflineOperationalEvent,
  evaluateOfflineActionSafetyPolicy,
  synchronizeOfflineOperationalQueue,
  trackAndEvaluateAcknowledgementEscalation,
  acknowledgeOperationalTask,
  calculateDynamicBeoLaborDemand,
  evaluateLaborCostGuardrails,
  recordManualOverrideAccountability,
  DEFAULT_ORGANIZATIONAL_DECISION_OWNERS,
} from "../src/lib/hospitality/engine";
import {
  BanquetEventOrder,
  StaffAvailabilitySnapshot,
  LaborCostGuardrailConfig,
  ManualOverrideRequest,
} from "../src/lib/hospitality/types";

async function runHospitalityFieldReadinessAndResilienceTests() {
  console.log("==================================================");
  console.log("HOSPITALITY INTELLIGENCE: FIELD READINESS & OPERATIONAL RESILIENCE");
  console.log("NEXT ITERATION: REAL FUNCTIONAL BACKEND + TELEMETRY + RESILIENCE");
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
  // TEST A: WORKLOAD TELEMETRY & ZERO-NaN INVARIANTS
  // ====================================================
  console.log("\n--- [TEST A] OWNER WORKLOAD TELEMETRY & ZERO-NaN/INFINITY INVARIANTS ---");

  // 1. Normal Workload (2 / 5 -> 40%)
  const wNormal = validateAndCalculateOwnerWorkload({ activeLoad: 2, authorizedCapacity: 5 });
  assert(
    wNormal.isCapacityConfigured === true &&
    wNormal.utilizationPercent === 40 &&
    wNormal.remainingCapacity === 3 &&
    wNormal.workloadState === "AVAILABLE" &&
    !isNaN(wNormal.utilizationPercent!) &&
    wNormal.capacityCeilingDisplay === "2 / 5",
    "A1: Normal load (2/5) produces 40% utilization, remaining: 3, no NaN"
  );

  // 2. 0% Workload (0 / 5 -> 0%)
  const wZero = validateAndCalculateOwnerWorkload({ activeLoad: 0, authorizedCapacity: 5 });
  assert(
    wZero.utilizationPercent === 0 &&
    wZero.remainingCapacity === 5 &&
    wZero.workloadState === "AVAILABLE" &&
    !isNaN(wZero.utilizationPercent!),
    "A2: 0% load (0/5) produces 0% utilization, remaining: 5, no NaN"
  );

  // 3. 100% Workload (5 / 5 -> 100%)
  const w100 = validateAndCalculateOwnerWorkload({ activeLoad: 5, authorizedCapacity: 5 });
  assert(
    w100.utilizationPercent === 100 &&
    w100.remainingCapacity === 0 &&
    w100.workloadState === "AT_CAPACITY" &&
    !isNaN(w100.utilizationPercent!),
    "A3: 100% load (5/5) produces 100% utilization, remaining: 0, AT_CAPACITY"
  );

  // 4. >100% Workload (7 / 5 -> 140%)
  const wOver = validateAndCalculateOwnerWorkload({ activeLoad: 7, authorizedCapacity: 5 });
  assert(
    wOver.utilizationPercent === 140 &&
    wOver.remainingCapacity === 0 &&
    wOver.workloadState === "OVERLOADED" &&
    !isNaN(wOver.utilizationPercent!),
    "A4: Overload (>100%, 7/5) produces 140% utilization, remaining clamped to 0"
  );

  // 5. Zero Capacity with 0 active load (0 / 0 -> 0%, no Infinity, no NaN)
  const wZeroCap0 = validateAndCalculateOwnerWorkload({ activeLoad: 0, authorizedCapacity: 0 });
  assert(
    wZeroCap0.utilizationPercent === 0 &&
    wZeroCap0.remainingCapacity === 0 &&
    !isNaN(wZeroCap0.utilizationPercent!) &&
    isFinite(wZeroCap0.utilizationPercent!),
    "A5: Zero capacity with 0 active load produces safe 0%, no Infinity, no NaN"
  );

  // 6. Zero Capacity with active load > 0 (3 / 0 -> 999% OVERLOADED, no Infinity)
  const wZeroCapActive = validateAndCalculateOwnerWorkload({ activeLoad: 3, authorizedCapacity: 0 });
  assert(
    wZeroCapActive.utilizationPercent === 999 &&
    wZeroCapActive.workloadState === "OVERLOADED" &&
    !isNaN(wZeroCapActive.utilizationPercent!) &&
    isFinite(wZeroCapActive.utilizationPercent!),
    "A6: Zero capacity with active load safely caps at 999% OVERLOADED without Infinity"
  );

  // 7. Missing Capacity (null/undefined -> CONFIG_UNAVAILABLE, util: null, ceiling: 'Unavailable')
  const wNullCap = validateAndCalculateOwnerWorkload({ activeLoad: 2, authorizedCapacity: null as any });
  assert(
    wNullCap.isCapacityConfigured === false &&
    wNullCap.utilizationPercent === null &&
    wNullCap.workloadState === "CONFIG_UNAVAILABLE" &&
    wNullCap.capacityCeilingDisplay === "Unavailable",
    "A7: Missing capacity returns explicit CONFIG_UNAVAILABLE, util: null, never fabricates capacity"
  );

  // 8. Null active load safely handled
  const wNullActive = validateAndCalculateOwnerWorkload({ activeLoad: null as any, authorizedCapacity: 5 });
  assert(
    wNullActive.isCapacityConfigured === true &&
    wNullActive.utilizationPercent === 0 &&
    wNullActive.remainingCapacity === 5 &&
    !isNaN(wNullActive.utilizationPercent!),
    "A8: Null active load defaults safely to 0, no NaN"
  );

  // 9. Simultaneous queue changes via recalculateOwnerWorkloadOnQueueChange
  const dynamicWorkload = recalculateOwnerWorkloadOnQueueChange({
    ownerName: "Marcus Vance",
    role: "Duty Manager",
    department: "FRONT_OFFICE",
    activeDecisionsDelta: 2,
    newCapacity: 6,
    existingTelemetry: {
      ownerName: "Marcus Vance",
      role: "Duty Manager",
      department: "FRONT_OFFICE",
      activeDecisionCount: 3,
      maxConcurrentDecisions: 5,
      capacityCeilingDisplay: "3 / 5",
      utilizationPercent: 60,
      remainingCapacity: 2,
      workloadState: "NORMAL",
      isCapacityConfigured: true,
      pendingEscalations: 0,
      approachingTtlExpirations: 0,
    },
  });
  assert(
    dynamicWorkload.activeDecisionCount === 5 &&
    dynamicWorkload.maxConcurrentDecisions === 6 &&
    dynamicWorkload.utilizationPercent === Math.round((5 / 6) * 100) &&
    dynamicWorkload.remainingCapacity === 1 &&
    dynamicWorkload.workloadState === "NEAR_CAPACITY" &&
    !isNaN(dynamicWorkload.utilizationPercent!),
    "A9: Simultaneous queue change (+2 items, ceiling 6) dynamically recalculates to 83% without NaN"
  );

  // ====================================================
  // TEST B: REAL CROSS-DEPARTMENT CASCADING STATE (7-STAGE TRACE)
  // ====================================================
  console.log("\n--- [TEST B] REAL CROSS-DEPARTMENT CASCADING STATE & 7-STAGE DECISION TRACE ---");

  // 1. F&B Pacing Throttle -> Front Office -> Housekeeping Cascade
  const cascadeFb = executeCrossDepartmentCascadingState({
    initiatingDepartment: "FOOD_AND_BEVERAGE",
    eventType: "FB_PACING_THROTTLE",
    operationalPayload: {
      tablePacingMinutes: 16,
      coversDemandPerHour: 195,
      addedQueue: 10,
    },
  });
  assert(
    cascadeFb.initiatingDepartment === "FOOD_AND_BEVERAGE" &&
    cascadeFb.affectedDepartments.includes("FRONT_OFFICE") &&
    cascadeFb.affectedDepartments.includes("HOUSEKEEPING"),
    "B1: F&B pacing throttle cascades to both Front Office and Housekeeping"
  );
  assert(
    cascadeFb.sevenStageTrace.length === 7 &&
    cascadeFb.sevenStageTrace[0].stage === "SOURCE_DEPARTMENT" &&
    cascadeFb.sevenStageTrace[1].stage === "EVENT" &&
    cascadeFb.sevenStageTrace[2].stage === "AFFECTED_DEPARTMENTS" &&
    cascadeFb.sevenStageTrace[3].stage === "CASCADING_IMPACT" &&
    cascadeFb.sevenStageTrace[4].stage === "RECALCULATION" &&
    cascadeFb.sevenStageTrace[5].stage === "GOVERNANCE_DECISION" &&
    cascadeFb.sevenStageTrace[6].stage === "ACTION",
    "B2: Exactly generates 7-Stage Cascade Decision Trace (SOURCE -> EVENT -> AFFECTED -> IMPACT -> RECALC -> GOVERNANCE -> ACTION)"
  );
  assert(
    cascadeFb.updatedDepartmentStates.FRONT_OFFICE.checkInQueueLength >= 14 &&
    cascadeFb.updatedDepartmentStates.FRONT_OFFICE.operationalPressure === "CRITICAL",
    "B3: Front Office operational pressure increases to CRITICAL and queue expands"
  );

  // 2. Engineering OOO Room -> Front Office -> Housekeeping Cascade
  const cascadeEng = executeCrossDepartmentCascadingState({
    initiatingDepartment: "MAINTENANCE_ENGINEERING",
    eventType: "ENGINEERING_OOO_SAFETY_HOLD",
    operationalPayload: {
      oooRoomsCount: 1,
      roomId: "Suite 404",
    },
  });
  assert(
    cascadeEng.updatedDepartmentStates.FRONT_OFFICE.inventoryAvailable < 142 &&
    cascadeEng.updatedDepartmentStates.FRONT_OFFICE.oooRoomsLocked >= 1 &&
    cascadeEng.safetyHardStopPreserved === true,
    "B4: Engineering OOO locks FO sellable inventory and preserves 100% safety hard stop"
  );

  // 3. Front Office Containment -> Housekeeping Cascade
  const cascadeFo = executeCrossDepartmentCascadingState({
    initiatingDepartment: "FRONT_OFFICE",
    eventType: "FO_ARRIVAL_CONTAINMENT",
    operationalPayload: {
      rushRoomsRequested: 4,
    },
  });
  assert(
    cascadeFo.affectedDepartments.includes("HOUSEKEEPING") &&
    cascadeFo.updatedDepartmentStates.HOUSEKEEPING.turnaroundPressure === "HIGH_COMPRESSION",
    "B5: FO arrival peak triggers HK rush turnaround compression"
  );

  // 4. Banquet Covers Spike -> F&B & HK Cascade
  const cascadeBanquet = executeCrossDepartmentCascadingState({
    initiatingDepartment: "BANQUETS",
    eventType: "BANQUET_BEO_CHANGE",
    operationalPayload: {
      deltaCovers: 50,
    },
  });
  assert(
    cascadeBanquet.affectedDepartments.includes("FOOD_AND_BEVERAGE") &&
    cascadeBanquet.updatedDepartmentStates.BANQUETS.banquetPressure === "HIGH_DEMAND",
    "B6: Banquet covers spike cascades into HIGH_DEMAND pressure and culinary coordination"
  );

  // 5. Simultaneous Cross-Department Updates (F&B + Engineering concurrently)
  const cascadeSimultaneous = executeCrossDepartmentCascadingState({
    initiatingDepartment: "FOOD_AND_BEVERAGE",
    eventType: "FB_PACING_THROTTLE",
    operationalPayload: {
      tablePacingMinutes: 16,
    },
    simultaneousEvents: [
      {
        department: "MAINTENANCE_ENGINEERING",
        eventType: "ENGINEERING_OOO_SAFETY_HOLD",
        payload: {
          oooRoomsCount: 1,
          roomId: "Suite 404",
        },
      },
    ],
  });
  assert(
    cascadeSimultaneous.affectedDepartments.length >= 2 &&
    cascadeSimultaneous.safetyHardStopPreserved === true,
    "B7: Simultaneous cross-department updates processed without collision, maintaining safety hard-stop"
  );

  // ====================================================
  // TEST C: OFFLINE-FIRST RESILIENCE & SAFETY BARRIER
  // ====================================================
  console.log("\n--- [TEST C] OFFLINE-FIRST RESILIENCE & UNSAFE ACTION REJECTION ---");

  // 1. Create offline queued event
  const offlineEvt1 = createOfflineOperationalEvent({
    targetDepartment: "FRONT_OFFICE",
    eventType: "ACKNOWLEDGE_TASK",
    payload: { taskId: "TASK-001" },
    isSafetySensitive: false,
    requiresAuthorityLevel: 1,
  });
  assert(
    offlineEvt1.syncStatus === "LOCAL_PENDING" &&
    offlineEvt1.idempotencyKey.startsWith("IDEMP-") &&
    typeof offlineEvt1.timestamp === "string",
    "C1: Offline event created with LOCAL_PENDING status, valid idempotency key, and preserved timestamp"
  );

  // 2. Queue multiple events and preserve ordering
  const offlineEvt2 = createOfflineOperationalEvent({
    targetDepartment: "HOUSEKEEPING",
    eventType: "UPDATE_ROOM_CLEAN",
    payload: { room: "302" },
    isSafetySensitive: false,
    requiresAuthorityLevel: 1,
  });
  const queue = [offlineEvt1, offlineEvt2];
  assert(
    queue[0].eventType === "ACKNOWLEDGE_TASK" && queue[1].eventType === "UPDATE_ROOM_CLEAN",
    "C2: Outbound offline queue preserves FIFO event ordering"
  );

  // 3. Reconnect & Synchronize
  const syncResult = synchronizeOfflineOperationalQueue({
    queuedEvents: queue,
    networkOnline: true,
  });
  assert(
    syncResult.confirmedCount === 2 &&
    syncResult.reconciledEvents.length === 2 &&
    syncResult.reconciledEvents[0].status === "SERVER_CONFIRMED" &&
    syncResult.reconciledEvents[1].status === "SERVER_CONFIRMED",
    "C3: On reconnection, eligible queued events synchronize to SERVER_CONFIRMED"
  );

  // 4. Duplicate Prevention by Idempotency Key
  const queueWithDuplicates = [offlineEvt1, offlineEvt1]; // duplicate identical event
  const syncResultWithDuplicates = synchronizeOfflineOperationalQueue({
    queuedEvents: queueWithDuplicates,
    networkOnline: true,
  });
  const suppressedCount = syncResultWithDuplicates.reconciledEvents.filter(
    (e) => e.status === "DUPLICATE_SUPPRESSED"
  ).length;
  assert(
    suppressedCount === 1 && syncResultWithDuplicates.confirmedCount === 1,
    "C4: Duplicate offline event blocked by idempotency ledger, preventing repeat execution"
  );

  // 5. Unsafe Offline Action Rejection Barrier
  const unsafeOfflineEvt = createOfflineOperationalEvent({
    targetDepartment: "MAINTENANCE_ENGINEERING",
    eventType: "LIFESAFETY_STRUCTURAL_OVERRIDE",
    payload: { hazard: "Balcony" },
    isSafetySensitive: true,
    requiresAuthorityLevel: 3,
  });
  const unsafeSafetyPolicy = evaluateOfflineActionSafetyPolicy(unsafeOfflineEvt, []);
  assert(
    unsafeSafetyPolicy.isEligibleOffline === false &&
    unsafeSafetyPolicy.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED" &&
    unsafeSafetyPolicy.rejectionReason!.includes("Safety-sensitive"),
    "C5: Unsafe safety-sensitive offline action strictly rejected: ABSTAIN / STOP / HUMAN RESOLUTION REQUIRED"
  );

  // Sync rejects unsafe offline event
  const syncUnsafeResult = synchronizeOfflineOperationalQueue({
    queuedEvents: [unsafeOfflineEvt],
    networkOnline: true,
    preAuthorizedOfflinePolicies: [], // no pre-authorized policy
  });
  assert(
    syncUnsafeResult.rejectedCount === 1 &&
    syncUnsafeResult.reconciledEvents[0].status === "REJECTED_UNSAFE_OFFLINE",
    "C6: Synchronization engine halts unsafe offline action with REJECTED_UNSAFE_OFFLINE"
  );

  // ====================================================
  // TEST D: 3-MINUTE ACKNOWLEDGEMENT ESCALATION
  // ====================================================
  console.log("\n--- [TEST D] 3-MINUTE ACKNOWLEDGEMENT ESCALATION ENGINE ---");

  const taskConfig = {
    acknowledgementWindowSeconds: 180, // 3 minutes configurable
    organizationId: "ORG-OPUS-CORP",
    propertyId: "PROP-GRAND-METROPOLITAN",
    department: "FOOD_AND_BEVERAGE",
  };

  const initialTask = {
    taskId: "TASK-TEST-001",
    title: "F&B Table Pacing Hold",
    createdAt: new Date(Date.now() - 60 * 1000).toISOString(),
    currentOwner: "Chef Elena Rostova",
    currentOwnerRole: "Executive F&B Director",
    currentDepartment: "FOOD_AND_BEVERAGE",
    escalationTier: 1,
    elapsedSeconds: 60,
  };

  // 1. Before 3 minutes (< 180s)
  const evalBeforeDeadline = trackAndEvaluateAcknowledgementEscalation(
    initialTask,
    taskConfig,
    DEFAULT_ORGANIZATIONAL_DECISION_OWNERS
  );
  assert(
    evalBeforeDeadline.status === "PENDING_ACKNOWLEDGEMENT" &&
    evalBeforeDeadline.isTimeout === false,
    "D1: Task at 60s (<180s SLA) remains PENDING_ACKNOWLEDGEMENT without premature escalation"
  );

  // 2. Normal Acknowledgement before deadline
  const acknowledgedTask = acknowledgeOperationalTask(
    evalBeforeDeadline,
    "Chef Elena Rostova",
    new Date().toISOString()
  );
  assert(
    acknowledgedTask.status === "ACKNOWLEDGED" &&
    acknowledgedTask.acknowledgedAt !== undefined &&
    acknowledgedTask.isTimeout === false,
    "D2: Frontline operator acknowledgement marks status ACKNOWLEDGED with audit record"
  );

  // 3. At / After 3-Minute Deadline (185s elapsed without acknowledgement)
  const expiredTask = {
    ...initialTask,
    elapsedSeconds: 185,
  };
  const evalExpired = trackAndEvaluateAcknowledgementEscalation(
    expiredTask,
    taskConfig,
    DEFAULT_ORGANIZATIONAL_DECISION_OWNERS
  );
  assert(
    evalExpired.status === "ESCALATED_DUE_TO_TIMEOUT" &&
    evalExpired.isTimeout === true &&
    evalExpired.escalatedTo !== undefined,
    "D3: 180s SLA expiration escalates task and guarantees TIMEOUT NEVER EQUALS APPROVAL"
  );

  // 4. Overloaded owner re-routing & authorized role preservation
  assert(
    evalExpired.escalatedTo?.role === "Duty Manager" &&
    evalExpired.escalatedTo?.tier === 2,
    "D4: Escalation routes to authorized Tier 2 Duty Manager with available workload capacity"
  );

  // 5. Refusal to route to unauthorized role
  assert(
    evalExpired.escalatedTo?.role !== "UNAUTHORIZED_GUEST_INTERN" &&
    evalExpired.decisionTraceSteps.some((s) => s.phase === "AUTHORIZED_ESCALATION"),
    "D5: Escalation engine refuses routing to unauthorized roles, preserving safe governance boundaries"
  );

  // ====================================================
  // TEST E: DYNAMIC LABOR + BEO INPUTS
  // ====================================================
  console.log("\n--- [TEST E] DYNAMIC LABOR + BEO INPUTS & SICK LEAVE TRACKING ---");

  const testBeo: BanquetEventOrder = {
    beoId: "BEO-TEST-01",
    eventName: "Meridian Financial Gala Dinner",
    eventDate: "2026-10-01",
    startTime: "18:00",
    endTime: "23:00",
    expectedCovers: 350,
    guaranteedCovers: 320,
    venue: "Grand Ballroom",
    eventType: "PLATED_BANQUET",
    setupRequirements: { staffNeeded: 6, hoursNeeded: 4 },
    serviceRequirements: { waitstaffNeeded: 14, runnersNeeded: 4, bartendersNeeded: 3 },
    teardownRequirements: { staffNeeded: 6, hoursNeeded: 2.5 },
  };

  const staffAvailNominal: StaffAvailabilitySnapshot = {
    department: "BANQUETS",
    scheduledStaffCount: 30,
    activeStaffOnDuty: 28,
    sickLeaveCount: 0,
    agencyStaffAvailable: 5,
    currentDepartmentWorkload: "NORMAL",
  };

  // 1. Dynamic Labor Calculation with BEO
  const laborCalcNominal = calculateDynamicBeoLaborDemand({
    beo: testBeo,
    staffAvailability: staffAvailNominal,
    isTestMode: true,
  });
  assert(
    laborCalcNominal.totalStaffRequired > 20 &&
    laborCalcNominal.totalLaborHoursRequired > 100 &&
    laborCalcNominal.isTestMode === true &&
    laborCalcNominal.decisionTraceSteps.some((s) => s.detail.includes("TEST DATA")),
    "E1: Dynamic labor demand incorporates covers & setup/service/teardown hours with TEST DATA banner"
  );

  // 2. Sick Leave Absences Impact
  const staffAvailSickLeave: StaffAvailabilitySnapshot = {
    ...staffAvailNominal,
    scheduledStaffCount: 22,
    sickLeaveCount: 6, // 6 sick call-outs
    agencyStaffAvailable: 0,
  };
  const laborCalcSickLeave = calculateDynamicBeoLaborDemand({
    beo: testBeo,
    staffAvailability: staffAvailSickLeave,
    isTestMode: true,
  });
  assert(
    laborCalcSickLeave.currentCapacity === 16 &&
    laborCalcSickLeave.laborDeficitOrSurplus < 0 &&
    (laborCalcSickLeave.varianceStatus === "DEFICIT_WARNING" || laborCalcSickLeave.varianceStatus === "CRITICAL_DEFICIT"),
    "E2: 6 sick-leave absences drop available capacity to 16 (<21 required) and trigger DEFICIT warning"
  );

  // 3. Covers Demand Spike (+100 covers)
  const testBeoSpike: BanquetEventOrder = {
    ...testBeo,
    expectedCovers: 450,
  };
  const laborCalcSpike = calculateDynamicBeoLaborDemand({
    beo: testBeoSpike,
    staffAvailability: staffAvailNominal,
    isTestMode: true,
  });
  assert(
    laborCalcSpike.totalStaffRequired > laborCalcNominal.totalStaffRequired &&
    laborCalcSpike.totalLaborHoursRequired > laborCalcNominal.totalLaborHoursRequired,
    "E3: Banquet demand spike (+100 covers) immediately increases total required staff and hours"
  );

  // 4. BEO Cancellation
  const testBeoCancelled: BanquetEventOrder = {
    ...testBeo,
    isCancelled: true,
    cancellationNoticeHours: 12,
  };
  const laborCalcCancelled = calculateDynamicBeoLaborDemand({
    beo: testBeoCancelled,
    staffAvailability: staffAvailNominal,
    isTestMode: true,
  });
  assert(
    laborCalcCancelled.totalStaffRequired === 0 &&
    laborCalcCancelled.totalLaborHoursRequired === 0 &&
    laborCalcCancelled.recommendedAction === "RELEASE_AGENCY_LABOR_AND_REALLOCATE_CORE_STAFF",
    "E4: BEO cancellation drops labor demand to 0 hours and safely releases agency labor"
  );

  // ====================================================
  // TEST F: LABOR COST GUARDRAILS & INVARIANTS
  // ====================================================
  console.log("\n--- [TEST F] LABOR COST GUARDRAILS & SAFETY INVARIANTS ---");

  const guardrailConfig: LaborCostGuardrailConfig = {
    maxLaborCostPerCover: 22.50, // £22.50 / cover
    targetLaborCostPercentOfRevenue: 28,
    maxAgencyLaborPercent: 20,
    department: "FOOD_AND_BEVERAGE",
  };

  // 1. Normal Cost per Cover (£9,400 / 470 covers = £20.00 <= £22.50)
  const gNominal = evaluateLaborCostGuardrails({
    department: "FOOD_AND_BEVERAGE",
    actualLaborCost: 9400,
    actualOrForecastCovers: 470,
    config: guardrailConfig,
  });
  assert(
    gNominal.laborCostPerCover === 20.00 &&
    gNominal.isGuardrailBreached === false &&
    gNominal.governanceAction === "MAINTAIN_CURRENT_ROSTER",
    "F1: £20.00 / cover is within £22.50 threshold (MAINTAIN_CURRENT_ROSTER)"
  );

  // 2. Threshold Breach (£11,850 / 470 covers = £25.21 > £22.50)
  const gBreach = evaluateLaborCostGuardrails({
    department: "FOOD_AND_BEVERAGE",
    actualLaborCost: 11850,
    actualOrForecastCovers: 470,
    config: guardrailConfig,
  });
  assert(
    gBreach.isGuardrailBreached === true &&
    gBreach.laborCostPerCover === 25.21 &&
    gBreach.financialExposure > 1200 &&
    gBreach.governanceAction === "ESCALATE_HUMAN_OVERRIDE_REQUIRED",
    "F2: £25.21 / cover breaches £22.50 guardrail (£1,274 financial variance, ESCALATE_HUMAN_OVERRIDE_REQUIRED)"
  );

  // 3. Invariant: Never automatically cut labor if it compromises guest service or safety
  const gUnsafeCut = evaluateLaborCostGuardrails({
    department: "FOOD_AND_BEVERAGE",
    actualLaborCost: 14500,
    actualOrForecastCovers: 470,
    config: guardrailConfig,
    potentialSavingsAction: {
      actionType: "THROTTLE_AGENCY_LABOR",
      amount: 1500,
      noticeHours: 8,
      contractualThresholdHours: 4,
      affectsSafety: true, // Safety sensitive cut!
      affectsGuestService: true,
    },
  });
  assert(
    gUnsafeCut.isGuardrailBreached === true &&
    gUnsafeCut.safetyOrServiceProtected === true &&
    gUnsafeCut.governanceAction === "ESCALATE_HUMAN_OVERRIDE_REQUIRED" &&
    gUnsafeCut.protectionReason.includes("protect guest service and safety invariants"),
    "F3: Labor cost guardrail invariant strictly enforced: Safety risk halts automated cuts and requires human review"
  );

  // ====================================================
  // TEST G: MANUAL OVERRIDE ACCOUNTABILITY & AUDIT TRAIL
  // ====================================================
  console.log("\n--- [TEST G] MANUAL OVERRIDE ACCOUNTABILITY & AUDIT TRAIL ---");

  // 1. Valid Authorized Override
  const validOverrideReq: ManualOverrideRequest = {
    decisionId: "DEC-TEST-101",
    authorizedUser: {
      userId: "USR-MGR-402",
      userName: "Marcus Vance",
      userRole: "Duty Manager",
      authorityLevel: 2,
    },
    reasonCode: "EXECUTIVE_AUTHORITY_DISCRETION",
    explanation: "Frontline volume surge requires expedited turnaround authorization.",
    originalSystemRecommendation: "DEFER",
    overriddenAction: "EXPEDITE_ROOM_RELEASE",
  };
  const validOverrideRes = recordManualOverrideAccountability(validOverrideReq);
  assert(
    validOverrideRes.governanceVerification === "VERIFIED_AUTHORIZED_OVERRIDE" &&
    validOverrideRes.overrideId.startsWith("OVR-") &&
    validOverrideRes.authorizedUser.userId === "USR-MGR-402" &&
    validOverrideRes.traceStep !== undefined,
    "G1: Authorized manual override accepted and saved with permanent immutable audit record"
  );

  // 2. Missing Mandatory Reason Code / Explanation
  const missingReasonReq: ManualOverrideRequest = {
    ...validOverrideReq,
    explanation: "", // empty explanation
  };
  const missingReasonRes = recordManualOverrideAccountability(missingReasonReq);
  assert(
    missingReasonRes.governanceVerification === "REJECTED_MISSING_MANDATORY_REASON",
    "G2: Override without detailed explanation strictly rejected: REJECTED_MISSING_MANDATORY_REASON"
  );

  // 3. Anonymous Production Override Rejection
  const anonymousReq: ManualOverrideRequest = {
    ...validOverrideReq,
    authorizedUser: {
      userId: "ANON-000",
      userName: "Anonymous",
      userRole: "Unknown",
      authorityLevel: 1,
    },
  };
  const anonymousRes = recordManualOverrideAccountability(anonymousReq);
  assert(
    anonymousRes.governanceVerification === "REJECTED_UNAUTHORIZED",
    "G3: Anonymous production override strictly rejected: REJECTED_UNAUTHORIZED"
  );

  // 4. Emergency Life-Safety Clearance Override
  const emergencyReq: ManualOverrideRequest = {
    ...validOverrideReq,
    reasonCode: "EMERGENCY_LIFE_SAFETY",
    authorizedUser: {
      userId: "GM-001",
      userName: "Arthur Pendelton",
      userRole: "General Manager",
      authorityLevel: 4,
    },
    explanation: "Emergency evacuation drill clearance signed off by General Manager.",
  };
  const emergencyRes = recordManualOverrideAccountability(emergencyReq);
  assert(
    emergencyRes.governanceVerification === "VERIFIED_AUTHORIZED_OVERRIDE" &&
    emergencyRes.reasonCode === "EMERGENCY_LIFE_SAFETY" &&
    emergencyRes.authorityLevel === 4,
    "G4: Emergency life-safety clearance override accepted with mandatory General Manager audit trail"
  );

  // ====================================================
  // SUMMARY
  // ====================================================
  console.log("\n==================================================");
  console.log(`FIELD READINESS TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runHospitalityFieldReadinessAndResilienceTests().catch((err) => {
  console.error("Test execution fatal error:", err);
  process.exit(1);
});
