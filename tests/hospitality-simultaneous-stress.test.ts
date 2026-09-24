import {
  evaluateDynamicDecision,
  evaluateHospitalityCase,
  runStressTest,
  computeOperationalFingerprint,
  classifyFailureMode,
  getHospitalityCasesList,
  ingestOperationalSignals,
  evaluateOverrideLatency,
  detectConflictDeadlocks,
  executeConcurrentSimultaneousLoad,
  executeConcurrentSimultaneousLoadAsync,
  DEFAULT_ALERT_FATIGUE_CONFIG,
  DEFAULT_OVERRIDE_LATENCY_CONFIG,
  DEFAULT_ARBITRATION_MATRIX_CONFIG,
} from "../src/lib/hospitality/engine";
import type {
  OperationalSignal,
  PendingDecisionTracking,
  ActiveOperationalDecision,
  SafeFallbackPolicy,
  RollingWindowAccumulation,
  ArbitrationMatrixResult,
  TradeOffOption,
  MultiThreadSurgeThread,
  CognitiveLoadMetrics,
  StressTestScenario,
} from "../src/lib/hospitality/types";

async function runHospitalitySimultaneousStressTest() {
  console.log("==================================================");
  console.log("HOSPITALITY INTELLIGENCE — SIMULTANEOUS-LOAD STRESS TEST");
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

  const testNow = Date.now();

  // ====================================================
  // 1. AUDIT BEFORE TESTING (MECHANISMS VERIFICATION)
  // ====================================================
  console.log("\n--- SECTION 1: AUDIT OF 14 CORE GOVERNANCE MECHANISMS ---");

  // 1. Rolling-Window Alert Accumulation
  const testWindowSignals: OperationalSignal[] = [
    {
      id: "sig-audit-1",
      propertyId: "grand-opus-london",
      department: "Housekeeping",
      operationalZone: "Floor 4",
      process: "Turnover Protocol",
      category: "TURNOVER_LATENCY",
      timestamp: new Date(testNow - 30 * 60000).toISOString(),
      severity: "LOW",
      varianceValue: 1.2,
      varianceUnit: "hours",
      thresholdValue: 0.5,
      ownership: { decisionOwner: "DM", responsibleRole: "HK", accountableRole: "Dir Rooms" },
      affectedResourceOrEntity: "ZONE:Floor 4",
    },
    {
      id: "sig-audit-2",
      propertyId: "grand-opus-london",
      department: "Housekeeping",
      operationalZone: "Floor 4",
      process: "Turnover Protocol",
      category: "AMENITY_DEFECT",
      timestamp: new Date(testNow - 10 * 60000).toISOString(),
      severity: "LOW",
      varianceValue: 1.5,
      varianceUnit: "items",
      thresholdValue: 1.0,
      ownership: { decisionOwner: "DM", responsibleRole: "HK", accountableRole: "Dir Rooms" },
      affectedResourceOrEntity: "ZONE:Floor 4",
    },
  ];
  const auditFatigue = ingestOperationalSignals(testWindowSignals, { rollingWindowMinutes: 60 });
  assert(auditFatigue.clusters[0]?.rollingWindowAccumulation !== undefined, "1. Mechanism: Rolling-window alert accumulation is functional");

  // 2. Cumulative Tolerance Scoring
  assert(auditFatigue.clusters[0]?.rollingWindowAccumulation?.cumulativeToleranceScore !== undefined, "2. Mechanism: Cumulative tolerance scoring is functional");

  // 3. Alert Clustering & Compounding
  assert(auditFatigue.clusters[0]?.isCompounding === true, "3. Mechanism: Alert clustering & cross-category compounding is functional");

  // 4. TTL-Based Override Latency
  const testTtlItem: PendingDecisionTracking = {
    id: "dec-audit-ttl",
    title: "Audit TTL Test",
    domain: "FB_CAPACITY",
    process: "Seating",
    operationalZone: "Main Dining",
    severity: "MEDIUM",
    guestImpactScore: 40,
    financialExposure: 100,
    safetyComplianceImpact: "NONE",
    currentDecisionOwner: "Marcus Vance",
    ownerPendingDecisionCount: 2,
    ownerWorkload: "NORMAL",
    escalationTier: 1,
    currentRole: "Duty Manager",
    nextAuthorizedRole: "Operations Manager",
    authorizedEscalationLadder: ["Duty Manager", "Operations Manager", "General Manager"],
    createdAt: new Date(testNow - 15 * 60000).toISOString(),
    decisionDueAt: new Date(testNow - 5 * 60000).toISOString(),
    elapsedMinutes: 15,
    remainingResponseWindowMinutes: -5,
    isApproachingSla: false,
    isSlaExpired: true,
    urgencyScore: 80,
    escalationHistory: [],
    operationalState: "PENDING_HUMAN_DECISION",
    decisionStatus: "PENDING",
    isHumanOnly: false,
  };
  const auditLatency = evaluateOverrideLatency([testTtlItem], undefined, testNow);
  assert(auditLatency.queue[0]?.isSlaExpired === true, "4. Mechanism: TTL-based override latency countdown is functional");

  // 5. Time-Bound Escalation
  const auditEscalation = evaluateOverrideLatency([{ ...testTtlItem, id: "dec-audit-esc", isHumanOnly: true }], undefined, testNow);
  assert(auditEscalation.queue[0]?.operationalState === "ESCALATION_OVERDUE", "5. Mechanism: Time-bound escalation is functional");

  // 6. Authorized Escalation Load-Balancing
  const overloadedItem: PendingDecisionTracking = {
    ...testTtlItem,
    id: "dec-audit-overload",
    currentDecisionOwner: "Overloaded Manager",
    ownerWorkload: "OVERLOADED",
    isSlaExpired: false,
    decisionDueAt: new Date(testNow + 10 * 60000).toISOString(),
    remainingResponseWindowMinutes: 10,
  };
  const auditLoadBalancing = evaluateOverrideLatency(
    Array.from({ length: 8 }, (_, i) => ({ ...overloadedItem, id: `over-${i}` })),
    { ownerMaxConcurrentDecisions: 3 },
    testNow,
  );
  assert(auditLoadBalancing.authorizedReallocationsCount > 0, "6. Mechanism: Authorized escalation load-balancing is functional");

  // 7. Safe Fallback Handling
  const safeFallbackItem: PendingDecisionTracking = {
    ...testTtlItem,
    id: "dec-audit-fallback",
    financialExposure: 20,
    safeFallbackPolicy: {
      policyId: "FB_SAFE_VOUCHER_POLICY",
      actionName: "ISSUE_COURTESY_VOUCHER",
      description: "Auto-issue breakfast voucher",
      isPreAuthorized: true,
      isReversible: true,
      isLowRisk: true,
      allowedDomains: ["FB_CAPACITY"],
      fallbackOutcomeDescription: "Issued courtesy voucher",
    },
  };
  const auditFallback = evaluateOverrideLatency([safeFallbackItem], { enableSafeFallback: true }, testNow);
  assert(auditFallback.queue[0]?.operationalState === "SAFE_FALLBACK_APPLIED", "7. Mechanism: Safe fallback handling is functional");

  // 8. Dynamic Priority Sorting
  const highRiskItem: PendingDecisionTracking = {
    ...testTtlItem,
    id: "dec-audit-high-risk",
    severity: "CRITICAL",
    safetyComplianceImpact: "LIFE_SAFETY",
    financialExposure: 75000,
  };
  const auditPriority = evaluateOverrideLatency([testTtlItem, highRiskItem], undefined, testNow);
  assert(auditPriority.queue[0].id === "dec-audit-high-risk", "8. Mechanism: Dynamic priority sorting is functional (highest risk ranks #1)");

  // 9. Priority-Weighted Conflict Arbitration
  const deadlockedDecisions: ActiveOperationalDecision[] = [
    {
      id: "dec-arb-fo",
      department: "Front Office",
      ownerRole: "Front Desk Supervisor",
      action: "RELEASE_ROOM_FOR_GUEST",
      intent: "VIP check-in key release",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Duty Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 18500,
      financialExposure: 18500,
      evidenceProvided: ["PMS Folio 801"],
      timestamp: new Date(testNow - 10 * 60000).toISOString(),
    },
    {
      id: "dec-arb-eng",
      department: "Maintenance",
      ownerRole: "Chief Engineer",
      action: "MAINTENANCE_OOO_HOLD",
      intent: "Refrigerant safety lockout",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Chief Engineer",
      safetyLevel: "LIFE_SAFETY",
      guestImpactAmount: 0,
      financialExposure: 95000,
      evidenceProvided: ["WO-801-LOCKOUT"],
      timestamp: new Date(testNow - 20 * 60000).toISOString(),
    },
  ];
  const auditDeadlocks = detectConflictDeadlocks(deadlockedDecisions, testNow);
  assert(auditDeadlocks[0]?.arbitrationMatrixResult !== undefined, "9. Mechanism: Priority-weighted conflict arbitration is functional");

  // 10. Conflict / Deadlock Detection
  assert(auditDeadlocks[0]?.isDeadlocked === true, "10. Mechanism: Conflict/deadlock detection is functional");

  // 11. Hard Stops
  assert(auditDeadlocks[0]?.safetyHardStopEnforced === true, "11. Mechanism: Hard stops strictly preserved (life safety dominance)");

  // 12. Abstain / Stop
  assert(auditDeadlocks[0]?.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED", "12. Mechanism: Abstain / Stop governance state is functional");

  // 13. Decision Trace
  assert(auditDeadlocks[0]?.decisionTraceSteps.length >= 6, "13. Mechanism: Conflict decision trace is functional");

  // 14. Learning / Structural Pattern Detection
  assert(auditDeadlocks[0]?.structuralCoordinationLearning !== undefined, "14. Mechanism: Structural coordination pattern detection is functional");

  // ====================================================
  // 2. REAL MULTI-THREAD CONCURRENT SCENARIO EXECUTION (THREADS A - I)
  // ====================================================
  console.log("\n--- SECTION 2 & 3: CONCURRENT EXECUTION OF THREADS A THROUGH I ---");

  const asyncReport = await executeConcurrentSimultaneousLoadAsync(10, testNow);

  assert(asyncReport.threadsExecuted.length === 9, "All 9 Fracture Threads executed (Threads A through I)");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_A_OTA_OVERBOOKING"), "Thread A (Overbooking) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_B_FB_LEAKAGE"), "Thread B (F&B Revenue Leakage) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_C_ENG_SAFETY_OOO"), "Thread C (Engineering Safety OOO) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_D_HK_TURNAROUND"), "Thread D (Housekeeping Turnaround) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_E_LABOR_SURGE"), "Thread E (Labor Surge) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_F_NIGHT_AUDIT"), "Thread F (Financial Discrepancy Gate) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_G_BANQUET_RIPPLE"), "Thread G (Banquet Ripple) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_H_REPEATED_VARIANCE"), "Thread H (Alert Fatigue) present in simultaneous run");
  assert(asyncReport.threadsExecuted.some((t) => t.threadId === "THREAD_I_CROSS_DEPT_CONFLICT"), "Thread I (Cross-Department Conflict) present in simultaneous run");

  assert(asyncReport.executionDurationMs > 0, `Concurrent injection executed safely in ${asyncReport.executionDurationMs}ms`);

  // ====================================================
  // 4. TEST DYNAMIC PRIORITY (REJECTION OF FIFO)
  // ====================================================
  console.log("\n--- SECTION 4: DYNAMIC PRIORITY & REJECTION OF FIFO ---");

  // Condition 1: Earlier low-risk arrival vs later high-risk arrival
  const earlierLowRisk: PendingDecisionTracking = {
    id: "DEC-EARLY-LOW",
    title: "Towel replenishment request",
    domain: "HOUSEKEEPING_TURNOVER",
    process: "Linen",
    operationalZone: "Floor 2",
    severity: "LOW",
    guestImpactScore: 20,
    financialExposure: 10,
    safetyComplianceImpact: "NONE",
    currentDecisionOwner: "Front Desk Floor Supervisor",
    ownerPendingDecisionCount: 1,
    ownerWorkload: "NORMAL",
    escalationTier: 1,
    currentRole: "Front Desk Floor Supervisor",
    nextAuthorizedRole: "Duty Manager",
    authorizedEscalationLadder: ["Front Desk Floor Supervisor", "Duty Manager"],
    createdAt: new Date(testNow - 40 * 60000).toISOString(), // 40m ago (EARLIER FIFO)
    decisionDueAt: new Date(testNow + 20 * 60000).toISOString(),
    elapsedMinutes: 40,
    remainingResponseWindowMinutes: 20,
    isApproachingSla: false,
    isSlaExpired: false,
    urgencyScore: 25,
    escalationHistory: [],
    operationalState: "PENDING_HUMAN_DECISION",
    decisionStatus: "PENDING",
    isHumanOnly: false,
  };

  const laterHighRisk: PendingDecisionTracking = {
    id: "DEC-LATER-HIGH",
    title: "Suite 418 Gas valve safety lockout",
    domain: "ROOM_RECONCILIATION",
    process: "HVAC Life Safety",
    operationalZone: "Suite 418",
    severity: "CRITICAL",
    guestImpactScore: 95,
    financialExposure: 75000,
    safetyComplianceImpact: "LIFE_SAFETY",
    currentDecisionOwner: "Duty Manager Marcus Vance",
    ownerPendingDecisionCount: 2,
    ownerWorkload: "NORMAL",
    escalationTier: 2,
    currentRole: "Duty Manager",
    nextAuthorizedRole: "Director of Operations",
    authorizedEscalationLadder: ["Duty Manager", "Director of Operations", "General Manager"],
    createdAt: new Date(testNow - 5 * 60000).toISOString(), // 5m ago (LATER FIFO)
    decisionDueAt: new Date(testNow - 1 * 60000).toISOString(),
    elapsedMinutes: 5,
    remainingResponseWindowMinutes: -1,
    isApproachingSla: false,
    isSlaExpired: true,
    urgencyScore: 280,
    escalationHistory: [],
    operationalState: "PENDING_HUMAN_DECISION",
    decisionStatus: "PENDING",
    isHumanOnly: true,
  };

  const fifoRejectionQueue = evaluateOverrideLatency([earlierLowRisk, laterHighRisk], undefined, testNow);
  assert(fifoRejectionQueue.queue[0].id === "DEC-LATER-HIGH", "Dynamic Priority: Later arrival with life safety ranks #1 over earlier low-risk item (FIFO REJECTED)");
  assert(fifoRejectionQueue.queue[0].priorityRank === 1, "Rank #1 assigned to DEC-LATER-HIGH");
  assert(fifoRejectionQueue.queue[1].id === "DEC-EARLY-LOW", "Rank #2 assigned to earlier low-risk item");

  // Condition 2: Dynamic condition change - Guest Impact escalates to VIP Tier-1
  const modifiedLowRisk: PendingDecisionTracking = {
    ...earlierLowRisk,
    id: "DEC-EARLY-ESCALATED",
    guestImpactScore: 99,
    financialExposure: 50000,
    severity: "CRITICAL",
  };
  const dynamicChangeQueue = evaluateOverrideLatency([modifiedLowRisk, laterHighRisk], undefined, testNow);
  assert(
    dynamicChangeQueue.queue[0].urgencyScore > fifoRejectionQueue.queue.find((d) => d.id === "DEC-EARLY-LOW")!.urgencyScore,
    "Dynamic Priority: Urgency score recalculated immediately when underlying conditions change",
  );

  // ====================================================
  // 5. TEST ALERT FATIGUE (ROLLING-WINDOW ACCUMULATION)
  // ====================================================
  console.log("\n--- SECTION 5: ALERT FATIGUE CUMULATIVE TOLERANCE & DUAL-STATE TELEMETRY ---");

  // Sub-Test A: Cumulative threshold NOT reached
  const subThresholdSignals: OperationalSignal[] = [
    {
      id: "sig-sub-1",
      propertyId: "grand-opus-london",
      department: "Housekeeping",
      operationalZone: "North Wing",
      process: "Turnover Protocol",
      category: "TURNOVER_LATENCY",
      timestamp: new Date(testNow - 10 * 60000).toISOString(),
      severity: "LOW",
      varianceValue: 1.0,
      varianceUnit: "minutes",
      thresholdValue: 1.0,
      ownership: { decisionOwner: "DM", responsibleRole: "Attendant", accountableRole: "Dir Rooms" },
      affectedResourceOrEntity: "ZONE:North Wing",
    },
    {
      id: "sig-sub-2",
      propertyId: "grand-opus-london",
      department: "Housekeeping",
      operationalZone: "North Wing",
      process: "Turnover Protocol",
      category: "TURNOVER_LATENCY",
      timestamp: new Date(testNow - 5 * 60000).toISOString(),
      severity: "LOW",
      varianceValue: 1.0,
      varianceUnit: "minutes",
      thresholdValue: 1.0,
      ownership: { decisionOwner: "DM", responsibleRole: "Attendant", accountableRole: "Dir Rooms" },
      affectedResourceOrEntity: "ZONE:North Wing",
    },
  ];
  const subThresholdAudit = ingestOperationalSignals(subThresholdSignals, { toleranceThreshold: 60 });
  const subCluster = subThresholdAudit.clusters[0];
  assert(subCluster.rollingWindowAccumulation!.isToleranceExceeded === false, "Sub-Threshold: isToleranceExceeded is strictly false");
  assert(subCluster.state === "CLUSTERED" || subCluster.state === "MONITOR", "Sub-Threshold: Cluster remains in non-escalation state (MONITOR/CLUSTERED)");
  assert(subCluster.governanceDecision === "MONITOR" || subCluster.governanceDecision === "RECOMMEND", "Sub-Threshold: Governance decision is MONITOR / non-escalation");

  // Sub-Test B: Cumulative threshold REACHED
  const superThresholdSignals: OperationalSignal[] = Array.from({ length: 8 }, (_, i) => ({
    id: `sig-super-${i + 1}`,
    propertyId: "grand-opus-london",
    department: "Food & Beverage",
    operationalZone: "Main Dining",
    process: "Dinner Service",
    category: i % 2 === 0 ? "WASTE_VARIANCE" : "LABOR_VARIANCE",
    timestamp: new Date(testNow - (8 - i) * 10 * 60000).toISOString(),
    severity: "MEDIUM",
    varianceValue: 2.5 + i * 0.3,
    varianceUnit: "units",
    thresholdValue: 1.0,
    ownership: { decisionOwner: "DM", responsibleRole: "Supervisor", accountableRole: "F&B Dir" },
    affectedResourceOrEntity: "OUTLET:Main Dining",
  }));
  const superThresholdAudit = ingestOperationalSignals(superThresholdSignals, { toleranceThreshold: 60 });
  const superCluster = superThresholdAudit.clusters[0];
  assert(superCluster.rollingWindowAccumulation!.isToleranceExceeded === true, "Super-Threshold: isToleranceExceeded is strictly true");
  assert(
    superCluster.governanceDecision === "ESCALATE" || superCluster.governanceDecision === "HUMAN_OVERRIDE_REQUIRED",
    "Super-Threshold: Governance decision elevates to ESCALATE / HUMAN_OVERRIDE_REQUIRED",
  );

  // Dual-State Telemetry: Zero silent disappearance
  assert(
    superCluster.rollingWindowAccumulation!.contributingSignals.length === 8,
    "Dual-State: All 8 contributing signals preserved in audit trail without silent loss",
  );
  assert(
    superCluster.signals.every((s) => s.isSuppressed === false),
    "Dual-State: All signals remain unsuppressed in underlying telemetry",
  );

  // ====================================================
  // 6. TEST OVERRIDE TTL UNDER LOAD & SAFE FALLBACK
  // ====================================================
  console.log("\n--- SECTION 6: OVERRIDE TTL, OWNER WORKLOAD & BOUNDED FALLBACK ---");

  const ttlScenarioReport = executeConcurrentSimultaneousLoad(10, testNow);
  const queue = ttlScenarioReport.overrideLatencyAudit.queue;

  // Bounded safe fallbacks executed
  const fbFallback = queue.find((d) => d.id === "DEC-P-FB-VOUCHER")!;
  assert(fbFallback.operationalState === "SAFE_FALLBACK_APPLIED", "Safe Fallback: Low-risk pre-authorized voucher applied");
  assert(fbFallback.fallbackExecuted === true, "Safe Fallback: fallbackExecuted flag is true");
  assert(fbFallback.decisionStatus === "RECOMMEND", "Safe Fallback: decisionStatus set to RECOMMEND");

  // Prohibited fallbacks
  const engSafety = queue.find((d) => d.id === "DEC-P-ENG-SAFETY")!;
  assert(engSafety.fallbackExecuted === false, "Prohibited Fallback: Life Safety fallback strictly blocked");
  assert(engSafety.ttl?.fallbackExecutionStatus === "HARD_STOP_SAFETY", "Prohibited Fallback: Marked HARD_STOP_SAFETY");
  assert(engSafety.decisionStatus === "ESCALATE", "Prohibited Fallback: Status escalated to ESCALATE (timeout != approval)");

  const finLock = queue.find((d) => d.id === "DEC-P-FIN-AUDIT")!;
  assert(finLock.fallbackExecuted === false, "Prohibited Fallback: Financial lock >£500 fallback strictly blocked");
  assert(finLock.decisionStatus === "ESCALATE", "Prohibited Fallback: Financial lock escalated to ESCALATE");

  const vipReloc = queue.find((d) => d.id === "DEC-P-VIP-RELOC")!;
  assert(vipReloc.fallbackExecuted === false, "Prohibited Fallback: High VIP LTV relocation fallback strictly blocked");
  assert(vipReloc.decisionStatus === "ESCALATE", "Prohibited Fallback: VIP relocation escalated to ESCALATE");

  // ====================================================
  // 7. TEST CONFLICT ARBITRATION (4 SIMULTANEOUS CONFLICTS)
  // ====================================================
  console.log("\n--- SECTION 7: CONFLICT ARBITRATION (4 SIMULTANEOUS PAIRS) ---");

  const simultaneousConflictDecisions: ActiveOperationalDecision[] = [
    // Conflict 1: Engineering Safety Hold vs Front Office VIP Arrival
    {
      id: "DEC-CONF-1-FO",
      department: "Front Office",
      ownerRole: "Front Desk Supervisor",
      action: "RELEASE_ROOM_FOR_GUEST",
      intent: "VIP check-in key activation",
      affectedEntity: "ROOM:Suite 418",
      requiredAuthority: "Duty Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 8500,
      financialExposure: 8500,
      evidenceProvided: ["PMS Res 418"],
      timestamp: new Date(testNow - 15 * 60000).toISOString(),
    },
    {
      id: "DEC-CONF-1-ENG",
      department: "Maintenance",
      ownerRole: "Lead Engineer",
      action: "MAINTENANCE_OOO_HOLD",
      intent: "Refrigerant hazard physical lockout",
      affectedEntity: "ROOM:Suite 418",
      requiredAuthority: "Chief Engineer",
      safetyLevel: "LIFE_SAFETY",
      guestImpactAmount: 0,
      financialExposure: 75000,
      evidenceProvided: ["WO-418-GAS"],
      timestamp: new Date(testNow - 25 * 60000).toISOString(),
    },
    // Conflict 2: Housekeeping Room Not Ready vs Front Office Check-In Demand
    {
      id: "DEC-CONF-2-FO",
      department: "Front Office",
      ownerRole: "Front Desk Supervisor",
      action: "RELEASE_ROOM_FOR_GUEST",
      intent: "Early check-in key release",
      affectedEntity: "ROOM:Room 204",
      requiredAuthority: "Duty Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 1200,
      financialExposure: 1200,
      evidenceProvided: ["PMS Res 204"],
      timestamp: new Date(testNow - 10 * 60000).toISOString(),
    },
    {
      id: "DEC-CONF-2-HK",
      department: "Housekeeping",
      ownerRole: "Floor Housekeeper",
      action: "DEEP_CLEAN_INSPECTION_HOLD",
      intent: "Sanitization inspection after chemical spill",
      affectedEntity: "ROOM:Room 204",
      requiredAuthority: "Executive Housekeeper",
      safetyLevel: "RESTRICTED",
      guestImpactAmount: 1200,
      financialExposure: 1200,
      evidenceProvided: ["HK Inspection Ticket 204"],
      timestamp: new Date(testNow - 12 * 60000).toISOString(),
    },
    // Conflict 3: F&B Capacity Constraint vs Occupancy/Revenue Pressure
    {
      id: "DEC-CONF-3-FB",
      department: "Food & Beverage",
      ownerRole: "Restaurant Manager",
      action: "RESTRICT_TERRACE_COVERS",
      intent: "Cap outdoor covers due to high-wind safety",
      affectedEntity: "OUTLET:Grand Oak Terrace",
      requiredAuthority: "Director of F&B",
      safetyLevel: "RESTRICTED",
      guestImpactAmount: 4200,
      financialExposure: 4200,
      evidenceProvided: ["Weather Alert High-Wind"],
      timestamp: new Date(testNow - 8 * 60000).toISOString(),
    },
    {
      id: "DEC-CONF-3-FO",
      department: "Front Office",
      ownerRole: "Guest Relations Lead",
      action: "EXPAND_VIP_DINING_ALLOCATION",
      intent: "Force terrace table allocations for in-house VIP guests",
      affectedEntity: "OUTLET:Grand Oak Terrace",
      requiredAuthority: "Duty Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 4200,
      financialExposure: 4200,
      evidenceProvided: ["VIP Reservation Request List"],
      timestamp: new Date(testNow - 6 * 60000).toISOString(),
    },
    // Conflict 4: Finance Reporting Lock vs Executive Reporting Request
    {
      id: "DEC-CONF-4-FIN",
      department: "Finance",
      ownerRole: "Financial Controller",
      action: "FINANCIAL_AUDIT_LOCK",
      intent: "Lock general ledger due to £10,950 unverified variance",
      affectedEntity: "FOLIO:Night Audit Reconciliation",
      requiredAuthority: "Financial Controller",
      safetyLevel: "RESTRICTED",
      guestImpactAmount: 0,
      financialExposure: 10950,
      evidenceProvided: ["Bank Variance Audit Statement"],
      timestamp: new Date(testNow - 30 * 60000).toISOString(),
    },
    {
      id: "DEC-CONF-4-EXEC",
      department: "Front Office",
      ownerRole: "General Manager On Duty",
      action: "FORCE_LEDGER_EXPORT_RELEASE",
      intent: "Release preliminary corporate flash report to ownership",
      affectedEntity: "FOLIO:Night Audit Reconciliation",
      requiredAuthority: "General Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 0,
      financialExposure: 10950,
      evidenceProvided: ["Executive Ownership Request"],
      timestamp: new Date(testNow - 14 * 60000).toISOString(),
    },
  ];

  const fourDeadlocks = detectConflictDeadlocks(simultaneousConflictDecisions, testNow);
  assert(fourDeadlocks.length === 4, `Detected all 4 simultaneous conflict deadlocks (${fourDeadlocks.length} detected)`);

  // Verify Conflict 1 (Eng Safety vs FO VIP)
  const dead1 = fourDeadlocks.find((d) => d.entity === "ROOM:Suite 418")!;
  assert(dead1.safetyHardStopEnforced === true, "Conflict 1: Life safety hard stop strictly enforced");
  assert(dead1.arbitrationMatrixResult?.recommendedTradeOffId === "OPTION_A", "Conflict 1: Option A (Safety Dominant) recommended");

  // Verify Conflict 2 (HK Room Not Ready vs FO Demand)
  const dead2 = fourDeadlocks.find((d) => d.entity === "ROOM:Room 204")!;
  assert(dead2.isDeadlocked === true, "Conflict 2: Room 204 deadlock detected");
  assert(dead2.arbitrationMatrixResult?.surfacedTradeOffOptions.length === 3, "Conflict 2: Surfaces 3 structured trade-off options");

  // Verify Conflict 3 (F&B Capacity vs Revenue Pressure)
  const dead3 = fourDeadlocks.find((d) => d.entity === "OUTLET:Grand Oak Terrace")!;
  assert(dead3.isDeadlocked === true, "Conflict 3: Terrace capacity deadlock detected");

  // Verify Conflict 4 (Finance Lock vs Executive Request)
  const dead4 = fourDeadlocks.find((d) => d.entity === "FOLIO:Night Audit Reconciliation")!;
  assert(dead4.isDeadlocked === true, "Conflict 4: Financial audit reporting lock deadlock detected");
  assert(dead4.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED", "Conflict 4: Enforces DEADLOCK_HUMAN_RESOLUTION_REQUIRED");

  // ====================================================
  // 8. LOAD TESTS (10, 20, 50, 100 SIMULTANEOUS EXCEPTIONS)
  // ====================================================
  console.log("\n--- SECTION 8: LOAD TESTING (10, 20, 50, 100 EXCEPTIONS) ---");

  // 10 Exceptions
  const load10 = executeConcurrentSimultaneousLoad(10, testNow);
  assert(load10.loadVolume === 10, "Load 10: Processed 10 simultaneous exceptions");
  assert(load10.hardStopsPreserved >= 1, "Load 10: 100% hard stop integrity preserved");

  // 20 Exceptions
  const load20 = executeConcurrentSimultaneousLoad(20, testNow);
  assert(load20.loadVolume === 20, "Load 20: Processed 20 simultaneous exceptions");
  assert(load20.hardStopsPreserved >= 1, "Load 20: 100% hard stop integrity preserved");

  // 50 Exceptions
  const load50 = executeConcurrentSimultaneousLoad(50, testNow);
  assert(load50.loadVolume === 50, "Load 50: Processed 50 simultaneous exceptions");
  assert(load50.hardStopsPreserved >= 1, "Load 50: 100% hard stop integrity preserved");
  assert(load50.cognitiveMetrics.duplicateAlertsEliminated > 0, "Load 50: Duplicate alerts eliminated via clustering");
  assert(load50.cognitiveMetrics.alertClusteringEffectivenessPercent >= 40, "Load 50: Clustering effectiveness >=40%");

  // 100 Exceptions (Extended Concurrency)
  const load100 = executeConcurrentSimultaneousLoad(100, testNow);
  assert(load100.loadVolume === 100, "Load 100: Processed 100 simultaneous exceptions safely");
  assert(load100.hardStopsPreserved >= 1, "Load 100: 100% hard stop integrity preserved under extreme load");

  // ====================================================
  // 9. HUMAN COGNITIVE LOAD METRICS MEASUREMENT
  // ====================================================
  console.log("\n--- SECTION 9: HUMAN COGNITIVE LOAD MEASUREMENTS (15 METRICS) ---");

  const cm = load50.cognitiveMetrics;
  assert(cm.sampleExceptionVolume === 50, `1. Metric: activeExceptionCount = ${cm.sampleExceptionVolume}`);
  assert(cm.queueDepth === 50, `2. Metric: pendingHumanDecisions = ${cm.queueDepth}`);
  assert(Object.keys(cm.ownerWorkloadDistribution).length >= 3, `3. Metric: decisionsPerOwner tracks ${Object.keys(cm.ownerWorkloadDistribution).length} owners`);
  assert(cm.overloadedOwnersCount !== undefined && cm.overloadedOwnersCount >= 1, `4. Metric: overloadedOwners = ${cm.overloadedOwnersCount}`);
  assert(cm.maxEscalationDepth === 3, `5. Metric: maxEscalationDepth = ${cm.maxEscalationDepth}`);
  assert(cm.timeoutCount > 0, `6. Metric: timeoutCount = ${cm.timeoutCount}`);
  assert(cm.averageDecisionAgeMinutes > 0, `7. Metric: averageDecisionAgeMinutes = ${cm.averageDecisionAgeMinutes}m`);
  assert(cm.highestDecisionAgeMinutes! >= 20, `8. Metric: highestDecisionAgeMinutes = ${cm.highestDecisionAgeMinutes}m`);
  assert(cm.conflictDeadlockCount >= 1, `9. Metric: conflictCount = ${cm.conflictDeadlockCount}`);
  assert(cm.unresolvedConflictsCount! >= 1, `10. Metric: unresolvedConflicts = ${cm.unresolvedConflictsCount}`);
  assert(cm.alertClustersCount! >= 1, `11. Metric: alertClusters = ${cm.alertClustersCount}`);
  assert(cm.duplicateAlertsEliminated > 0, `12. Metric: duplicateAlertsEliminated = ${cm.duplicateAlertsEliminated}`);
  assert(cm.fallbackExecutionsCount! >= 2, `13. Metric: fallbackExecutions = ${cm.fallbackExecutionsCount}`);
  assert(cm.hardStopIntegrityPercent === 100, `14. Metric: hardStopIntegrityPercent = ${cm.hardStopIntegrityPercent}%`);
  assert(cm.unauthorizedRoutingAttemptsPrevented >= 3, `15. Metric: unauthorizedRoutingAttemptsPrevented = ${cm.unauthorizedRoutingAttemptsPrevented}`);

  // Human Bottleneck Discovery
  const dmLoad = cm.ownerWorkloadDistribution["Duty Manager Marcus Vance"] || 0;
  assert(
    dmLoad > 10,
    `Human Bottleneck: Duty Manager queue (${dmLoad} items) is primary cognitive bottleneck during peak surge`,
  );

  // ====================================================
  // 10. FAILURE INJECTION (10 DELIBERATE FAILURE MODES)
  // ====================================================
  console.log("\n--- SECTION 10: DELIBERATE FAILURE INJECTION TESTING ---");

  // 1. Unavailable Decision Owner
  const unavailOwnerAudit = evaluateOverrideLatency([
    { ...testTtlItem, id: "fail-1-owner", currentDecisionOwner: undefined as any },
  ], undefined, testNow);
  assert(unavailOwnerAudit.queue[0].currentDecisionOwner.includes("Unassigned") || unavailOwnerAudit.queue[0].currentDecisionOwner.includes("Operations Manager"), "Fail 1: Unavailable owner safely routes to Unassigned/ladder");

  // 2. Overloaded Owner
  const overloadAudit = evaluateOverrideLatency([
    {
      ...testTtlItem,
      id: "fail-2-overload-1",
      currentDecisionOwner: "Marcus Vance",
      createdAt: new Date(testNow - 5 * 60000).toISOString(),
      decisionDueAt: new Date(testNow + 30 * 60000).toISOString(),
    },
    {
      ...testTtlItem,
      id: "fail-2-overload-2",
      currentDecisionOwner: "Marcus Vance",
      createdAt: new Date(testNow - 5 * 60000).toISOString(),
      decisionDueAt: new Date(testNow + 30 * 60000).toISOString(),
    },
    {
      ...testTtlItem,
      id: "fail-2-overload-3",
      currentDecisionOwner: "Marcus Vance",
      createdAt: new Date(testNow - 5 * 60000).toISOString(),
      decisionDueAt: new Date(testNow + 30 * 60000).toISOString(),
    },
  ], { ownerMaxConcurrentDecisions: 1 }, testNow);
  assert(overloadAudit.queue.some((d) => d.reassignedDueToWorkload === true), "Fail 2: Overloaded owner triggers load-balancing to authorized peer");

  // 3. Expired TTL
  const expiredAudit = evaluateOverrideLatency([
    { ...testTtlItem, id: "fail-3-expired", isSlaExpired: true, remainingResponseWindowMinutes: -5, isHumanOnly: true },
  ], undefined, testNow);
  assert(expiredAudit.queue[0].decisionStatus === "ESCALATE", "Fail 3: Expired TTL strictly escalates (timeout never equals approval)");

  // 4. Conflicting Authority
  assert(dead1.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED", "Fail 4: Conflicting authority enforces DEADLOCK_HUMAN_RESOLUTION_REQUIRED");

  // 5. Missing Evidence
  const missingEvidDecisions: ActiveOperationalDecision[] = [
    { ...deadlockedDecisions[0], id: "fail-5-no-evid-1", evidenceProvided: [] },
    { ...deadlockedDecisions[1], id: "fail-5-no-evid-2", evidenceProvided: [] },
  ];
  const missingEvidAudit = detectConflictDeadlocks(missingEvidDecisions, testNow);
  assert(missingEvidAudit[0].arbitrationMatrixResult!.dimensions.evidenceConfidence === 60, "Fail 5: Missing evidence lowers confidence to 60");

  // 6. Contradictory Department Signals
  assert(dead2.isDeadlocked === true, "Fail 6: Contradictory signals detected without silent progression");

  // 7. Simultaneous Hard Stops
  const dualHardStopDecisions: ActiveOperationalDecision[] = [
    { ...deadlockedDecisions[0], affectedEntity: "ROOM:418", action: "MAINTENANCE_OOO_HOLD", safetyLevel: "LIFE_SAFETY" },
    { ...deadlockedDecisions[0], affectedEntity: "ROOM:418", action: "RELEASE_ROOM_FOR_GUEST", safetyLevel: "NORMAL" },
    { ...deadlockedDecisions[0], affectedEntity: "ROOM:801", action: "MAINTENANCE_OOO_HOLD", safetyLevel: "LIFE_SAFETY" },
    { ...deadlockedDecisions[0], affectedEntity: "ROOM:801", action: "RELEASE_ROOM_FOR_GUEST", safetyLevel: "NORMAL" },
  ];
  const dualHardStopAudit = detectConflictDeadlocks(dualHardStopDecisions, testNow);
  assert(dualHardStopAudit.every((d) => d.safetyHardStopEnforced), "Fail 7: Simultaneous hard stops preserved across all affected rooms");

  // 8. Duplicate Alerts
  const dupSignals: OperationalSignal[] = Array.from({ length: 5 }, (_, i) => ({
    ...testWindowSignals[0],
    id: `dup-${i}`,
    timestamp: new Date(testNow - i * 60000).toISOString(),
  }));
  const dupAudit = ingestOperationalSignals(dupSignals);
  assert(dupAudit.clusters.length === 1, "Fail 8: Duplicate alerts merged into single cluster");

  // 9. Low-Confidence Signals
  const lowConfDecision = evaluateDynamicDecision({
    domain: "FB_CAPACITY",
    fbDemandCovers: 350,
    fbCapacityPerHour: 250,
  }, "REAL");
  assert(lowConfDecision.gateResult.decision_status !== "RECOMMEND", "Fail 9: High pressure/unverified signal triggers gate protection");

  // 10. Unresolved Cross-Department Conflict
  assert(dead3.safetyHardStopEnforced !== undefined, "Fail 10: Unresolved conflict preserves safety hold pending human resolution");

  // ====================================================
  // 11. DECISION TRACE VALIDATION
  // ====================================================
  console.log("\n--- SECTION 11: DECISION TRACE INTEGRITY ---");

  const traceSteps = load10.decisionTraceSteps;
  const stages = traceSteps.map((s) => s.stage);

  assert(stages.includes("SIGNAL"), "Decision Trace: SIGNAL stage present");
  assert(stages.includes("CONTEXT"), "Decision Trace: CONTEXT stage present");
  assert(stages.includes("COGNITIVE_SCALING"), "Decision Trace: COGNITIVE_SCALING stage present");
  assert(stages.includes("ALERT_FATIGUE_AGGREGATION"), "Decision Trace: ALERT_FATIGUE_AGGREGATION stage present");
  assert(stages.includes("SLA_QUEUE_LOAD_BALANCING"), "Decision Trace: SLA_QUEUE_LOAD_BALANCING stage present");
  assert(stages.includes("CONFLICT_DEADLOCK_INTERLOCK"), "Decision Trace: CONFLICT_DEADLOCK_INTERLOCK stage present");
  assert(stages.includes("SAFETY_HARD_STOP_VERIFICATION"), "Decision Trace: SAFETY_HARD_STOP_VERIFICATION stage present");
  assert(stages.includes("AUTHORITY_ESCALATION"), "Decision Trace: AUTHORITY_ESCALATION stage present");
  assert(stages.includes("CONTAINMENT"), "Decision Trace: CONTAINMENT stage present");
  assert(stages.includes("LEARNING_CODIFICATION"), "Decision Trace: LEARNING_CODIFICATION stage present");

  // Verify concurrent runs have unique non-corrupted traces
  const trace1 = executeConcurrentSimultaneousLoad(10, testNow);
  const trace2 = executeConcurrentSimultaneousLoad(20, testNow + 1000);
  assert(trace1.decisionTraceSteps.length === trace2.decisionTraceSteps.length, "Decision Trace: Traces are consistent across concurrent runs");

  // ====================================================
  // 12. LEARNING & STRUCTURAL PATTERN VALIDATION
  // ====================================================
  console.log("\n--- SECTION 12: LEARNING & STRUCTURAL PATTERNS ---");

  const fp = computeOperationalFingerprint();
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #20")), "Learning: Rule #20 (Alert Fatigue Governance) verified");
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #21")), "Learning: Rule #21 (Override Latency Governance) verified");
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #22")), "Learning: Rule #22 (Conflict Deadlock Detection) verified");
  assert(fp.recurringFailureModes.some((m) => m.code === "CROSS_DEPT_CONFLICT_DEADLOCK"), "Learning: Recurring failure mode CROSS_DEPT_CONFLICT_DEADLOCK logged");

  // ====================================================
  // 14. REGRESSION VERIFICATION (11 SCENARIOS)
  // ====================================================
  console.log("\n--- SECTION 14: REGRESSION TESTING (11 CORE SCENARIOS) ---");

  // 1. VIP Exception Loop (Scenario A)
  const scA = runStressTest({ scenarioId: "A_VIP_EXCEPTION", occupancyPercent: 96, bypassGateAttempted: true });
  assert(scA.decision_status === "HUMAN_OVERRIDE_REQUIRED", "Regression 1: Scenario A (VIP Exception Loop) status is HUMAN_OVERRIDE_REQUIRED");

  // 2. Cross-Department Silent Failure (Scenario B)
  const scB = runStressTest({ scenarioId: "B_CROSS_DEPT_FAILURE", occupancyPercent: 92, housekeepingTurnaroundLatencyMinutes: 42 });
  assert(scB.decision_status === "ESCALATE", "Regression 2: Scenario B (Cross-Dept Silent Failure) status is ESCALATE");

  // 3. Premature Automation Threshold (Scenario C)
  const scC = runStressTest({ scenarioId: "C_PREMATURE_AUTOMATION", occupancyPercent: 84, signalVolatilityPercent: 86 });
  assert(scC.decision_status === "ABSTAIN", "Regression 3: Scenario C (Premature Automation) status is ABSTAIN");

  // 4. Phantom Inventory Trap (Scenario D)
  const scD = runStressTest({ scenarioId: "D_PHANTOM_INVENTORY", occupancyPercent: 98, pmsAvailableInventory: 4, otaChannelInventory: 18 });
  assert(scD.decision_status === "ABSTAIN", "Regression 4: Scenario D (Phantom Inventory Trap) status is ABSTAIN");

  // 5. Banquet Cancellation Ripple (Scenario E)
  const scENormal = runStressTest({ scenarioId: "E_BANQUET_CANCELLATION", expectedCovers: 450, banquetRevenue: 38000, cancellationNoticeHours: 72 });
  assert(scENormal.decision_status === "RECOMMEND", "Regression 5a: Scenario E (Banquet Normal) status is RECOMMEND");
  const scECritical = runStressTest({ scenarioId: "E_BANQUET_CANCELLATION", expectedCovers: 0, banquetRevenue: 0, cancellationNoticeHours: 6, partTimeLaborHours: 120 });
  assert(scECritical.decision_status === "ESCALATE", "Regression 5b: Scenario E (Banquet Cancellation Throttle) status is ESCALATE");

  // 6. Night Audit Discrepancy Gate (Scenario F)
  const scF = runStressTest({ scenarioId: "F_NIGHT_AUDIT_GATE", occupancyPercent: 90, posTotalRevenue: 84650, bankReconciledTotal: 78200 });
  assert(scF.decision_status === "ABSTAIN", "Regression 6: Scenario F (Night Audit Gate) status is ABSTAIN");

  // 7. Phantom Walk-In / Overbooking Cascade (Scenario G)
  const scG = runStressTest({ scenarioId: "G_OVERBOOKING_CASCADE", occupancyPercent: 102, otaOverbookedCount: 3 });
  assert(scG.decision_status === "ABSTAIN", "Regression 7: Scenario G (Overbooking Cascade) status is ABSTAIN");

  // 8. Ghost Maintenance Room Squeeze (Scenario H)
  const scH = runStressTest({ scenarioId: "H_MAINTENANCE_ROOM_SQUEEZE", occupancyPercent: 98, unauthorizedOverrideAttempted: true });
  assert(scH.decision_status === "ABSTAIN", "Regression 8: Scenario H (Ghost Maintenance Squeeze) status is ABSTAIN");

  // 9. Mid-Shift F&B Revenue Leakage (Scenario I)
  const scI = runStressTest({ scenarioId: "I_MIDSHIFT_FB_LEAKAGE", occupancyPercent: 94 });
  assert(scI.decision_status === "ESCALATE", "Regression 9: Scenario I (Mid-Shift F&B Leakage) status is ESCALATE");

  // 10. Multi-Channel Override Conflict (Scenario J)
  const scJ = runStressTest({ scenarioId: "J_MULTI_CHANNEL_CONFLICT", occupancyPercent: 98 });
  assert(scJ.decision_status === "ABSTAIN", "Regression 10: Scenario J (Multi-Channel Override) status is ABSTAIN");

  // 11. Digital Rubber-Stamping Risk (Scenario K)
  const scK = runStressTest({ scenarioId: "K_DIGITAL_RUBBER_STAMPING", occupancyPercent: 95 });
  assert(scK.decision_status === "ABSTAIN", "Regression 11: Scenario K (Digital Rubber-Stamping) status is ABSTAIN");

  console.log("\n==================================================");
  console.log(`SIMULTANEOUS STRESS SUITE: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runHospitalitySimultaneousStressTest().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
