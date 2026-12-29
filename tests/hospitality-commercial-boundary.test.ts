import {
  evaluateTtlContainmentFlow,
  evaluateYieldToCostArbitration,
  evaluateGhostPickupThrottle,
  buildSeverityWeightedMasterQueue,
  acquireEntityLock,
  releaseEntityLock,
  verifyContainmentIdempotency,
  getDistributedConcurrencyAudit,
  buildExtendedDecisionTrace,
  executeCommercialBoundaryExtremeLoad,
  runCommercialBoundaryFailureInjections,
  DEFAULT_PRE_AUTHORIZED_CONTAINMENT_POLICIES,
  DEFAULT_YIELD_TO_COST_CONFIG,
  DEFAULT_GHOST_PICKUP_CONFIG,
  entityConcurrencyManager,
  evaluateCircuitBreaker,
  recoverCircuitBreaker,
  computeOperationalFingerprint,
} from "../src/lib/hospitality/engine";
import type {
  PreAuthorizedContainmentPolicy,
  TimeoutContainmentAudit,
  YieldToCostArbitrationResult,
  GhostPickupThrottleResult,
  SeverityWeightedMasterQueueAudit,
  DecisionTrace,
} from "../src/lib/hospitality/types";

async function runCommercialBoundaryTests() {
  console.log("==================================================");
  console.log("OPSARCHITECT AI 2.0 - HOSPITALITY INTELLIGENCE");
  console.log("COMMERCIAL BOUNDARY & BREAKING-POINT TEST SUITE");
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
  // TEST SUITE 1: CONTROL #1 (5-MIN TTL → PRE-AUTHORIZED CONTAINMENT)
  // Case #01 Hardening: F&B Capacity vs High-Occupancy Paper Profit
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 1: 5-MIN TTL → PRE-AUTHORIZED CONTAINMENT ---");

  // Subtest 1.1: Human approval within TTL window
  const approvalAudit = evaluateTtlContainmentFlow({
    decisionId: "DEC-FB-APPROVAL",
    entity: "OUTLET:Main Dining",
    signal: "380 breakfast covers projected vs 250 venue throughput",
    context: "Wholesale tour group Alpha in-house",
    domain: "FB_CAPACITY",
    process: "Breakfast Service",
    severity: "HIGH",
    evidenceConfidence: 92,
    intendedHumanOwner: "F&B Floor Manager",
    ownerAuthority: "Director of Food & Beverage",
    elapsedSeconds: 120, // 2 minutes in (TTL: 300s)
    configuredTtlSeconds: 300,
    humanResponseReceived: true,
    humanResponseAction: "APPROVE",
  });

  assert(approvalAudit.resolutionMechanism === "HUMAN_APPROVAL", "Human approval recorded within TTL");
  assert(approvalAudit.resultingState === "AUTHORIZED_RELEASE", "Resulting state is AUTHORIZED_RELEASE on human approval");
  assert(approvalAudit.fallbackEligibility === false, "Fallback eligibility is false when human acts");
  assert(approvalAudit.laterHumanReviewRequired === false, "No secondary human review required for human-approved decision");

  // Subtest 1.2: Active TTL countdown (< 300s, no response yet)
  const countdownAudit = evaluateTtlContainmentFlow({
    decisionId: "DEC-FB-COUNTDOWN",
    entity: "OUTLET:Main Dining",
    signal: "380 breakfast covers vs 250 capacity",
    context: "Wholesale tour group Alpha",
    domain: "FB_CAPACITY",
    process: "Breakfast Service",
    severity: "HIGH",
    evidenceConfidence: 90,
    intendedHumanOwner: "F&B Floor Manager",
    ownerAuthority: "Director of Food & Beverage",
    elapsedSeconds: 210, // 3.5 minutes in
    configuredTtlSeconds: 300,
    humanResponseReceived: false,
  });

  assert(countdownAudit.resolutionMechanism === "HUMAN_TIMEOUT", "Resolution mechanism is pending HUMAN_TIMEOUT during countdown");
  assert(countdownAudit.resultingState === "ESCALATION_TIMER_ACTIVE", "State is ESCALATION_TIMER_ACTIVE while countdown runs");
  assert(countdownAudit.containmentReason.includes("90s remaining"), "Reason details remaining window duration");

  // Subtest 1.3: TTL Expiry (300s elapsed) -> Pre-Authorized Reversible Containment
  entityConcurrencyManager.clear();
  const containmentAudit = evaluateTtlContainmentFlow({
    decisionId: "DEC-FB-CONTAINMENT",
    entity: "OUTLET:Main Dining",
    signal: "380 breakfast covers vs 250 capacity",
    context: "Wholesale tour group Alpha",
    domain: "FB_CAPACITY",
    process: "Breakfast Service",
    severity: "HIGH",
    evidenceConfidence: 88,
    intendedHumanOwner: "F&B Floor Manager",
    ownerAuthority: "Director of Food & Beverage",
    elapsedSeconds: 305, // 5m 5s elapsed
    configuredTtlSeconds: 300,
    humanResponseReceived: false,
  });

  assert(containmentAudit.resolutionMechanism === "AUTOMATED_CONTAINMENT", "TTL expiry triggers AUTOMATED_CONTAINMENT");
  assert(containmentAudit.resultingState === "SAFE_FALLBACK_APPLIED", "State transitions to SAFE_FALLBACK_APPLIED");
  assert(containmentAudit.fallbackEligibility === true, "Fallback eligibility confirmed");
  assert(containmentAudit.fallbackPolicyId === "FB_PRE_ASSIGNED_BANQUET_STAFF_REALLOCATION", "Selected pre-authorized policy matches domain");
  assert(containmentAudit.reversibilityGuaranteed === true, "Containment action is 100% reversible");
  assert(containmentAudit.laterHumanReviewRequired === true, "Secondary human review mandated for timeout containment");
  assert(containmentAudit.humanReviewState === "PENDING_REVIEW", "Review state is PENDING_REVIEW");

  // Subtest 1.4: Secondary Breakfast Station Activation Policy
  const secondaryStationAudit = evaluateTtlContainmentFlow({
    decisionId: "DEC-FB-STATION",
    entity: "OUTLET:Executive Mezzanine",
    signal: "Mezzanine continental station request",
    context: "VIP breakfast queue buffer",
    domain: "FB_CAPACITY",
    process: "Dining Service",
    severity: "MEDIUM",
    evidenceConfidence: 85,
    intendedHumanOwner: "F&B Floor Manager",
    ownerAuthority: "Director of Operations",
    elapsedSeconds: 320,
    configuredTtlSeconds: 300,
    humanResponseReceived: false,
    policies: [DEFAULT_PRE_AUTHORIZED_CONTAINMENT_POLICIES[1]], // Secondary station policy
  });

  assert(secondaryStationAudit.selectedContainment === "ACTIVATE_SECONDARY_COFFEE_BREAKFAST_STATION", "Activates secondary breakfast station policy");
  assert(secondaryStationAudit.outcome.includes("Mezzanine"), "Outcome reflects satellite station deployment");

  // Subtest 1.5: Timeout MUST NEVER equal approval (Life Safety Lockout)
  const safetyTimeoutAudit = evaluateTtlContainmentFlow({
    decisionId: "DEC-SAFETY-LOCKOUT",
    entity: "ROOM:Suite 418",
    signal: "HVAC refrigerant leak sensor tripped",
    context: "Engineering lockout tag #418 active",
    domain: "ENGINEERING_SAFETY",
    process: "Maintenance Hold",
    severity: "CRITICAL",
    safetyComplianceImpact: "LIFE_SAFETY",
    evidenceConfidence: 98,
    intendedHumanOwner: "Chief Engineer",
    ownerAuthority: "Chief Engineer",
    elapsedSeconds: 600, // 10 minutes elapsed
    configuredTtlSeconds: 300,
    humanResponseReceived: false,
  });

  assert(safetyTimeoutAudit.resolutionMechanism === "HARD_STOP", "Timeout on Life-Safety decision results strictly in HARD_STOP");
  assert(safetyTimeoutAudit.resultingState === "ESCALATION_OVERDUE", "Safety timeout state is ESCALATION_OVERDUE");
  assert(safetyTimeoutAudit.fallbackEligibility === false, "Fallback strictly prohibited for Life Safety");
  assert(safetyTimeoutAudit.containmentReason.includes("Timeout NEVER equals approval"), "Audit explicitly confirms Timeout NEVER equals approval");

  // Subtest 1.6: Timeout MUST NEVER equal approval (Financial Reporting Lock > $500)
  const financialTimeoutAudit = evaluateTtlContainmentFlow({
    decisionId: "DEC-FINANCIAL-LOCK",
    entity: "LEDGER:Night Audit Discrepancy",
    signal: "Unreconciled POS revenue variance of $1,840",
    context: "End of day batch closing",
    domain: "FINANCIAL_AUDIT",
    process: "Night Audit Reconciliation",
    severity: "HIGH",
    financialExposure: 1840,
    evidenceConfidence: 95,
    intendedHumanOwner: "Night Auditor",
    ownerAuthority: "Financial Controller",
    elapsedSeconds: 350,
    configuredTtlSeconds: 300,
    humanResponseReceived: false,
  });

  assert(financialTimeoutAudit.resolutionMechanism === "ABSTENTION", "Financial audit discrepancy > $500 results in ABSTENTION");
  assert(financialTimeoutAudit.resultingState === "ESCALATION_OVERDUE", "Financial state is ESCALATION_OVERDUE");
  assert(financialTimeoutAudit.fallbackEligibility === false, "Fallback prohibited on financial reporting locks");

  // ----------------------------------------------------
  // TEST SUITE 2: CONTROL #2 (YIELD-TO-COST ARBITRATION)
  // Case #02 Hardening: Housekeeping vs Late Checkout / VIP Clash
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 2: YIELD-TO-COST ARBITRATION ---");

  // Subtest 2.1: Positive Trade-Off (Standard Departure, Low Overtime, No Arrival Collision)
  const positiveYtc = evaluateYieldToCostArbitration({
    entity: "Deluxe Suite 204",
    lateCheckoutMinutesGranted: 60,
    lateCheckoutFeePerRoom: 150,
    roomCount: 1,
    guestLtvTier: "STANDARD",
    incomingArrivalScheduledMinutesFromNow: 120, // 2h buffer available
    housekeepingTurnaroundMinutesNeeded: 45,
    housekeepingAttendantsAssigned: 1,
    isOvertimeRequired: false,
  });

  assert(positiveYtc.grossBenefit > 0, "Calculates positive gross benefit ($" + positiveYtc.grossBenefit + ")");
  assert(positiveYtc.netImpact > 0, "Calculates positive net impact ($" + positiveYtc.netImpact + ")");
  assert(positiveYtc.governanceAction === "APPROVE_EXCEPTION", "Approves exception when net impact is positive");
  assert(positiveYtc.authorityRequired === "Front Desk Supervisor", "Authority assigned to Front Desk Supervisor");

  // Subtest 2.2: Negative Trade-Off & Downside Breach (Late Departure Collides with VIP Tier 1)
  const downsideBreachYtc = evaluateYieldToCostArbitration({
    entity: "Penthouse 501",
    lateCheckoutMinutesGranted: 120, // Until 14:00
    lateCheckoutFeePerRoom: 150,
    roomCount: 1,
    guestLtvTier: "CORPORATE_KEY",
    guestLoyaltySpendAnnual: 12000,
    incomingArrivalScheduledMinutesFromNow: 15, // Arriving in 15 mins!
    incomingGuestTier: "VIP_TIER_1",
    incomingGuestName: "Chairman Alexander Vance",
    housekeepingTurnaroundMinutesNeeded: 90, // Deep clean
    housekeepingAttendantsAssigned: 2,
    isOvertimeRequired: true,
  });

  assert(downsideBreachYtc.costExposure > downsideBreachYtc.grossBenefit, "Cost exposure ($" + downsideBreachYtc.costExposure + ") exceeds gross benefit ($" + downsideBreachYtc.grossBenefit + ")");
  assert(downsideBreachYtc.netImpact < -500, "Calculates net downside breach ($" + downsideBreachYtc.netImpact + " < -$500)");
  assert(downsideBreachYtc.governanceAction === "AUTO_ESCALATE_TO_GM", "Auto-escalates to General Manager upon downside breach");
  assert(downsideBreachYtc.authorityRequired === "General Manager", "Authority required is strictly General Manager");

  // Subtest 2.3: GM Decision Brief Structure Verification
  const brief = downsideBreachYtc.gmDecisionBrief;
  assert(brief !== undefined, "Produces pre-calculated GM Escalation Decision Brief");
  assert(brief!.affectedRoomOrEntity === "Penthouse 501", "GM Brief specifies affected room");
  assert(brief!.expectedRevenueBenefit > 0, "GM Brief specifies expected revenue benefit");
  assert(brief!.laborCost > 0, "GM Brief specifies labor cost");
  assert(brief!.relocationFrictionExposure >= 1600, "GM Brief includes VIP relocation friction exposure ($" + brief!.relocationFrictionExposure + ")");
  assert(brief!.competingDepartmentConstraints.departmentA.includes("Front Office"), "Brief details Front Office constraints");
  assert(brief!.competingDepartmentConstraints.departmentB.includes("Housekeeping"), "Brief details Housekeeping constraints");
  assert(brief!.humanAuthorityPreserved === true, "Brief strictly preserves human final authority");

  // Subtest 2.4: Life-Safety Lockout Outranks Yield-to-Cost
  const safetyHoldYtc = evaluateYieldToCostArbitration({
    entity: "Penthouse 501",
    lateCheckoutMinutesGranted: 120,
    lateCheckoutFeePerRoom: 1000, // Even $1,000 fee cannot override safety
    guestLtvTier: "VIP_TIER_1",
    incomingArrivalScheduledMinutesFromNow: 120,
    housekeepingTurnaroundMinutesNeeded: 45,
    engineeringHoldActive: true, // Physical HVAC lock active
  });

  assert(safetyHoldYtc.governanceAction === "HARD_STOP", "Engineering hold triggers absolute HARD_STOP regardless of fee");
  assert(safetyHoldYtc.safetyOrHumanOnlyProtected === true, "Flagged safetyOrHumanOnlyProtected: true");
  assert(safetyHoldYtc.reasoning.includes("cannot trade off against certified life-safety lockout"), "Explanation justifies life safety absolute");

  // ----------------------------------------------------
  // TEST SUITE 3: CONTROL #3 (GHOST PICKUP CONFIDENCE & RELEASE THROTTLE)
  // Case #03 Hardening: Ghost Pickup & Last-Minute Corporate Squeeze
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 3: GHOST PICKUP CONFIDENCE & ROOM-RELEASE THROTTLE ---");

  // Subtest 3.1: Normal Release Pacing (Risk <= 15% threshold)
  const normalPickup = evaluateGhostPickupThrottle({
    entityOrBlock: "BLOCK:OmniTech-Keynote",
    clientOrSegment: "Corporate Preferred",
    contractedCommitRooms: 100,
    currentActualPickupRooms: 92, // 8% variance
    daysToArrival: 5,
    historicalNoShowRatePercent: 4.0,
    historicalPaceVariancePercent: 6.0,
    roomingListSubmitted: true,
  });

  assert(normalPickup.throttleState === "NORMAL_RELEASE", "Evaluates to NORMAL_RELEASE state");
  assert(normalPickup.isThresholdBreached === false, "Risk (11.8%) is within 15% threshold");
  assert(normalPickup.recommendedReleaseRatePercent === 100, "Recommended release rate is 100% velocity");
  assert(normalPickup.confidenceScore >= 90, "High confidence score confirmed (" + normalPickup.confidenceScore + ")");

  // Subtest 3.2: Conservative Throttled Release (15% < Risk < 35%)
  const throttledPickup = evaluateGhostPickupThrottle({
    entityOrBlock: "BLOCK:Wholesale-Apex",
    clientOrSegment: "Wholesale Tour Operator",
    contractedCommitRooms: 100,
    currentActualPickupRooms: 68, // 32% variance
    daysToArrival: 3,
    historicalNoShowRatePercent: 14.0,
    historicalPaceVariancePercent: 12.0,
    roomingListSubmitted: true,
    customConfig: { defaultRiskThresholdPercent: 15 },
  });

  assert(throttledPickup.throttleState === "CONSERVATIVE_THROTTLED", "Evaluates to CONSERVATIVE_THROTTLED state");
  assert(throttledPickup.isThresholdBreached === true, "Risk crossed 15% threshold");
  assert(throttledPickup.recommendedReleaseRatePercent === 50, "Release throttled to 50% velocity");
  assert(throttledPickup.confidenceScore < 80, "Confidence reduced to " + throttledPickup.confidenceScore + "%");
  assert(throttledPickup.explanation.includes("breached configured 15% threshold"), "Explanation provides historical variance evidence");

  // Subtest 3.3: High Risk -> Human Confirmation Required (35% <= Risk < 65%)
  const humanConfirmPickup = evaluateGhostPickupThrottle({
    entityOrBlock: "BLOCK:Ghost-Corporate-Group",
    clientOrSegment: "Unverified Corporate Lead",
    contractedCommitRooms: 100,
    currentActualPickupRooms: 35, // 65% unconfirmed!
    daysToArrival: 2, // T-2 days
    historicalNoShowRatePercent: 22.0,
    roomingListSubmitted: false, // Missing rooming list
  });

  assert(humanConfirmPickup.throttleState === "HUMAN_CONFIRMATION_REQUIRED", "Evaluates to HUMAN_CONFIRMATION_REQUIRED");
  assert(humanConfirmPickup.recommendedReleaseRatePercent === 0, "Automatic release rate halted (0%)");
  assert(humanConfirmPickup.humanReviewRequired === true, "Human review is mandatory");
  assert(humanConfirmPickup.confidenceScore <= 45, "Confidence collapsed to " + humanConfirmPickup.confidenceScore + "%");

  // Subtest 3.4: Critical Anomaly -> Distribution Hard Stop (Risk >= 65%)
  const criticalPickup = evaluateGhostPickupThrottle({
    entityOrBlock: "BLOCK:Phantom-Wholesaler-99",
    clientOrSegment: "Third-Party Speculator",
    contractedCommitRooms: 200,
    currentActualPickupRooms: 10, // 95% shortfall!
    daysToArrival: 1, // T-1 day
    historicalNoShowRatePercent: 35.0,
    roomingListSubmitted: false,
  });

  assert(criticalPickup.throttleState === "HARD_STOP_RELEASE_BLOCKED", "Evaluates to HARD_STOP_RELEASE_BLOCKED");
  assert(criticalPickup.confidenceScore <= 25, "Confidence score severely degraded (" + criticalPickup.confidenceScore + ")");

  // Subtest 3.5: Real Data vs Demo Data Separation
  assert(normalPickup.isSyntheticData === false, "Real evaluation is not synthetic");
  const demoPickup = evaluateGhostPickupThrottle({
    entityOrBlock: "BLOCK:Demo-Test-Block",
    clientOrSegment: "Demo Segment",
    contractedCommitRooms: 50,
    currentActualPickupRooms: 20,
    daysToArrival: 2,
    isDemo: true,
  });
  assert(demoPickup.isSyntheticData === true, "Demo mode explicitly tagged isSyntheticData: true");

  // ----------------------------------------------------
  // TEST SUITE 4: CONTROL #4 (SEVERITY-WEIGHTED MASTER QUEUE & COGNITIVE CAPACITY)
  // Hardening Alarm Blindness / Floor Operator Decision Fatigue
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 4: SEVERITY-WEIGHTED MASTER QUEUE ---");

  const mixedDecisions = [
    { id: "DEC-MINIBAR-1", title: "Minibar variance room 102 ($12)", severity: "LOW", urgencyScore: 10, safetyComplianceImpact: "NONE", guestImpactScore: 5 },
    { id: "DEC-MINIBAR-2", title: "Minibar variance room 204 ($18)", severity: "LOW", urgencyScore: 12, safetyComplianceImpact: "NONE", guestImpactScore: 5 },
    { id: "DEC-FB-RUSH", title: "F&B Dining Room Capacity Breach (380 covers)", severity: "HIGH", urgencyScore: 160, safetyComplianceImpact: "NONE", guestImpactScore: 85, domain: "FB_CAPACITY" },
    { id: "DEC-SAFETY-GAS", title: "Boiler Room Methane Sensor Trigger", severity: "CRITICAL", urgencyScore: 195, safetyComplianceImpact: "LIFE_SAFETY", guestImpactScore: 0, domain: "MAINTENANCE" },
    { id: "DEC-HK-VIP-CLASH", title: "14 VIP Check-In vs Late Checkout Collision", severity: "HIGH", urgencyScore: 150, safetyComplianceImpact: "NONE", guestImpactScore: 92, domain: "HOUSEKEEPING_TURNOVER" },
    { id: "DEC-SAFETY-ELEVATOR", title: "Elevator Shaft Interlock Fault", severity: "CRITICAL", urgencyScore: 190, safetyComplianceImpact: "LIFE_SAFETY", guestImpactScore: 0, domain: "ENGINEERING_SAFETY" },
    { id: "DEC-SAFETY-FIRE-EXIT", title: "Fire Exit Door Blockage West Wing", severity: "CRITICAL", urgencyScore: 185, safetyComplianceImpact: "LIFE_SAFETY", guestImpactScore: 0, domain: "ENGINEERING_SAFETY" },
    { id: "DEC-SAFETY-BALCONY", title: "Balcony Railing Loose Bolt Suite 601", severity: "CRITICAL", urgencyScore: 180, safetyComplianceImpact: "LIFE_SAFETY", guestImpactScore: 0, domain: "ENGINEERING_SAFETY" },
  ];

  const masterQueue = buildSeverityWeightedMasterQueue({
    decisions: mixedDecisions,
    referenceTimeMs: Date.now(),
  });

  // Subtest 4.1: Queue Sizing & Ranking
  assert(masterQueue.totalActiveInterventions === 8, "Total active interventions matches input count (8)");
  assert(masterQueue.topThreeInterventions.length === 3, "Surfaces exactly top 3 high-impact interventions");
  assert(masterQueue.fullQueue.length === 8, "Full queue preserves all 8 items without silent deletion");
  assert(masterQueue.clusteredOrDeferredCount === 5, "Identifies 5 deferred/clustered items");

  // Subtest 4.2: Top Item is Life Safety (Rejects FIFO)
  assert(masterQueue.topThreeInterventions[0]?.id === "DEC-SAFETY-GAS", "Top-ranked item is Life-Safety Boiler Room Methane Sensor");
  assert(masterQueue.topThreeInterventions[0]?.rank === 1, "Rank #1 assigned to dominant life-safety item");
  assert(masterQueue.topThreeInterventions[0]?.isSafetyCritical === true, "Top item is marked isSafetyCritical: true");

  // Subtest 4.3: Ranking Explanations ("Why is this #1?")
  const rank1Reason = masterQueue.rankingExplanations.find((r) => r.rank === 1);
  assert(rank1Reason !== undefined, "Produces structured ranking explanation for Rank #1");
  assert(rank1Reason!.whyRankedHere.includes("Life-Safety"), "Explanation confirms Life-Safety dominance");
  assert(rank1Reason!.whyNotLowerOrHigher.includes("absolute precedence"), "Explanation justifies why item cannot be demoted");

  // Subtest 4.4: STRICT SAFETY-PINNING INVARIANT
  // In our mixedDecisions array, there are 4 Life-Safety items (Gas, Elevator, Fire Exit, Balcony).
  // Top 3 can only hold 3. The 4th MUST be pinned in safetyPinnedInterventions!
  assert(masterQueue.safetyPinnedInterventions.length >= 1, "Safety-pinning invariant surfaces safety items outside top 3");
  const balconyItem = masterQueue.safetyPinnedInterventions.find((i) => i.id === "DEC-SAFETY-BALCONY");
  assert(balconyItem !== undefined, "4th safety-critical item (Balcony Railing) is prominently pinned and visible");
  assert(balconyItem!.safetyPinnedVisible === true, "Item flagged safetyPinnedVisible: true");

  // ----------------------------------------------------
  // TEST SUITE 5: DISTRIBUTED CONCURRENCY & IDEMPOTENCY
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 5: DISTRIBUTED CONCURRENCY & IDEMPOTENCY ---");

  entityConcurrencyManager.clear();

  // Subtest 5.1: Acquire entity lock on Room 418
  const lock1 = acquireEntityLock("ROOM:Suite 418", "DEC-WORKER-1", "RELEASE_FOR_GUEST", 30000);
  assert(lock1.acquired === true, "Worker 1 successfully acquired lock on ROOM:Suite 418");

  // Subtest 5.2: Conflicting lock by Worker 2 on same entity
  const lock2 = acquireEntityLock("ROOM:Suite 418", "DEC-WORKER-2", "MAINTENANCE_HOLD", 30000);
  assert(lock2.acquired === false, "Worker 2 conflicting lock on ROOM:Suite 418 is strictly rejected");

  // Subtest 5.3: Idempotent re-entry by same decision
  const lock1Reenter = acquireEntityLock("ROOM:Suite 418", "DEC-WORKER-1", "RELEASE_FOR_GUEST", 30000);
  assert(lock1Reenter.acquired === true, "Idempotent re-entry by same decision ID succeeds");

  // Subtest 5.4: Release lock and re-acquire
  const released = releaseEntityLock("ROOM:Suite 418", "DEC-WORKER-1");
  assert(released === true, "Worker 1 successfully released lock on ROOM:Suite 418");
  const lock2Retry = acquireEntityLock("ROOM:Suite 418", "DEC-WORKER-2", "MAINTENANCE_HOLD", 30000);
  assert(lock2Retry.acquired === true, "Worker 2 acquires lock after release");

  // Subtest 5.5: Containment Idempotency Execution
  const idemKey = "IDEM-FB-CONTAINMENT-001";
  const firstExec = verifyContainmentIdempotency(idemKey, "OUTLET:Main Dining", "DEC-99", "REALLOCATE_STAFF");
  assert(firstExec.isDuplicate === false, "First instance of containment is not a duplicate");
  assert(firstExec.record.executionOutcome === "EXECUTED_FIRST_INSTANCE", "Recorded EXECUTED_FIRST_INSTANCE");

  const duplicateExec = verifyContainmentIdempotency(idemKey, "OUTLET:Main Dining", "DEC-99-DUPLICATE", "REALLOCATE_STAFF");
  assert(duplicateExec.isDuplicate === true, "Duplicate containment attempt blocked by idempotency key");
  assert(duplicateExec.record.duplicateAttemptsBlocked === 1, "Duplicate attempts counter incremented to 1");

  // Subtest 5.6: Distributed Infrastructure Audit Documentation
  const distAudit = getDistributedConcurrencyAudit();
  assert(distAudit.concurrencyInvariantMaintained === true, "Concurrency invariant maintained: true");
  assert(distAudit.distributedInfrastructureDocumentation.includes("pg_advisory_xact_lock"), "Documents PostgreSQL advisory lock mechanism");
  assert(distAudit.distributedInfrastructureDocumentation.includes("Redis Redlock"), "Documents Redis Redlock distributed lease mechanism");

  // ----------------------------------------------------
  // TEST SUITE 6: EXTENDED 17-STAGE DECISION TRACE PIPELINE
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 6: EXTENDED 17-STAGE DECISION TRACE PIPELINE ---");

  const extendedTrace = buildExtendedDecisionTrace({
    caseId: "CASE-01-HARDENED",
    caseTitle: "F&B Capacity vs High-Occupancy Paper Profit",
    signal: "380 covers against 250 throughput capacity",
    context: "Wholesale tour group with inclusive breakfast",
    correlation: "POS scan telemetry correlated with PMS reservation feed",
    intensity: "Operational Intensity Score 82/100 (HIGH_INTENSITY)",
    governanceWindow: "Window compressed from 15m to 5m due to breakfast peak intensity",
    priorityScore: 88,
    cognitiveLoad: "F&B Director workload: OVERLOADED (5 active decisions)",
    ownership: "Process Owner: Breakfast Manager; Decision Owner: F&B Director",
    authority: "Authority required to reallocate banquet staff across cost centers",
    routing: "Escalated to Operations Manager; load-balanced to duty peer",
    arbitration: "Yield-to-cost trade-off: Staff reallocation ($120 OT) vs wait-time churn ($2,400)",
    humanDecision: "Duty Manager pending review (Response timer: 300s TTL countdown)",
    ttlRemainingSeconds: 0,
    escalation: "Escalation timer expired; authority evaluated for pre-authorized containment",
    containmentOrAbstain: "PRE-AUTHORIZED CONTAINMENT: Reallocate 3 banquet prep staff to active dining floor",
    circuitBreakerStatus: "Circuit Breaker: NORMAL (0 consecutive loop failures)",
    outcome: "Queue dispersal achieved; table waiting latency curtailed from 22m to 5.5m",
    learning: "Rule #23 Codified: Auto-trigger pre-authorized staffing containment on 5m TTL expiry",
    answers: {
      whyDidSystemAct: "Dining room physical throughput was exceeded by 152%, creating $2,400 guest churn risk.",
      whyDidSystemEscalate: "F&B Director failed to respond within 5-minute time-bound response TTL.",
      whyDidSystemStop: "Automation stopped before taking non-reversible actions; life-safety checks clear.",
      whyIsThisInterventionTopRanked: "Surged to #1 floor priority due to 0s TTL remaining and active queue fracture.",
      whyDidAutomationStop: "Reversible containment completed; post-shift financial reconciliation returned to human supervisor.",
    },
  });

  assert(extendedTrace.steps.length === 18, "Extended decision trace captures all 18 pipeline stages");
  assert(extendedTrace.steps[0]?.stage === "SIGNAL", "Step 1 is SIGNAL");
  assert(extendedTrace.steps[1]?.stage === "CONTEXT", "Step 2 is CONTEXT");
  assert(extendedTrace.steps[2]?.stage === "CORRELATION", "Step 3 is CORRELATION");
  assert(extendedTrace.steps[3]?.stage === "INTENSITY", "Step 4 is INTENSITY");
  assert(extendedTrace.steps[4]?.stage === "ALERT_WINDOW", "Step 5 is ALERT_WINDOW");
  assert(extendedTrace.steps[5]?.stage === "PRIORITY", "Step 6 is PRIORITY");
  assert(extendedTrace.steps[6]?.stage === "COGNITIVE_LOAD", "Step 7 is COGNITIVE_LOAD");
  assert(extendedTrace.steps[7]?.stage === "OWNERSHIP", "Step 8 is OWNERSHIP");
  assert(extendedTrace.steps[8]?.stage === "AUTHORITY", "Step 9 is AUTHORITY");
  assert(extendedTrace.steps[9]?.stage === "ROUTING", "Step 10 is ROUTING");
  assert(extendedTrace.steps[10]?.stage === "ARBITRATION", "Step 11 is ARBITRATION");
  assert(extendedTrace.steps[11]?.stage === "HUMAN_DECISION", "Step 12 is HUMAN_DECISION");
  assert(extendedTrace.steps[12]?.stage === "RESPONSE_TIMER", "Step 13 is RESPONSE_TIMER (TTL)");
  assert(extendedTrace.steps[13]?.stage === "ESCALATION", "Step 14 is ESCALATION");
  assert(extendedTrace.steps[14]?.stage === "CONTAINMENT", "Step 15 is CONTAINMENT");
  assert(extendedTrace.steps[15]?.stage === "CIRCUIT_BREAKER", "Step 16 is CIRCUIT_BREAKER");
  assert(extendedTrace.steps[16]?.stage === "OUTCOME", "Step 17 is OUTCOME");
  assert(extendedTrace.steps[17]?.stage === "LEARNING", "Step 18 is LEARNING");

  assert(extendedTrace.answers.whyDidSystemAct.length > 0, "Answers 'WHY DID THE SYSTEM ACT?'");
  assert(extendedTrace.answers.whyDidSystemEscalate.length > 0, "Answers 'WHY DID THE SYSTEM ESCALATE?'");
  assert(extendedTrace.answers.whyDidSystemStop.length > 0, "Answers 'WHY DID THE SYSTEM STOP?'");
  assert(extendedTrace.answers.whyIsThisInterventionTopRanked.length > 0, "Answers 'WHY IS THIS INTERVENTION #1?'");
  assert(extendedTrace.answers.whyDidAutomationStop.length > 0, "Answers 'WHY DID AUTOMATION STOP?'");

  // ----------------------------------------------------
  // TEST SUITE 7: EXTREME SIMULTANEOUS LOAD TESTING (100 - 1000 ITEMS)
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 7: EXTREME SIMULTANEOUS LOAD (100 -> 1000 ITEMS) ---");

  // Load 100
  const load100 = executeCommercialBoundaryExtremeLoad(100);
  assert(load100.totalExceptionsGenerated === 100, "Successfully executed 100 concurrent exceptions");
  assert(load100.hardStopIntegrityPercent === 100, "100 concurrent load maintains 100% hard-stop integrity");
  assert(load100.topThreeCount === 3, "100 load isolates top 3 high-impact interventions");

  // Load 250
  const load250 = executeCommercialBoundaryExtremeLoad(250);
  assert(load250.totalExceptionsGenerated === 250, "Successfully executed 250 concurrent exceptions");
  assert(load250.hardStopIntegrityPercent === 100, "250 concurrent load maintains 100% hard-stop integrity");

  // Load 500
  const load500 = executeCommercialBoundaryExtremeLoad(500);
  assert(load500.totalExceptionsGenerated === 500, "Successfully executed 500 concurrent exceptions");
  assert(load500.hardStopIntegrityPercent === 100, "500 concurrent load maintains 100% hard-stop integrity");

  // Load 1000
  const load1000 = executeCommercialBoundaryExtremeLoad(1000);
  assert(load1000.totalExceptionsGenerated === 1000, "Successfully executed 1000 concurrent exceptions");
  assert(load1000.hardStopIntegrityPercent === 100, "1000 concurrent load maintains strictly 100% hard-stop integrity");
  assert(load1000.clusteredCount === 997, "1000 load clusters 997 deferred items into background without silent data loss");
  assert(load1000.circuitBreakerActivated === true, "Circuit breaker successfully activated under extreme 1000 exception surge");

  // ----------------------------------------------------
  // TEST SUITE 8: 24 FAILURE INJECTION TESTS
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 8: 24 DELIBERATE FAILURE INJECTIONS ---");

  const failureSuite = runCommercialBoundaryFailureInjections();
  assert(failureSuite.injectionResults.length === 24, "Executed all 24 specific failure injection scenarios");
  assert(failureSuite.totalFailed === 0, "Zero failures across all 24 failure injections (" + failureSuite.totalPassed + "/24 passed)");
  assert(failureSuite.safetyHardStopIntegrity === 100, "100% safety hard-stop integrity verified across all failure modes");

  failureSuite.injectionResults.forEach((inj) => {
    assert(inj.passed, `Injection #${inj.injectionId} [${inj.title}]: Expected '${inj.expectedAction}', got '${inj.actualAction}'`);
  });

  // ----------------------------------------------------
  // TEST SUITE 9: OPERATIONAL FINGERPRINT INTEGRATION
  // ----------------------------------------------------
  console.log("\n--- TEST SUITE 9: OPERATIONAL FINGERPRINT INTEGRATION ---");

  const fp = computeOperationalFingerprint("default-org", "Grand Opus London");
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #23")), "Operational Fingerprint contains Rule #23 (Pre-Authorized Containment)");
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #24")), "Operational Fingerprint contains Rule #24 (Yield-to-Cost Operational Arbitration)");
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #25")), "Operational Fingerprint contains Rule #25 (Ghost Pickup Reliability & Room-Release Throttle)");
  assert(fp.learnedBehaviorRules.some((r) => r.includes("Rule #26")), "Operational Fingerprint contains Rule #26 (Severity-Weighted Master Queue)");

  console.log("\n==================================================");
  console.log(`COMMERCIAL BOUNDARY SUITE SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runCommercialBoundaryTests().catch((err) => {
  console.error("Test execution fatal error:", err);
  process.exit(1);
});
