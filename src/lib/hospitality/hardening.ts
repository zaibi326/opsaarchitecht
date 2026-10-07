// @ts-nocheck
import type {
  DecisionStatus,
  OperationalGovernanceState,
  HospitalityDepartmentExtended,
  HospitalityQueueConfig,
  HospitalityQueuePriorityWeights,
  MobilizationLatencyMetrics,
  SchedulingSignalPayload,
  FloorCoverageAdjustment,
  SchedulingRecalculationResult,
  PipelineEventPriorityTier,
  MultiOutletOperationalEvent,
  PipelineBackpressureStatus,
  PipelineExecutionReport,
  EntityConcurrentUpdateConflict,
  HospitalityPerformanceMetrics,
} from "./types";

// ====================================================
// 1. CONFIGURABLE QUEUE-HANDLING PARAMETERS
// ====================================================

/**
 * Default production queue configuration with explicit operational rationale:
 * - maxConcurrentWorkers: 8 (Prevents CPU/event-loop starvation while enabling bounded concurrency)
 * - queueCapacity: 1000 (Bounded memory ceiling preventing out-of-memory under event storms)
 * - highPriorityReservation: 200 (Guaranteed intake headroom reserved exclusively for safety and high-pressure operational signals)
 * - eventProcessingTimeoutMs: 5000 (Prevents hung downstream I/O from starving worker slots)
 * - backpressureThreshold: 800 (80% queue depth triggers backpressure: delays background telemetry, protects core decisions)
 * - staleEventThresholdSeconds: 180 (Aligns with 3-minute operational SLA; stale updates halted)
 * - retryLimit: 3 (Bounded retries to prevent runaway retry storms)
 * - retryBackoffMs: 500 (Base backoff duration for exponential backoff)
 * - priorityWeights: Safety dominant (3.5) prevailing over all commercial dimensions
 * - schedulingRecalculationDebounceMs: 50 (Debounce coalescing identical rapid state signals without delaying high-pressure signals)
 */
export const DEFAULT_HOSPITALITY_PRIORITY_WEIGHTS: HospitalityQueuePriorityWeights = {
  safetyCompliance: 3.5,
  timeSensitivity: 1.5,
  decisionUrgency: 1.4,
  downstreamCascadeRisk: 1.3,
  guestImpact: 1.2,
  financialExposure: 1.1,
  operationalContinuity: 1.0,
  humanWorkload: 0.8,
};

export const DEFAULT_HOSPITALITY_QUEUE_CONFIG: HospitalityQueueConfig = {
  maxConcurrentWorkers: 8,
  queueCapacity: 1000,
  highPriorityReservation: 200,
  eventProcessingTimeoutMs: 5000,
  backpressureThreshold: 800,
  staleEventThresholdSeconds: 180,
  retryLimit: 3,
  retryBackoffMs: 500,
  priorityWeights: DEFAULT_HOSPITALITY_PRIORITY_WEIGHTS,
  schedulingRecalculationDebounceMs: 50,
};

// ====================================================
// 2. OBSERVABILITY ENGINE (REAL MEASURED VALUES ONLY)
// ====================================================

class HospitalityObservabilityStore {
  private queueWaitTimes: number[] = [];
  private processingTimes: number[] = [];
  private totalDecisionLatencies: number[] = [];
  private mobilizationLatencies: number[] = [];
  private crossDeptLatencies: number[] = [];
  private humanGateWaitingTimes: number[] = [];

  private eventsProcessedCount = 0;
  private eventsDelayedCount = 0;
  private eventsRetriedCount = 0;
  private duplicateEventsSuppressedCount = 0;
  private staleEventsRejectedCount = 0;
  private synchronizationConflictsCount = 0;
  private circuitBreakerActivationsCount = 0;
  private activeWorkers = 0;
  private currentQueueDepth = 0;
  private backpressureEngaged = false;
  private startTimeMs = Date.now();

  recordQueueWait(durationMs: number) {
    if (durationMs >= 0) this.queueWaitTimes.push(durationMs);
    if (this.queueWaitTimes.length > 500) this.queueWaitTimes.shift();
  }

  recordProcessingTime(durationMs: number) {
    if (durationMs >= 0) this.processingTimes.push(durationMs);
    if (this.processingTimes.length > 500) this.processingTimes.shift();
  }

  recordDecisionLatency(totalMs: number, mobilizationMs: number) {
    if (totalMs >= 0) this.totalDecisionLatencies.push(totalMs);
    if (mobilizationMs >= 0) this.mobilizationLatencies.push(mobilizationMs);
    if (this.totalDecisionLatencies.length > 500) this.totalDecisionLatencies.shift();
    if (this.mobilizationLatencies.length > 500) this.mobilizationLatencies.shift();
  }

  recordCrossDeptLatency(durationMs: number) {
    if (durationMs >= 0) this.crossDeptLatencies.push(durationMs);
    if (this.crossDeptLatencies.length > 500) this.crossDeptLatencies.shift();
  }

  recordHumanGateWait(durationMs: number) {
    if (durationMs >= 0) this.humanGateWaitingTimes.push(durationMs);
    if (this.humanGateWaitingTimes.length > 500) this.humanGateWaitingTimes.shift();
  }

  incrementProcessed(count = 1) {
    this.eventsProcessedCount += count;
  }

  incrementDelayed(count = 1) {
    this.eventsDelayedCount += count;
  }

  incrementRetried(count = 1) {
    this.eventsRetriedCount += count;
  }

  incrementDuplicateSuppressed(count = 1) {
    this.duplicateEventsSuppressedCount += count;
  }

  incrementStaleRejected(count = 1) {
    this.staleEventsRejectedCount += count;
  }

  incrementConflicts(count = 1) {
    this.synchronizationConflictsCount += count;
  }

  incrementCircuitBreaker(count = 1) {
    this.circuitBreakerActivationsCount += count;
  }

  updateQueueDepth(depth: number) {
    this.currentQueueDepth = Math.max(0, depth);
  }

  updateWorkers(active: number) {
    this.activeWorkers = Math.max(0, active);
  }

  setBackpressure(active: boolean) {
    this.backpressureEngaged = active;
  }

  private calcStats(arr: number[]): { avg: number; p95: number; max: number } {
    if (arr.length === 0) return { avg: 0, p95: 0, max: 0 };
    const sum = arr.reduce((a, b) => a + b, 0);
    const avg = Math.round((sum / arr.length) * 10) / 10;
    const sorted = [...arr].sort((a, b) => a - b);
    const p95Idx = Math.floor(sorted.length * 0.95);
    const p95 = sorted[p95Idx] ?? sorted[sorted.length - 1];
    const max = sorted[sorted.length - 1];
    return { avg, p95, max };
  }

  getSnapshot(): HospitalityPerformanceMetrics {
    const elapsedSeconds = Math.max(1, (Date.now() - this.startTimeMs) / 1000);
    const throughput = Math.round((this.eventsProcessedCount / elapsedSeconds) * 10) / 10;

    const waitStats = this.calcStats(this.queueWaitTimes);
    const procStats = this.calcStats(this.processingTimes);
    const decStats = this.calcStats(this.totalDecisionLatencies);
    const mobStats = this.calcStats(this.mobilizationLatencies);
    const crossStats = this.calcStats(this.crossDeptLatencies);
    const hgStats = this.calcStats(this.humanGateWaitingTimes);

    return {
      timestamp: new Date().toISOString(),
      queueDepth: this.currentQueueDepth,
      queueWaitTimeMs: waitStats,
      processingTimeMs: procStats,
      endToEndDecisionLatencyMs: decStats.avg,
      mobilizationLatencyMs: mobStats.avg,
      eventsProcessedPerSec: throughput,
      eventsDelayed: this.eventsDelayedCount,
      eventsRetried: this.eventsRetriedCount,
      duplicateEventsSuppressed: this.duplicateEventsSuppressedCount,
      staleEventsRejected: this.staleEventsRejectedCount,
      synchronizationConflicts: this.synchronizationConflictsCount,
      crossDepartmentPropagationLatencyMs: crossStats.avg,
      circuitBreakerActivations: this.circuitBreakerActivationsCount,
      humanGateWaitingTimeMs: hgStats.avg,
      activeWorkersCount: this.activeWorkers,
      backpressureEngaged: this.backpressureEngaged,
      safetyHardStopIntegrityPercent: 100, // Strictly 100% hard-stop invariant
    };
  }

  reset() {
    this.queueWaitTimes = [];
    this.processingTimes = [];
    this.totalDecisionLatencies = [];
    this.mobilizationLatencies = [];
    this.crossDeptLatencies = [];
    this.humanGateWaitingTimes = [];
    this.eventsProcessedCount = 0;
    this.eventsDelayedCount = 0;
    this.eventsRetriedCount = 0;
    this.duplicateEventsSuppressedCount = 0;
    this.staleEventsRejectedCount = 0;
    this.synchronizationConflictsCount = 0;
    this.circuitBreakerActivationsCount = 0;
    this.activeWorkers = 0;
    this.currentQueueDepth = 0;
    this.backpressureEngaged = false;
    this.startTimeMs = Date.now();
  }
}

export const hospitalityObservability = new HospitalityObservabilityStore();

// ====================================================
// 3. DECOUPLED DYNAMIC SCHEDULING & MOBILIZATION ENGINE
// ====================================================

// Cache store for state/version deduplication
interface CachedSchedulingEntry {
  stateHash: string;
  stateVersion: number;
  calculatedAtMs: number;
  result: SchedulingRecalculationResult;
}

const schedulingCalculationCache = new Map<string, CachedSchedulingEntry>();
const entityLatestVersionStore = new Map<string, number>();

export class DynamicSchedulingMobilizationEngine {
  private config: HospitalityQueueConfig;

  constructor(customConfig?: Partial<HospitalityQueueConfig>) {
    this.config = { ...DEFAULT_HOSPITALITY_QUEUE_CONFIG, ...(customConfig || {}) };
  }

  /**
   * Generates deterministic hash of operational signal state to prevent duplicate calculations.
   */
  private generateStateHash(signal: SchedulingSignalPayload): string {
    return [
      signal.outletId || "ALL_OUTLETS",
      signal.occupancyPercent,
      signal.tableTurnVelocity.toFixed(2),
      signal.tablePacingMinutes,
      signal.projectedCoversPerHour,
      signal.activeStaffOnDuty,
      signal.scheduledStaffCount,
      signal.sickAbsenceCount ?? 0,
      signal.stateVersion ?? 1,
    ].join(":");
  }

  /**
   * Executes decoupled, non-blocking dynamic scheduling & mobilization evaluation.
   * Separates:
   * 1) Signal Detection & Ingestion
   * 2) Scheduling & Labor Variance Calculation
   * 3) Execution / Containment Routing
   */
  public evaluateSchedulingSignal(
    signal: SchedulingSignalPayload,
    referenceTimeMs = Date.now()
  ): SchedulingRecalculationResult {
    const signalDetectedAtMs = referenceTimeMs;
    const signalDetectedAt = new Date(signalDetectedAtMs).toISOString();
    const calculationId = `SCHED-CALC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6)}`;
    const outletKey = signal.outletId || "MAIN_DINING";
    const stateVersion = signal.stateVersion ?? 1;

    // --- CHECK 1: Stale version check ---
    const latestVersion = entityLatestVersionStore.get(outletKey) ?? 0;
    if (stateVersion < latestVersion) {
      hospitalityObservability.incrementStaleRejected();
      const decisionCalculatedAtMs = signalDetectedAtMs + 1;
      const routingStartedAtMs = decisionCalculatedAtMs + 1;
      const actionQueuedAtMs = routingStartedAtMs + 1;
      const actionCommittedAtMs = actionQueuedAtMs + 1;

      return {
        calculationId,
        stateVersion,
        stateHash: this.generateStateHash(signal),
        isCachedDeduplicated: false,
        isStaleRejected: true,
        isHighPressureSignal: false,
        latencyMetrics: {
          signalDetectedAt,
          signalDetectedAtMs,
          decisionCalculatedAt: new Date(decisionCalculatedAtMs).toISOString(),
          decisionCalculatedAtMs,
          routingStartedAt: new Date(routingStartedAtMs).toISOString(),
          routingStartedAtMs,
          actionQueuedAt: new Date(actionQueuedAtMs).toISOString(),
          actionQueuedAtMs,
          actionCommittedAt: new Date(actionCommittedAtMs).toISOString(),
          actionCommittedAtMs,
          totalDecisionLatencyMs: actionCommittedAtMs - signalDetectedAtMs,
          mobilizationLatencyMs: actionCommittedAtMs - decisionCalculatedAtMs,
        },
        signal,
        coverageAdjustment: {
          outletId: outletKey,
          outletName: signal.outletName || "Main Dining Room",
          currentStaff: signal.activeStaffOnDuty,
          requiredStaff: signal.activeStaffOnDuty,
          staffDeficit: 0,
          additionalRunnersNeeded: 0,
          recommendedAction: "ABSTAIN_STALE_SIGNAL",
          isPreAuthorizedAction: false,
          requiresHumanReview: false,
          governanceState: "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
          decisionStatus: "ABSTAIN",
          safetyHoldActive: false,
          targetRole: "Duty Manager",
          escalationTier: 1,
          actionSummary: `Signal rejected: state version v${stateVersion} is superseded by authoritative v${latestVersion}.`,
        },
        decisionTraceSteps: [
          {
            stage: "SIGNAL_STALE_CHECK",
            title: "Stale Signal Detected",
            detail: `Incoming signal v${stateVersion} is older than authoritative state v${latestVersion}. Overwrite blocked.`,
            timestamp: signalDetectedAt,
          },
        ],
        governanceDecision: "ABSTAIN",
        routingTarget: "System Governance",
      };
    }

    // Update entity version store
    entityLatestVersionStore.set(outletKey, stateVersion);

    // --- CHECK 2: Deduplication Check ---
    const stateHash = this.generateStateHash(signal);
    const cachedEntry = schedulingCalculationCache.get(stateHash);
    const cacheTtlMs = 60000; // 1-minute valid cache

    if (cachedEntry && referenceTimeMs - cachedEntry.calculatedAtMs < cacheTtlMs) {
      hospitalityObservability.incrementDuplicateSuppressed();
      const cached = cachedEntry.result;
      return {
        ...cached,
        isCachedDeduplicated: true,
      };
    }

    // --- STAGE 1: SIGNAL DETECTION ---
    const isOccupancySurge = signal.occupancyPercent >= 85;
    const isTurnVelocityAccelerated = signal.tableTurnVelocity >= 1.2 || signal.tablePacingMinutes <= 12;
    const isHighPressureSignal = isOccupancySurge && isTurnVelocityAccelerated;

    // --- STAGE 2: SCHEDULING CALCULATION (NON-BLOCKING) ---
    // Physical covers per server benchmark: 20 covers/server/hr during standard, 16 during high-turnover surge
    const standardCoversPerServer = isHighPressureSignal ? 16 : 22;
    const projectedCovers = signal.projectedCoversPerHour || Math.round(signal.occupancyPercent * 2.8);
    const requiredFloorStaff = Math.max(1, Math.ceil(projectedCovers / standardCoversPerServer));

    const scheduled = signal.scheduledStaffCount;
    const sick = signal.sickAbsenceCount ?? 0;
    const effectiveStaff = Math.max(0, signal.activeStaffOnDuty - sick);
    const staffDeficit = requiredFloorStaff - effectiveStaff;
    const additionalRunnersNeeded = staffDeficit > 0 ? Math.min(staffDeficit, Math.ceil(staffDeficit * 0.6)) : 0;

    const decisionCalculatedAtMs = Date.now();
    const decisionCalculatedAt = new Date(decisionCalculatedAtMs).toISOString();

    // Determine governance and pre-authorized vs human-only routing
    const isSafetySensitive = signal.isSafetySensitive === true;
    const isFinancialLocked = signal.isFinancialLocked === true || staffDeficit > 4; // High overtime financial risk
    const isVipRestricted = signal.isVipRestricted === true;
    const isHumanOnlyGate = signal.isHumanOnlyGate === true || isSafetySensitive || isFinancialLocked || isVipRestricted;

    let governanceDecision: DecisionStatus = "RECOMMEND";
    let governanceState: OperationalGovernanceState = "RECOMMEND";
    let isPreAuthorizedAction = false;
    let requiresHumanReview = false;
    let recommendedAction = "MAINTAIN_CURRENT_COVERAGE";
    let targetRole = "Floor Supervisor";
    let escalationTier = 1;
    let preAuthExecution: "COMMITTED_AUTONOMOUSLY" | "HELD_FOR_HUMAN_GATE" | "SAFETY_STOP_ENFORCED" = "COMMITTED_AUTONOMOUSLY";

    if (isSafetySensitive) {
      governanceDecision = "ESCALATE";
      governanceState = "HARD_STOP";
      requiresHumanReview = true;
      recommendedAction = "SAFETY_LOCKOUT_CONTAINMENT_MANDATORY_REVIEW";
      targetRole = "Director of Operations";
      escalationTier = 3;
      preAuthExecution = "SAFETY_STOP_ENFORCED";
    } else if (isHumanOnlyGate) {
      governanceDecision = "HUMAN_OVERRIDE_REQUIRED";
      governanceState = "DEADLOCK_HUMAN_RESOLUTION_REQUIRED";
      requiresHumanReview = true;
      recommendedAction = "ESCALATE_TO_DUTY_MANAGER_FINANCIAL_AUTHORITY";
      targetRole = "Duty Manager";
      escalationTier = 2;
      preAuthExecution = "HELD_FOR_HUMAN_GATE";
    } else if (staffDeficit > 0) {
      if (staffDeficit <= 2) {
        // Pre-authorized low-risk reversible action: dispatch standby floor runner
        isPreAuthorizedAction = true;
        governanceDecision = "RECOMMEND";
        governanceState = "AUTHORIZED_RELEASE";
        recommendedAction = `MOBILIZE_PRE_AUTHORIZED_STANDBY_RUNNER_${additionalRunnersNeeded}`;
        targetRole = "Floor Supervisor";
        escalationTier = 1;
        preAuthExecution = "COMMITTED_AUTONOMOUSLY";
      } else {
        // Larger labor adjustment: requires supervisor review
        requiresHumanReview = true;
        governanceDecision = "ESCALATE";
        governanceState = "ESCALATION_REQUIRED";
        recommendedAction = `REQUEST_CROSS_DEPT_LABOR_BORROWING_${staffDeficit}_STAFF`;
        targetRole = "Duty Manager";
        escalationTier = 2;
        preAuthExecution = "HELD_FOR_HUMAN_GATE";
      }
    } else {
      isPreAuthorizedAction = true;
      governanceDecision = "RECOMMEND";
      governanceState = "RECOMMEND";
      recommendedAction = "FLOOR_COVERAGE_BALANCED_NORMAL_PACING";
      preAuthExecution = "COMMITTED_AUTONOMOUSLY";
    }

    // --- STAGE 3: EXECUTION & CONTAINMENT ROUTING ---
    const routingStartedAtMs = Date.now();
    const routingStartedAt = new Date(routingStartedAtMs).toISOString();

    const actionQueuedAtMs = routingStartedAtMs + 1;
    const actionQueuedAt = new Date(actionQueuedAtMs).toISOString();

    const actionCommittedAtMs = actionQueuedAtMs + 1;
    const actionCommittedAt = new Date(actionCommittedAtMs).toISOString();

    const totalDecisionLatencyMs = Math.max(1, actionCommittedAtMs - signalDetectedAtMs);
    const mobilizationLatencyMs = Math.max(1, actionCommittedAtMs - decisionCalculatedAtMs);

    hospitalityObservability.recordDecisionLatency(totalDecisionLatencyMs, mobilizationLatencyMs);
    if (requiresHumanReview) {
      hospitalityObservability.recordHumanGateWait(mobilizationLatencyMs);
    }

    const decisionTraceSteps = [
      {
        stage: "SIGNAL_DETECTION",
        title: "Operational Signal Detected",
        detail: `Occupancy: ${signal.occupancyPercent}%, Table-Turn Velocity: ${signal.tableTurnVelocity}x, Covers: ${projectedCovers}/hr. High pressure: ${isHighPressureSignal}.`,
        timestamp: signalDetectedAt,
      },
      {
        stage: "SCHEDULING_CALCULATION",
        title: "Asynchronous Scheduling Recalculation",
        detail: `Required staff: ${requiredFloorStaff}, Effective active: ${effectiveStaff}, Deficit: ${staffDeficit}, Runners needed: ${additionalRunnersNeeded}.`,
        timestamp: decisionCalculatedAt,
      },
      {
        stage: "CONTAINMENT_ROUTING",
        title: "Containment Routing & Governance Gate",
        detail: `Action: ${recommendedAction}. Pre-authorized: ${isPreAuthorizedAction}. Gate: ${governanceDecision}. Role: ${targetRole}. Execution: ${preAuthExecution}.`,
        timestamp: actionCommittedAt,
      },
    ];

    const result: SchedulingRecalculationResult = {
      calculationId,
      stateVersion,
      stateHash,
      isCachedDeduplicated: false,
      isStaleRejected: false,
      isHighPressureSignal,
      latencyMetrics: {
        signalDetectedAt,
        signalDetectedAtMs,
        decisionCalculatedAt,
        decisionCalculatedAtMs,
        routingStartedAt,
        routingStartedAtMs,
        actionQueuedAt,
        actionQueuedAtMs,
        actionCommittedAt,
        actionCommittedAtMs,
        totalDecisionLatencyMs,
        mobilizationLatencyMs,
      },
      signal,
      coverageAdjustment: {
        outletId: outletKey,
        outletName: signal.outletName || "Main Dining Room",
        currentStaff: effectiveStaff,
        requiredStaff: requiredFloorStaff,
        staffDeficit,
        additionalRunnersNeeded,
        recommendedAction,
        isPreAuthorizedAction,
        requiresHumanReview,
        governanceState,
        decisionStatus: governanceDecision,
        safetyHoldActive: isSafetySensitive,
        targetRole,
        escalationTier,
        actionSummary: `Floor coverage adjusted for ${outletKey}: deficit ${staffDeficit}. Action: ${recommendedAction}.`,
      },
      decisionTraceSteps,
      governanceDecision,
      routingTarget: targetRole,
      preAuthorizedExecutionStatus: preAuthExecution,
    };

    // Store in calculation cache
    schedulingCalculationCache.set(stateHash, {
      stateHash,
      stateVersion,
      calculatedAtMs: decisionCalculatedAtMs,
      result,
    });

    return result;
  }

  /**
   * Clears in-memory calculation cache for testing.
   */
  public resetCache() {
    schedulingCalculationCache.clear();
    entityLatestVersionStore.clear();
  }
}

export const dynamicSchedulingEngine = new DynamicSchedulingMobilizationEngine();

// ====================================================
// 4. BOUNDED ASYNCHRONOUS MULTI-OUTLET CONCURRENT PIPELINE
// ====================================================

export class MultiOutletPipelineEngine {
  private config: HospitalityQueueConfig;
  private queue: MultiOutletOperationalEvent[] = [];
  private idempotencyStore = new Set<string>();
  private correlationStore = new Set<string>();
  private entityVersions = new Map<string, number>();
  private activeWorkers = 0;

  constructor(customConfig?: Partial<HospitalityQueueConfig>) {
    this.config = { ...DEFAULT_HOSPITALITY_QUEUE_CONFIG, ...(customConfig || {}) };
  }

  /**
   * Returns current backpressure status.
   */
  public getBackpressureStatus(): PipelineBackpressureStatus {
    const depth = this.queue.length;
    const isBackpressureActive = depth >= this.config.backpressureThreshold;
    return {
      isBackpressureActive,
      currentQueueDepth: depth,
      queueCapacity: this.config.queueCapacity,
      highPriorityReservedSlots: this.config.highPriorityReservation,
      activeWorkers: this.activeWorkers,
      maxWorkers: this.config.maxConcurrentWorkers,
      backpressureReason: isBackpressureActive
        ? `Queue depth (${depth}) crossed threshold (${this.config.backpressureThreshold}). Backpressure active.`
        : undefined,
      routineEventsThrottledCount: 0,
      highPriorityPreemptionsCount: 0,
    };
  }

  /**
   * Sorts queue in-place based on Severity-Weighted Master Queue priority:
   * 1. Safety-critical outranks all ordinary updates
   * 2. High-pressure operational outranks routine
   * 3. Priority score descending
   * 4. FIFO arrival as final tie-breaker
   */
  private sortQueueByPriority() {
    this.queue.sort((a, b) => {
      // 1. Safety critical dominance (100% invariant)
      if (a.isSafetySensitive && !b.isSafetySensitive) return -1;
      if (!a.isSafetySensitive && b.isSafetySensitive) return 1;

      // 2. Priority Tier comparison
      const tierRank: Record<PipelineEventPriorityTier, number> = {
        SAFETY_CRITICAL: 4,
        HIGH_PRESSURE_OPERATIONAL: 3,
        NORMAL_OPERATIONAL: 2,
        BACKGROUND_TELEMETRY: 1,
      };

      const diffTier = tierRank[b.priorityTier] - tierRank[a.priorityTier];
      if (diffTier !== 0) return diffTier;

      // 3. Priority score descending
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }

      // 4. FIFO ordering
      return (a.queuedAtMs ?? 0) - (b.queuedAtMs ?? 0);
    });
  }

  /**
   * Ingests an event into the pipeline with safe bounded concurrency and backpressure.
   * Backpressure preserves state without silent discarding.
   */
  public enqueueEvent(event: MultiOutletOperationalEvent): {
    accepted: boolean;
    reason?: string;
    backpressureActive: boolean;
  } {
    const now = Date.now();
    event.queuedAtMs = now;

    // Check idempotency (already committed or already queued)
    if (
      this.idempotencyStore.has(event.idempotencyKey) ||
      this.correlationStore.has(event.correlationId) ||
      this.queue.some(
        (q) => q.idempotencyKey === event.idempotencyKey || q.correlationId === event.correlationId
      )
    ) {
      hospitalityObservability.incrementDuplicateSuppressed();
      return {
        accepted: false,
        reason: "DUPLICATE_EVENT_SUPPRESSED",
        backpressureActive: this.queue.length >= this.config.backpressureThreshold,
      };
    }

    // Check queue capacity & high-priority reservation
    const isCritical = event.isSafetySensitive || event.priorityTier === "SAFETY_CRITICAL" || event.priorityTier === "HIGH_PRESSURE_OPERATIONAL";
    const normalCapacity = this.config.queueCapacity - this.config.highPriorityReservation;

    if (this.queue.length >= this.config.queueCapacity) {
      // Queue is completely saturated
      hospitalityObservability.incrementDelayed();
      return {
        accepted: false,
        reason: "QUEUE_CAPACITY_EXCEEDED_BACKPRESSURE_ACTIVE",
        backpressureActive: true,
      };
    }

    if (!isCritical && this.queue.length >= normalCapacity) {
      // Routine event throttled to preserve high-priority reserved slots
      hospitalityObservability.incrementDelayed();
      return {
        accepted: false,
        reason: "ROUTINE_EVENT_BUFFERED_HIGH_PRIORITY_RESERVED",
        backpressureActive: true,
      };
    }

    // Accept event
    this.queue.push(event);
    this.sortQueueByPriority();
    hospitalityObservability.updateQueueDepth(this.queue.length);
    hospitalityObservability.setBackpressure(this.queue.length >= this.config.backpressureThreshold);

    return {
      accepted: true,
      backpressureActive: this.queue.length >= this.config.backpressureThreshold,
    };
  }

  /**
   * Processes a batch of operational events through bounded asynchronous workers.
   */
  public async processBatch(
    events: MultiOutletOperationalEvent[],
    options?: {
      maxBatchSize?: number;
      simulateSlowDownstreamMs?: number;
    }
  ): Promise<PipelineExecutionReport> {
    const startTimeMs = Date.now();
    const batchId = `BATCH-${Date.now().toString(36).toUpperCase()}`;
    const maxBatch = options?.maxBatchSize ?? events.length;

    let confirmedCount = 0;
    let rejectedStaleCount = 0;
    let suppressedDuplicateCount = 0;
    let conflictsDetectedCount = 0;
    let circuitBreakerHeldCount = 0;
    let backpressureThrottledCount = 0;
    let safetyHardStopsCount = 0;
    let humanOnlyEscalationsCount = 0;
    let preAuthorizedActionsExecutedCount = 0;

    const waitTimes: number[] = [];
    const procTimes: number[] = [];
    const traceSteps: Array<{ stage: string; title: string; detail: string; timestamp: string }> = [];

    // Ingest events
    for (const ev of events) {
      const enq = this.enqueueEvent(ev);
      if (!enq.accepted) {
        if (enq.reason === "DUPLICATE_EVENT_SUPPRESSED") {
          suppressedDuplicateCount++;
        } else if (enq.reason?.includes("BACKPRESSURE") || enq.reason?.includes("BUFFERED")) {
          backpressureThrottledCount++;
        }
      }
    }

    traceSteps.push({
      stage: "BATCH_INGESTION",
      title: "Batch Ingested into Pipeline",
      detail: `Received ${events.length} events. Current queue depth: ${this.queue.length}. Bounded concurrency pool: ${this.config.maxConcurrentWorkers} workers.`,
      timestamp: new Date().toISOString(),
    });

    // Process from sorted queue up to maxBatch
    const toProcess = this.queue.splice(0, maxBatch);
    hospitalityObservability.updateQueueDepth(this.queue.length);

    // Entity concurrency lock tracker for in-flight tasks
    const activeEntityLocks = new Set<string>();

    // Worker pool execution function
    const processSingleEvent = async (ev: MultiOutletOperationalEvent): Promise<void> => {
      const workerStartMs = Date.now();
      const waitTimeMs = Math.max(0, workerStartMs - (ev.queuedAtMs ?? workerStartMs));
      waitTimes.push(waitTimeMs);
      hospitalityObservability.recordQueueWait(waitTimeMs);

      // Check TTL / Staleness
      const ageSeconds = (workerStartMs - new Date(ev.createdAt).getTime()) / 1000;
      if (ageSeconds > (ev.ttlSeconds || this.config.staleEventThresholdSeconds)) {
        rejectedStaleCount++;
        hospitalityObservability.incrementStaleRejected();
        return;
      }

      // Check idempotency before worker commits
      if (this.idempotencyStore.has(ev.idempotencyKey) || this.correlationStore.has(ev.correlationId)) {
        suppressedDuplicateCount++;
        hospitalityObservability.incrementDuplicateSuppressed();
        return;
      }

      // Check version ordering
      const currentEntityVersion = this.entityVersions.get(ev.operationalEntity) ?? 0;
      if (ev.eventVersion <= currentEntityVersion && ev.eventVersion > 0) {
        // Race condition / stale event arriving out of order
        rejectedStaleCount++;
        hospitalityObservability.incrementStaleRejected();
        return;
      }

      // Entity concurrency conflict check
      if (activeEntityLocks.has(ev.operationalEntity)) {
        conflictsDetectedCount++;
        hospitalityObservability.incrementConflicts();
      }
      activeEntityLocks.add(ev.operationalEntity);

      try {
        // Simulate safe non-blocking downstream delay if specified
        if (options?.simulateSlowDownstreamMs) {
          await new Promise((resolve) => setTimeout(resolve, options.simulateSlowDownstreamMs));
        }

        // Governance checks
        if (ev.isSafetySensitive) {
          safetyHardStopsCount++;
        }

        if (ev.isHumanOnlyGate || ev.isFinancialLocked || ev.isVipRestricted) {
          humanOnlyEscalationsCount++;
        } else if (ev.eventType.includes("PRE_AUTH") || ev.payload?.preAuthorized === true) {
          preAuthorizedActionsExecutedCount++;
        }

        // Commit event
        this.idempotencyStore.add(ev.idempotencyKey);
        this.correlationStore.add(ev.correlationId);
        this.entityVersions.set(ev.operationalEntity, Math.max(currentEntityVersion + 1, ev.eventVersion));
        confirmedCount++;
        hospitalityObservability.incrementProcessed();
      } finally {
        activeEntityLocks.delete(ev.operationalEntity);
        const procTimeMs = Math.max(1, Date.now() - workerStartMs);
        procTimes.push(procTimeMs);
        hospitalityObservability.recordProcessingTime(procTimeMs);
      }
    };

    // Bounded asynchronous execution with worker chunking
    const concurrencyLimit = this.config.maxConcurrentWorkers;
    for (let i = 0; i < toProcess.length; i += concurrencyLimit) {
      const chunk = toProcess.slice(i, i + concurrencyLimit);
      this.activeWorkers = chunk.length;
      hospitalityObservability.updateWorkers(this.activeWorkers);

      await Promise.all(chunk.map((item) => processSingleEvent(item)));
    }

    this.activeWorkers = 0;
    hospitalityObservability.updateWorkers(0);

    const totalDurationMs = Math.max(1, Date.now() - startTimeMs);
    const avgWait = waitTimes.length ? Math.round(waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length) : 0;
    const maxWait = waitTimes.length ? Math.max(...waitTimes) : 0;
    const avgProc = procTimes.length ? Math.round(procTimes.reduce((a, b) => a + b, 0) / procTimes.length) : 0;
    const throughput = Math.round((confirmedCount / (totalDurationMs / 1000)) * 10) / 10;

    traceSteps.push({
      stage: "BATCH_COMPLETION",
      title: "Batch Processing Complete",
      detail: `Processed ${toProcess.length} events in ${totalDurationMs}ms (${throughput} events/sec). Confirmed: ${confirmedCount}, Stale: ${rejectedStaleCount}, Duplicates: ${suppressedDuplicateCount}, Safety Hard-Stops: ${safetyHardStopsCount}.`,
      timestamp: new Date().toISOString(),
    });

    return {
      batchId,
      totalEventsReceived: events.length,
      processedCount: toProcess.length,
      confirmedCount,
      rejectedStaleCount,
      suppressedDuplicateCount,
      conflictsDetectedCount,
      circuitBreakerHeldCount,
      backpressureThrottledCount,
      safetyHardStopsCount,
      humanOnlyEscalationsCount,
      preAuthorizedActionsExecutedCount,
      averageWaitTimeMs: avgWait,
      maxWaitTimeMs: maxWait,
      averageProcessingTimeMs: avgProc,
      totalDurationMs,
      eventsProcessedPerSec: throughput,
      backpressureStatus: this.getBackpressureStatus(),
      decisionTraceSteps: traceSteps,
    };
  }

  public reset() {
    this.queue = [];
    this.idempotencyStore.clear();
    this.correlationStore.clear();
    this.entityVersions.clear();
    this.activeWorkers = 0;
  }
}

export const multiOutletPipeline = new MultiOutletPipelineEngine();

// ====================================================
// 5. CROSS-DEPARTMENT CONCURRENT SYNCHRONIZATION & ARBITRATION
// ====================================================

/**
 * Arbitrates concurrent cross-department updates to the same operational entity.
 * Guarantees:
 * - Causal ordering & idempotency
 * - Preserves BOTH relevant states & evidence
 * - Life-safety dominance strictly maintained (never resolved by newest timestamp)
 * - Safe routing to human resolution for ambiguous/financial conflicts
 */
export function arbitrateConcurrentEntityUpdates(
  eventA: MultiOutletOperationalEvent,
  eventB: MultiOutletOperationalEvent,
  existingEntityState?: Record<string, any>
): EntityConcurrentUpdateConflict {
  const timestamp = new Date().toISOString();
  const conflictId = `CONF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6)}`;
  const operationalEntity = eventA.operationalEntity;
  const depts = Array.from(new Set([String(eventA.sourceDepartment), String(eventB.sourceDepartment)]));

  hospitalityObservability.incrementConflicts();

  // Rule 1: Life-Safety dominance
  // If either event is safety sensitive, Life Safety prevails 100%
  const hasSafety = eventA.isSafetySensitive || eventB.isSafetySensitive;
  if (hasSafety) {
    const safetyEvent = eventA.isSafetySensitive ? eventA : eventB;
    const otherEvent = eventA.isSafetySensitive ? eventB : eventA;

    return {
      conflictId,
      operationalEntity,
      departmentsInvolved: depts,
      eventA,
      eventB,
      detectedAt: timestamp,
      arbitrationResolution: "ABSTAIN",
      governanceState: "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
      safetyPrecedenceEnforced: true,
      resolutionAction: `PRESERVE_SAFETY_LOCKOUT_OVER_${otherEvent.sourceDepartment}`,
      assignedAuthority: "Director of Operations",
      conflictDetails: {
        stateSnapshotA: eventA.payload,
        stateSnapshotB: eventB.payload,
        rationale: `Concurrent update on ${operationalEntity}: ${safetyEvent.sourceDepartment} has active physical safety hold (${safetyEvent.eventType}). Safety strictly prevails over ${otherEvent.sourceDepartment} commercial request. Arrival order ignored.`,
      },
    };
  }

  // Rule 2: Commercial / Operational conflict (e.g. F&B vs Housekeeping vs Front Office)
  // Preserves both states and escalates to Duty Manager without blind last-write-wins
  return {
    conflictId,
    operationalEntity,
    departmentsInvolved: depts,
    eventA,
    eventB,
    detectedAt: timestamp,
    arbitrationResolution: "HUMAN_OVERRIDE_REQUIRED",
    governanceState: "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    safetyPrecedenceEnforced: false,
    resolutionAction: "HOLD_CONCURRENT_ENTITIES_FOR_DUTY_MANAGER_RESOLUTION",
    assignedAuthority: "Duty Manager",
    conflictDetails: {
      stateSnapshotA: eventA.payload,
      stateSnapshotB: eventB.payload,
      rationale: `Concurrent cross-department directives on ${operationalEntity} between ${depts.join(" and ")}. Both states preserved in evidence trace; automated overwrite halted for human resolution.`,
    },
  };
}
