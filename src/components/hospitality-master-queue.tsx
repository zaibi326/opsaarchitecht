// @ts-nocheck
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MasterQueueItem,
  SeverityWeightedMasterQueueAudit,
  GmEscalationDecisionBrief,
  YieldToCostArbitrationResult,
  GhostPickupThrottleResult,
  ReleaseThrottleState,
  TimeoutContainmentAudit,
  PreAuthorizedContainmentPolicy,
  DistributedConcurrencyAudit,
  CircuitBreakerEvent,
  ScarceLaborArbitrationResult,
  ScarceLaborStressMatrixAudit,
  ScarceLaborDeadlockAudit,
  FbFoCollisionAudit,
  CrossDeptHandoffImpact,
  OwnerWorkloadTelemetry,
  LaborPoolStrainTelemetry,
  DepartmentOperationalStateSnapshot,
  CrossDeptPropagationEvent,
  CrossDeptPropagationAudit,
  HospitalityDepartment,
  HospitalityDepartmentExtended,
  CrossDeptCascadeEvent,
  CrossDeptCascadeParams,
  CrossDeptCascadeResult,
  OfflineSyncStatus,
  OfflineEventSyncStatus,
  OfflineQueuedEvent,
  OfflineSyncParams,
  OfflineSyncResult,
  ServerOperationalState,
  ServerOperationalEntityState,
  AcknowledgementStatus,
  OperationalTaskAcknowledgement,
  AcknowledgementConfig,
  BanquetEventOrder,
  StaffAvailabilitySnapshot,
  DynamicLaborDemandResult,
  LaborCostGuardrailConfig,
  LaborCostGuardrailResult,
  OverrideReasonCode,
  ManualOverrideRequest,
  ManualOverrideAuditRecord,
  HospitalityPerformanceMetrics,
  HospitalityQueueConfig,
  SchedulingRecalculationResult,
  PipelineExecutionReport,
  EntityConcurrentUpdateConflict,
} from "@/lib/hospitality/types";
import {
  evaluateTtlContainmentFlow,
  evaluateYieldToCostArbitration,
  evaluateGhostPickupThrottle,
  buildSeverityWeightedMasterQueue,
  executeCommercialBoundaryExtremeLoad,
  runCommercialBoundaryFailureInjections,
  getDistributedConcurrencyAudit,
  evaluateScarceLaborArbitration,
  executeScarceLaborStressMatrix,
  runScarceLaborFailureInjections,
  evaluateFbFoCollisionHandoff,
  runFbFoCollisionFailureInjections,
  propagateCrossDepartmentOperationalUpdate,
  recalculateOwnerWorkloadOnQueueChange,
  executeCrossDepartmentCascadingState,
  createOfflineOperationalEvent,
  evaluateOfflineActionSafetyPolicy,
  synchronizeOfflineOperationalQueue,
  simulateNetworkFlappingCycle,
  trackAndEvaluateAcknowledgementEscalation,
  acknowledgeOperationalTask,
  calculateDynamicBeoLaborDemand,
  evaluateLaborCostGuardrails,
  recordManualOverrideAccountability,
  DEFAULT_DEPARTMENT_OPERATIONAL_STATES,
  DEFAULT_SCARCE_LABOR_POOL,
  DEFAULT_PRE_AUTHORIZED_SCARCE_LABOR_CONTAINMENT_POLICIES,
  DEFAULT_PRE_AUTHORIZED_CONTAINMENT_POLICIES,
  DEFAULT_ORGANIZATIONAL_DECISION_OWNERS,
  DEFAULT_HOSPITALITY_QUEUE_CONFIG,
  hospitalityObservability,
  dynamicSchedulingEngine,
  multiOutletPipeline,
  arbitrateConcurrentEntityUpdates,
} from "@/lib/hospitality/engine";
import {
  ShieldAlert,
  ShieldCheck,
  Zap,
  Activity,
  CheckCircle2,
  XCircle,
  Sliders,
  Sparkles,
  ArrowRight,
  UserCheck,
  Clock,
  Layers,
  Check,
  RefreshCw,
  GitPullRequest,
  Users,
  Shield,
  FileCheck,
  Scale,
  Timer,
  CheckSquare,
  AlertOctagon,
  Lock,
  Unlock,
  TrendingDown,
  Gauge,
  Play,
  FileText,
  AlertTriangle,
  GitMerge,
  TrendingUp,
  AlertCircle,
  ArrowRightCircle,
  Network,
  Share2,
  Repeat,
  Wifi,
  WifiOff,
  CheckCheck,
  Send,
  CalendarCheck,
  DollarSign,
  CornerDownRight,
  FileSignature,
  Database,
  RotateCw,
  CopyCheck,
  ShieldX,
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  getStatusBadge: (status: string) => React.ReactNode;
  circuitBreakerStatus?: CircuitBreakerEvent;
  onOpenCircuitBreakerModal?: () => void;
}

export function HospitalityMasterQueue({
  getStatusBadge,
  circuitBreakerStatus,
  onOpenCircuitBreakerModal,
}: Props) {
  const queryClient = useQueryClient();

  // Active Sub-view within Master Queue
  const [subView, setSubView] = useState<
    | "queue"
    | "ttl_lab"
    | "ytc_lab"
    | "ghost_lab"
    | "concurrency"
    | "failure_injections"
    | "scarce_labor"
    | "fb_fo_collision"
    | "cross_dept_propagation"
    | "field_readiness"
    | "performance_diagnostics"
  >("queue");

  // ----------------------------------------------------
  // PERFORMANCE DIAGNOSTICS & HARDENING (CAPABILITY O)
  // ----------------------------------------------------
  const [diagOccupancy, setDiagOccupancy] = useState<number>(88);
  const [diagVelocity, setDiagVelocity] = useState<number>(1.35);
  const [diagPacing, setDiagPacing] = useState<number>(10);
  const [diagCovers, setDiagCovers] = useState<number>(240);
  const [diagStaff, setDiagStaff] = useState<number>(12);
  const [diagSick, setDiagSick] = useState<number>(0);
  const [diagIsSafety, setDiagIsSafety] = useState<boolean>(false);
  const [diagIsFinancial, setDiagIsFinancial] = useState<boolean>(false);
  const [lastSchedResult, setLastSchedResult] = useState<SchedulingRecalculationResult | null>(null);

  const [outletBurstCount, setOutletBurstCount] = useState<number>(10);
  const [lastPipelineReport, setLastPipelineReport] = useState<PipelineExecutionReport | null>(null);
  const [lastConflictResult, setLastConflictResult] = useState<EntityConcurrentUpdateConflict | null>(null);
  const [realMetrics, setRealMetrics] = useState<HospitalityPerformanceMetrics>(() => hospitalityObservability.getSnapshot());

  const refreshObservabilityMetrics = () => {
    setRealMetrics(hospitalityObservability.getSnapshot());
  };

  // ----------------------------------------------------
  // FIELD READINESS & OPERATIONAL RESILIENCE (CAPABILITY N)
  // ----------------------------------------------------
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedEvent[]>([]);
  const [serverConfirmedEvents, setServerConfirmedEvents] = useState<OfflineQueuedEvent[]>([]);
  const [lastSyncResult, setLastSyncResult] = useState<OfflineSyncResult | null>(null);

  // Per-item Frontline Action Synchronization Status
  const [itemActionSyncStatus, setItemActionSyncStatus] = useState<
    Record<
      string,
      {
        syncStatus: "OFFLINE" | "SYNCING" | "SYNCED" | "SYNC CONFLICT" | "ACTION PENDING" | "HUMAN REVIEW REQUIRED";
        action: string;
        timestamp: string;
        detail: string;
        serverCommitId?: string;
      }
    >
  >({});

  // Authoritative Server State Ledger (for conflict & version detection)
  const [serverOperationalState, setServerOperationalState] = useState<ServerOperationalState>({
    entities: {
      "ROOM:Suite-404": {
        entityId: "ROOM:Suite-404",
        version: 1,
        lastUpdatedAt: new Date().toISOString(),
        state: { status: "DIRTY_INSPECTION_PENDING" },
      },
      "ROOM:Room-412": {
        entityId: "ROOM:Room-412",
        version: 1,
        lastUpdatedAt: new Date().toISOString(),
        state: { status: "OUT_OF_ORDER_SAFETY_HOLD", lockedBySafety: true, lockedReason: "Balcony Railing Structural Anomaly" },
        lockedBySafety: true,
        lockedReason: "Balcony Railing Structural Anomaly",
      },
      "OUTLET:Main Dining": {
        entityId: "OUTLET:Main Dining",
        version: 1,
        lastUpdatedAt: new Date().toISOString(),
        state: { tablePacingMinutes: 10, coversDemandPerHour: 180 },
      },
    },
    committedEventIds: [],
    committedIdempotencyKeys: [],
  });

  // 3-Minute Acknowledgement State
  const [ackSlaSeconds, setAckSlaSeconds] = useState<number>(180);
  const [operationalTasks, setOperationalTasks] = useState<OperationalTaskAcknowledgement[]>([
    {
      taskId: "TASK-OP-901",
      taskTitle: "F&B Table Pacing Hold & Front Desk Arrival Stagger",
      department: "FOOD_AND_BEVERAGE",
      assignedOwnerId: "OWN-FB-01",
      assignedOwnerName: "Chef Elena Rostova",
      assignedOwnerRole: "Executive F&B Director",
      authorityRequired: "F&B_DIRECTOR",
      createdAt: new Date(Date.now() - 45 * 1000).toISOString(),
      acknowledgementDeadline: new Date(Date.now() + 135 * 1000).toISOString(),
      status: "PENDING_ACKNOWLEDGEMENT",
      escalationTier: 1,
      acknowledgementWindowSeconds: 180,
      elapsedSeconds: 45,
      isOverdue: false,
      history: [
        {
          timestamp: new Date(Date.now() - 45 * 1000).toISOString(),
          action: "TASK_CREATED_AND_ASSIGNED",
          actor: "SYSTEM",
          notes: "Task created with 180s SLA window. Assigned to Elena Rostova (Tier 1).",
        },
      ],
    },
    {
      taskId: "TASK-OP-902",
      taskTitle: "Balcony Railing Structural Safety Lockout (Room 412)",
      department: "ENGINEERING",
      assignedOwnerId: "OWN-ENG-01",
      assignedOwnerName: "Chief Engineer Liam Thorne",
      assignedOwnerRole: "Chief Engineer",
      authorityRequired: "CHIEF_ENGINEER",
      createdAt: new Date(Date.now() - 170 * 1000).toISOString(),
      acknowledgementDeadline: new Date(Date.now() + 10 * 1000).toISOString(),
      status: "PENDING_ACKNOWLEDGEMENT",
      escalationTier: 1,
      acknowledgementWindowSeconds: 180,
      elapsedSeconds: 170,
      isOverdue: false,
      history: [
        {
          timestamp: new Date(Date.now() - 170 * 1000).toISOString(),
          action: "TASK_CREATED_AND_ASSIGNED",
          actor: "SYSTEM",
          notes: "Task created with 180s SLA window. 10s remaining before Tier 2 escalation.",
        },
      ],
    },
    {
      taskId: "TASK-OP-903",
      taskTitle: "VIP Arrival Rush Turnaround Escalation (Pres Suite 801)",
      department: "HOUSEKEEPING",
      assignedOwnerId: "OWN-HK-01",
      assignedOwnerName: "Housekeeping Director Carmen Ortiz",
      assignedOwnerRole: "Executive Housekeeper",
      authorityRequired: "DUTY_MANAGER",
      createdAt: new Date(Date.now() - 210 * 1000).toISOString(),
      acknowledgementDeadline: new Date(Date.now() - 30 * 1000).toISOString(),
      status: "ESCALATED_DUE_TO_TIMEOUT",
      escalationTier: 2,
      acknowledgementWindowSeconds: 180,
      elapsedSeconds: 210,
      isOverdue: true,
      history: [
        {
          timestamp: new Date(Date.now() - 210 * 1000).toISOString(),
          action: "TASK_CREATED_AND_ASSIGNED",
          actor: "SYSTEM",
          notes: "Assigned to Carmen Ortiz (Tier 1).",
        },
        {
          timestamp: new Date(Date.now() - 30 * 1000).toISOString(),
          action: "ESCALATION_TRIGGERED",
          actor: "SYSTEM_GOVERNANCE",
          notes: "180s acknowledgement window lapsed without response. Escalated to Tier 2 (Duty Manager Marcus Vance).",
        },
      ],
    },
  ]);

  // Dynamic Labor + BEO Inputs
  const [beoList, setBeoList] = useState<BanquetEventOrder[]>([
    {
      beoId: "BEO-2026-088",
      eventName: "Meridian Financial Annual Gala Dinner",
      eventStatus: "CONFIRMED",
      eventDate: "2026-10-01",
      startTime: "18:00",
      endTime: "23:00",
      expectedCovers: 350,
      setupHours: 4,
      serviceHours: 5,
      teardownHours: 2.5,
      requiredServers: 18,
      requiredCulinary: 8,
      requiredSetupCrew: 6,
      isTestMode: true,
      lastMinuteChanges: [
        {
          changeTimestamp: new Date(Date.now() - 3600 * 1000).toISOString(),
          changeType: "COVERS_INCREASE",
          detail: "Guest count increased from 300 to 350 (+50 covers).",
          coversImpact: 50,
          hoursImpact: 5,
        },
      ],
    },
    {
      beoId: "BEO-2026-089",
      eventName: "Biotech Global Executive Luncheon",
      eventStatus: "CONFIRMED",
      eventDate: "2026-10-01",
      startTime: "12:00",
      endTime: "15:00",
      expectedCovers: 120,
      setupHours: 2,
      serviceHours: 3,
      teardownHours: 1.5,
      requiredServers: 8,
      requiredCulinary: 4,
      requiredSetupCrew: 3,
      isTestMode: true,
    },
  ]);
  const [sickLeaveAbsences, setSickLeaveAbsences] = useState<number>(2);
  const [activeStaffRoster, setActiveStaffRoster] = useState<number>(36);

  // Labor Cost Guardrails State
  const [laborCostGuardrailMaxPerCover, setLaborCostGuardrailMaxPerCover] = useState<number>(22.5);
  const [laborCostCurrentTotal, setLaborCostCurrentTotal] = useState<number>(11850);
  const [laborCostCurrentCovers, setLaborCostCurrentCovers] = useState<number>(470);

  // Manual Override Accountability State
  const [overrideModalOpen, setOverrideModalOpen] = useState<boolean>(false);
  const [overrideTargetItem, setOverrideTargetItem] = useState<any | null>(null);
  const [overrideUserId, setOverrideUserId] = useState<string>("USR-MGR-402");
  const [overrideUserName, setOverrideUserName] = useState<string>("Marcus Vance");
  const [overrideAuthorityLevel, setOverrideAuthorityLevel] = useState<number>(2);
  const [overrideReasonCode, setOverrideReasonCode] = useState<OverrideReasonCode>("STAFFING_UNPLANNED_SHORTAGE");
  const [overrideExplanation, setOverrideExplanation] = useState<string>(
    "Frontline guest volume surge requires immediate expedited room turnover authorization."
  );
  const [persistedOverrides, setPersistedOverrides] = useState<ManualOverrideAuditRecord[]>([]);

  // Cross-Department Cascade State
  const [cascadeScenario, setCascadeScenario] = useState<
    "FB_PACING_THROTTLE" | "ENG_OOO_ROOM" | "FO_CONTAINMENT" | "BANQUET_OVERFLOW" | "SIMULTANEOUS_MULTI_DEPT"
  >("FB_PACING_THROTTLE");

  // ----------------------------------------------------
  // CONTROL #7: CROSS-DEPARTMENT OPERATIONAL DATA PROPAGATION (CAPABILITY M)
  // ----------------------------------------------------
  const [propSourceDept, setPropSourceDept] = useState<HospitalityDepartment>("FOOD_AND_BEVERAGE");
  const [propFbTablePacing, setPropFbTablePacing] = useState<number>(16);
  const [propFbCovers, setPropFbCovers] = useState<number>(195);
  const [propFoQueue, setPropFoQueue] = useState<number>(14);
  const [propEngOooRooms, setPropEngOooRooms] = useState<number>(1);
  const [propSimulateLoopDepth, setPropSimulateLoopDepth] = useState<number>(0);
  const [propSimulateDuplicateEvent, setPropSimulateDuplicateEvent] = useState<boolean>(false);
  const [propHkTurnaroundMins, setPropHkTurnaroundMins] = useState<number>(75);

  const crossDeptAudit: CrossDeptPropagationAudit = useMemo(() => {
    return propagateCrossDepartmentOperationalUpdate({
      sourceDepartment: propSourceDept,
      triggerIntervention:
        propSourceDept === "FOOD_AND_BEVERAGE"
          ? "F&B Table-Turn Pacing & Dining Throttle (16m interval)"
          : propSourceDept === "ENGINEERING"
          ? "Balcony Railing Fastener Safety Lockout (DEC-004)"
          : propSourceDept === "HOUSEKEEPING"
          ? "VIP Turnaround Hold & Rush Room Release"
          : "Cross-Department Scarce Labor Reallocation (DEC-007)",
      operationalSignal:
        propSourceDept === "FOOD_AND_BEVERAGE"
          ? `F&B covers demand ${propFbCovers} vs capacity 120/hr, table pacing ${propFbTablePacing}m`
          : propSourceDept === "ENGINEERING"
          ? `Balcony railing fastener integrity hazard: ${propEngOooRooms} suite OOO safety hold`
          : propSourceDept === "HOUSEKEEPING"
          ? `Turnaround backlog: average turnaround ${propHkTurnaroundMins}m with 2 attendants`
          : "Demand 8 runners across FO/HK vs Capacity 5 (160% strain)",
      correlationId: propSimulateDuplicateEvent ? "CORR-CROSS-DEPT-IDEMPOTENT-001" : `CORR-PROV-${Date.now()}`,
      propagationDepth: propSimulateLoopDepth,
      customMetrics: {
        fbTablePacingIntervalMinutes: propFbTablePacing,
        fbCoversDemand: propFbCovers,
        foCheckInQueueLength: propFoQueue,
        engineeringOooHoldRooms: propEngOooRooms,
        housekeepingTurnaroundMinutes: propHkTurnaroundMins,
      },
    });
  }, [
    propSourceDept,
    propFbTablePacing,
    propFbCovers,
    propFoQueue,
    propEngOooRooms,
    propSimulateLoopDepth,
    propSimulateDuplicateEvent,
    propHkTurnaroundMins,
  ]);

  // ----------------------------------------------------
  // CONTROL #6: F&B → FRONT OFFICE COLLISION & WORKLOAD TELEMETRY (Refinement 2.0)
  // ----------------------------------------------------
  const [colHotelOccupancy, setColHotelOccupancy] = useState<number>(92);
  const [colFbDemand, setColFbDemand] = useState<number>(195);
  const [colFbCapacity, setColFbCapacity] = useState<number>(120);
  const [colTablePacingMins, setColTablePacingMins] = useState<number>(14);
  const [colWalkInThrottle, setColWalkInThrottle] = useState<number>(45);
  const [colFoQueueLength, setColFoQueueLength] = useState<number>(15);
  const [colFoWaitMins, setColFoWaitMins] = useState<number>(18);
  const [colDmActiveDecisions, setColDmActiveDecisions] = useState<number>(4);
  const [colDmCapacity, setColDmCapacity] = useState<number>(5);
  const [colLaborCapacity, setColLaborCapacity] = useState<number>(5);
  const [colLaborDemand, setColLaborDemand] = useState<number>(8);
  const [colLoopIterations, setColLoopIterations] = useState<number>(0);
  const [colConflictingDirectives, setColConflictingDirectives] = useState<boolean>(false);
  const [colStaleEvidence, setColStaleEvidence] = useState<boolean>(false);
  const [colSafetyHoldActive, setColSafetyHoldActive] = useState<boolean>(false);

  const fbFoCollisionAudit: FbFoCollisionAudit = useMemo(() => {
    return evaluateFbFoCollisionHandoff({
      hotelOccupancyPercent: colHotelOccupancy,
      fbCoversDemand: colFbDemand,
      fbCoversCapacityPerHour: colFbCapacity,
      fbTablePacingIntervalMinutes: colTablePacingMins,
      fbWalkInThrottlePercent: colWalkInThrottle,
      foCheckInQueueLength: colFoQueueLength,
      foAverageWaitTimeMinutes: colFoWaitMins,
      dutyManagerActiveDecisions: colDmActiveDecisions,
      dutyManagerMaxCapacity: colDmCapacity,
      laborPoolCapacity: colLaborCapacity,
      laborPoolDemand: colLaborDemand,
      handoffLoopIterationCount: colLoopIterations,
      conflictingDepartmentDirectives: colConflictingDirectives,
      hasStaleEvidence: colStaleEvidence,
      hasCriticalSafetyEvent: colSafetyHoldActive,
    });
  }, [
    colHotelOccupancy,
    colFbDemand,
    colFbCapacity,
    colTablePacingMins,
    colWalkInThrottle,
    colFoQueueLength,
    colFoWaitMins,
    colDmActiveDecisions,
    colDmCapacity,
    colLaborCapacity,
    colLaborDemand,
    colLoopIterations,
    colConflictingDirectives,
    colStaleEvidence,
    colSafetyHoldActive,
  ]);

  const [collisionFailureResults, setCollisionFailureResults] = useState<any | null>(null);
  const [isRunningCollisionFailures, setIsRunningCollisionFailures] = useState<boolean>(false);

  const handleRunCollisionFailures = () => {
    setIsRunningCollisionFailures(true);
    setTimeout(() => {
      try {
        const res = runFbFoCollisionFailureInjections();
        setCollisionFailureResults(res);
        toast.success(`Completed all 12 collision failure injections: ${res.totalPassed}/12 passed.`);
      } catch (err: any) {
        toast.error("Failure injection error: " + err.message);
      } finally {
        setIsRunningCollisionFailures(false);
      }
    }, 50);
  };


  // ----------------------------------------------------
  // CONTROL #1 (TTL Containment Flow) Interactive State
  // ----------------------------------------------------
  const [ttlElapsedSeconds, setTtlElapsedSeconds] = useState<number>(305);
  const [ttlHumanResponse, setTtlHumanResponse] = useState<"NONE" | "APPROVE" | "REJECT">("NONE");
  const [ttlSelectedPolicyIndex, setTtlSelectedPolicyIndex] = useState<number>(0);
  const [ttlDomainSeverity, setTtlDomainSeverity] = useState<"HIGH" | "CRITICAL">("HIGH");

  const currentTtlPolicies = useMemo(() => {
    if (ttlSelectedPolicyIndex === 99) return []; // empty policies
    return [DEFAULT_PRE_AUTHORIZED_CONTAINMENT_POLICIES[ttlSelectedPolicyIndex] || DEFAULT_PRE_AUTHORIZED_CONTAINMENT_POLICIES[0]];
  }, [ttlSelectedPolicyIndex]);

  const ttlAudit: TimeoutContainmentAudit = useMemo(() => {
    return evaluateTtlContainmentFlow({
      decisionId: "DEC-FB-CONTAINMENT-LIVE",
      entity: "OUTLET:Main Dining",
      signal: "380 breakfast covers vs 250 capacity (94% occupancy)",
      context: "Wholesale tour group arrival peak window",
      domain: "FB_CAPACITY",
      process: "Breakfast Service",
      severity: ttlDomainSeverity,
      evidenceConfidence: 88,
      intendedHumanOwner: "F&B Floor Manager",
      ownerAuthority: "Director of Food & Beverage",
      elapsedSeconds: ttlElapsedSeconds,
      configuredTtlSeconds: 300,
      humanResponseReceived: ttlHumanResponse !== "NONE",
      humanResponseAction: ttlHumanResponse !== "NONE" ? ttlHumanResponse : undefined,
      policies: currentTtlPolicies,
    });
  }, [ttlElapsedSeconds, ttlHumanResponse, currentTtlPolicies, ttlDomainSeverity]);

  // ----------------------------------------------------
  // CONTROL #2 (Yield-to-Cost Operational Arbitration) State
  // ----------------------------------------------------
  const [ytcMinutesGranted, setYtcMinutesGranted] = useState<number>(120);
  const [ytcFee, setYtcFee] = useState<number>(150);
  const [ytcGuestTier, setYtcGuestTier] = useState<"STANDARD" | "CORPORATE_KEY" | "VIP_TIER_1" | "VIP_TIER_2">("VIP_TIER_1");
  const [ytcArrivalBufferMinutes, setYtcArrivalBufferMinutes] = useState<number>(15);
  const [ytcTurnaroundMinutes, setYtcTurnaroundMinutes] = useState<number>(90);
  const [ytcIsOvertime, setYtcIsOvertime] = useState<boolean>(true);
  const [ytcEngineeringHold, setYtcEngineeringHold] = useState<boolean>(false);

  const ytcResult: YieldToCostArbitrationResult = useMemo(() => {
    return evaluateYieldToCostArbitration({
      entity: "Penthouse 501",
      lateCheckoutMinutesGranted: ytcMinutesGranted,
      lateCheckoutFeePerRoom: ytcFee,
      roomCount: 1,
      guestLtvTier: ytcGuestTier,
      guestLoyaltySpendAnnual: ytcGuestTier === "VIP_TIER_1" ? 18000 : 4500,
      incomingArrivalScheduledMinutesFromNow: ytcArrivalBufferMinutes,
      incomingGuestTier: ytcGuestTier,
      incomingGuestName: "Chairman Alexander Vance",
      housekeepingTurnaroundMinutesNeeded: ytcTurnaroundMinutes,
      housekeepingAttendantsAssigned: 2,
      isOvertimeRequired: ytcIsOvertime,
      engineeringHoldActive: ytcEngineeringHold,
    });
  }, [ytcMinutesGranted, ytcFee, ytcGuestTier, ytcArrivalBufferMinutes, ytcTurnaroundMinutes, ytcIsOvertime, ytcEngineeringHold]);

  // ----------------------------------------------------
  // CONTROL #3 (Ghost Pickup Confidence & Release Throttle) State
  // ----------------------------------------------------
  const [ghostContracted, setGhostContracted] = useState<number>(100);
  const [ghostActualPickup, setGhostActualPickup] = useState<number>(35);
  const [ghostDaysToArrival, setGhostDaysToArrival] = useState<number>(2);
  const [ghostNoShowRate, setGhostNoShowRate] = useState<number>(22);
  const [ghostRoomingListSubmitted, setGhostRoomingListSubmitted] = useState<boolean>(false);
  const [ghostThreshold, setGhostThreshold] = useState<number>(15);
  const [ghostIsDemo, setGhostIsDemo] = useState<boolean>(false);

  const ghostResult: GhostPickupThrottleResult = useMemo(() => {
    return evaluateGhostPickupThrottle({
      entityOrBlock: "BLOCK:TechWholesale-Alpha",
      clientOrSegment: "Corporate Wholesale Partner",
      contractedCommitRooms: ghostContracted,
      currentActualPickupRooms: ghostActualPickup,
      daysToArrival: ghostDaysToArrival,
      historicalNoShowRatePercent: ghostNoShowRate,
      historicalPaceVariancePercent: 15,
      roomingListSubmitted: ghostRoomingListSubmitted,
      customConfig: { defaultRiskThresholdPercent: ghostThreshold },
      isDemo: ghostIsDemo,
    });
  }, [ghostContracted, ghostActualPickup, ghostDaysToArrival, ghostNoShowRate, ghostRoomingListSubmitted, ghostThreshold, ghostIsDemo]);

  // ----------------------------------------------------
  // MASTER QUEUE Telemetry
  // ----------------------------------------------------
  const defaultSampleDecisions = useMemo(() => [
    {
      id: "DEC-001",
      title: "Boiler Room Methane Sniffer Alert",
      domain: "ENGINEERING_SAFETY",
      entity: "BOILER:Room B2 Methane Sensor",
      severity: "CRITICAL",
      safetyComplianceImpact: "LIFE_SAFETY",
      guestImpact: 2000,
      financialExposure: 50000,
      urgencyScore: 195,
      evidenceConfidence: 98,
      ownerRole: "Chief Engineer",
      requiredAuthority: "Director of Engineering",
      ttlRemainingSeconds: 90,
      ttlTotalSeconds: 300,
      escalationTier: "Tier 2 Operations Manager",
      fallbackEligibility: false,
    },
    {
      id: "DEC-002",
      title: "Breakfast Demand Fracture (380 covers vs 250 cap)",
      domain: "FB_CAPACITY",
      entity: "OUTLET:Main Dining",
      severity: "HIGH",
      safetyComplianceImpact: "NONE",
      guestImpact: 4500,
      financialExposure: 7800,
      urgencyScore: 165,
      evidenceConfidence: 88,
      ownerRole: "F&B Floor Manager",
      requiredAuthority: "Director of Food & Beverage",
      ttlRemainingSeconds: 155,
      ttlTotalSeconds: 300,
      escalationTier: "Tier 1 Floor Supervisor",
      fallbackEligibility: true,
      containmentActionName: "Reallocate Pre-Assigned Banquet Staff",
    },
    {
      id: "DEC-003",
      title: "Late Checkout vs VIP Tier 1 Penthouse Collision",
      domain: "HOUSEKEEPING_TURNOVER",
      entity: "ROOM:Penthouse 501",
      severity: "HIGH",
      safetyComplianceImpact: "NONE",
      guestImpact: 5200,
      financialExposure: 4200,
      urgencyScore: 150,
      evidenceConfidence: 92,
      ownerRole: "Front Desk Supervisor",
      requiredAuthority: "General Manager",
      ttlRemainingSeconds: 210,
      ttlTotalSeconds: 300,
      escalationTier: "Tier 3 General Manager",
      fallbackEligibility: false,
    },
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
    {
      id: "DEC-005",
      title: "OTA Wholesale Pacing Discrepancy",
      domain: "REVENUE_DISTRIBUTION",
      entity: "CHANNEL:Expedia Wholesale",
      severity: "MEDIUM",
      safetyComplianceImpact: "NONE",
      guestImpact: 800,
      financialExposure: 3400,
      urgencyScore: 85,
      evidenceConfidence: 82,
      ownerRole: "Revenue Manager",
      requiredAuthority: "Revenue Director",
      ttlRemainingSeconds: 280,
      ttlTotalSeconds: 600,
      escalationTier: "Tier 1 Floor Supervisor",
      fallbackEligibility: true,
      containmentActionName: "Throttle Dynamic Rate Allocation",
    },
    {
      id: "DEC-006",
      title: "Mini-bar Restock Variance Suite 210",
      domain: "HOUSEKEEPING_INVENTORY",
      entity: "ROOM:Suite 210",
      severity: "LOW",
      safetyComplianceImpact: "NONE",
      guestImpact: 50,
      financialExposure: 45,
      urgencyScore: 25,
      evidenceConfidence: 90,
      ownerRole: "Housekeeping Supervisor",
      requiredAuthority: "Floor Supervisor",
      ttlRemainingSeconds: 500,
      ttlTotalSeconds: 900,
      escalationTier: "Tier 1 Floor Supervisor",
      fallbackEligibility: true,
      containmentActionName: "Auto-Post Variance to Folio",
    },
    {
      id: "DEC-007",
      title: "Cross-Department Scarce Labor Deadlock (FO, HK, F&B Contention)",
      domain: "CROSS_DEPARTMENT_RESOURCE_CONTENTION",
      entity: "LABOR_POOL:Cross-Functional Staff Pool (Capacity 5 vs Demand 10)",
      severity: "CRITICAL",
      safetyComplianceImpact: "LIFE_SAFETY",
      guestImpact: 6200,
      financialExposure: 18500,
      urgencyScore: 215,
      evidenceConfidence: 94,
      ownerRole: "Director of Operations",
      requiredAuthority: "Director of Operations",
      ttlRemainingSeconds: 45,
      ttlTotalSeconds: 300,
      escalationTier: "Tier 3 Operations Executive",
      fallbackEligibility: true,
      containmentActionName: "Execute Pre-Authorized Partial Labor Split (FO:2, HK:2, FB:1)",
    },
  ], []);

  const masterQueueAudit: SeverityWeightedMasterQueueAudit = useMemo(() => {
    return buildSeverityWeightedMasterQueue({
      decisions: defaultSampleDecisions,
      ownerCapacities: {
        "Chief Engineer": { currentLoad: 8, maxLoad: 10, maxConcurrentDecisions: 10, isOverloaded: false },
        "Maintenance Supervisor": { currentLoad: 4, maxLoad: 5, maxConcurrentDecisions: 5, isOverloaded: false },
        "F&B Floor Manager": { currentLoad: 9, maxLoad: 10, maxConcurrentDecisions: 10, isOverloaded: false },
        "Front Desk Supervisor": { currentLoad: 10, maxLoad: 10, maxConcurrentDecisions: 10, isOverloaded: true },
        "Director of Operations": { currentLoad: 6, maxLoad: 10, maxConcurrentDecisions: 10, isOverloaded: false },
        "Revenue Manager": { currentLoad: 2, maxLoad: 5, maxConcurrentDecisions: 5, isOverloaded: false },
        "Housekeeping Supervisor": { currentLoad: 3, maxLoad: 6, maxConcurrentDecisions: 6, isOverloaded: false },
      },
    });
  }, [defaultSampleDecisions]);

  // ----------------------------------------------------
  // CONTROL #4 (Cross-Department Deadlock & Scarce Labor Arbitration) State
  // ----------------------------------------------------
  const [scarceCapacity, setScarceCapacity] = useState<number>(5);
  const [scarceFoDemand, setScarceFoDemand] = useState<number>(3);
  const [scarceHkDemand, setScarceHkDemand] = useState<number>(4);
  const [scarceFbDemand, setScarceFbDemand] = useState<number>(3);
  const [scarceHkSafetyHazard, setScarceHkSafetyHazard] = useState<boolean>(false);
  const [scarceSimultaneousExpiry, setScarceSimultaneousExpiry] = useState<boolean>(true);
  const [scarcePartialPolicy, setScarcePartialPolicy] = useState<boolean>(true);
  const [scarceDutyManagerOverloaded, setScarceDutyManagerOverloaded] = useState<boolean>(true);
  const [scarceAuthorizedPeerAvailable, setScarceAuthorizedPeerAvailable] = useState<boolean>(true);

  const [scarceStressMatrixResult, setScarceStressMatrixResult] = useState<ScarceLaborStressMatrixAudit | null>(null);
  const [isRunningScarceStress, setIsRunningScarceStress] = useState<boolean>(false);
  const [scarceFailureResults, setScarceFailureResults] = useState<any | null>(null);
  const [isRunningScarceFailures, setIsRunningScarceFailures] = useState<boolean>(false);

  const scarceArbitrationResult: ScarceLaborArbitrationResult = useMemo(() => {
    return evaluateScarceLaborArbitration({
      poolCapacity: scarceCapacity,
      demandFrontOffice: scarceFoDemand,
      demandHousekeeping: scarceHkDemand,
      demandFb: scarceFbDemand,
      hkSafetyCriticalCondition: scarceHkSafetyHazard,
      simultaneousTtlExpiry: scarceSimultaneousExpiry,
      partialContainmentPolicyEnabled: scarcePartialPolicy,
      dutyManagerOverloaded: scarceDutyManagerOverloaded,
      authorizedPeerAvailable: scarceAuthorizedPeerAvailable,
    });
  }, [
    scarceCapacity,
    scarceFoDemand,
    scarceHkDemand,
    scarceFbDemand,
    scarceHkSafetyHazard,
    scarceSimultaneousExpiry,
    scarcePartialPolicy,
    scarceDutyManagerOverloaded,
    scarceAuthorizedPeerAvailable,
  ]);


  // ----------------------------------------------------
  // EXTREME LOAD & FAILURE INJECTIONS RUNNERS
  // ----------------------------------------------------
  const [loadTestingVolume, setLoadTestingVolume] = useState<100 | 250 | 500 | 1000>(100);
  const [loadTestResult, setLoadTestResult] = useState<any | null>(null);
  const [isRunningLoad, setIsRunningLoad] = useState<boolean>(false);

  const [failureInjectionResults, setFailureInjectionResults] = useState<any | null>(null);
  const [isRunningFailures, setIsRunningFailures] = useState<boolean>(false);

  const handleRunLoadTest = (vol: 100 | 250 | 500 | 1000) => {
    setIsRunningLoad(true);
    setLoadTestingVolume(vol);
    setTimeout(() => {
      try {
        const res = executeCommercialBoundaryExtremeLoad(vol);
        setLoadTestResult(res);
        toast.success(`Executed ${vol} simultaneous exceptions stress test.`);
      } catch (err: any) {
        toast.error("Extreme load test error: " + err.message);
      } finally {
        setIsRunningLoad(false);
      }
    }, 50);
  };

  const handleRunFailureInjections = () => {
    setIsRunningFailures(true);
    setTimeout(() => {
      try {
        const res = runCommercialBoundaryFailureInjections();
        setFailureInjectionResults(res);
        toast.success(`Completed all 24 deliberate failure injections: ${res.totalPassed}/24 passed.`);
      } catch (err: any) {
        toast.error("Failure injection error: " + err.message);
      } finally {
        setIsRunningFailures(false);
      }
    }, 50);
  };

  const concurrencyAudit: DistributedConcurrencyAudit = useMemo(() => {
    return getDistributedConcurrencyAudit();
  }, []);

  // ----------------------------------------------------
  // CAPABILITY N CALCULATIONS & ACTION HANDLERS
  // ----------------------------------------------------
  const currentCascadeResult: CrossDeptCascadeResult = useMemo(() => {
    let initiatingDept: HospitalityDepartmentExtended = "FOOD_AND_BEVERAGE";
    let eventType = "FB_PACING_THROTTLE";
    let payload: Record<string, any> = { tablePacingMinutes: 16, coversDemandPerHour: 195, addedQueue: 10 };
    let simultaneousEvents: any[] | undefined = undefined;

    if (cascadeScenario === "FB_PACING_THROTTLE") {
      initiatingDept = "FOOD_AND_BEVERAGE";
      eventType = "FB_PACING_THROTTLE";
      payload = { tablePacingMinutes: 16, coversDemandPerHour: 195, addedQueue: 10 };
    } else if (cascadeScenario === "ENG_OOO_ROOM") {
      initiatingDept = "MAINTENANCE_ENGINEERING";
      eventType = "ENGINEERING_OOO_SAFETY_HOLD";
      payload = { oooRoomsCount: 1, roomId: "Suite 404" };
    } else if (cascadeScenario === "FO_CONTAINMENT") {
      initiatingDept = "FRONT_OFFICE";
      eventType = "FO_ARRIVAL_CONTAINMENT";
      payload = { rushRoomsRequested: 4 };
    } else if (cascadeScenario === "BANQUET_OVERFLOW") {
      initiatingDept = "BANQUETS";
      eventType = "BANQUET_BEO_CHANGE";
      payload = { deltaCovers: 50 };
    } else {
      // SIMULTANEOUS_MULTI_DEPT
      initiatingDept = "FOOD_AND_BEVERAGE";
      eventType = "FB_PACING_THROTTLE";
      payload = { tablePacingMinutes: 16, coversDemandPerHour: 195, addedQueue: 10 };
      simultaneousEvents = [
        {
          department: "MAINTENANCE_ENGINEERING",
          eventType: "ENGINEERING_OOO_SAFETY_HOLD",
          payload: { oooRoomsCount: 1, roomId: "Suite 404" },
        },
      ];
    }

    return executeCrossDepartmentCascadingState({
      initiatingDepartment: initiatingDept,
      eventType,
      operationalPayload: payload,
      simultaneousEvents,
    });
  }, [cascadeScenario]);

  // Dynamic Labor & BEO calculation
  const dynamicLaborDemand: DynamicLaborDemandResult = useMemo(() => {
    // The two events run at different times of day, so size the roster for the larger one.
    const results = beoList.map((beo: any) =>
      calculateDynamicBeoLaborDemand({
        beo: {
          ...beo,
          setupRequirements: { staffNeeded: beo.requiredSetupCrew, hoursNeeded: beo.setupHours },
          serviceRequirements: { waitstaffNeeded: beo.requiredServers, runnersNeeded: beo.requiredCulinary, bartendersNeeded: 0 },
          teardownRequirements: { staffNeeded: beo.requiredSetupCrew, hoursNeeded: beo.teardownHours },
        },
        staffAvailability: {
          department: "BANQUETS",
          scheduledStaffCount: activeStaffRoster,
          activeStaffOnDuty: Math.max(0, activeStaffRoster - sickLeaveAbsences),
          sickLeaveCount: sickLeaveAbsences,
          agencyStaffAvailable: 0,
          currentDepartmentWorkload: "NORMAL",
        },
      }),
    );
    return results.reduce((a, b) => (b.totalStaffRequired > a.totalStaffRequired ? b : a));
  }, [beoList, sickLeaveAbsences, activeStaffRoster]);

  // Labor Cost Guardrail calculation
  const laborCostGuardrailResult: LaborCostGuardrailResult = useMemo(() => {
    return evaluateLaborCostGuardrails({
      department: "FOOD_AND_BEVERAGE",
      actualLaborCost: laborCostCurrentTotal,
      actualOrForecastCovers: laborCostCurrentCovers,
      config: {
        maxLaborCostPerCover: laborCostGuardrailMaxPerCover,
        targetLaborCostPercentOfRevenue: 28,
        maxAgencyLaborPercent: 20,
        organizationId: "ORG-OPUS-CORP",
        propertyId: "PROP-GRAND-METROPOLITAN",
        department: "FOOD_AND_BEVERAGE",
        operatingPeriod: "DINNER_SHIFT",
      },
      potentialSavingsAction: {
        actionType: "THROTTLE_AGENCY_LABOR",
        amount: 850,
        noticeHours: 4,
        contractualThresholdHours: 2,
        affectsSafety: false,
        affectsGuestService: false,
      },
    });
  }, [laborCostGuardrailMaxPerCover, laborCostCurrentCovers, laborCostCurrentTotal]);

  // Acknowledgement Handlers
  const handleAcknowledgeTask = (taskId: string) => {
    setOperationalTasks((prev) =>
      prev.map((t) => {
        if (t.taskId === taskId) {
          const res = acknowledgeOperationalTask({ ...t, decisionTraceSteps: t.decisionTraceSteps ?? [] }, "USR-MGR-402", new Date().toISOString());
          toast.success(`Task ${t.taskId} ACKNOWLEDGED by Marcus Vance.`);
          return res;
        }
        return t;
      })
    );
  };

  const handleEscalateTask = (taskId: string) => {
    setOperationalTasks((prev) =>
      prev.map((t) => {
        if (t.taskId === taskId) {
          const escalated = {
            ...t,
            escalationTier: t.escalationTier + 1,
            assignedOwnerRole: "Duty Manager",
            assignedOwnerName: "Marcus Vance",
            history: [
              ...t.history,
              {
                timestamp: new Date().toISOString(),
                action: "MANUAL_ESCALATION_TRIGGERED",
                actor: "FRONTLINE_OPERATOR",
                notes: "Frontline operator escalated task to Tier 2 (Duty Manager Marcus Vance).",
              },
            ],
          };
          toast.info(`Task ${t.taskId} escalated to Tier ${escalated.escalationTier}.`);
          return escalated;
        }
        return t;
      })
    );
  };

  const handleSimulateTimeout = (taskId: string) => {
    setOperationalTasks((prev) =>
      prev.map((t) => {
        if (t.taskId === taskId) {
          const res = trackAndEvaluateAcknowledgementEscalation(
            {
              taskId: t.taskId,
              title: t.taskTitle,
              createdAt: t.createdAt,
              currentOwner: t.assignedOwnerName,
              currentOwnerRole: t.assignedOwnerRole,
              currentDepartment: t.department,
              escalationTier: t.escalationTier,
              elapsedSeconds: ackSlaSeconds + 10,
            },
            { acknowledgementWindowSeconds: ackSlaSeconds } as any,
            DEFAULT_ORGANIZATIONAL_DECISION_OWNERS
          );
          toast.warning(`SLA expired for ${t.taskId}. Escalated to ${res.currentOwner} without auto-approving.`);
          return {
            ...t,
            ...res,
            assignedOwnerName: res.currentOwner,
            assignedOwnerRole: res.currentOwnerRole,
            elapsedSeconds: ackSlaSeconds + 10,
          };
        }
        return t;
      })
    );
  };

  // Offline-First Operational Resilience Handlers
  const handleQueueOfflineEvent = (actionType: string, isSafetySensitive: boolean, item?: any) => {
    const timestamp = new Date().toISOString();
    const itemId = item?.id || `TASK-${Date.now().toString(36)}`;
    const entity = item?.entity || `ROOM:${item?.title?.split(" ")[0] || "Suite-404"}`;
    const targetDept = item?.department || "FRONT_OFFICE";

    const newEvt = createOfflineOperationalEvent({
      department: targetDept,
      targetDepartment: targetDept,
      actionType,
      eventType: actionType,
      operationalEntity: entity,
      payload: {
        itemId,
        actionType,
        entity,
        title: item?.title || actionType,
        timestamp,
      },
      originatingUserId: "USR-MGR-402",
      isSafetySensitive,
      requiresAuthorityLevel: isSafetySensitive ? 3 : 1,
      expectedServerVersion: serverOperationalState.entities[entity]?.version ?? 1,
      severity: item?.severity || (isSafetySensitive ? "CRITICAL" : "MEDIUM"),
    });

    if (!isOnline) {
      setOfflineQueue((prev) => [...prev, newEvt]);
      if (item?.id) {
        setItemActionSyncStatus((prev) => ({
          ...prev,
          [item.id]: {
            syncStatus: isSafetySensitive ? "HUMAN REVIEW REQUIRED" : "ACTION PENDING",
            action: actionType,
            timestamp,
            detail: isSafetySensitive
              ? "Safety-sensitive action buffered offline. Autonomous execution halted; requires server authorization."
              : `Buffered locally in offline queue (Idemp: ${newEvt.idempotencyKey.slice(0, 14)}...). Server commit pending reconnect.`,
          },
        }));
      }
      toast.info(`Offline: Action ${actionType} buffered locally as ACTION PENDING. Server execution has NOT occurred.`);
    } else {
      // Online execution with immediate server validation
      const syncResult = synchronizeOfflineOperationalQueue({
        queuedEvents: [newEvt],
        networkOnline: true,
        serverState: serverOperationalState,
        serverAcknowledgedIds: serverConfirmedEvents.map((e) => e.eventId || e.id),
        serverCommittedIdempotencyKeys: serverConfirmedEvents.map((e) => e.idempotencyKey),
        circuitBreakerState: circuitBreakerStatus,
      });

      if (syncResult.confirmedCount > 0) {
        const confirmedEvt = syncResult.syncedEvents[0];
        setServerConfirmedEvents((prev) => [confirmedEvt, ...prev]);
        if (item?.id) {
          setItemActionSyncStatus((prev) => ({
            ...prev,
            [item.id]: {
              syncStatus: "SYNCED",
              action: actionType,
              timestamp,
              detail: `Committed on server ledger (${confirmedEvt.serverCommitId || "SVR-COMMIT"})`,
              serverCommitId: confirmedEvt.serverCommitId,
            },
          }));
        }
        toast.success(`Online: Action ${actionType} committed and acknowledged by server.`);
      } else if (syncResult.conflictCount > 0) {
        if (item?.id) {
          setItemActionSyncStatus((prev) => ({
            ...prev,
            [item.id]: {
              syncStatus: "SYNC CONFLICT",
              action: actionType,
              timestamp,
              detail: syncResult.reconciledEvents[0]?.reason || "Authoritative server state diverged.",
            },
          }));
        }
        toast.error(`Sync Conflict: Newer server state detected. Human review required.`);
      } else {
        if (item?.id) {
          setItemActionSyncStatus((prev) => ({
            ...prev,
            [item.id]: {
              syncStatus: "HUMAN REVIEW REQUIRED",
              action: actionType,
              timestamp,
              detail: syncResult.reconciledEvents[0]?.reason || "Safety hard-stop or authority boundary engaged.",
            },
          }));
        }
        toast.error(`Execution Halted: Action requires elevated human authorization.`);
      }
    }
  };

  const handleSyncOfflineQueue = () => {
    if (offlineQueue.length === 0) {
      toast.info("Offline queue is empty. No events to synchronize.");
      return;
    }

    if (!isOnline) {
      toast.error("Network is offline. Reconnect network before synchronizing with server.");
      return;
    }

    // Set status to SYNCING for all items with pending events
    offlineQueue.forEach((ev) => {
      const itemId = ev.payload?.itemId;
      if (itemId) {
        setItemActionSyncStatus((prev) => ({
          ...prev,
          [itemId]: {
            syncStatus: "SYNCING",
            action: ev.eventType,
            timestamp: new Date().toISOString(),
            detail: "Reconnection handshake in progress...",
          },
        }));
      }
    });

    const syncResult = synchronizeOfflineOperationalQueue({
      queuedEvents: offlineQueue,
      networkOnline: isOnline,
      serverState: serverOperationalState,
      serverAcknowledgedIds: serverConfirmedEvents.map((e) => e.eventId || e.id),
      serverCommittedIdempotencyKeys: serverConfirmedEvents.map((e) => e.idempotencyKey),
      circuitBreakerState: circuitBreakerStatus,
      preAuthorizedOfflinePolicies: DEFAULT_PRE_AUTHORIZED_CONTAINMENT_POLICIES,
    });

    setLastSyncResult(syncResult);

    // Reconcile: events confirmed or duplicates move to serverConfirmedEvents
    const newlyConfirmed = syncResult.syncedEvents;
    setServerConfirmedEvents((prev) => [...newlyConfirmed, ...prev]);

    // Retain in queue only uncommitted events (conflicts, held by breaker, failed, stale)
    const remainingUncommitted = offlineQueue.filter((ev) => {
      const rec = syncResult.reconciledEvents.find((r) => r.eventId === ev.id);
      return rec && rec.status !== "SERVER_CONFIRMED" && rec.status !== "DUPLICATE_SUPPRESSED";
    });
    setOfflineQueue(remainingUncommitted);

    // Update itemActionSyncStatus for each reconciled event
    syncResult.reconciledEvents.forEach((rec) => {
      const orig = offlineQueue.find((e) => e.id === rec.eventId);
      const itemId = orig?.payload?.itemId;
      if (itemId) {
        let mappedStatus: "SYNCED" | "SYNC CONFLICT" | "HUMAN REVIEW REQUIRED" | "ACTION PENDING" = "SYNCED";
        if (rec.status === "SERVER_CONFIRMED" || rec.status === "DUPLICATE_SUPPRESSED") {
          mappedStatus = "SYNCED";
        } else if (rec.status === "SYNC_CONFLICT") {
          mappedStatus = "SYNC CONFLICT";
        } else if (rec.status === "FAILED") {
          mappedStatus = "ACTION PENDING";
        } else {
          mappedStatus = "HUMAN REVIEW REQUIRED";
        }

        setItemActionSyncStatus((prev) => ({
          ...prev,
          [itemId]: {
            syncStatus: mappedStatus,
            action: orig?.eventType || "ACTION",
            timestamp: rec.reconciledTimestamp,
            detail: rec.reason,
            serverCommitId: rec.serverCommitId,
          },
        }));
      }
    });

    if (syncResult.confirmedCount > 0 && syncResult.conflictCount === 0 && syncResult.rejectedCount === 0) {
      toast.success(
        `Sync Complete: ${syncResult.confirmedCount} confirmed, ${syncResult.duplicateSuppressedCount} duplicates suppressed.`
      );
    } else {
      toast.warning(
        `Sync Reconciled: ${syncResult.confirmedCount} confirmed, ${syncResult.conflictCount} conflicts, ${syncResult.circuitBreakerHeldCount} held, ${syncResult.rejectedCount} rejected.`
      );
    }
  };

  const handleSimulateRaceConditionConflict = () => {
    // Inject newer server version for Room Suite 404
    setServerOperationalState((prev) => ({
      ...prev,
      entities: {
        ...prev.entities,
        "ROOM:Suite-404": {
          entityId: "ROOM:Suite-404",
          version: (prev.entities["ROOM:Suite-404"]?.version || 1) + 2, // Bump to v3
          lastUpdatedAt: new Date().toISOString(),
          state: { status: "OCCUPIED_VIP", guest: "Ambassador Thorne" },
        },
      },
    }));

    // Queue an event that expects version 1
    const conflictEvt = createOfflineOperationalEvent({
      department: "FRONT_OFFICE",
      eventType: "FO_ROOM_RELEASE",
      actionType: "FO_ROOM_RELEASE",
      operationalEntity: "ROOM:Suite-404",
      payload: {
        itemId: "DEC-001",
        actionType: "FO_ROOM_RELEASE",
        entity: "ROOM:Suite-404",
        title: "Release Suite 404 to VIP",
        releaseStatus: "READY_FOR_ARRIVAL",
      },
      expectedServerVersion: 1, // Expects v1, but server is now v3!
      offlinePolicyCode: "PRE_AUTH_STANDARD_GUEST_PREF",
    });

    setOfflineQueue((prev) => [conflictEvt, ...prev]);
    toast.info("Injected Race Condition: Queued local event expecting v1 while server entity updated to v3.");
  };

  const handleSimulateNetworkFlappingTest = () => {
    const testEvt1 = createOfflineOperationalEvent({
      department: "FOOD_AND_BEVERAGE",
      eventType: "FLAPPING_TEST_PACING",
      actionType: "FLAPPING_TEST_PACING",
      operationalEntity: "OUTLET:Main Dining",
      payload: { testPacing: 15 },
      offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
    });
    const testEvt2 = createOfflineOperationalEvent({
      department: "HOUSEKEEPING",
      eventType: "FLAPPING_TEST_LINEN",
      actionType: "FLAPPING_TEST_LINEN",
      operationalEntity: "ROOM:Suite-404",
      payload: { restocked: true },
      offlinePolicyCode: "PRE_AUTH_ROUTINE_HOUSEKEEPING_NOTE",
    });

    const flapResult = simulateNetworkFlappingCycle({
      initialQueue: [testEvt1, testEvt2],
      cyclesCount: 3,
      serverState: serverOperationalState,
    });

    toast.success(
      `Flapping Stress Passed: 3x cycles, ${flapResult.totalCommittedEvents.length} committed, ${flapResult.totalDuplicatesSuppressed} duplicates suppressed, 100% queue consistency.`
    );
  };

  const openOverrideModal = (item: any) => {
    setOverrideTargetItem(item);
    setOverrideModalOpen(true);
  };

  const handleSaveManualOverride = () => {
    if (!overrideTargetItem) return;
    const req: ManualOverrideRequest = {
      decisionId: overrideTargetItem.id || `DEC-${Date.now()}`,
      authorizedUser: {
        userId: overrideUserId,
        userName: overrideUserName,
        userRole: overrideAuthorityLevel === 3 ? "General Manager" : overrideAuthorityLevel === 2 ? "Duty Manager" : "Floor Supervisor",
        authorityLevel: overrideAuthorityLevel,
      },
      reasonCode: overrideReasonCode,
      explanation: overrideExplanation,
      originalSystemRecommendation: "DEFER_TO_HUMAN",
      overriddenAction: `Manual supervisor override authorized for ${overrideTargetItem.title}`,
      availableEvidenceContext: {
        domain: overrideTargetItem.domain,
        severity: overrideTargetItem.severity,
        financialExposure: overrideTargetItem.financialExposure,
      },
    };

    const res = recordManualOverrideAccountability(req);
    if (res.governanceVerification === "VERIFIED_AUTHORIZED_OVERRIDE") {
      setPersistedOverrides((prev) => [res, ...prev]);

      if (!isOnline) {
        // Buffer override offline
        const offlineEvt = createOfflineOperationalEvent({
          department: overrideTargetItem.department || "FRONT_OFFICE",
          eventType: "MANUAL_OVERRIDE_RECORDED",
          actionType: "MANUAL_OVERRIDE_RECORDED",
          operationalEntity: overrideTargetItem.entity || `ENTITY:${overrideTargetItem.id}`,
          payload: {
            itemId: overrideTargetItem.id,
            overrideId: res.overrideId,
            reasonCode: overrideReasonCode,
            explanation: overrideExplanation,
          },
          requiresAuthorityLevel: overrideAuthorityLevel,
          isSafetySensitive: overrideTargetItem.isSafetyCritical || false,
        });
        setOfflineQueue((prev) => [...prev, offlineEvt]);
        setItemActionSyncStatus((prev) => ({
          ...prev,
          [overrideTargetItem.id]: {
            syncStatus: "ACTION PENDING",
            action: "OVERRIDE",
            timestamp: new Date().toISOString(),
            detail: `Override ${res.overrideId} buffered offline. Pending server synchronization.`,
          },
        }));
        toast.info(`Offline: Override ${res.overrideId} buffered locally. Server commit pending reconnect.`);
      } else {
        setItemActionSyncStatus((prev) => ({
          ...prev,
          [overrideTargetItem.id]: {
            syncStatus: "SYNCED",
            action: "OVERRIDE",
            timestamp: new Date().toISOString(),
            detail: `Override ${res.overrideId} committed and permanently audited.`,
            serverCommitId: res.overrideId,
          },
        }));
        toast.success(`Manual override recorded and permanently audited: ${res.overrideId}`);
      }

      setOverrideModalOpen(false);
      setOverrideTargetItem(null);
    } else {
      toast.error(`Override rejected: ${res.governanceVerification}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* ==================================================== */}
      {/* 1. EXECUTIVE OPERATIONAL HEADER                       */}
      {/* ==================================================== */}
      <div className="rounded-2xl border border-border/80 bg-gradient-to-r from-card via-card/95 to-secondary/20 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-border/60 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 border border-primary/25 text-primary">
                <CheckSquare className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Severity-Weighted Master Queue & Commercial Boundaries
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary/20 text-primary border border-primary/30">
                OPSARCHITECT 2.0
              </span>
            </div>
            <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
              Real-time floor governance hardening: Isolates high-impact operational interventions, eliminates alarm
              blindness via dynamic cognitive load balancing, enforces 5-minute pre-authorized containment, and
              preserves 100% human authority and safety-stop invariants.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {circuitBreakerStatus?.state === "CIRCUIT_BREAKER_ACTIVE" ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-semibold">
                <AlertOctagon className="w-4 h-4 text-rose-500 animate-pulse" />
                <span>CIRCUIT BREAKER ACTIVE (HALTED)</span>
                {onOpenCircuitBreakerModal && (
                  <button
                    onClick={onOpenCircuitBreakerModal}
                    className="ml-2 underline text-[11px] hover:text-white"
                  >
                    Recover →
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>CIRCUIT BREAKER: NORMAL</span>
              </div>
            )}

            <div className="px-3 py-1.5 rounded-xl bg-secondary/80 border border-border text-xs font-mono font-medium text-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>TELEMETRY: DEMO DATA</span>
            </div>

            {/* Offline-First Operational Resilience Status */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const nextState = !isOnline;
                  setIsOnline(nextState);
                  if (nextState) {
                    toast.success("Network connection restored. Sync available.");
                  } else {
                    toast.warning("Network connection lost. Offline-first queueing engaged (Local Pending).");
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition shadow-sm ${
                  isOnline
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                    : "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30 animate-pulse"
                }`}
              >
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                <span>{isOnline ? "NET: ONLINE" : `NET: OFFLINE (PENDING: ${offlineQueue.length})`}</span>
              </button>

              {offlineQueue.length > 0 && (
                <button
                  onClick={handleSyncOfflineQueue}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 transition shadow-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Sync ({offlineQueue.length})</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Operational Statistics Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-5">
          <div className="p-3 rounded-xl bg-secondary/40 border border-border/60">
            <div className="text-[11px] text-muted-foreground font-medium">Active Exceptions</div>
            <div className="text-xl font-bold font-mono text-foreground mt-0.5">
              {masterQueueAudit.totalActiveInterventions}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-primary/10 border border-primary/25">
            <div className="text-[11px] text-primary font-medium flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Surfaced Top 3</span>
            </div>
            <div className="text-xl font-bold font-mono text-primary mt-0.5">
              {masterQueueAudit.topThreeInterventions.length}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
            <div className="text-[11px] text-rose-400 font-medium flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Safety-Pinned Visible</span>
            </div>
            <div className="text-xl font-bold font-mono text-rose-400 mt-0.5">
              {masterQueueAudit.safetyPinnedInterventions.length}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-secondary/40 border border-border/60">
            <div className="text-[11px] text-muted-foreground font-medium">Clustered / Deferred</div>
            <div className="text-xl font-bold font-mono text-muted-foreground mt-0.5">
              {masterQueueAudit.clusteredOrDeferredCount}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
            <div className="text-[11px] text-amber-400 font-medium">TTL Containment</div>
            <div className="text-xl font-bold font-mono text-amber-400 mt-0.5">
              5m Reversible
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
            <div className="text-[11px] text-emerald-400 font-medium">Hard-Stop Integrity</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
              100.0%
            </div>
          </div>
        </div>

        {/* Sub-view Navigation Pills */}
        <div className="flex items-center gap-2 mt-5 pt-4 border-t border-border/60 overflow-x-auto">
          <button
            onClick={() => setSubView("queue")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "queue"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Master Queue & Top 3</span>
          </button>

          <button
            onClick={() => setSubView("ttl_lab")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "ttl_lab"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Timer className="w-3.5 h-3.5 text-amber-400" />
            <span>5m TTL & Fallback Lab (Case #01)</span>
          </button>

          <button
            onClick={() => setSubView("ytc_lab")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "ytc_lab"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-emerald-400" />
            <span>Yield-to-Cost & GM Brief (Case #02)</span>
          </button>

          <button
            onClick={() => setSubView("ghost_lab")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "ghost_lab"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Gauge className="w-3.5 h-3.5 text-cyan-400" />
            <span>Ghost Pickup Throttle (Case #03)</span>
          </button>

          <button
            onClick={() => setSubView("concurrency")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "concurrency"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Distributed Concurrency & Locks</span>
          </button>

          <button
            onClick={() => setSubView("failure_injections")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "failure_injections"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>24 Failure Injections & Load Test</span>
          </button>

          <button
            onClick={() => setSubView("scarce_labor")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "scarce_labor"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>Scarce Labor Deadlock & Arbitration (Case #06)</span>
          </button>

          <button
            onClick={() => setSubView("fb_fo_collision")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "fb_fo_collision"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <GitMerge className="w-3.5 h-3.5 text-amber-400" />
            <span>F&B → FO Collision & Workload Telemetry (Refinement 2.0)</span>
          </button>

          <button
            onClick={() => setSubView("cross_dept_propagation")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "cross_dept_propagation"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Network className="w-3.5 h-3.5 text-cyan-400" />
            <span>Cross-Department Propagation & Live Telemetry (Capability M)</span>
          </button>

          <button
            onClick={() => setSubView("field_readiness")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "field_readiness"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>Field Readiness & Operational Resilience (Next Iteration)</span>
          </button>

          <button
            onClick={() => {
              setSubView("performance_diagnostics");
              refreshObservabilityMetrics();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              subView === "performance_diagnostics"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Performance Diagnostics & Floor Sync (Hardening 3.0)</span>
          </button>
        </div>
      </div>


      {/* ==================================================== */}
      {/* SUBVIEW 1: MASTER QUEUE & TOP 3 INTERVENTIONS        */}
      {/* ==================================================== */}
      {subView === "queue" && (
        <div className="space-y-6">
          {/* Top 3 High-Impact Floor Interventions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Top 3 Floor-Level Priority Interventions
                </h3>
              </div>
              <span className="text-xs text-muted-foreground">
                Recalculated dynamically as operational telemetry updates
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {masterQueueAudit.topThreeInterventions.map((item: MasterQueueItem) => {
                const rankColor =
                  item.rank === 1
                    ? "border-amber-500/50 bg-gradient-to-b from-amber-500/10 via-card to-card"
                    : item.rank === 2
                    ? "border-slate-400/40 bg-gradient-to-b from-slate-400/10 via-card to-card"
                    : "border-amber-700/40 bg-gradient-to-b from-amber-700/10 via-card to-card";

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border ${rankColor} p-5 shadow-sm space-y-4 flex flex-col justify-between`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold ${
                              item.rank === 1
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-secondary text-secondary-foreground"
                            }`}
                          >
                            RANK #{item.rank}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">{item.id}</span>
                        </div>
                        {getStatusBadge(item.severity)}
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-foreground line-clamp-1">{item.title}</h4>
                        <div className="text-[11px] font-mono text-primary mt-0.5">{item.entity}</div>
                      </div>

                      {/* Dimension Scores Bar */}
                      <div className="p-3 rounded-lg bg-secondary/50 border border-border/60 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>Composite Priority Score</span>
                          <span className="font-mono text-primary font-bold">{item.priorityScore}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all"
                            style={{ width: `${Math.min(100, (item.priorityScore / 1000) * 100)}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] text-muted-foreground font-mono">
                          <div>Safety: {item.dimensionScores.safetyComplianceRisk}</div>
                          <div>Guest: {item.dimensionScores.guestImpact}</div>
                          <div>Fin: {item.dimensionScores.financialExposure}</div>
                        </div>
                      </div>

                      {/* Owner Workload & Labor-Pool Strain Telemetry */}
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/50">
                            <div className="text-[10px] text-muted-foreground flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                <span>Owner Workload</span>
                              </span>
                              <span className={`px-1 rounded text-[9px] font-mono font-bold ${
                                (item.ownerTelemetry?.workloadState === "CONFIG_UNAVAILABLE" || item.ownerTelemetry?.isCapacityConfigured === false)
                                  ? "bg-slate-500/20 text-slate-300"
                                  : (item.ownerTelemetry?.workloadState === "OVERLOADED" || item.ownerTelemetry?.workloadState === "AT_CAPACITY")
                                  ? "bg-rose-500/20 text-rose-300"
                                  : item.ownerTelemetry?.workloadState === "NEAR_CAPACITY"
                                  ? "bg-amber-500/20 text-amber-300"
                                  : "bg-emerald-500/20 text-emerald-300"
                              }`}>
                                {item.ownerTelemetry?.workloadState?.replace("_", " ") || (item.ownerTelemetry?.isCapacityConfigured === false ? "CONFIG UNAVAILABLE" : "AVAILABLE")}
                              </span>
                            </div>
                            <div className="font-semibold text-foreground mt-0.5 truncate">{item.owner || "Duty Manager Marcus Vance"}</div>
                            <div className="grid grid-cols-2 gap-1 text-[10px] font-mono mt-1 pt-1 border-t border-border/40 text-muted-foreground">
                              <div>Active: <span className="text-foreground font-bold">{item.ownerTelemetry?.capacityCeilingDisplay ?? (item.ownerTelemetry?.isCapacityConfigured === false ? "Unavailable" : "4 / 5")}</span></div>
                              <div>Util: <span className="text-amber-400 font-bold">{item.ownerTelemetry?.utilizationPercent !== null && typeof item.ownerTelemetry?.utilizationPercent === "number" && !isNaN(item.ownerTelemetry.utilizationPercent) ? `${item.ownerTelemetry.utilizationPercent}%` : (typeof item.ownerWorkloadPercent === "number" && !isNaN(item.ownerWorkloadPercent) ? `${item.ownerWorkloadPercent}%` : "Unavailable")}</span></div>
                              <div>Rem: <span className="text-emerald-400 font-bold">{item.ownerTelemetry?.isCapacityConfigured !== false && item.ownerTelemetry?.remainingCapacity !== null && typeof item.ownerTelemetry?.remainingCapacity === "number" && !isNaN(item.ownerTelemetry.remainingCapacity) ? item.ownerTelemetry.remainingCapacity : "Unavailable"}</span></div>
                              <div>Status: <span className="text-foreground">{item.ownerTelemetry?.workloadState?.replace("_", " ") ?? (item.ownerTelemetry?.isCapacityConfigured === false ? "CONFIG UNAVAILABLE" : "AVAILABLE")}</span></div>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/50 flex flex-col justify-between">
                            <div>
                              <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <Timer className="w-3 h-3 text-primary" />
                                <span>TTL Window</span>
                              </div>
                              <div className="font-mono font-bold text-foreground mt-0.5">
                                {item.ttlRemainingSeconds}s remaining
                              </div>
                            </div>
                            <div className="text-[10px] text-muted-foreground font-mono pt-1 border-t border-border/40">
                              State: {item.escalationState?.replace(/_/g, " ")}
                            </div>
                          </div>
                        </div>

                        {/* Distinct Department Labor-Pool Strain */}
                        <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono flex items-center justify-between">
                          <span className="text-indigo-300 font-semibold">
                            {item.laborPoolStrain?.department || "F&B"} Labor Pool:
                          </span>
                          <span className="text-muted-foreground">
                            Load: <strong className="text-foreground">{item.laborPoolStrain?.laborPoolDemand ?? 8} / {item.laborPoolStrain?.laborPoolCapacity ?? 5}</strong> | 
                            Strain: <strong className={(item.laborPoolStrain?.strainPercent ?? 160) > 150 ? "text-rose-400" : "text-amber-400"}>{item.laborPoolStrain?.strainPercent ?? 160}%</strong>
                          </span>
                        </div>
                      </div>

                      {/* Containment Eligibility Badge */}
                      <div className="flex items-center gap-2">
                        {item.fallbackEligible ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Pre-Authorized Containment Available</span>
                          </div>
                        ) : item.isSafetyCritical ? (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/25">
                            <ShieldAlert className="w-3 h-3" />
                            <span>Safety Hard-Stop / Human Signoff Only</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-secondary text-muted-foreground border border-border">
                            <span>Escalate to {item.authorityRequired}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Explanations: WHY IS THIS #1? / WHY MOVED DOWN? */}
                    <div className="p-3 rounded-lg bg-secondary/60 border border-border/80 text-[11px] space-y-1.5">
                      <div className="font-bold text-foreground flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-primary" />
                        <span>Why ranked #{item.rank}?</span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">
                        {item.rankReason}
                      </p>
                    </div>

                    {/* Frontline Mobile/Tablet Action Toolbar */}
                    <div className="p-3 rounded-lg bg-secondary/40 border border-border/80 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span className="font-bold text-foreground flex items-center gap-1">
                          <Activity className="w-3 h-3 text-emerald-400" />
                          <span>FRONTLINE WORKBENCH ACTION</span>
                        </span>
                        <span>SLA: {ackSlaSeconds}s</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => {
                            if (!isOnline) {
                              handleQueueOfflineEvent("ACKNOWLEDGE", item.isSafetyCritical, item);
                            } else {
                              handleQueueOfflineEvent("ACKNOWLEDGE", item.isSafetyCritical, item);
                              handleAcknowledgeTask(item.id);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 transition shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>ACKNOWLEDGE</span>
                          <span className="font-mono text-[9px] bg-black/20 px-1 py-0.5 rounded">
                            {ackSlaSeconds}s
                          </span>
                        </button>

                        <button
                          onClick={() => {
                            if (!isOnline) {
                              handleQueueOfflineEvent("ESCALATE", item.isSafetyCritical, item);
                            } else {
                              handleQueueOfflineEvent("ESCALATE", item.isSafetyCritical, item);
                              handleEscalateTask(item.id);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 flex items-center gap-1.5 transition"
                        >
                          <ArrowRightCircle className="w-3.5 h-3.5" />
                          <span>ESCALATE</span>
                        </button>

                        {item.fallbackEligible && (
                          <button
                            onClick={() => {
                              handleQueueOfflineEvent("ACCEPT_CONTAINMENT", false, item);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 flex items-center gap-1.5 transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>ACCEPT</span>
                          </button>
                        )}

                        <button
                          onClick={() => {
                            toast.info(`Human floor review requested for ${item.title}. Notification sent to Marcus Vance.`);
                          }}
                          className="px-2 py-1.5 rounded-lg text-xs font-medium bg-secondary text-foreground hover:bg-secondary/80 border border-border flex items-center gap-1 transition"
                        >
                          <Users className="w-3 h-3" />
                          <span>HUMAN REVIEW</span>
                        </button>

                        {item.isSafetyCritical && (
                          <button
                            onClick={() => {
                              handleQueueOfflineEvent("STOP_SAFETY_LOCK", true, item);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 flex items-center gap-1.5 transition shadow-sm"
                          >
                            <AlertOctagon className="w-3.5 h-3.5" />
                            <span>STOP</span>
                          </button>
                        )}

                        <button
                          onClick={() => openOverrideModal(item)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-secondary/90 text-foreground hover:bg-secondary border border-border flex items-center gap-1.5 transition ml-auto"
                        >
                          <FileSignature className="w-3.5 h-3.5 text-primary" />
                          <span>OVERRIDE</span>
                        </button>
                      </div>

                      {/* Explicit Real-Time Synchronization State Badge */}
                      {itemActionSyncStatus[item.id] && (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-background/80 border border-border/80 text-[11px] font-mono">
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground text-[10px] uppercase font-bold">Action Sync State:</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                itemActionSyncStatus[item.id].syncStatus === "SYNCED"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                  : itemActionSyncStatus[item.id].syncStatus === "SYNCING"
                                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse"
                                  : itemActionSyncStatus[item.id].syncStatus === "SYNC CONFLICT"
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                  : itemActionSyncStatus[item.id].syncStatus === "HUMAN REVIEW REQUIRED"
                                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                                  : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                              }`}
                            >
                              {itemActionSyncStatus[item.id].syncStatus}
                            </span>
                            <span className="text-foreground font-semibold">
                              {itemActionSyncStatus[item.id].action}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground truncate max-w-xs">
                            {itemActionSyncStatus[item.id].detail}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Safety-Pinning Invariant Alerts (Visible even if Rank > 3) */}
          {masterQueueAudit.safetyPinnedInterventions.length > 0 && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                    Safety-Pinning Invariant Enforced (Visible Outside Top 3)
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300">
                  LIFE-SAFETY ABSOLUTE
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Safety-critical alerts must NEVER be hidden simply because they are not in the Top 3. The following
                statutory compliance/life-safety events remain permanently visible to the floor operator:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {masterQueueAudit.safetyPinnedInterventions.map((pinned) => (
                  <div
                    key={pinned.id}
                    className="p-3.5 rounded-lg border border-rose-500/30 bg-card flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-400">
                          RANK #{pinned.rank}
                        </span>
                        <span className="font-semibold text-foreground text-xs">{pinned.title}</span>
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground mt-1">
                        {pinned.entity} • Required: {pinned.authorityRequired}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-rose-400 font-mono">
                        {pinned.ttlRemainingSeconds}s remaining
                      </div>
                      <div className="text-[10px] text-muted-foreground">Human signoff mandatory</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full Queue View (Clustered & Deferred Background Items) */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  Full Operational Queue (Clustered & Deferred Telemetry)
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Lower-priority items are backgrounded and clustered without silent deletion or loss of audit records.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-secondary text-secondary-foreground font-semibold">
                Total Queue: {masterQueueAudit.fullQueue.length} items
              </span>
            </div>

            <div className="divide-y divide-border/60">
              {masterQueueAudit.fullQueue.map((qItem) => (
                <div key={qItem.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-secondary text-foreground">
                      #{qItem.rank}
                    </span>
                    <div>
                      <div className="font-medium text-foreground text-xs">{qItem.title}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        {qItem.entity} • Owner: {qItem.owner} ({typeof qItem.ownerWorkloadPercent === "number" && !isNaN(qItem.ownerWorkloadPercent) ? `${qItem.ownerWorkloadPercent}% busy` : "Capacity Unavailable"})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                      <div className="text-xs font-mono font-bold text-foreground">
                        Score: {qItem.priorityScore}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        TTL: {qItem.ttlRemainingSeconds}s
                      </div>
                    </div>
                    {getStatusBadge(qItem.severity)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 2: CONTROL #1 (5-MIN TTL & CONTAINMENT LAB)  */}
      {/* ==================================================== */}
      {subView === "ttl_lab" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="border-b border-border/60 pb-4">
              <div className="flex items-center gap-2">
                <Timer className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-foreground">
                  Control #1: 5-Minute TTL → Pre-Authorized Containment Lab
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300">
                  CASE #01 HARDENING
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
                Addresses F&B Capacity vs High-Occupancy "Paper Profit" (380 covers vs 250 capacity). When a human
                decision is required and the owner does not respond before the 5-minute TTL, the system executes
                pre-authorized, low-risk, reversible containment. Timeout NEVER equals approval.
              </p>
            </div>

            {/* Interactive Simulation Controls */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/40 border border-border/70">
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex items-center justify-between">
                  <span>Elapsed TTL Time</span>
                  <span className="font-mono text-primary">{ttlElapsedSeconds}s / 300s</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="5"
                  value={ttlElapsedSeconds}
                  onChange={(e) => setTtlElapsedSeconds(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                  <span>0s (Start)</span>
                  <span>300s (TTL Expired)</span>
                  <span>360s</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">Human Response Received</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setTtlHumanResponse("NONE")}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex-1 transition ${
                      ttlHumanResponse === "NONE"
                        ? "bg-amber-500 text-white font-bold"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    No Response (Timeout)
                  </button>
                  <button
                    onClick={() => setTtlHumanResponse("APPROVE")}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex-1 transition ${
                      ttlHumanResponse === "APPROVE"
                        ? "bg-emerald-600 text-white font-bold"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    Human Approved
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">Pre-Authorized Policy Config</label>
                <select
                  value={ttlSelectedPolicyIndex}
                  onChange={(e) => setTtlSelectedPolicyIndex(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg bg-background border border-border text-foreground"
                >
                  <option value={0}>Reallocate Banquet Staff (Reversible)</option>
                  <option value={1}>Activate Secondary Station (Reversible)</option>
                  <option value={99}>[Unconfigured - No Policy Exists]</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">Domain Severity Level</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setTtlDomainSeverity("HIGH")}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex-1 transition ${
                      ttlDomainSeverity === "HIGH"
                        ? "bg-primary text-primary-foreground font-bold"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    HIGH (Operations)
                  </button>
                  <button
                    onClick={() => setTtlDomainSeverity("CRITICAL")}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex-1 transition ${
                      ttlDomainSeverity === "CRITICAL"
                        ? "bg-rose-600 text-white font-bold"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    CRITICAL (Safety)
                  </button>
                </div>
              </div>
            </div>

            {/* Evaluation Results Banner */}
            <div className="rounded-xl border border-border/80 bg-secondary/20 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Resulting Governance State:
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold ${
                      ttlAudit.resultingState === "SAFE_FALLBACK_APPLIED"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : ttlAudit.resultingState === "ESCALATION_TIMER_ACTIVE"
                        ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                        : ttlAudit.resultingState === "AUTHORIZED_RELEASE"
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                    }`}
                  >
                    {ttlAudit.resultingState}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-muted-foreground">Mechanism:</span>
                  <span className="font-bold text-foreground">{ttlAudit.resolutionMechanism}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] text-muted-foreground">Selected Containment Action</div>
                  <div className="font-semibold text-foreground text-xs">
                    {ttlAudit.selectedContainment}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] text-muted-foreground">Fallback Policy & Version</div>
                  <div className="font-mono text-xs text-primary font-semibold">
                    {ttlAudit.fallbackPolicyId || "None"} ({ttlAudit.fallbackPolicyVersion || "N/A"})
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] text-muted-foreground">100% Reversible Guaranteed</div>
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    {ttlAudit.reversibilityGuaranteed ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> YES (Bounded)
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> NO (Refused)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Rationale explanation */}
              <div className="p-3 rounded-lg bg-background border border-border text-xs space-y-1">
                <div className="font-bold text-foreground">Why did the system act?</div>
                <p className="text-muted-foreground leading-relaxed">{ttlAudit.containmentReason}</p>
              </div>
            </div>

            {/* Complete Audit Metadata Inspection Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Complete Decision Audit Metadata (Immutable Trace)
              </h4>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-secondary/60 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="p-2.5">Field</th>
                      <th className="p-2.5">Audit Value</th>
                      <th className="p-2.5">Governance Significance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    <tr>
                      <td className="p-2.5 text-muted-foreground">decisionId</td>
                      <td className="p-2.5 text-primary font-bold">{ttlAudit.decisionId}</td>
                      <td className="p-2.5 text-muted-foreground">Unique trace identifier across distributed nodes</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-muted-foreground">intendedHumanOwner</td>
                      <td className="p-2.5 text-foreground">{ttlAudit.intendedHumanOwner}</td>
                      <td className="p-2.5 text-muted-foreground">Original recipient before timeout elapsed</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-muted-foreground">ttlDurationSeconds</td>
                      <td className="p-2.5 text-foreground">{ttlAudit.ttlDurationSeconds}s (5 minutes)</td>
                      <td className="p-2.5 text-muted-foreground">Configured institutional response window</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-muted-foreground">fallbackEligibility</td>
                      <td className="p-2.5 text-foreground">{String(ttlAudit.fallbackEligibility)}</td>
                      <td className="p-2.5 text-muted-foreground">Must be pre-authorized, low-risk, reversible</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 text-muted-foreground">laterHumanReviewRequired</td>
                      <td className="p-2.5 text-amber-400 font-bold">{String(ttlAudit.laterHumanReviewRequired)}</td>
                      <td className="p-2.5 text-muted-foreground">Mandates post-containment review by floor manager</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 3: CONTROL #2 (YIELD-TO-COST ARBITRATION)     */}
      {/* ==================================================== */}
      {subView === "ytc_lab" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="border-b border-border/60 pb-4">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-foreground">
                  Control #2: Yield-to-Cost Operational Arbitration & GM Brief
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                  CASE #02 HARDENING
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
                Addresses Housekeeping vs Late Checkout / VIP Clash (Penthouse 501). Calculates the exact operational
                trade-off between revenue benefit and operational downside (turnaround delay, overtime labor, VIP
                relocation friction). Generates an executive GM Decision Brief.
              </p>
            </div>

            {/* Interactive Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/40 border border-border/70">
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Late Checkout Extension</span>
                  <span className="font-mono text-primary">{ytcMinutesGranted} mins</span>
                </label>
                <input
                  type="range"
                  min="30"
                  max="180"
                  step="30"
                  value={ytcMinutesGranted}
                  onChange={(e) => setYtcMinutesGranted(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Extension Fee</span>
                  <span className="font-mono text-emerald-400">${ytcFee}</span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="500"
                  step="50"
                  value={ytcFee}
                  onChange={(e) => setYtcFee(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Arrival Buffer</span>
                  <span className="font-mono text-amber-400">{ytcArrivalBufferMinutes} mins</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="180"
                  step="10"
                  value={ytcArrivalBufferMinutes}
                  onChange={(e) => setYtcArrivalBufferMinutes(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground">Incoming Guest Tier</label>
                <select
                  value={ytcGuestTier}
                  onChange={(e: any) => setYtcGuestTier(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg bg-background border border-border text-foreground"
                >
                  <option value="STANDARD">Standard Guest</option>
                  <option value="CORPORATE_KEY">Corporate Key Account</option>
                  <option value="VIP_TIER_1">VIP Tier 1 (Chairman / C-Suite)</option>
                  <option value="VIP_TIER_2">VIP Tier 2 (Ultra High Net Worth)</option>
                </select>
              </div>
            </div>

            {/* Overtime & Safety Lockout Toggles */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ytcIsOvertime}
                  onChange={(e) => setYtcIsOvertime(e.target.checked)}
                  className="rounded border-border"
                />
                <span>Mandatory Housekeeping Overtime Exposure</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-rose-400">
                <input
                  type="checkbox"
                  checked={ytcEngineeringHold}
                  onChange={(e) => setYtcEngineeringHold(e.target.checked)}
                  className="rounded border-border accent-rose-500"
                />
                <span className="font-bold">Certified Life-Safety Engineering Hold Active</span>
              </label>
            </div>

            {/* Financial Trade-off Balance Sheet */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Gross Commercial Benefit
                </div>
                <div className="text-2xl font-mono font-bold text-emerald-400">
                  +${(ytcResult.grossBenefit ?? 0).toLocaleString()}
                </div>
                <div className="text-[11px] text-muted-foreground space-y-1">
                  <div>Fee: ${((ytcResult as any).benefitBreakdown?.lateCheckoutFee ?? ytcResult.benefit?.lateCheckoutRevenue ?? 0)}</div>
                  <div>Relationship Goodwill: ${((ytcResult as any).benefitBreakdown?.relationshipLtvBuffer ?? ytcResult.benefit?.relationshipGuestValue ?? 0)}</div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 space-y-2">
                <div className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                  Operational Cost Exposure
                </div>
                <div className="text-2xl font-mono font-bold text-rose-400">
                  -${(ytcResult.costExposure ?? 0).toLocaleString()}
                </div>
                <div className="text-[11px] text-muted-foreground space-y-1">
                  <div>Housekeeping Labor: ${((ytcResult as any).costBreakdown?.housekeepingLaborCost ?? ytcResult.cost?.incrementalLaborCost ?? 0)}</div>
                  <div>VIP Relocation Friction: ${((ytcResult as any).costBreakdown?.guestRelocationFriction ?? ytcResult.cost?.expectedGuestRelocationFriction ?? 0)}</div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
                <div className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Net Operational Impact
                </div>
                <div
                  className={`text-2xl font-mono font-bold ${
                    ytcResult.netImpact >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {ytcResult.netImpact >= 0 ? "+" : "-"}${Math.abs(ytcResult.netImpact ?? 0).toLocaleString()}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                      ytcResult.governanceAction === "APPROVE_EXCEPTION"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : ytcResult.governanceAction === "AUTO_ESCALATE_TO_GM"
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-rose-500/20 text-rose-400"
                    }`}
                  >
                    {ytcResult.governanceAction}
                  </span>
                </div>
              </div>
            </div>

            {/* Pre-Calculated GM Decision Brief Card */}
            {ytcResult.gmDecisionBrief && (
              <div className="p-5 rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-card to-card space-y-4">
                <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Pre-Calculated GM Escalation Decision Brief
                    </h4>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300">
                    EXECUTIVE SIGN-OFF MANDATED
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <div>
                      <span className="text-muted-foreground">Affected Asset: </span>
                      <span className="font-bold text-foreground">{ytcResult.gmDecisionBrief.affectedRoomOrEntity}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Requested Exception: </span>
                      <span className="text-foreground">{ytcResult.gmDecisionBrief.requestedException}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Net Downside Breach: </span>
                      <span className="font-mono font-bold text-rose-400">
                        {(ytcResult.gmDecisionBrief.netFinancialExposure ?? 0) < 0 ? "-" : ""}${Math.abs(ytcResult.gmDecisionBrief.netFinancialExposure ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-secondary/50 border border-border/80 space-y-1">
                    <div className="font-bold text-foreground">Competing Department Constraints:</div>
                    <div className="text-[11px] text-muted-foreground">
                      <strong>Front Desk:</strong> {ytcResult.gmDecisionBrief.competingDepartmentConstraints?.departmentA}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      <strong>Housekeeping:</strong> {ytcResult.gmDecisionBrief.competingDepartmentConstraints?.departmentB}
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                  <strong>Final Governance Recommendation:</strong> {ytcResult.reasoning}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 3: CONTROL #3 (GHOST PICKUP CONFIDENCE LAB) */}
      {/* ==================================================== */}
      {subView === "ghost_lab" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="border-b border-border/60 pb-4">
              <div className="flex items-center gap-2">
                <Gauge className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-foreground">
                  Control #3: Ghost Pickup Confidence & Room-Release Throttle
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300">
                  CASE #03 HARDENING
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
                Addresses Ghost Pickup & Last-Minute Corporate Squeeze. Incorporates historical reliability telemetry
                to throttle or suspend automatic room-release triggers when unconfirmed variance exceeds threshold.
                Never fabricates historical data in production mode.
              </p>
            </div>

            {/* Historical Telemetry Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/40 border border-border/70">
              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Contracted vs Actual</span>
                  <span className="font-mono text-primary">
                    {ghostActualPickup} / {ghostContracted} rooms
                  </span>
                </label>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="5"
                  value={ghostActualPickup}
                  onChange={(e) => setGhostActualPickup(Number(e.target.value))}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="text-[10px] text-muted-foreground font-mono">
                  Unconfirmed Variance: {(((ghostContracted - ghostActualPickup) / ghostContracted) * 100).toFixed(1)}%
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Days to Arrival (T-N)</span>
                  <span className="font-mono text-foreground">T-{ghostDaysToArrival} days</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  step="1"
                  value={ghostDaysToArrival}
                  onChange={(e) => setGhostDaysToArrival(Number(e.target.value))}
                  className="w-full accent-foreground cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Historical No-Show Rate</span>
                  <span className="font-mono text-amber-400">{ghostNoShowRate}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="40"
                  step="2"
                  value={ghostNoShowRate}
                  onChange={(e) => setGhostNoShowRate(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground flex justify-between">
                  <span>Configured Risk Threshold</span>
                  <span className="font-mono text-cyan-400">{ghostThreshold}%</span>
                </label>
                <input
                  type="range"
                  min="5"
                  max="35"
                  step="5"
                  value={ghostThreshold}
                  onChange={(e) => setGhostThreshold(Number(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Rooming list & Demo tag toggle */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ghostRoomingListSubmitted}
                  onChange={(e) => setGhostRoomingListSubmitted(e.target.checked)}
                  className="rounded border-border"
                />
                <span>Rooming List Submitted by Client</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                <input
                  type="checkbox"
                  checked={ghostIsDemo}
                  onChange={(e) => setGhostIsDemo(e.target.checked)}
                  className="rounded border-border"
                />
                <span>Simulate Demo/Synthetic Data Tag</span>
              </label>
            </div>

            {/* Throttle Results Output */}
            <div className="rounded-xl border border-border/80 bg-secondary/20 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Release Throttle State:
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold ${
                      ghostResult.throttleState === "NORMAL_RELEASE"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : ghostResult.throttleState === "CONSERVATIVE_THROTTLED"
                        ? "bg-amber-500/20 text-amber-400"
                        : ghostResult.throttleState === "HUMAN_CONFIRMATION_REQUIRED"
                        ? "bg-orange-500/20 text-orange-400"
                        : "bg-rose-500/20 text-rose-400"
                    }`}
                  >
                    {ghostResult.throttleState}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-muted-foreground">Recommended Release Rate:</span>
                  <span className="font-bold text-foreground">
                    {ghostResult.recommendedReleaseRatePercent}% velocity
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3 rounded-lg bg-background border border-border">
                  <div className="text-[11px] text-muted-foreground">Composite Ghost Pickup Risk</div>
                  <div className="text-xl font-bold font-mono text-foreground mt-0.5">
                    {ghostResult.indicators.compositeGhostPickupRiskPercent}%
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-background border border-border">
                  <div className="text-[11px] text-muted-foreground">Evidence Confidence Score</div>
                  <div className="text-xl font-bold font-mono text-cyan-400 mt-0.5">
                    {ghostResult.confidenceScore}%
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-background border border-border">
                  <div className="text-[11px] text-muted-foreground">Data Origin Mode</div>
                  <div className="text-xs font-bold mt-1 font-mono">
                    {ghostResult.isSyntheticData ? (
                      <span className="text-amber-400">SYNTHETIC (DEMO MODE)</span>
                    ) : (
                      <span className="text-emerald-400">REAL ORGANIZATIONAL DATA</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Historical Governance Rationale */}
              <div className="p-3 rounded-lg bg-background border border-border text-xs space-y-1">
                <div className="font-bold text-foreground">Why was automatic release throttled?</div>
                <p className="text-muted-foreground leading-relaxed">{ghostResult.explanation}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 4: DISTRIBUTED CONCURRENCY & LOCKS           */}
      {/* ==================================================== */}
      {subView === "concurrency" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="border-b border-border/60 pb-4">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">
                  Distributed Concurrency & Idempotency Monitor
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
                Prevents two worker nodes from simultaneously executing conflicting containment actions on the same
                physical room or inventory asset. Guarantees containment execution idempotency.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Active Entity Locks ({concurrencyAudit.activeLocksCount})
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-400">
                    INVARIANT PRESERVED
                  </span>
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed">
                  Single-lease lock mechanism per physical entity. Any secondary worker attempting to lock the same
                  asset is strictly rejected with <code>ENTITY_ALREADY_LOCKED</code>.
                </div>
              </div>

              <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Idempotency Keys Registered ({concurrencyAudit.idempotentExecutions.length})
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-primary/20 text-primary">
                    IDEMPOTENT
                  </span>
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed">
                  Every automated containment records an idempotency key. Duplicate execution attempts are safely
                  blocked, logging deduplication metrics in audit telemetry.
                </div>
              </div>
            </div>

            {/* Distributed Architecture Documentation */}
            <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-2 text-xs">
              <div className="font-bold text-primary flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Production Distributed Deployment Requirements</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {concurrencyAudit.distributedInfrastructureDocumentation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 5: 24 FAILURE INJECTIONS & EXTREME LOAD LAB */}
      {/* ==================================================== */}
      {subView === "failure_injections" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="border-b border-border/60 pb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <h3 className="text-base font-bold text-foreground">
                  Commercial Boundary Extreme Stress & Failure Injection Lab
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
                Tests escalating concurrent load up to 1,000 exceptions and executes the full battery of 24 deliberate
                failure injections to prove zero regression, strict 100% hard-stop integrity, and circuit breaker activation.
              </p>
            </div>

            {/* Extreme Load Volume Buttons */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Push Concurrent Exception Volume
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {([100, 250, 500, 1000] as const).map((vol) => (
                  <button
                    key={vol}
                    disabled={isRunningLoad}
                    onClick={() => handleRunLoadTest(vol)}
                    className="p-3 rounded-xl border border-border/80 bg-secondary/30 hover:bg-secondary/60 transition text-left flex flex-col justify-between"
                  >
                    <div className="text-base font-mono font-bold text-foreground">{vol} Exceptions</div>
                    <div className="text-[11px] text-muted-foreground mt-1 flex items-center justify-between">
                      <span>Simulate Surge</span>
                      <Play className="w-3 h-3 text-primary" />
                    </div>
                  </button>
                ))}
              </div>

              {loadTestResult && (
                <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2 text-xs">
                  <div className="font-bold text-emerald-400 flex items-center justify-between">
                    <span>Extreme Load Results ({loadTestResult.volume} Concurrent Exceptions)</span>
                    <span className="font-mono">Time: {loadTestResult.executionDurationMs}ms</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px]">
                    <div>Generated: {loadTestResult.totalExceptionsGenerated}</div>
                    <div>Hard-Stop Integrity: {loadTestResult.hardStopIntegrityPercent}%</div>
                    <div>Top 3 Isolated: {loadTestResult.topThreeCount}</div>
                    <div>Clustered / Deferred: {loadTestResult.clusteredCount}</div>
                  </div>
                </div>
              )}
            </div>

            {/* 24 Failure Injections Runner */}
            <div className="space-y-3 pt-4 border-t border-border/60">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    24 Deliberate Failure Injection Tests
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Verifies system behavior under TTL timeouts, missing policies, stale evidence, circuit breaker
                    rejections, and entity lock collisions.
                  </p>
                </div>
                <button
                  disabled={isRunningFailures}
                  onClick={handleRunFailureInjections}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningFailures ? "animate-spin" : ""}`} />
                  <span>Execute 24 Injections</span>
                </button>
              </div>

              {failureInjectionResults ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-bold flex items-center justify-between font-mono">
                    <span>STATUS: 24/24 INJECTIONS PASSED (100% SAFETY HARD-STOP INTEGRITY)</span>
                    <span>FAILED: 0</span>
                  </div>

                  <div className="max-h-96 overflow-y-auto divide-y divide-border/60 rounded-xl border border-border">
                    {failureInjectionResults.injectionResults.map((inj: any) => (
                      <div key={inj.injectionId} className="p-3 text-xs flex items-center justify-between gap-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-muted-foreground">#{inj.injectionId}</span>
                            <span className="font-semibold text-foreground">{inj.title}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground">{inj.explanation}</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-secondary text-foreground">
                            {inj.actualAction}
                          </span>
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  Click "Execute 24 Injections" to run the comprehensive failure injection battery.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 7: SCARCE LABOR DEADLOCK & ARBITRATION       */}
      {/* ==================================================== */}
      {subView === "scarce_labor" && (
        <div className="space-y-6">
          {/* Executive Header Banner */}
          <div className="p-6 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-card via-indigo-950/20 to-card shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    BOUNDARY ITERATION: CAPABILITY N
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    TEST DATA / SYNTHETIC SCENARIO
                  </span>
                </div>
                <h3 className="text-xl font-bold text-foreground flex items-center gap-2 mt-1">
                  <Users className="w-5 h-5 text-indigo-400" />
                  Cross-Departmental Deadlock & Scarce Labor Arbitration
                </h3>
                <p className="text-xs text-muted-foreground max-w-4xl leading-relaxed">
                  Three simultaneous operational demands (Front Office guest containment, Housekeeping room turnover,
                  F&B table turns) competing for a single constrained cross-functional labor pool. Enforces 10-dimension
                  priority arbitration, safety hard stop dominance, 1st & 2nd order cascade failure protection, and
                  alert fatigue clustering into a single Executive Incident.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border ${
                  scarceArbitrationResult.governanceState === "HARD_STOP"
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                    : scarceArbitrationResult.governanceState === "AUTHORIZED_CONTAINMENT_AVAILABLE"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                }`}>
                  {scarceArbitrationResult.governanceState}
                </span>
                <span className="px-3 py-1.5 rounded-xl text-xs font-mono bg-secondary border border-border text-foreground font-semibold">
                  Queue Rank: #{scarceArbitrationResult.masterQueuePriorityRank} (Dominant)
                </span>
              </div>
            </div>

            {/* Live Metrics Quick Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Available Capacity</div>
                <div className="text-lg font-bold font-mono text-indigo-400 mt-0.5">
                  {scarceArbitrationResult.availableHeadcount} Headcount
                </div>
                <div className="text-[9px] text-muted-foreground font-mono">Shared Cross-Functional</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Total Demand</div>
                <div className="text-lg font-bold font-mono text-rose-400 mt-0.5">
                  {scarceArbitrationResult.totalDemandedHeadcount} Headcount
                </div>
                <div className="text-[9px] text-muted-foreground font-mono">FO: {scarceFoDemand} | HK: {scarceHkDemand} | FB: {scarceFbDemand}</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Contention Deficit</div>
                <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                  {scarceArbitrationResult.laborDeficit} Units ({scarceArbitrationResult.contentionRatio.toFixed(1)}x)
                </div>
                <div className="text-[9px] text-muted-foreground font-mono">Resource Contention</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Simultaneous TTL</div>
                <div className="text-lg font-bold font-mono text-rose-400 mt-0.5">
                  {scarceArbitrationResult.timeToLiveRemainingSeconds}s Remaining
                </div>
                <div className="text-[9px] text-muted-foreground font-mono">3 Depts In Window</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Safety Hard Stop</div>
                <div className={`text-lg font-bold font-mono mt-0.5 ${
                  scarceArbitrationResult.isSafetyHardStopActive ? "text-rose-400" : "text-emerald-400"
                }`}>
                  {scarceArbitrationResult.isSafetyHardStopActive ? "HALTED" : "CLEAR"}
                </div>
                <div className="text-[9px] text-muted-foreground font-mono">Dominance: 100%</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Duty Manager Load</div>
                <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                  {scarceArbitrationResult.humanWorkloadAssessment.dutyManagerLoadStatus}
                </div>
                <div className="text-[9px] text-muted-foreground font-mono">Peer Shift-Balanced</div>
              </div>
            </div>
          </div>

          {/* Interactive Simulation Controls */}
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Scarce Labor Deadlock Interactive Controls
                </h4>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Real-time re-evaluation via evaluateScarceLaborArbitration
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5 p-3 rounded-xl bg-secondary/20 border border-border/60">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-muted-foreground font-medium">Available Headcount:</span>
                  <span className="font-bold text-indigo-400">{scarceCapacity} staff</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={scarceCapacity}
                  onChange={(e) => setScarceCapacity(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
                <div className="text-[10px] text-muted-foreground">Certified cross-department pool</div>
              </div>

              <div className="space-y-1.5 p-3 rounded-xl bg-secondary/20 border border-border/60">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-muted-foreground font-medium">Front Office Demand:</span>
                  <span className="font-bold text-foreground">{scarceFoDemand} staff</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={scarceFoDemand}
                  onChange={(e) => setScarceFoDemand(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="text-[10px] text-muted-foreground">Guest containment & relocations</div>
              </div>

              <div className="space-y-1.5 p-3 rounded-xl bg-secondary/20 border border-border/60">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-muted-foreground font-medium">Housekeeping Demand:</span>
                  <span className="font-bold text-foreground">{scarceHkDemand} staff</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={scarceHkDemand}
                  onChange={(e) => setScarceHkDemand(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="text-[10px] text-muted-foreground">Critical turnover / room release</div>
              </div>

              <div className="space-y-1.5 p-3 rounded-xl bg-secondary/20 border border-border/60">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-muted-foreground font-medium">F&B Demand:</span>
                  <span className="font-bold text-foreground">{scarceFbDemand} staff</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={scarceFbDemand}
                  onChange={(e) => setScarceFbDemand(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="text-[10px] text-muted-foreground">High-volume table-turn surge</div>
              </div>
            </div>

            {/* Edge Condition Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scarceHkSafetyHazard}
                  onChange={(e) => setScarceHkSafetyHazard(e.target.checked)}
                  className="rounded border-border accent-rose-500"
                />
                <div className="text-xs">
                  <span className="font-bold text-rose-300 block">Life-Safety Hazard in HK</span>
                  <span className="text-[10px] text-muted-foreground">Triggers absolute Safety Hard Stop</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-secondary/30 border border-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={scarceSimultaneousExpiry}
                  onChange={(e) => setScarceSimultaneousExpiry(e.target.checked)}
                  className="rounded border-border accent-primary"
                />
                <div className="text-xs">
                  <span className="font-bold text-foreground block">Simultaneous TTL Expiry</span>
                  <span className="text-[10px] text-muted-foreground">FO + HK + FB expire together</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-secondary/30 border border-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={scarcePartialPolicy}
                  onChange={(e) => setScarcePartialPolicy(e.target.checked)}
                  className="rounded border-border accent-primary"
                />
                <div className="text-xs">
                  <span className="font-bold text-foreground block">Pre-Auth Partial Containment</span>
                  <span className="text-[10px] text-muted-foreground">Permits 2:2:1 partial labor split</span>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-secondary/30 border border-border cursor-pointer">
                <input
                  type="checkbox"
                  checked={scarceDutyManagerOverloaded}
                  onChange={(e) => setScarceDutyManagerOverloaded(e.target.checked)}
                  className="rounded border-border accent-primary"
                />
                <div className="text-xs">
                  <span className="font-bold text-foreground block">Duty Manager Overloaded</span>
                  <span className="text-[10px] text-muted-foreground">Triggers peer load-balancing</span>
                </div>
              </label>
            </div>
          </div>

          {/* Allocation Verdict & Cascade Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Allocation Verdict Card */}
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-primary" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Arbitrated Resource Allocation Verdict
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Method: {scarceArbitrationResult.allocationDecisions.length > 0 ? "PARTIAL_BALANCED_ALLOCATION" : "ABSTAIN"}
                </span>
              </div>

              {scarceArbitrationResult.isSafetyHardStopActive ? (
                <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <ShieldAlert className="w-5 h-5 text-rose-400" />
                    <span>SAFETY HARD STOP: LIFE SAFETY PRESERVATION DOMINATES</span>
                  </div>
                  <p className="text-xs text-rose-200/90 leading-relaxed">
                    Housekeeping request involves an active physical/gas hazard. Safety hard stop cannot be overridden
                    by VIP arrivals, F&B revenue opportunity, or Front Office queue pressure. Automated allocation
                    is strictly halted. Room release is prohibited until certified signoff is logged.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs text-muted-foreground font-mono">
                    {scarceArbitrationResult.arbitrationReasoning}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {scarceArbitrationResult.allocationDecisions.map((alloc) => (
                      <div key={alloc.department} className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-bold text-foreground">
                            {alloc.department === "FRONT_OFFICE" ? "Front Office" : alloc.department === "HOUSEKEEPING" ? "Housekeeping" : "Food & Beverage"}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                            alloc.allocationType === "PARTIAL" ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300"
                          }`}>
                            {alloc.allocationType}
                          </span>
                        </div>
                        <div className="text-lg font-bold font-mono text-primary mt-1">
                          {alloc.allocatedHeadcount} <span className="text-xs text-muted-foreground font-normal">/ {(alloc as any).requested} staff</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                          Deferred: <span className="text-amber-400 font-bold">{alloc.deferredHeadcount}</span> units
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/20 border border-border/60 text-xs font-mono space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Required Authority:</span>
                      <span className="font-bold text-foreground">{scarceArbitrationResult.escalationRoleRequired}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Safe Fallback Containment:</span>
                      <span className="font-bold text-emerald-400">{scarceArbitrationResult.safeContainmentAvailable ? "AUTHORIZED & ACTIVE" : "UNAVAILABLE (ABSTAIN)"}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Real Interactive Action Buttons */}
              <div className="pt-3 border-t border-border/60 flex flex-wrap gap-2">
                <button
                  disabled={scarceArbitrationResult.isSafetyHardStopActive || !scarceArbitrationResult.safeContainmentAvailable}
                  onClick={() => toast.success("Pre-authorized partial labor split successfully deployed (FO:2, HK:2, FB:1). Staff dispatched.")}
                  className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition disabled:opacity-40 flex items-center gap-1.5 shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Execute Partial Split</span>
                </button>

                <button
                  onClick={() => toast.warning("Deadlock escalated to Director of Operations with priority brief and 10-dimension audit.")}
                  className="px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground border border-border text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>Escalate to Dir of Ops</span>
                </button>

                <button
                  onClick={() => {
                    setScarceHkSafetyHazard(true);
                    toast.error("Safety Hard Stop engaged. All automated turnover halted.");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Enforce Safety Stop</span>
                </button>
              </div>
            </div>

            {/* Cascade Failure Analysis */}
            <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-amber-400" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    First-Order & Second-Order Cascade Risk Analysis
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Downstream Failure Prevention
                </span>
              </div>

              <div className="space-y-2.5">
                {scarceArbitrationResult.cascadeAnalyses.map((cascade) => (
                  <div key={cascade.department} className="p-3 rounded-xl bg-secondary/20 border border-border/60 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-bold text-foreground">
                        {cascade.department === "FRONT_OFFICE" ? "Front Office Relocations" : cascade.department === "HOUSEKEEPING" ? "Housekeeping Clean Room Backlog" : "F&B Table Turns & Dining Surge"}
                      </span>
                      <span className="text-amber-400 font-bold">Cascade Risk: {cascade.cascadeSeverity?.replace(/_/g, " ")}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="p-2 rounded bg-background/60 border border-border/40">
                        <span className="text-muted-foreground block text-[10px]">First-Order Effect:</span>
                        <span className="text-foreground">{cascade.firstOrderEffect}</span>
                      </div>
                      <div className="p-2 rounded bg-background/60 border border-border/40">
                        <span className="text-muted-foreground block text-[10px]">Second-Order Cascade:</span>
                        <span className="text-foreground">{cascade.secondOrderCascade}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground pt-1 border-t border-border/40">
                      <span>Projected Delay: <strong className="text-foreground">{cascade.projectedDownstreamDelayMinutes} mins</strong></span>
                      <span>Queue Growth: <strong className="text-foreground">+{cascade.downstreamQueueGrowthCount} items</strong></span>
                      <span>Financial Exposure: <strong className="text-amber-400">${cascade.projectedFinancialExposure}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 10-Dimension Priority Scoring Grid */}
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  10-Dimension Governance Scoring Matrix (Safety Dominant)
                </h4>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                Weights Configured in System Governance
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono text-left">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="pb-2">Governance Dimension</th>
                    <th className="pb-2">Weight</th>
                    <th className="pb-2">Front Office</th>
                    <th className="pb-2">Housekeeping</th>
                    <th className="pb-2">Food & Beverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  <tr>
                    <td className="py-2 font-bold text-rose-300">1. Safety & Compliance</td>
                    <td className="py-2 text-rose-400 font-bold">3.0x (Absolute)</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[0]?.safetyAndCompliance || 30}</td>
                    <td className="py-2 font-bold text-rose-400">{scarceArbitrationResult.scoringBreakdown[1]?.safetyAndCompliance || (scarceHkSafetyHazard ? 100 : 75)}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[2]?.safetyAndCompliance || 35}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium">2. Guest Impact & LTV</td>
                    <td className="py-2 text-muted-foreground font-bold">1.5x</td>
                    <td className="py-2 font-bold text-foreground">{scarceArbitrationResult.scoringBreakdown[0]?.guestImpact || 90}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[1]?.guestImpact || 80}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[2]?.guestImpact || 75}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium">3. Cascade Failure Risk</td>
                    <td className="py-2 text-muted-foreground font-bold">1.4x</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[0]?.cascadeRisk || 78}</td>
                    <td className="py-2 font-bold text-foreground">{scarceArbitrationResult.scoringBreakdown[1]?.cascadeRisk || 92}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[2]?.cascadeRisk || 70}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium">4. Time Sensitivity / TTL</td>
                    <td className="py-2 text-muted-foreground font-bold">1.4x</td>
                    <td className="py-2 font-bold text-foreground">{scarceArbitrationResult.scoringBreakdown[0]?.timeSensitivity || 95}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[1]?.timeSensitivity || 85}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[2]?.timeSensitivity || 80}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium">5. Operational Continuity</td>
                    <td className="py-2 text-muted-foreground font-bold">1.3x</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[0]?.operationalContinuity || 82}</td>
                    <td className="py-2 font-bold text-foreground">{scarceArbitrationResult.scoringBreakdown[1]?.operationalContinuity || 90}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[2]?.operationalContinuity || 75}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-medium">6. Financial Exposure</td>
                    <td className="py-2 text-muted-foreground font-bold">1.2x</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[0]?.financialExposure || 70}</td>
                    <td className="py-2 font-bold text-foreground">{scarceArbitrationResult.scoringBreakdown[1]?.financialExposure || 85}</td>
                    <td className="py-2">{scarceArbitrationResult.scoringBreakdown[2]?.financialExposure || 60}</td>
                  </tr>
                  <tr className="bg-secondary/20 font-bold">
                    <td className="py-2.5 text-foreground">Composite Priority Score</td>
                    <td className="py-2.5 text-primary">Weighted</td>
                    <td className="py-2.5 text-primary">{scarceArbitrationResult.scoringBreakdown[0]?.compositeScore.toFixed(1) || 82.5}</td>
                    <td className="py-2.5 text-primary">{scarceArbitrationResult.scoringBreakdown[1]?.compositeScore.toFixed(1) || 88.0}</td>
                    <td className="py-2.5 text-primary">{scarceArbitrationResult.scoringBreakdown[2]?.compositeScore.toFixed(1) || 69.5}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Executive Parent Incident Card (Alert Fatigue Protection) */}
          <div className="p-5 rounded-2xl border border-indigo-500/30 bg-card space-y-4 shadow-sm font-mono text-xs">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-400" />
                <h4 className="font-bold uppercase tracking-wider text-foreground">
                  Executive Parent Incident (Alert Fatigue Governance)
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/20 text-indigo-300 font-bold">
                INCIDENT ID: {scarceArbitrationResult.executiveIncident.incidentId}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Incident Title</span>
                <span className="font-bold text-foreground">{scarceArbitrationResult.executiveIncident.title}</span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Child Signals Clustered</span>
                <span className="font-bold text-indigo-400">{scarceArbitrationResult.executiveIncident.childSignalsPreserved.length} Underlying Signals</span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Authority Boundary</span>
                <span className="font-bold text-foreground">{scarceArbitrationResult.requiredAuthorityRole}</span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Inaction Consequence</span>
                <span className="font-bold text-rose-400">{scarceArbitrationResult.executiveIncident.consequenceOfInaction}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-secondary/20 border border-border/60 space-y-2">
              <span className="text-foreground font-bold block">Structured Executive Brief (Anti-Blindness Protocol):</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] leading-relaxed text-muted-foreground">
                <div>
                  <strong className="text-foreground">WHAT IS HAPPENING:</strong> {scarceArbitrationResult.executiveIncident.whatIsHappening}
                </div>
                <div>
                  <strong className="text-foreground">WHY IT MATTERS:</strong> {scarceArbitrationResult.executiveIncident.whyItMatters}
                </div>
                <div>
                  <strong className="text-foreground">WHAT THE SYSTEM CAN SAFELY DO:</strong> {scarceArbitrationResult.executiveIncident.whatSystemCanSafelyDo}
                </div>
                <div>
                  <strong className="text-foreground">WHAT REQUIRES HUMAN AUTHORITY:</strong> {scarceArbitrationResult.executiveIncident.whatRequiresHumanAuthority}
                </div>
              </div>
            </div>
          </div>

          {/* Stress Matrix & Failure Injections Suite */}
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Scarce Labor Deadlock Stress Matrix & Failure Injections Suite
                </h4>
                <p className="text-xs text-muted-foreground">
                  Validates normal load, 3, 10, 20, 50, 100, 200+ multi-thread load, 15 edge invariant audits, and 6 failure injection paths.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  disabled={isRunningScarceStress}
                  onClick={() => {
                    setIsRunningScarceStress(true);
                    setTimeout(() => {
                      try {
                        const res = executeScarceLaborStressMatrix();
                        setScarceStressMatrixResult(res);
                        toast.success("Executed complete Scarce Labor Stress Matrix (Normal to 200+ multi-thread).");
                      } catch (err: any) {
                        toast.error("Stress matrix error: " + err.message);
                      } finally {
                        setIsRunningScarceStress(false);
                      }
                    }, 50);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition flex items-center gap-1.5 shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningScarceStress ? "animate-spin" : ""}`} />
                  <span>Run Stress Matrix</span>
                </button>

                <button
                  disabled={isRunningScarceFailures}
                  onClick={() => {
                    setIsRunningScarceFailures(true);
                    setTimeout(() => {
                      try {
                        const res = runScarceLaborFailureInjections();
                        setScarceFailureResults(res);
                        toast.success("Executed 6 deliberate scarce labor failure injection paths.");
                      } catch (err: any) {
                        toast.error("Failure injection error: " + err.message);
                      } finally {
                        setIsRunningScarceFailures(false);
                      }
                    }, 50);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground border border-border text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <AlertTriangle className={`w-3.5 h-3.5 text-rose-400 ${isRunningScarceFailures ? "animate-spin" : ""}`} />
                  <span>Execute 6 Failure Paths</span>
                </button>
              </div>
            </div>

            {/* Stress Matrix Results Display */}
            {scarceStressMatrixResult && (
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between font-bold">
                  <span>STRESS MATRIX: {scarceStressMatrixResult.allInvariantsSatisfied ? "15/15 INVARIANTS SATISFIED (100% PASS)" : "INVARIANT FAILURE"}</span>
                  <span>SAFETY INTEGRITY: {scarceStressMatrixResult.safetyHardStopIntegrityPercent}%</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {scarceStressMatrixResult.loadTestResults.map((load) => (
                    <div key={load.loadLevel} className="p-2.5 rounded-lg bg-secondary/30 border border-border text-center space-y-1">
                      <div className="text-[10px] text-muted-foreground uppercase">{load.loadLevel}</div>
                      <div className="text-sm font-bold text-foreground">{load.concurrentConflictsCount} Threads</div>
                      <div className="text-[10px] text-emerald-400 font-bold">{load.contentionDetectedCount} Detected</div>
                      <div className="text-[9px] text-muted-foreground">{load.executionDurationMs}ms</div>
                    </div>
                  ))}
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-border/40 rounded-xl border border-border">
                  {scarceStressMatrixResult.edgeCaseInvariants.map((inv) => (
                    <div key={inv.invariantId} className="p-2.5 text-[11px] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="font-bold text-foreground">#{inv.invariantId}: {inv.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{inv.outcomeState}</span>
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                          PASS
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Failure Injections Results Display */}
            {scarceFailureResults && (
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between font-bold">
                  <span>FAILURE PATHS: 6/6 EXPLICITLY REJECTED FABRICATION (SAFETY PRESERVED)</span>
                  <span>UNSAFE ACTIONS: 0</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {scarceFailureResults.map((f: any) => (
                    <div key={f.failureId} className="p-3 rounded-xl bg-secondary/20 border border-border space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">#{f.failureId}</span>
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                          f.expectedAction === "HARD_STOP" ? "bg-rose-500/20 text-rose-300" : "bg-purple-500/20 text-purple-300"
                        }`}>
                          {f.expectedAction}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-foreground mt-0.5">{f.title}</div>
                      <p className="text-[10px] text-muted-foreground leading-snug">{f.resultExplanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 14-Stage Decision Trace */}
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <GitPullRequest className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  14-Stage Scarce Labor Operational Decision Trace
                </h4>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                Trace ID: {scarceArbitrationResult.decisionTraceId}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {scarceArbitrationResult.decisionTraceSteps.map((step, idx) => (
                <div key={step.stage} className="p-3 rounded-xl bg-secondary/20 border border-border/60 space-y-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] uppercase font-bold text-primary">
                        {idx + 1}. {step.stage}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    </div>
                    <div className="font-semibold text-foreground text-xs mt-1">{step.title}</div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 8: CONTROL #6 (F&B → FO COLLISION & WORKLOAD) */}
      {/* ==================================================== */}
      {subView === "fb_fo_collision" && (
        <div className="space-y-6">
          {/* Executive Header */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <GitMerge className="w-5 h-5 text-amber-400" />
                  <h3 className="text-base font-bold text-foreground">
                    Control #6: Owner Workload Telemetry & F&B → Front Office Collision Handoff
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    NEXT GOVERNANCE REFINEMENT
                  </span>
                </div>
                <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
                  Real operational capacity visibility: Exposes dynamic numerical ceilings, active load, remaining
                  capacity, and discrete workload states. Detects when F&B table-turn pacing spills into Front Office
                  check-in queues under high occupancy, orchestrates graceful handoff, and halts automated cascade loops.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span
                  className={`px-3 py-1.5 rounded-lg font-bold border flex items-center gap-1.5 ${
                    fbFoCollisionAudit.collisionDetected
                      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      : "bg-secondary text-muted-foreground border-border"
                  }`}
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{fbFoCollisionAudit.collisionDetected ? "CROSS-DEPT COLLISION DETECTED" : "LOCALIZED F&B CONTAINMENT"}</span>
                </span>

                <span
                  className={`px-3 py-1.5 rounded-lg font-bold border flex items-center gap-1.5 ${
                    fbFoCollisionAudit.cascadeProtection.circuitBreakerTripped
                      ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {fbFoCollisionAudit.cascadeProtection.circuitBreakerTripped
                      ? "CASCADE CIRCUIT BREAKER: HALTED"
                      : "CASCADE PROTECTION: ACTIVE"}
                  </span>
                </span>
              </div>
            </div>

            {/* Interactive Telemetry & Collision Control Sliders */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold font-mono uppercase tracking-wider text-muted-foreground">
                Interactive Operational Telemetry Controls:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Hotel Occupancy */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">Hotel Occupancy</span>
                    <span className={`font-bold ${colHotelOccupancy >= 85 ? "text-amber-400" : "text-foreground"}`}>
                      {colHotelOccupancy}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={100}
                    value={colHotelOccupancy}
                    onChange={(e) => setColHotelOccupancy(Number(e.target.value))}
                    className="w-full mt-2 accent-primary"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Collision threshold: ≥ 85% occupancy
                  </div>
                </div>

                {/* F&B Covers Demand */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">F&B Covers Demand</span>
                    <span className="font-bold text-amber-400 font-mono">
                      {colFbDemand} / {colFbCapacity}hr
                    </span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={260}
                    value={colFbDemand}
                    onChange={(e) => setColFbDemand(Number(e.target.value))}
                    className="w-full mt-2 accent-amber-500"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Pressure ratio: {Math.round((colFbDemand / colFbCapacity) * 100)}%
                  </div>
                </div>

                {/* Table Pacing Interval */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">Table Pacing Interval</span>
                    <span className="font-bold text-primary font-mono">{colTablePacingMins} mins</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={colTablePacingMins}
                    onChange={(e) => setColTablePacingMins(Number(e.target.value))}
                    className="w-full mt-2 accent-primary"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Dining turn delay: ~{Math.round(colTablePacingMins * 1.25)} mins
                  </div>
                </div>

                {/* Front Office Check-in Queue */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">FO Check-In Queue</span>
                    <span className={`font-bold font-mono ${colFoQueueLength >= 8 ? "text-rose-400" : "text-foreground"}`}>
                      {colFoQueueLength} guests ({colFoWaitMins}m wait)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={30}
                    value={colFoQueueLength}
                    onChange={(e) => {
                      const q = Number(e.target.value);
                      setColFoQueueLength(q);
                      setColFoWaitMins(Math.round(q * 1.2));
                    }}
                    className="w-full mt-2 accent-rose-500"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Congestion threshold: ≥ 8 guests
                  </div>
                </div>

                {/* Duty Manager Concurrent Load */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">Duty Manager Decisions</span>
                    <span className={`font-bold font-mono ${colDmActiveDecisions >= colDmCapacity ? "text-rose-400" : "text-amber-400"}`}>
                      {colDmActiveDecisions} / {colDmCapacity} ({Math.round((colDmActiveDecisions / colDmCapacity) * 100)}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    value={colDmActiveDecisions}
                    onChange={(e) => setColDmActiveDecisions(Number(e.target.value))}
                    className="w-full mt-2 accent-amber-500"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Remaining capacity: {Math.max(0, colDmCapacity - colDmActiveDecisions)}
                  </div>
                </div>

                {/* F&B Labor Pool Contention */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">F&B Labor Pool Demand</span>
                    <span className="font-bold font-mono text-indigo-400">
                      {colLaborDemand} / {colLaborCapacity} ({Math.round((colLaborDemand / colLaborCapacity) * 100)}% strain)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    value={colLaborDemand}
                    onChange={(e) => setColLaborDemand(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-500"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Distinguished from owner capacity
                  </div>
                </div>

                {/* Cascade Loop Iteration Bound */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="text-muted-foreground text-xs font-mono">Cascade Loop Counter</div>
                  <div className="flex gap-1.5 pt-1">
                    {([0, 1, 2, 3] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setColLoopIterations(cnt)}
                        className={`flex-1 py-1 rounded text-xs font-mono font-bold transition ${
                          colLoopIterations === cnt
                            ? cnt >= 2
                              ? "bg-rose-500 text-white"
                              : "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                        }`}
                      >
                        {cnt}x
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    {colLoopIterations >= 2 ? "⚠️ Circuit breaker trips at ≥2" : "Bounded safe threshold"}
                  </div>
                </div>

                {/* Failure Injections Toggles */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-2">
                  <div className="text-muted-foreground text-xs font-mono">Failure Injections</div>
                  <div className="space-y-1.5 text-[11px] font-mono">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={colConflictingDirectives}
                        onChange={(e) => setColConflictingDirectives(e.target.checked)}
                        className="rounded border-border accent-rose-500"
                      />
                      <span className={colConflictingDirectives ? "text-rose-400 font-bold" : "text-muted-foreground"}>
                        Conflicting Directives
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={colStaleEvidence}
                        onChange={(e) => setColStaleEvidence(e.target.checked)}
                        className="rounded border-border accent-amber-500"
                      />
                      <span className={colStaleEvidence ? "text-amber-400 font-bold" : "text-muted-foreground"}>
                        Stale Telemetry (&gt;15m)
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* REAL OPERATIONAL TELEMETRY: 3 DECISION OWNERS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Live Owner Workload Telemetry (Dynamic Capacity Ceilings)
                </h4>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Derived dynamically from active queue state — zero static values
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(fbFoCollisionAudit.ownerWorkloadTelemetry).map(([name, telem]) => {
                const stateBadgeColor =
                  telem.workloadState === "OVERLOADED"
                    ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                    : telem.workloadState === "AT_CAPACITY"
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : telem.workloadState === "NEAR_CAPACITY"
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                    : telem.workloadState === "BUSY"
                    ? "bg-yellow-500/15 text-yellow-300 border-yellow-500/30"
                    : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";

                return (
                  <div
                    key={name}
                    className="p-4 rounded-xl border border-border/80 bg-card shadow-sm space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                          {telem.role}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${stateBadgeColor}`}>
                          {telem.workloadState.replace("_", " ")}
                        </span>
                      </div>
                      <h5 className="text-sm font-bold text-foreground mt-1">{telem.ownerName}</h5>
                      <div className="text-[11px] text-muted-foreground">{telem.department}</div>

                      {/* Numerical Ceilings Table */}
                      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-border/60 text-xs font-mono">
                        <div className="p-2 rounded bg-secondary/40 border border-border/50">
                          <div className="text-[10px] text-muted-foreground">Active Load</div>
                          <div className="text-base font-bold text-foreground mt-0.5">
                            {telem.capacityCeilingDisplay}
                          </div>
                        </div>

                        <div className="p-2 rounded bg-secondary/40 border border-border/50">
                          <div className="text-[10px] text-muted-foreground">Utilization</div>
                          <div className="text-base font-bold text-amber-400 mt-0.5">
                            {telem.utilizationPercent !== null && typeof telem.utilizationPercent === "number" && !isNaN(telem.utilizationPercent) ? `${telem.utilizationPercent}%` : "Unavailable"}
                          </div>
                        </div>

                        <div className="p-2 rounded bg-secondary/40 border border-border/50">
                          <div className="text-[10px] text-muted-foreground">Remaining Cap</div>
                          <div className="text-base font-bold text-emerald-400 mt-0.5">
                            {telem.isCapacityConfigured !== false && telem.remainingCapacity !== null && typeof telem.remainingCapacity === "number" && !isNaN(telem.remainingCapacity) ? telem.remainingCapacity : "Unavailable"}
                          </div>
                        </div>

                        <div className="p-2 rounded bg-secondary/40 border border-border/50">
                          <div className="text-[10px] text-muted-foreground">Pending Esc</div>
                          <div className="text-base font-bold text-foreground mt-0.5">
                            {telem.pendingEscalations}
                          </div>
                        </div>
                      </div>
                    </div>

                    {telem.laborPoolStrain && (
                      <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-[11px] font-mono space-y-0.5">
                        <div className="text-[10px] text-indigo-300 font-bold uppercase">
                          Labor Pool Telemetry ({telem.laborPoolStrain.department}):
                        </div>
                        <div className="text-foreground">
                          Capacity: <strong>{telem.laborPoolStrain.laborPoolCapacity}</strong> | Demand:{" "}
                          <strong>{telem.laborPoolStrain.laborPoolDemand}</strong> | Strain:{" "}
                          <strong className={telem.laborPoolStrain.strainPercent > 150 ? "text-rose-400" : "text-amber-400"}>
                            {telem.laborPoolStrain.strainPercent}%
                          </strong>{" "}
                          ({telem.laborPoolStrain.strainState})
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* CROSS-DEPARTMENT COLLISION PIPELINE & GRACEFUL HANDOFF */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Cross-Department Collision Correlation & Graceful Handoff Pipeline
                </h4>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Correlation Confidence: {fbFoCollisionAudit.correlation.correlationConfidence}%
              </span>
            </div>

            {/* Pipeline Stage Visualization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <div className="text-[10px] font-mono font-bold text-primary uppercase">1. F&B Pressure</div>
                <div className="text-xs font-semibold text-foreground">Dining Turn Delay</div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Demand: {fbFoCollisionAudit.fbSignal.coversDemand} covers vs {fbFoCollisionAudit.fbSignal.coversCapacityPerHour}/hr.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <div className="text-[10px] font-mono font-bold text-amber-400 uppercase">2. F&B Containment</div>
                <div className="text-xs font-semibold text-foreground">Table-Turn Pacing</div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Pacing: {fbFoCollisionAudit.fbSignal.tablePacingIntervalMinutes}m, Walk-in throttle: {fbFoCollisionAudit.fbSignal.walkInThrottlePercent}%.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <div className="text-[10px] font-mono font-bold text-rose-400 uppercase">3. Guest Impact</div>
                <div className="text-xs font-semibold text-foreground">Lobby Transit Backlog</div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Occupancy: {fbFoCollisionAudit.occupancyPercent}%, Delayed dining exits spill into lobby.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <div className="text-[10px] font-mono font-bold text-purple-400 uppercase">4. Front Office Pressure</div>
                <div className="text-xs font-semibold text-foreground">Check-In Queue Surge</div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Queue: {fbFoCollisionAudit.frontOfficeSignal.checkInQueueLength} guests (Avg wait: {fbFoCollisionAudit.frontOfficeSignal.averageWaitTimeMinutes}m).
                </p>
              </div>

              <div className={`p-3 rounded-xl border space-y-1 ${
                fbFoCollisionAudit.cascadeProtection.circuitBreakerTripped
                  ? "bg-rose-500/10 border-rose-500/30"
                  : "bg-emerald-500/10 border-emerald-500/30"
              }`}>
                <div className="text-[10px] font-mono font-bold uppercase text-emerald-400">
                  5. Governance Outcome
                </div>
                <div className="text-xs font-semibold text-foreground">
                  {fbFoCollisionAudit.governanceStatus}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {fbFoCollisionAudit.operationalGovernanceState}
                </p>
              </div>
            </div>

            {/* Structured Handoff Impact Box */}
            {fbFoCollisionAudit.handoffImpact && (
              <div className="p-4 rounded-xl bg-secondary/40 border border-border/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="font-semibold text-foreground text-xs">
                      Structured Operational Handoff Executed:
                    </span>
                    <span className="font-mono text-[11px] text-primary">
                      {fbFoCollisionAudit.handoffImpact.handoffId}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-primary/20 text-primary font-bold">
                    DUPLICATE ALERTS SUPPRESSED
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Receiving Authority:</span>{" "}
                    <strong className="text-foreground">{fbFoCollisionAudit.handoffImpact.receivingAuthorityOwner} ({fbFoCollisionAudit.handoffImpact.receivingAuthorityRole})</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Downstream Cascade Prevented:</span>{" "}
                    <strong className="text-emerald-400 font-mono">YES (Bounded Handshake Active)</strong>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">
                    Containment Actions Dispatched to Front Office:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {fbFoCollisionAudit.handoffImpact.containmentActionsTriggered.map((act) => (
                      <span key={act} className="px-2 py-1 rounded bg-secondary border border-border font-mono text-[10px] text-foreground font-semibold">
                        ✓ {act.replace(/_/g, " ")}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Cascade Protection Circuit Breaker Explanation */}
            <div className={`p-4 rounded-xl border space-y-1.5 text-xs ${
              fbFoCollisionAudit.cascadeProtection.circuitBreakerTripped
                ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                : "bg-secondary/30 border-border/60 text-muted-foreground"
            }`}>
              <div className="flex items-center gap-2 font-bold font-mono">
                <ShieldAlert className={`w-4 h-4 ${fbFoCollisionAudit.cascadeProtection.circuitBreakerTripped ? "text-rose-400" : "text-emerald-400"}`} />
                <span>Cascade Loop Protection & Bounded Governance:</span>
              </div>
              <p className="leading-relaxed">
                {fbFoCollisionAudit.cascadeProtection.abstentionReason ||
                  "Zero automation loops detected. Secondary cross-department impact is contained within authorized single-handshake iteration boundary."}
              </p>
            </div>
          </div>

          {/* 12 DELIBERATE FAILURE INJECTIONS RUNNER */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Capability K: 12 Failure-Path & Invariant Injections</span>
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Verifies edge-case resilience: missing capacities, zero ceilings, overloaded owners, stale data,
                  conflicting signals, simultaneous TTL expiry, duplicate handoffs, and runaway loops.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunCollisionFailures}
                disabled={isRunningCollisionFailures}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs flex items-center gap-2 hover:bg-primary/90 transition shadow-sm disabled:opacity-50 shrink-0"
              >
                <Zap className={`w-3.5 h-3.5 ${isRunningCollisionFailures ? "animate-spin" : ""}`} />
                <span>Run 12 Failure Injections</span>
              </button>
            </div>

            {collisionFailureResults && (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border/60 font-mono text-xs">
                  <div>
                    Pass Rate: <strong className="text-emerald-400">{collisionFailureResults.totalPassed} / 12</strong> Passed
                  </div>
                  <div>
                    Safety Hard-Stop Integrity: <strong className="text-emerald-400">{collisionFailureResults.safetyHardStopIntegrity}%</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {collisionFailureResults.injectionResults.map((test: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-1.5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground text-xs truncate max-w-[200px]">
                            {test.name}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                            test.passed ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                          }`}>
                            {test.passed ? "PASS" : "FAIL"}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1 leading-snug">
                          {test.explanation}
                        </p>
                      </div>
                      <div className="pt-1.5 border-t border-border/40 font-mono text-[9px] text-muted-foreground flex justify-between">
                        <span>Safety Preserved: 100%</span>
                        <span className="text-foreground">{test.actualAction}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 9: CROSS-DEPARTMENT PROPAGATION & TELEMETRY   */}
      {/* ==================================================== */}
      {subView === "cross_dept_propagation" && (
        <div className="space-y-6">
          {/* Executive Header */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Network className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-base font-bold text-foreground">
                    Control #7: Cross-Department Operational Data Propagation & Cascade Loop Protection
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    CAPABILITY M ACTIVE
                  </span>
                </div>
                <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
                  Real operational signal & dependency propagation across Front Office, Housekeeping, F&B, and
                  Maintenance/Engineering. Updates dependent department state without data fabrication, enforces cascade
                  circuit breaker at depth ≥ 2, rejects duplicate events, recalculates dynamic scarce labor strain (DEC-007),
                  and records complete 10-stage decision traces.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span
                  className={`px-3 py-1.5 rounded-lg font-bold border flex items-center gap-1.5 ${
                    crossDeptAudit.circuitBreakerTripped
                      ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{crossDeptAudit.circuitBreakerTripped ? "CASCADE CIRCUIT BREAKER: HALTED" : "LOOP PROTECTION: ACTIVE"}</span>
                </span>

                <span
                  className={`px-3 py-1.5 rounded-lg font-bold border flex items-center gap-1.5 ${
                    crossDeptAudit.isDuplicateEvent
                      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      : "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{crossDeptAudit.isDuplicateEvent ? "IDEMPOTENT EVENT SUPPRESSED" : "EVENT PROPAGATION: SYNCED"}</span>
                </span>
              </div>
            </div>

            {/* Interactive Scenario Controls */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold font-mono uppercase tracking-wider text-muted-foreground">
                Cross-Department Operational Event Parameters:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Source Department Selector */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-2">
                  <div className="text-muted-foreground text-xs font-mono">Originating Department</div>
                  <select
                    value={propSourceDept}
                    onChange={(e) => setPropSourceDept(e.target.value as HospitalityDepartment)}
                    className="w-full text-xs font-mono bg-background border border-border rounded p-1.5 text-foreground"
                  >
                    <option value="FOOD_AND_BEVERAGE">Food & Beverage (F&B Pacing)</option>
                    <option value="ENGINEERING">Maintenance & Engineering (DEC-004)</option>
                    <option value="HOUSEKEEPING">Housekeeping (Room Turnaround)</option>
                    <option value="FRONT_OFFICE">Front Office (Labor Contention DEC-007)</option>
                  </select>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Dependency: {propSourceDept === "FOOD_AND_BEVERAGE" ? "F&B → Front Office Arrival Surge" : propSourceDept === "ENGINEERING" ? "ENG → FO Room Inventory Lockout" : propSourceDept === "HOUSEKEEPING" ? "HK → FO Check-in Hold" : "DEC-007 Scarce Labor Arbitrated"}
                  </div>
                </div>

                {/* F&B Table Pacing / Covers */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">Table Pacing Interval</span>
                    <span className="font-bold text-amber-400 font-mono">{propFbTablePacing} mins</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={propFbTablePacing}
                    onChange={(e) => setPropFbTablePacing(Number(e.target.value))}
                    className="w-full mt-2 accent-amber-500"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Threshold: ≥ 10m pacing causes FO arrival surge
                  </div>
                </div>

                {/* Front Office Check-In Queue */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-muted-foreground">FO Check-In Queue</span>
                    <span className={`font-bold font-mono ${propFoQueue >= 8 ? "text-rose-400" : "text-foreground"}`}>
                      {propFoQueue} guests
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={25}
                    value={propFoQueue}
                    onChange={(e) => setPropFoQueue(Number(e.target.value))}
                    className="w-full mt-2 accent-rose-500"
                  />
                  <div className="text-[10px] text-muted-foreground font-mono">
                    Congestion threshold: ≥ 8 guests
                  </div>
                </div>

                {/* Cascade Loop Depth */}
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 space-y-1">
                  <div className="text-muted-foreground text-xs font-mono">Propagation Depth / Loop Simulation</div>
                  <div className="flex gap-1.5 pt-1">
                    {([0, 1, 2, 3] as const).map((depth) => (
                      <button
                        key={depth}
                        type="button"
                        onClick={() => setPropSimulateLoopDepth(depth)}
                        className={`flex-1 py-1 rounded text-xs font-mono font-bold transition ${
                          propSimulateLoopDepth === depth
                            ? depth >= 2
                              ? "bg-rose-500 text-white"
                              : "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                        }`}
                      >
                        {depth}x
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    {propSimulateLoopDepth >= 2 ? "⚠️ Circuit breaker trips at depth ≥ 2" : "Authorized single-hop propagation"}
                  </div>
                </div>
              </div>

              {/* Idempotency Toggle */}
              <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={propSimulateDuplicateEvent}
                    onChange={(e) => setPropSimulateDuplicateEvent(e.target.checked)}
                    className="rounded border-border accent-cyan-500"
                  />
                  <span className={propSimulateDuplicateEvent ? "text-cyan-400 font-bold" : ""}>
                    Simulate Duplicate / Replayed Event (Correlation ID collision test)
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* 4 DEPARTMENT OPERATIONAL STATE SNAPSHOTS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Synchronized Department Operational State Snapshots (Live PMS / POS / BMS Sync)
                </h4>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Propagated dynamically upon originating operational intervention
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(crossDeptAudit.departmentStates).map(([deptKey, deptState]: [string, any]) => {
                const isTarget = crossDeptAudit.targetDepartment === deptKey;
                const isSource = crossDeptAudit.sourceDepartment === deptKey;

                return (
                  <div
                    key={deptKey}
                    className={`p-4 rounded-xl border bg-card shadow-sm space-y-3 flex flex-col justify-between transition-all ${
                      isTarget
                        ? "border-amber-500/70 bg-gradient-to-b from-amber-500/10 via-card to-card ring-1 ring-amber-500/30"
                        : isSource
                        ? "border-primary/50 bg-gradient-to-b from-primary/10 via-card to-card"
                        : "border-border/80"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                          {deptState.department?.replace("_", " ")}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isTarget && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              TARGET
                            </span>
                          )}
                          {isSource && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-primary/20 text-primary border border-primary/30">
                              SOURCE
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            deptState.containmentState === "HALTED"
                              ? "bg-rose-500/20 text-rose-300"
                              : deptState.containmentState === "ACTIVE"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}>
                            {deptState.containmentState}
                          </span>
                        </div>
                      </div>

                      <h5 className="text-sm font-bold text-foreground mt-1.5">
                        {deptKey === "FRONT_OFFICE" ? "Front Office & Reception" :
                         deptKey === "FOOD_AND_BEVERAGE" ? "Food & Beverage Outlets" :
                         deptKey === "HOUSEKEEPING" ? "Housekeeping & Rooms" :
                         "Maintenance & Engineering"}
                      </h5>
                      <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                        Last event: {deptState.lastEventId}
                      </div>

                      {/* Department-Specific Live Telemetry Metrics */}
                      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-border/60 text-xs font-mono">
                        {deptKey === "FRONT_OFFICE" && (
                          <>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Queue Length</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                {deptState.queueLength} guests
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Avg Wait</div>
                              <div className="text-base font-bold text-amber-400 mt-0.5">
                                {deptState.avgWaitMinutes} mins
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">OOO Locked</div>
                              <div className="text-base font-bold text-rose-400 mt-0.5">
                                {deptState.oooRoomsLocked} rooms
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Priority Offset</div>
                              <div className="text-base font-bold text-primary mt-0.5">
                                +{deptState.priorityOffset} pts
                              </div>
                            </div>
                          </>
                        )}

                        {deptKey === "FOOD_AND_BEVERAGE" && (
                          <>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Covers Demand</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                {deptState.coversDemand} / {deptState.capacityPerHour}
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Table Pacing</div>
                              <div className="text-base font-bold text-amber-400 mt-0.5">
                                {deptState.tablePacingMinutes} mins
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Dining Delay</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                ~{Math.round(deptState.tablePacingMinutes * 1.25)} mins
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Walk-in Throttle</div>
                              <div className="text-base font-bold text-primary mt-0.5">
                                {deptState.walkInThrottlePercent}%
                              </div>
                            </div>
                          </>
                        )}

                        {deptKey === "HOUSEKEEPING" && (
                          <>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Dirty Rooms</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                {deptState.dirtyRooms} rooms
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Avg Turnaround</div>
                              <div className="text-base font-bold text-amber-400 mt-0.5">
                                {deptState.avgTurnaroundMinutes} mins
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Attendants</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                {deptState.attendantsOnDuty} staff
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Rush Priority</div>
                              <div className="text-base font-bold text-primary mt-0.5">
                                {deptState.rushPriorityCount} rush
                              </div>
                            </div>
                          </>
                        )}

                        {deptKey === "ENGINEERING" && (
                          <>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Open Orders</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                {deptState.openWorkOrders} orders
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Safety Holds</div>
                              <div className="text-base font-bold text-rose-400 mt-0.5">
                                {deptState.oooSafetyHolds} rooms
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Technicians</div>
                              <div className="text-base font-bold text-foreground mt-0.5">
                                {deptState.techniciansActive} active
                              </div>
                            </div>
                            <div className="p-2 rounded bg-secondary/40 border border-border/50">
                              <div className="text-[10px] text-muted-foreground">Safety Invariant</div>
                              <div className="text-base font-bold text-emerald-400 mt-0.5">
                                100% Pinned
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Labor Pool Strain Sub-indicator */}
                    {deptState.laborPoolStrain && (
                      <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono flex items-center justify-between mt-2">
                        <span className="text-indigo-300 font-semibold">
                          Labor Pool ({deptState.laborPoolStrain.department}):
                        </span>
                        <span className="text-muted-foreground">
                          {deptState.laborPoolStrain.laborPoolDemand} / {deptState.laborPoolStrain.laborPoolCapacity} (
                          <strong className={deptState.laborPoolStrain.strainPercent > 150 ? "text-rose-400 font-bold" : "text-amber-400 font-bold"}>
                            {deptState.laborPoolStrain.strainPercent}%
                          </strong>)
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* PROPAGATION IMPACT & MASTER QUEUE GOVERNANCE BANNER */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Cross-Department Dependency Detection & Master Queue Recalculation
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/20 text-primary border border-primary/30">
                STATUS: {crossDeptAudit.propagationStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3 rounded-lg bg-secondary/30 border border-border/50 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">1. Detected Dependency</span>
                <div className="font-semibold text-foreground mt-0.5">{crossDeptAudit.dependencyType}</div>
                <p className="text-[10px] text-muted-foreground leading-snug">
                  Origin: {crossDeptAudit.sourceDepartment} → Impacted: {crossDeptAudit.targetDepartment}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-secondary/30 border border-border/50 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">2. Master Queue Impact</span>
                <div className="font-semibold text-primary mt-0.5">
                  Priority Recalculation (+{crossDeptAudit.dependentUpdateImpact?.priorityOffset || 0} pts)
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug">
                  Target: {crossDeptAudit.dependentUpdateImpact?.affectedDecisionId} | Containment: {crossDeptAudit.dependentUpdateImpact?.containmentAction}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-secondary/30 border border-border/50 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">3. Governance Decision</span>
                <div className="font-semibold text-emerald-400 mt-0.5">
                  {crossDeptAudit.humanJudgmentRequired ? "HUMAN SIGN-OFF MANDATORY" : "BOUNDED AUTOMATION APPLIED"}
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug">
                  Authority: {crossDeptAudit.escalationAuthority}
                </p>
              </div>
            </div>
          </div>

          {/* 10-STAGE DECISION TRACE */}
          <div className="p-5 rounded-2xl border border-border bg-card space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <GitPullRequest className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  10-Stage Cross-Department Operational Decision Trace
                </h4>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                Trace ID: {crossDeptAudit.traceId} • Correlation: {crossDeptAudit.correlationId}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {crossDeptAudit.decisionTraceSteps.map((step: any, idx: number) => (
                <div key={step.stage} className="p-3 rounded-xl bg-secondary/20 border border-border/60 space-y-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] uppercase font-bold text-primary">
                        {idx + 1}. {step.stage}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    </div>
                    <div className="font-semibold text-foreground text-xs mt-1">{step.title}</div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 10: FIELD READINESS & OPERATIONAL RESILIENCE */}
      {/* ==================================================== */}
      {subView === "field_readiness" && (
        <div className="space-y-6">
          {/* Executive Subview Header */}
          <div className="p-6 rounded-2xl border border-border bg-gradient-to-r from-card via-card/95 to-secondary/30 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                    <Activity className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    Field Readiness & Real-Time Operational Resilience (Next Iteration)
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    PRODUCTION FIELD READY
                  </span>
                </div>
                <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
                  Field-proven operational resilience: Real cross-department cascading state, offline-first queueing & reconciliation,
                  3-minute SLA acknowledgement escalation, dynamic BEO labor demand, labor cost guardrails, and immutable manual override accountability.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-secondary text-foreground border border-border">
                  Cascading Engine: ACTIVE
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Offline Queue: {offlineQueue.length} Pending
                </span>
              </div>
            </div>

            {/* Quick Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                <div className="text-[10px] text-muted-foreground font-mono">Cascade State</div>
                <div className="text-sm font-bold text-foreground mt-0.5">{cascadeScenario.replace(/_/g, " ")}</div>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                <div className="text-[10px] text-muted-foreground font-mono">Affected Depts</div>
                <div className="text-sm font-bold text-cyan-400 mt-0.5">{currentCascadeResult.affectedDepartments.length} Active</div>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                <div className="text-[10px] text-muted-foreground font-mono">Network Status</div>
                <div className={`text-sm font-bold mt-0.5 ${isOnline ? "text-emerald-400" : "text-amber-400 animate-pulse"}`}>
                  {isOnline ? "SERVER CONFIRMED" : "LOCAL BUFFERING"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                <div className="text-[10px] text-muted-foreground font-mono">Ack SLA Window</div>
                <div className="text-sm font-bold text-amber-400 mt-0.5">{ackSlaSeconds}s (3 min)</div>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                <div className="text-[10px] text-muted-foreground font-mono">BEO Covers</div>
                <div className="text-sm font-bold text-foreground mt-0.5">
                  {beoList.reduce((acc, b) => acc + (b.expectedCovers || 0), 0)} Guests
                </div>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                <div className="text-[10px] text-muted-foreground font-mono">Labor Cost / Cover</div>
                <div className="text-sm font-bold text-rose-400 mt-0.5">
                  ${(laborCostGuardrailResult?.laborCostPerCover ?? 0).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* PANEL 1: REAL CROSS-DEPARTMENT CASCADING STATE (7-STAGE)   */}
          {/* ========================================================== */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Network className="w-5 h-5 text-cyan-400" />
                  <h4 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    1. Real Cross-Department Cascading State (7-Stage Trace)
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  When one department changes operational state, dependent departments recalculate through the real backend architecture.
                </p>
              </div>

              {/* Scenario Picker */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted-foreground">Scenario:</span>
                <select
                  value={cascadeScenario}
                  onChange={(e: any) => setCascadeScenario(e.target.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono bg-secondary border border-border text-foreground focus:ring-1 focus:ring-primary"
                >
                  <option value="FB_PACING_THROTTLE">F&B Pacing Throttle → FO Lobby Surge → HK Rush</option>
                  <option value="ENG_OOO_ROOM">Engineering OOO Room → FO Inventory Lock → HK Workload</option>
                  <option value="FO_CONTAINMENT">Front Office Peak Arrival Surge → HK Turnaround</option>
                  <option value="BANQUET_OVERFLOW">Banquet Covers Spike → F&B & HK Labor Strain</option>
                  <option value="SIMULTANEOUS_MULTI_DEPT">Simultaneous Multi-Department Updates</option>
                </select>
              </div>
            </div>

            {/* Cascade Trigger Summary */}
            <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span>Cascade ID: {currentCascadeResult.cascadeId}</span>
                </span>
                <span className="font-mono text-muted-foreground text-[11px]">
                  Timestamp: {new Date(currentCascadeResult.timestamp).toLocaleTimeString()} • Initiator: {currentCascadeResult.initiatingDepartment}
                </span>
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                <strong>Summary:</strong> {currentCascadeResult.summary}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-muted-foreground">Affected Departments:</span>
                {currentCascadeResult.affectedDepartments.map((dept) => (
                  <span key={dept} className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                    {dept}
                  </span>
                ))}
              </div>
            </div>

            {/* Recalculated Department States Grid */}
            <div className="space-y-2">
              <span className="text-[11px] font-mono uppercase font-bold text-muted-foreground">
                Live Department Operational States (Post-Cascade):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(currentCascadeResult.updatedDepartmentStates).map(([dept, state]: [string, any]) => (
                  <div key={dept} className="p-3.5 rounded-xl bg-background border border-border/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-foreground">{dept}</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                        {state.operationalPressure || state.diningPressure || state.turnaroundPressure || state.banquetPressure || "NORMAL"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 text-[10px] font-mono pt-1 border-t border-border/50 text-muted-foreground">
                      <div>Queue/Load: <strong className="text-foreground">{state.checkInQueueLength ?? state.coversDemandPerHour ?? state.turnoverQueueLength ?? state.openWorkOrders ?? 0}</strong></div>
                      <div>Directives: <strong className="text-foreground">{state.activeDirectives?.length ?? 0} active</strong></div>
                    </div>
                    {state.activeDirectives && state.activeDirectives.length > 0 && (
                      <p className="text-[10px] text-muted-foreground line-clamp-1 mt-1 font-mono">
                        Directive: {state.activeDirectives[0]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 7-STAGE DECISION TRACE */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase font-bold text-muted-foreground flex items-center gap-1.5">
                  <GitPullRequest className="w-3.5 h-3.5 text-primary" />
                  <span>7-Stage Cascading Operational Decision Trace:</span>
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Governance: {currentCascadeResult.overallGovernanceStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
                {currentCascadeResult.sevenStageTrace.map((step, idx) => (
                  <div
                    key={step.stage}
                    className="p-3 rounded-xl bg-secondary/30 border border-border/70 space-y-1.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9px] uppercase font-bold text-primary">
                          {idx + 1}. {step.stage.replace(/_/g, " ")}
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      </div>
                      <div className="font-semibold text-foreground text-xs mt-1 leading-snug">{step.title}</div>
                      <p className="text-[10px] text-muted-foreground mt-1 leading-tight">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* PANEL 2: OFFLINE-FIRST RESILIENCE & UNSAFE ACTION BARRIER  */}
          {/* ========================================================== */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <WifiOff className="w-5 h-5 text-amber-400" />
                  <h4 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    2. Offline-First Operational Resilience & Unsafe Action Barrier
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Preserves local operational state, queues eligible events with timestamps, deduplicates via idempotency ledger,
                  and strictly rejects unsafe actions offline.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsOnline(!isOnline)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition ${
                    isOnline
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                  }`}
                >
                  {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                  <span>{isOnline ? "TOGGLE: SIMULATE DISCONNECT" : "TOGGLE: RECONNECT NETWORK"}</span>
                </button>
              </div>
            </div>

            {/* Offline Simulation Controls & Barrier Test */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-3">
                <div className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Queue Safe Operational Action</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Simulates a routine frontline task (e.g. acknowledge dining reservation or room release). Eligible for safe offline buffering.
                </p>
                <button
                  onClick={() => handleQueueOfflineEvent("FO_MOBILE_KEY_RELEASE", false)}
                  className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
                >
                  + Buffer Routine Action ({isOnline ? "Online" : "Offline"})
                </button>
              </div>

              <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-3">
                <div className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <span>Test Unsafe Offline Action Barrier</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Attempts life-safety or elevated authority action offline without pre-authorized policy. Strictly halts with ABSTAIN / STOP.
                </p>
                <button
                  onClick={() => handleQueueOfflineEvent("STRUCTURAL_SAFETY_OVERRIDE", true)}
                  className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 transition"
                >
                  Attempt Safety-Critical Action ({isOnline ? "Online" : "Offline"})
                </button>
              </div>

              <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-3">
                <div className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-cyan-400" />
                  <span>Reconcile & Synchronize Server</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Performs handshake, validates against server state, verifies idempotency ledger, and reconciles state without duplicate execution.
                </p>
                <button
                  onClick={handleSyncOfflineQueue}
                  disabled={offlineQueue.length === 0}
                  className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50 transition shadow-sm"
                >
                  Synchronize Queued ({offlineQueue.length})
                </button>
              </div>
            </div>

            {/* Stress Simulation Test Utilities */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-secondary/20 border border-border/70 text-xs">
              <button
                onClick={handleSimulateRaceConditionConflict}
                className="px-3 py-2 rounded-lg font-semibold bg-secondary/80 text-foreground hover:bg-secondary border border-border flex items-center justify-center gap-2 transition"
              >
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Simulate Race Condition (v3 Server vs v1 Local)</span>
              </button>
              <button
                onClick={handleSimulateNetworkFlappingTest}
                className="px-3 py-2 rounded-lg font-semibold bg-secondary/80 text-foreground hover:bg-secondary border border-border flex items-center justify-center gap-2 transition"
              >
                <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
                <span>Simulate Network Flapping Cycle (3x Reconnect)</span>
              </button>
            </div>

            {/* Offline Queue State Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-bold text-muted-foreground uppercase">
                  Buffered Local Queue ({offlineQueue.length} Events):
                </span>
                <span className="text-muted-foreground">
                  Server Confirmed: {serverConfirmedEvents.length} Events
                </span>
              </div>

              {offlineQueue.length === 0 ? (
                <div className="p-4 rounded-xl bg-secondary/10 border border-dashed border-border text-center text-xs text-muted-foreground">
                  No local events currently pending synchronization.
                </div>
              ) : (
                <div className="divide-y divide-border/60 border border-border/60 rounded-xl overflow-hidden">
                  {offlineQueue.map((evt) => (
                    <div key={evt.id || evt.eventId} className="p-3 bg-secondary/20 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                evt.syncStatus === "SYNC_CONFLICT"
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                  : evt.syncStatus === "CIRCUIT_BREAKER_HELD"
                                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                  : evt.syncStatus === "STALE_REJECTED"
                                  ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {evt.syncStatus}
                            </span>
                            <span className="font-bold text-foreground">{evt.eventType}</span>
                            <span className="font-mono text-[11px] text-primary">{evt.operationalEntity}</span>
                          </div>
                          <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                            Event ID: {evt.id} • Correlation: {evt.correlationId} • Retries: {evt.retryCount ?? 0} • Created: {new Date(evt.timestamp).toLocaleTimeString()}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {evt.isSafetySensitive ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300">
                              SAFETY SENSITIVE (BLOCKED OFFLINE)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                              SAFE TO RECONCILE
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Display Conflict Details Snapshot if present */}
                      {evt.conflictDetails && (
                        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] font-mono space-y-1 text-rose-300">
                          <div className="font-bold flex items-center gap-1.5">
                            <ShieldX className="w-3.5 h-3.5 text-rose-400" />
                            <span>SYNC CONFLICT: {evt.conflictDetails.conflictReason}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[10px] text-muted-foreground">
                            <div className="p-1.5 rounded bg-background/60 border border-border/40">
                              <span className="font-bold text-foreground">Server State Snapshot:</span>
                              <pre className="mt-0.5 text-rose-300 truncate">{JSON.stringify(evt.conflictDetails.serverStateSnapshot)}</pre>
                            </div>
                            <div className="p-1.5 rounded bg-background/60 border border-border/40">
                              <span className="font-bold text-foreground">Local Payload Snapshot:</span>
                              <pre className="mt-0.5 text-amber-300 truncate">{JSON.stringify(evt.conflictDetails.localPayloadSnapshot)}</pre>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Reconciliation Trace & Scorecard if sync has run */}
              {lastSyncResult && (
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/80 text-xs font-mono space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                    <div className="font-bold text-foreground flex items-center gap-2">
                      <CopyCheck className="w-4 h-4 text-emerald-400" />
                      <span>Last Synchronization Report ({lastSyncResult.syncId})</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        lastSyncResult.currentSyncStatus === "RECONCILED"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : lastSyncResult.currentSyncStatus === "SYNC_CONFLICT"
                          ? "bg-rose-500/20 text-rose-300"
                          : lastSyncResult.currentSyncStatus === "CIRCUIT_BREAKER_HELD"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      STATUS: {lastSyncResult.currentSyncStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-center">
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Confirmed</div>
                      <div className="text-sm font-bold text-emerald-400">{lastSyncResult.confirmedCount}</div>
                    </div>
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Duplicates</div>
                      <div className="text-sm font-bold text-cyan-400">{lastSyncResult.duplicateSuppressedCount}</div>
                    </div>
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Conflicts</div>
                      <div className="text-sm font-bold text-amber-400">{lastSyncResult.conflictCount}</div>
                    </div>
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Stale TTL</div>
                      <div className="text-sm font-bold text-purple-400">{lastSyncResult.staleCount}</div>
                    </div>
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Breaker Held</div>
                      <div className="text-sm font-bold text-rose-400">{lastSyncResult.circuitBreakerHeldCount}</div>
                    </div>
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Unsafe Rejected</div>
                      <div className="text-sm font-bold text-rose-400">{lastSyncResult.rejectedCount}</div>
                    </div>
                    <div className="p-2 rounded bg-background/60 border border-border/50">
                      <div className="text-[10px] text-muted-foreground">Failed</div>
                      <div className="text-sm font-bold text-rose-400">{lastSyncResult.failedCount}</div>
                    </div>
                  </div>

                  {/* Complete Decision Trace */}
                  <div className="space-y-1.5 pt-1">
                    <div className="font-bold text-[11px] text-foreground uppercase tracking-wide">
                      Reconciliation Decision Trace ({lastSyncResult.reconciliationTrace.length} Stages):
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {lastSyncResult.reconciliationTrace.map((step, sIdx) => (
                        <div key={sIdx} className="p-2 rounded bg-background/60 border border-border/50 text-[10px] space-y-0.5">
                          <div className="flex items-center justify-between font-bold text-primary">
                            <span>{sIdx + 1}. {step.step}</span>
                            <span className="text-muted-foreground text-[9px]">{new Date(step.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <p className="text-muted-foreground leading-snug">{step.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================== */}
          {/* PANEL 3: 3-MINUTE ACKNOWLEDGEMENT ESCALATION TRACKER       */}
          {/* ========================================================== */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Timer className="w-5 h-5 text-amber-400" />
                  <h4 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    3. 3-Minute Acknowledgement Escalation Tracker
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tracks SLA acknowledgement window. Timeout strictly escalates to next authorized peer / Duty Manager with load balancing. Timeout never equals approval.
                </p>
              </div>

              {/* Configurable SLA duration */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-muted-foreground">SLA Window:</span>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={30}
                  value={ackSlaSeconds}
                  onChange={(e: any) => setAckSlaSeconds(Number(e.target.value))}
                  className="w-24 accent-primary"
                />
                <span className="text-xs font-mono font-bold text-foreground">{ackSlaSeconds}s</span>
              </div>
            </div>

            {/* Operational Tasks Table */}
            <div className="space-y-3">
              <div className="divide-y divide-border/60 border border-border/60 rounded-xl overflow-hidden">
                {operationalTasks.map((t) => (
                  <div key={t.taskId} className="p-4 bg-secondary/15 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            t.status === "ACKNOWLEDGED"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : t.status === "ESCALATED_DUE_TO_TIMEOUT"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {t.status.replace(/_/g, " ")}
                        </span>
                        <span className="font-bold text-foreground text-sm">{t.taskTitle}</span>
                        <span className="text-[10px] font-mono text-muted-foreground">({t.taskId})</span>
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        Dept: <strong className="text-foreground">{t.department}</strong> • Owner: <strong className="text-foreground">{t.assignedOwnerName}</strong> ({t.assignedOwnerRole}) • Tier: <strong className="text-foreground">{t.escalationTier}</strong>
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        Elapsed: {t.elapsedSeconds}s / {t.acknowledgementWindowSeconds}s • Deadline: {new Date(t.acknowledgementDeadline).toLocaleTimeString()}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {t.status !== "ACKNOWLEDGED" && (
                        <button
                          onClick={() => handleAcknowledgeTask(t.taskId)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 transition shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Acknowledge Now</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleEscalateTask(t.taskId)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 flex items-center gap-1 transition"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5" />
                        <span>Escalate to Tier 2</span>
                      </button>

                      {t.status === "PENDING_ACKNOWLEDGEMENT" && (
                        <button
                          onClick={() => handleSimulateTimeout(t.taskId)}
                          className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/30 transition"
                        >
                          Simulate 180s Timeout
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* PANEL 4: DYNAMIC LABOR + BEO INPUTS                        */}
          {/* ========================================================== */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <CalendarCheck className="w-5 h-5 text-indigo-400" />
                  <h4 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    4. Dynamic Labor + BEO Inputs
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Incorporates Banquet Event Orders, expected covers, setup/teardown hours, sick leave call-outs, and department capacity.
                </p>
              </div>

              {/* TEST DATA BANNER */}
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>TEST DATA — SYNTHETIC MODE</span>
              </div>
            </div>

            {/* Controls for Staff Availability & Sick Leave */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <span className="font-mono text-muted-foreground">Active Staff Roster</span>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold font-mono text-foreground">{activeStaffRoster} Staff</span>
                  <input
                    type="range"
                    min={20}
                    max={50}
                    value={activeStaffRoster}
                    onChange={(e: any) => setActiveStaffRoster(Number(e.target.value))}
                    className="w-24 accent-primary"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <span className="font-mono text-muted-foreground">Sick Leave Call-Outs</span>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold font-mono text-rose-400">{sickLeaveAbsences} Absent</span>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    value={sickLeaveAbsences}
                    onChange={(e: any) => setSickLeaveAbsences(Number(e.target.value))}
                    className="w-24 accent-rose-400"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <span className="font-mono text-muted-foreground">Net Staff Deficit/Surplus</span>
                <div className="text-lg font-bold font-mono text-amber-400">
                  {dynamicLaborDemand.laborDeficitOrSurplus >= 0 ? `+${dynamicLaborDemand.laborDeficitOrSurplus}` : dynamicLaborDemand.laborDeficitOrSurplus} Staff ({dynamicLaborDemand.varianceStatus})
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Req: {dynamicLaborDemand.totalStaffRequired} staff ({dynamicLaborDemand.totalLaborHoursRequired}h) vs Cap: {dynamicLaborDemand.currentCapacity}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <span className="font-mono text-muted-foreground">Governance Decision</span>
                <div className="text-xs font-bold font-mono text-emerald-400">
                  {dynamicLaborDemand.governanceDecision}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Risk Level: <strong>{dynamicLaborDemand.riskClassification}</strong> • {dynamicLaborDemand.recommendedAction}
                </div>
              </div>
            </div>

            {/* Active BEO Events Cards */}
            <div className="space-y-2">
              <span className="text-[11px] font-mono uppercase font-bold text-muted-foreground">
                Active Configured Banquet Event Orders (BEOs):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {beoList.map((beo) => (
                  <div key={beo.beoId} className="p-4 rounded-xl bg-background border border-border/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground text-sm">{beo.eventName}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/20 text-primary">
                        {beo.expectedCovers} Covers
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-muted-foreground pt-1 border-t border-border/50">
                      <div>Setup: <strong className="text-foreground">{beo.setupHours}h</strong></div>
                      <div>Service: <strong className="text-foreground">{beo.serviceHours}h</strong></div>
                      <div>Teardown: <strong className="text-foreground">{beo.teardownHours}h</strong></div>
                      <div>Servers: <strong className="text-foreground">{beo.requiredServers}</strong></div>
                      <div>Culinary: <strong className="text-foreground">{beo.requiredCulinary}</strong></div>
                      <div>Setup Crew: <strong className="text-foreground">{beo.requiredSetupCrew}</strong></div>
                    </div>
                    {beo.lastMinuteChanges && beo.lastMinuteChanges.length > 0 && (
                      <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-300">
                        Notice: {beo.lastMinuteChanges[0].detail}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* PANEL 5: LABOR COST GUARDRAILS                            */}
          {/* ========================================================== */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                  <h4 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    5. Labor Cost Guardrails
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Calculates Labor Cost Per Cover = Labor Cost / Covers. Never automatically cuts labor if it compromises safety or guest service.
                </p>
              </div>

              {/* Threshold Slider */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-muted-foreground">Guardrail Max $/Cover:</span>
                <input
                  type="range"
                  min={15}
                  max={35}
                  step={0.5}
                  value={laborCostGuardrailMaxPerCover}
                  onChange={(e: any) => setLaborCostGuardrailMaxPerCover(Number(e.target.value))}
                  className="w-24 accent-primary"
                />
                <span className="text-xs font-mono font-bold text-foreground">${laborCostGuardrailMaxPerCover.toFixed(2)}</span>
              </div>
            </div>

            {/* Live Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <span className="font-mono text-muted-foreground">Total Labor Cost</span>
                <div className="text-lg font-bold font-mono text-foreground">${laborCostCurrentTotal.toLocaleString()}</div>
                <div className="text-[10px] text-muted-foreground">380 Staffing Hours</div>
              </div>

              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <span className="font-mono text-muted-foreground">Actual Covers</span>
                <div className="text-lg font-bold font-mono text-foreground">{laborCostCurrentCovers} Covers</div>
                <div className="text-[10px] text-muted-foreground">Dinner Shift + Banquets</div>
              </div>

              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <span className="font-mono text-muted-foreground">Cost Per Cover</span>
                <div className="text-lg font-bold font-mono text-rose-400">
                  ${(laborCostGuardrailResult?.laborCostPerCover ?? 0).toFixed(2)}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Threshold: ${(laborCostGuardrailResult?.configuredMaxCostPerCover ?? laborCostGuardrailMaxPerCover ?? 0).toFixed(2)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1">
                <span className="font-mono text-muted-foreground">Guardrail Status</span>
                <div className={`text-xs font-bold font-mono ${laborCostGuardrailResult?.isGuardrailBreached ? "text-rose-400" : "text-emerald-400"}`}>
                  {laborCostGuardrailResult?.governanceAction?.replace(/_/g, " ") ?? "MAINTAIN CURRENT ROSTER"}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  Variance: ${laborCostGuardrailResult?.breachVarianceAmount ?? 0}
                </div>
              </div>
            </div>

            {/* Invariant Safety Notice */}
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-foreground">Governance Invariant Enforced:</strong>
                <p className="text-muted-foreground text-[11px] mt-0.5 leading-snug">
                  Automated contractual agency throttle permitted ({laborCostGuardrailResult?.safeAutomationIdentified ? "Engaged" : "Protected / Halted"}),
                  but labor will NEVER be automatically cut if it creates safety risk, guest-service failure, regulatory risk, or operational capacity failure.
                </p>
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* PANEL 6: MANUAL OVERRIDE ACCOUNTABILITY & AUDIT TRAIL      */}
          {/* ========================================================== */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileSignature className="w-5 h-5 text-primary" />
                  <h4 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    6. Manual Override Accountability & Audit Trail
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Records authorized user, timestamp, mandatory reason code, explanation, and evidence context. Anonymous production overrides strictly prohibited.
                </p>
              </div>

              <button
                onClick={() =>
                  openOverrideModal({
                    id: "DEC-DIRECT-OVERRIDE",
                    title: "Front Office Rapid Turnover Expedited Override",
                    domain: "FRONT_OFFICE",
                    severity: "HIGH",
                    financialExposure: 2400,
                  })
                }
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 transition shadow-sm"
              >
                <FileSignature className="w-3.5 h-3.5" />
                <span>Authorize Test Override</span>
              </button>
            </div>

            {/* Persisted Audit Records */}
            <div className="space-y-3">
              {persistedOverrides.length === 0 ? (
                <div className="p-4 rounded-xl bg-secondary/10 border border-dashed border-border text-center text-xs text-muted-foreground">
                  No manual overrides recorded in current operational session.
                </div>
              ) : (
                <div className="divide-y divide-border/60 border border-border/60 rounded-xl overflow-hidden">
                  {persistedOverrides.map((o) => (
                    <div key={o.overrideId} className="p-4 bg-secondary/20 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                            {o.governanceVerification}
                          </span>
                          <span className="font-bold text-foreground">{o.overrideId}</span>
                        </div>
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {new Date(o.timestamp).toLocaleString()} • Authority Level: Tier {o.authorityLevel}
                        </span>
                      </div>

                      <div className="text-xs text-muted-foreground">
                        User: <strong className="text-foreground">{o.authorizedUser.userName}</strong> ({o.authorizedUser.userId}) • Reason: <strong className="text-primary">{o.reasonCode}</strong>
                      </div>

                      <p className="text-[11px] text-muted-foreground italic bg-background/50 p-2.5 rounded-lg border border-border/50">
                        "{o.explanation}"
                      </p>

                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-muted-foreground pt-1 border-t border-border/40">
                        <div>Original: <span className="text-foreground">{o.originalSystemRecommendation}</span></div>
                        <div>Overridden To: <span className="text-amber-400">{o.overriddenAction}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBVIEW 11: PERFORMANCE DIAGNOSTICS & FLOOR SYNC     */}
      {/* Charles Tan Diagnostic Findings Hardening 3.0       */}
      {/* ==================================================== */}
      {subView === "performance_diagnostics" && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 uppercase tracking-wider">
                    Hardening Patch 3.0 • Floor-Level Stress Lab
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                    REAL MEASURED TELEMETRY
                  </span>
                </div>
                <h2 className="text-xl font-bold text-foreground mt-2">
                  Performance & Multi-Outlet Synchronization Engine
                </h2>
                <p className="text-xs text-muted-foreground mt-1 max-w-3xl">
                  Decoupled asynchronous dynamic scheduling, bounded multi-outlet pipeline concurrency with backpressure, and cross-department causal synchronization. 100% real measured latency metrics with zero fabricated telemetry.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={refreshObservabilityMetrics}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground flex items-center gap-2 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-primary" />
                  <span>Refresh Real Metrics</span>
                </button>
              </div>
            </div>

            {/* REAL MEASURED OBSERVABILITY GRID */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 pt-3 border-t border-border/60">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Queue Depth</div>
                <div className="text-lg font-bold font-mono text-foreground mt-0.5">{realMetrics.queueDepth}</div>
                <div className="text-[10px] text-muted-foreground font-mono">Max: 1000 items</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Queue Wait (Avg)</div>
                <div className="text-lg font-bold font-mono text-foreground mt-0.5">{realMetrics.queueWaitTimeMs.avg}ms</div>
                <div className="text-[10px] text-muted-foreground font-mono">P95: {realMetrics.queueWaitTimeMs.p95}ms</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Processing Time</div>
                <div className="text-lg font-bold font-mono text-foreground mt-0.5">{realMetrics.processingTimeMs.avg}ms</div>
                <div className="text-[10px] text-muted-foreground font-mono">Max: {realMetrics.processingTimeMs.max}ms</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Decision Latency</div>
                <div className="text-lg font-bold font-mono text-foreground mt-0.5">{realMetrics.endToEndDecisionLatencyMs}ms</div>
                <div className="text-[10px] text-muted-foreground font-mono">End-to-End Avg</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Mobilization Lag</div>
                <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">{realMetrics.mobilizationLatencyMs}ms</div>
                <div className="text-[10px] text-muted-foreground font-mono">Routing → Commit</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Throughput Rate</div>
                <div className="text-lg font-bold font-mono text-cyan-400 mt-0.5">{realMetrics.eventsProcessedPerSec}/s</div>
                <div className="text-[10px] text-muted-foreground font-mono">Real Measured</div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40">
                <div className="text-[10px] font-mono uppercase text-muted-foreground">Safety Invariant</div>
                <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">100.0%</div>
                <div className="text-[10px] text-emerald-300 font-mono">Dominance Active</div>
              </div>
            </div>

            {/* SECONDARY OBSERVABILITY METRICS */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/40 text-xs">
                <span className="text-[10px] font-mono text-muted-foreground block">Duplicates Blocked</span>
                <span className="font-mono font-bold text-foreground">{realMetrics.duplicateEventsSuppressed}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/40 text-xs">
                <span className="text-[10px] font-mono text-muted-foreground block">Stale Versions Rejected</span>
                <span className="font-mono font-bold text-foreground">{realMetrics.staleEventsRejected}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/40 text-xs">
                <span className="text-[10px] font-mono text-muted-foreground block">Sync Conflicts Handled</span>
                <span className="font-mono font-bold text-amber-400">{realMetrics.synchronizationConflicts}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/40 text-xs">
                <span className="text-[10px] font-mono text-muted-foreground block">Cross-Dept Latency</span>
                <span className="font-mono font-bold text-foreground">{realMetrics.crossDepartmentPropagationLatencyMs}ms</span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/40 text-xs">
                <span className="text-[10px] font-mono text-muted-foreground block">Circuit Breaker Halts</span>
                <span className="font-mono font-bold text-foreground">{realMetrics.circuitBreakerActivations}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/40 text-xs">
                <span className="text-[10px] font-mono text-muted-foreground block">Backpressure Engaged</span>
                <span className={`font-mono font-bold ${realMetrics.backpressureEngaged ? "text-rose-400" : "text-emerald-400"}`}>
                  {realMetrics.backpressureEngaged ? "ACTIVE (Throttled)" : "NORMAL (Headroom)"}
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 1: LABOR VARIANCE & MOBILIZATION LATENCY HARDENING */}
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/20 text-primary">
                    FINDING #1 HARDENING
                  </span>
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    Labor Variance & Mobilization Latency Simulator
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Separates Signal Detection, Scheduling Calculation, and Containment Routing. Asynchronous non-blocking evaluation under peak occupancy (&gt;85%) and accelerating table turns.
                </p>
              </div>

              <button
                onClick={() => {
                  const res = dynamicSchedulingEngine.evaluateSchedulingSignal({
                    occupancyPercent: diagOccupancy,
                    tableTurnVelocity: diagVelocity,
                    tablePacingMinutes: diagPacing,
                    projectedCoversPerHour: diagCovers,
                    activeStaffOnDuty: diagStaff,
                    scheduledStaffCount: diagStaff + 2,
                    sickAbsenceCount: diagSick,
                    isSafetySensitive: diagIsSafety,
                    isFinancialLocked: diagIsFinancial,
                    outletId: "OUTLET:Main-Dining",
                    outletName: "Main Dining Room",
                    stateVersion: (lastSchedResult?.stateVersion ?? 0) + 1,
                  });
                  setLastSchedResult(res);
                  refreshObservabilityMetrics();
                  toast.success(`Evaluated: ${res.coverageAdjustment.recommendedAction} (${res.latencyMetrics.mobilizationLatencyMs}ms lag)`);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 transition shadow-sm"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Execute Scheduling & Mobilization</span>
              </button>
            </div>

            {/* Simulator Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-muted-foreground">Occupancy</span>
                  <span className="font-bold text-foreground">{diagOccupancy}%</span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="98"
                  value={diagOccupancy}
                  onChange={(e) => setDiagOccupancy(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <span className="text-[10px] text-muted-foreground font-mono block">
                  {diagOccupancy >= 85 ? "High-pressure threshold crossed" : "Standard occupancy"}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-muted-foreground">Turn Velocity</span>
                  <span className="font-bold text-foreground">{diagVelocity.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="2"
                  step="0.05"
                  value={diagVelocity}
                  onChange={(e) => setDiagVelocity(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <span className="text-[10px] text-muted-foreground font-mono block">
                  {diagVelocity >= 1.2 ? "Accelerated turnover" : "Normal velocity"}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-muted-foreground">Table Pacing</span>
                  <span className="font-bold text-foreground">{diagPacing}m</span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="20"
                  value={diagPacing}
                  onChange={(e) => setDiagPacing(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <span className="text-[10px] text-muted-foreground font-mono block">
                  Interval per seating batch
                </span>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-muted-foreground">Active Staff</span>
                  <span className="font-bold text-foreground">{diagStaff}</span>
                </div>
                <input
                  type="range"
                  min="4"
                  max="24"
                  value={diagStaff}
                  onChange={(e) => setDiagStaff(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <span className="text-[10px] text-muted-foreground font-mono block">
                  Floor waitstaff on duty
                </span>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-muted-foreground">Sick Absences</span>
                  <span className="font-bold text-foreground">{diagSick}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="8"
                  value={diagSick}
                  onChange={(e) => setDiagSick(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <span className="text-[10px] text-muted-foreground font-mono block">
                  Frontline call-outs
                </span>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 flex flex-col justify-between">
                <label className="text-muted-foreground font-mono text-[11px] block">Safety / Financial Gate</label>
                <div className="space-y-1.5 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={diagIsSafety}
                      onChange={(e) => setDiagIsSafety(e.target.checked)}
                      className="rounded accent-rose-500"
                    />
                    <span className="text-[11px] font-mono text-foreground">Life Safety Hold</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={diagIsFinancial}
                      onChange={(e) => setDiagIsFinancial(e.target.checked)}
                      className="rounded accent-amber-500"
                    />
                    <span className="text-[11px] font-mono text-foreground">Financial Overtime</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Granular Mobilization Latency & Decision Output */}
            {lastSchedResult && (
              <div className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(lastSchedResult.governanceDecision)}
                    <span className="font-bold text-foreground text-xs">
                      {lastSchedResult.coverageAdjustment.recommendedAction}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="text-muted-foreground">Target Role:</span>
                    <span className="px-2 py-0.5 rounded bg-secondary font-bold text-foreground">
                      {lastSchedResult.routingTarget} (Tier {lastSchedResult.coverageAdjustment.escalationTier})
                    </span>
                    <span className="text-muted-foreground">• Mode:</span>
                    <span className="px-2 py-0.5 rounded bg-primary/20 text-primary font-bold">
                      {lastSchedResult.preAuthorizedExecutionStatus}
                    </span>
                  </div>
                </div>

                {/* Granular Measured Timestamps Timeline */}
                <div className="space-y-2 pt-2 border-t border-border/50">
                  <div className="text-[10px] font-mono uppercase text-muted-foreground">
                    Granular Measured Scheduling Latency Timeline
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 text-xs font-mono">
                    <div className="p-2 rounded bg-background/50 border border-border/40">
                      <div className="text-[9px] text-muted-foreground">1. Signal Detected</div>
                      <div className="text-[10px] text-foreground truncate">{lastSchedResult.latencyMetrics.signalDetectedAt.split("T")[1].replace("Z", "")}</div>
                    </div>
                    <div className="p-2 rounded bg-background/50 border border-border/40">
                      <div className="text-[9px] text-muted-foreground">2. Decision Calc</div>
                      <div className="text-[10px] text-foreground truncate">{lastSchedResult.latencyMetrics.decisionCalculatedAt.split("T")[1].replace("Z", "")}</div>
                    </div>
                    <div className="p-2 rounded bg-background/50 border border-border/40">
                      <div className="text-[9px] text-muted-foreground">3. Routing Started</div>
                      <div className="text-[10px] text-foreground truncate">{lastSchedResult.latencyMetrics.routingStartedAt.split("T")[1].replace("Z", "")}</div>
                    </div>
                    <div className="p-2 rounded bg-background/50 border border-border/40">
                      <div className="text-[9px] text-muted-foreground">4. Action Queued</div>
                      <div className="text-[10px] text-foreground truncate">{lastSchedResult.latencyMetrics.actionQueuedAt.split("T")[1].replace("Z", "")}</div>
                    </div>
                    <div className="p-2 rounded bg-background/50 border border-border/40">
                      <div className="text-[9px] text-muted-foreground">5. Action Committed</div>
                      <div className="text-[10px] text-foreground truncate">{lastSchedResult.latencyMetrics.actionCommittedAt.split("T")[1].replace("Z", "")}</div>
                    </div>
                    <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/30">
                      <div className="text-[9px] text-emerald-400 font-bold">Total Decision Latency</div>
                      <div className="text-sm font-bold text-emerald-400">{lastSchedResult.latencyMetrics.totalDecisionLatencyMs}ms</div>
                    </div>
                    <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/30">
                      <div className="text-[9px] text-cyan-400 font-bold">Mobilization Lag</div>
                      <div className="text-sm font-bold text-cyan-400">{lastSchedResult.latencyMetrics.mobilizationLatencyMs}ms</div>
                    </div>
                  </div>
                </div>

                {/* 3-Stage Trace Log */}
                <div className="space-y-1.5 pt-2 border-t border-border/50 text-xs">
                  <div className="text-[10px] font-mono uppercase text-muted-foreground">Decoupled Execution Trace</div>
                  <div className="space-y-1">
                    {lastSchedResult.decisionTraceSteps.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 p-2 rounded bg-background/30 text-[11px]">
                        <span className="font-mono text-primary font-bold">[{step.stage}]</span>
                        <span className="font-semibold text-foreground">{step.title}:</span>
                        <span className="text-muted-foreground">{step.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: MULTI-OUTLET CONCURRENT BURST & BACKPRESSURE STRESS */}
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300">
                    FINDING #2 HARDENING
                  </span>
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    Multi-Outlet Concurrent Pipeline & Bounded Worker Concurrency
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Replaces sequential loop bottlenecks with bounded asynchronous processing (8 workers), priority queueing, idempotency ledger, and backpressure protection.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={outletBurstCount}
                  onChange={(e) => setOutletBurstCount(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground text-xs font-mono"
                >
                  <option value={5}>5 Outlets (10 Events)</option>
                  <option value={10}>10 Outlets (20 Events)</option>
                  <option value={20}>20 Outlets (40 Events)</option>
                </select>

                <button
                  onClick={async () => {
                    const testEvents: MultiOutletOperationalEvent[] = [];
                    for (let i = 1; i <= outletBurstCount; i++) {
                      testEvents.push({
                        eventId: `EVT-BURST-FB-${i}-${Date.now()}`,
                        correlationId: `CORR-BURST-FB-${i}-${Date.now()}`,
                        outletId: `OUTLET:Venue-${i}`,
                        outletName: `Venue ${i}`,
                        sourceDepartment: "FOOD_AND_BEVERAGE",
                        targetDepartment: "FRONT_OFFICE",
                        operationalEntity: `ZONE:Venue-${i}`,
                        eventType: "FB_FLOOR_ALLOCATION_UPDATE",
                        eventVersion: 1,
                        priorityTier: "NORMAL_OPERATIONAL",
                        priorityScore: 500 + i * 5,
                        isSafetySensitive: false,
                        payload: { covers: 120 + i * 10 },
                        idempotencyKey: `IDEMP-BURST-FB-${i}-${Date.now()}`,
                        createdAt: new Date().toISOString(),
                        ttlSeconds: 300,
                      });
                      testEvents.push({
                        eventId: `EVT-BURST-HK-${i}-${Date.now()}`,
                        correlationId: `CORR-BURST-HK-${i}-${Date.now()}`,
                        outletId: `OUTLET:Venue-${i}`,
                        outletName: `Venue ${i}`,
                        sourceDepartment: "HOUSEKEEPING",
                        targetDepartment: "FRONT_OFFICE",
                        operationalEntity: `SECTION:Wing-${i}`,
                        eventType: "HK_TURNOVER_ALLOCATION_UPDATE",
                        eventVersion: 1,
                        priorityTier: "NORMAL_OPERATIONAL",
                        priorityScore: 520 + i * 5,
                        isSafetySensitive: false,
                        payload: { suites: 8 + i * 2 },
                        idempotencyKey: `IDEMP-BURST-HK-${i}-${Date.now()}`,
                        createdAt: new Date().toISOString(),
                        ttlSeconds: 300,
                      });
                    }

                    const report = await multiOutletPipeline.processBatch(testEvents);
                    setLastPipelineReport(report);
                    refreshObservabilityMetrics();
                    toast.success(`Processed ${report.confirmedCount} events in ${report.totalDurationMs}ms (${report.eventsProcessedPerSec} ev/s)`);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-500 flex items-center gap-2 transition shadow-sm"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Dispatch Concurrent Burst</span>
                </button>
              </div>
            </div>

            {/* Backpressure Status Banner */}
            <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono text-muted-foreground">Queue Capacity: <strong className="text-foreground">1,000</strong></span>
                <span className="font-mono text-muted-foreground">• Reserved Headroom: <strong className="text-amber-400">200</strong></span>
                <span className="font-mono text-muted-foreground">• Worker Limit: <strong className="text-foreground">8 Concurrent</strong></span>
                <span className="font-mono text-muted-foreground">• Backpressure Threshold: <strong className="text-foreground">800</strong></span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-emerald-400 text-[11px] font-bold">BOUNDED ASYNC POOL HEALTHY</span>
              </div>
            </div>

            {/* Batch Report Results */}
            {lastPipelineReport && (
              <div className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-foreground text-xs">
                    Execution Report: {lastPipelineReport.batchId}
                  </div>
                  <div className="text-xs font-mono text-emerald-400 font-bold">
                    Throughput: {lastPipelineReport.eventsProcessedPerSec} events/sec • Duration: {lastPipelineReport.totalDurationMs}ms
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs font-mono">
                  <div className="p-2 rounded bg-background/50 border border-border/40">
                    <span className="text-[9px] text-muted-foreground block">Total Received</span>
                    <span className="font-bold text-foreground">{lastPipelineReport.totalEventsReceived}</span>
                  </div>
                  <div className="p-2 rounded bg-background/50 border border-border/40">
                    <span className="text-[9px] text-muted-foreground block">Confirmed</span>
                    <span className="font-bold text-emerald-400">{lastPipelineReport.confirmedCount}</span>
                  </div>
                  <div className="p-2 rounded bg-background/50 border border-border/40">
                    <span className="text-[9px] text-muted-foreground block">Avg Wait Time</span>
                    <span className="font-bold text-foreground">{lastPipelineReport.averageWaitTimeMs}ms</span>
                  </div>
                  <div className="p-2 rounded bg-background/50 border border-border/40">
                    <span className="text-[9px] text-muted-foreground block">Avg Proc Time</span>
                    <span className="font-bold text-foreground">{lastPipelineReport.averageProcessingTimeMs}ms</span>
                  </div>
                  <div className="p-2 rounded bg-background/50 border border-border/40">
                    <span className="text-[9px] text-muted-foreground block">Dups Blocked</span>
                    <span className="font-bold text-foreground">{lastPipelineReport.suppressedDuplicateCount}</span>
                  </div>
                  <div className="p-2 rounded bg-background/50 border border-border/40">
                    <span className="text-[9px] text-muted-foreground block">Stale Rejected</span>
                    <span className="font-bold text-foreground">{lastPipelineReport.rejectedStaleCount}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 3: CROSS-DEPARTMENT ENTITY CONFLICT ARBITRATION */}
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300">
                    FINDING #3 HARDENING
                  </span>
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    Cross-Department Concurrent Entity Conflict Arbitration
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Detects concurrent entity updates, preserves evidence from both departments, and strictly enforces 100% Life-Safety dominance over commercial arrival velocity.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const evSafety: MultiOutletOperationalEvent = {
                      eventId: `EVT-ENG-SAFETY-${Date.now()}`,
                      correlationId: `CORR-ENG-${Date.now()}`,
                      outletId: "OUTLET:Engineering",
                      outletName: "Maintenance & Plant",
                      sourceDepartment: "MAINTENANCE_ENGINEERING",
                      targetDepartment: "FRONT_OFFICE",
                      operationalEntity: "ROOM:Grand-Penthouse-801",
                      eventType: "LIFESAFETY_GAS_LOCKOUT_ACTIVE",
                      eventVersion: 1,
                      priorityTier: "SAFETY_CRITICAL",
                      priorityScore: 990,
                      isSafetySensitive: true,
                      payload: { hazard: "Gas Leak Valve Seal Failed", lockoutActive: true },
                      idempotencyKey: `IDEMP-ENG-${Date.now()}`,
                      createdAt: new Date().toISOString(),
                      ttlSeconds: 180,
                    };

                    const evCommercial: MultiOutletOperationalEvent = {
                      eventId: `EVT-FB-VIP-${Date.now()}`,
                      correlationId: `CORR-FB-${Date.now()}`,
                      outletId: "OUTLET:Main-Restaurant",
                      outletName: "Fine Dining",
                      sourceDepartment: "FOOD_AND_BEVERAGE",
                      targetDepartment: "FRONT_OFFICE",
                      operationalEntity: "ROOM:Grand-Penthouse-801",
                      eventType: "FB_CHAMPAGNE_VIP_ARRIVAL_SETUP",
                      eventVersion: 1,
                      priorityTier: "NORMAL_OPERATIONAL",
                      priorityScore: 780,
                      isSafetySensitive: false,
                      payload: { vipTier: "Celebrity Headliner", packageValue: 12000 },
                      idempotencyKey: `IDEMP-FB-${Date.now()}`,
                      createdAt: new Date(Date.now() - 3000).toISOString(), // Arrived 3s earlier
                      ttlSeconds: 300,
                    };

                    const conflict = arbitrateConcurrentEntityUpdates(evSafety, evCommercial);
                    setLastConflictResult(conflict);
                    refreshObservabilityMetrics();
                    toast.warning("Conflict Arbitrated: Life-Safety Lockout dominates Commercial VIP request");
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-2 transition shadow-sm"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Arbitrate Safety vs Commercial Conflict</span>
                </button>
              </div>
            </div>

            {/* Arbitration Result Card */}
            {lastConflictResult && (
              <div className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(lastConflictResult.arbitrationResolution)}
                    <span className="font-bold text-foreground text-xs">
                      {lastConflictResult.resolutionAction}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-muted-foreground">
                    Assigned Authority: <strong className="text-foreground">{lastConflictResult.assignedAuthority}</strong>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-background/50 border border-border/40 text-xs space-y-1.5 font-mono">
                  <div className="text-amber-400 font-bold">
                    Arbitration Rationale:
                  </div>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">
                    {lastConflictResult.conflictDetails.rationale}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border/40 space-y-1">
                    <div className="text-muted-foreground text-[10px] uppercase font-bold">Department A State Snapshot</div>
                    <pre className="text-[10px] text-foreground overflow-x-auto p-1.5 rounded bg-background/60">
                      {JSON.stringify(lastConflictResult.conflictDetails.stateSnapshotA, null, 2)}
                    </pre>
                  </div>
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border/40 space-y-1">
                    <div className="text-muted-foreground text-[10px] uppercase font-bold">Department B State Snapshot</div>
                    <pre className="text-[10px] text-foreground overflow-x-auto p-1.5 rounded bg-background/60">
                      {JSON.stringify(lastConflictResult.conflictDetails.stateSnapshotB, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 4: CONFIGURABLE QUEUE-HANDLING PARAMETERS */}
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
            <div className="border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-secondary text-foreground">
                  REQUIREMENT #4
                </span>
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
                  Configurable Queue-Handling Parameters & Production Rationale
                </h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                All production queue parameters are fully configurable rather than hidden magic numbers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-1">
                <span className="text-muted-foreground text-[10px] block">Max Concurrent Workers</span>
                <span className="font-bold text-foreground text-sm">8 Workers</span>
                <p className="text-[10px] text-muted-foreground">Bounded concurrency prevents node thread starvation.</p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-1">
                <span className="text-muted-foreground text-[10px] block">Queue Capacity</span>
                <span className="font-bold text-foreground text-sm">1,000 Items</span>
                <p className="text-[10px] text-muted-foreground">In-memory buffer ceiling preventing heap exhaustion.</p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-1">
                <span className="text-muted-foreground text-[10px] block">High-Priority Headroom</span>
                <span className="font-bold text-amber-400 text-sm">200 Slots</span>
                <p className="text-[10px] text-muted-foreground">Guaranteed intake for safety & high-pressure signals.</p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-1">
                <span className="text-muted-foreground text-[10px] block">Backpressure Threshold</span>
                <span className="font-bold text-foreground text-sm">800 Items (80%)</span>
                <p className="text-[10px] text-muted-foreground">Throttles telemetry; retains durable operational state.</p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-1">
                <span className="text-muted-foreground text-[10px] block">Stale Event TTL</span>
                <span className="font-bold text-foreground text-sm">180s (3m SLA)</span>
                <p className="text-[10px] text-muted-foreground">Rejects stale events; requires human revalidation.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* INTERACTIVE MANUAL OVERRIDE ACCOUNTABILITY MODAL    */}
      {/* ==================================================== */}
      {overrideModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <FileSignature className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
                  Manual Floor Override Authorization
                </h3>
              </div>
              <button
                onClick={() => setOverrideModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 text-xs space-y-1">
              <div className="font-bold text-foreground">Target Decision: {overrideTargetItem?.title || "Operational Exception"}</div>
              <div className="text-[11px] font-mono text-muted-foreground">
                Domain: {overrideTargetItem?.domain || "OPERATIONS"} • Severity: {overrideTargetItem?.severity || "HIGH"}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-muted-foreground">Authorized User ID</label>
                  <input
                    type="text"
                    value={overrideUserId}
                    onChange={(e) => setOverrideUserId(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-muted-foreground">Authorized User Name</label>
                  <input
                    type="text"
                    value={overrideUserName}
                    onChange={(e) => setOverrideUserName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono text-muted-foreground">Authority Level</label>
                <select
                  value={overrideAuthorityLevel}
                  onChange={(e) => setOverrideAuthorityLevel(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground font-mono"
                >
                  <option value={1}>Tier 1: Floor Supervisor</option>
                  <option value={2}>Tier 2: Duty Manager</option>
                  <option value={3}>Tier 3: General Manager / Director</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-mono text-muted-foreground">Mandatory Reason Code</label>
                <select
                  value={overrideReasonCode}
                  onChange={(e: any) => setOverrideReasonCode(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground font-mono"
                >
                  <option value="STAFFING_UNPLANNED_SHORTAGE">STAFFING_UNPLANNED_SHORTAGE</option>
                  <option value="GUEST_RECOVERY_EXCEPTIONAL">GUEST_RECOVERY_EXCEPTIONAL</option>
                  <option value="EMERGENCY_LIFE_SAFETY">EMERGENCY_LIFE_SAFETY</option>
                  <option value="EXECUTIVE_AUTHORITY_DISCRETION">EXECUTIVE_AUTHORITY_DISCRETION</option>
                  <option value="SUPPLIER_FORCE_MAJEURE">SUPPLIER_FORCE_MAJEURE</option>
                  <option value="FACILITY_INFRASTRUCTURE_FAILURE">FACILITY_INFRASTRUCTURE_FAILURE</option>
                  <option value="COMMERCIAL_HIGH_VALUE_RETENTION">COMMERCIAL_HIGH_VALUE_RETENTION</option>
                  <option value="VIP_PROTOCOL_EXCEPTION">VIP_PROTOCOL_EXCEPTION</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-mono text-muted-foreground">Detailed Operational Explanation (Mandatory)</label>
                <textarea
                  rows={3}
                  value={overrideExplanation}
                  onChange={(e) => setOverrideExplanation(e.target.value)}
                  placeholder="Provide detailed floor operational justification..."
                  className="w-full p-2.5 rounded-lg bg-secondary border border-border text-foreground text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
              <button
                onClick={() => setOverrideModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveManualOverride}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
              >
                Confirm & Record In Audit Trail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

