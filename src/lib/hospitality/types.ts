export type OperationMode = "DEMO" | "REAL";

export type DecisionStatus =
  | "RECOMMEND"
  | "ESCALATE"
  | "HUMAN_OVERRIDE_REQUIRED"
  | "ABSTAIN"
  | "PENDING";

export type DemandInterpretation =
  | "NO_DEMAND"
  | "DELAYED_DEMAND"
  | "COMPRESSED_DEMAND"
  | "CONTEXTUAL_ANOMALY"
  | "DATA_QUALITY_ISSUE";

export type FailureModeCode =
  | "SIGNAL_FAILURE"
  | "CONTEXT_FAILURE"
  | "OWNERSHIP_FAILURE"
  | "AUTHORITY_FAILURE"
  | "PROCESS_FAILURE"
  | "DATA_SYNC_FAILURE"
  | "HUMAN_OVERRIDE"
  | "POLICY_EXCEPTION"
  | "VIP_GATE_BYPASS"
  | "SILO_CONFIDENCE_MISMATCH"
  | "PREMATURE_AUTOMATION"
  | "PHANTOM_INVENTORY"
  | "LABOR_OVERRUN_RISK"
  | "FINANCIAL_RECONCILIATION_LOCK"
  | "OVERBOOKING_CASCADE"
  | "MAINTENANCE_SAFETY_BREACH"
  | "MID_SHIFT_REVENUE_LEAKAGE"
  | "MULTI_CHANNEL_OVERRIDE_CONFLICT"
  | "DIGITAL_RUBBER_STAMPING_RISK"
  | "HIGH_VOLUME_GATE_BOTTLENECK"
  | "ALERT_FATIGUE_COMPOUNDING"
  | "OVERRIDE_LATENCY_BOTTLENECK"
  | "CROSS_DEPT_CONFLICT_DEADLOCK"
  | "CROSS_DEPARTMENT_RESOURCE_CONTENTION"
  | "SCARCE_LABOR_DEADLOCK"
  | "SIMULTANEOUS_CRITICAL_TTL_COLLISION";

export type OperationalGovernanceState =
  | "RECOMMEND"
  | "ESCALATE"
  | "HUMAN_OVERRIDE_REQUIRED"
  | "ABSTAIN"
  | "PENDING_HUMAN_DECISION"
  | "ESCALATION_TIMER_ACTIVE"
  | "ESCALATION_OVERDUE"
  | "RELEASE_BLOCKED"
  | "EVIDENCE_INVALID"
  | "AUTHORIZED_RELEASE"
  | "MONITOR"
  | "CLUSTERED"
  | "PERSISTENT"
  | "COMPOUNDING"
  | "CONFLICT_DETECTED"
  | "DEADLOCK_HUMAN_RESOLUTION_REQUIRED"
  | "SAFE_FALLBACK_APPLIED"
  | "RESOURCE_CONTENTION_DETECTED"
  | "AUTHORIZED_CONTAINMENT_AVAILABLE"
  | "CONTAINMENT_EXECUTED"
  | "ESCALATION_REQUIRED"
  | "HARD_STOP"
  | "RESOLVED";

export interface FailureModeRecord {
  code: FailureModeCode;
  title: string;
  signal: string;
  context: string;
  failureMode?: string;
  rootCause?: string;
  affectedDepartment: string;
  failedHandoff: string;
  decisionOwner: string;
  authorityOwner: string;
  authorityBoundary?: string;
  decisionState?: DecisionStatus;
  intervention: string;
  humanIntervention?: string;
  outcome: string;
  financialExposure: string;
  learning: string;
}

export interface DecisionTraceStep {
  stage:
    | "SIGNAL"
    | "CONTEXT"
    | "INTERPRETATION"
    | "CONFIDENCE"
    | "OWNERSHIP"
    | "AUTHORITY"
    | "DECISION_GATE"
    | "DECISION"
    | "HUMAN_INTERVENTION"
    | "ACTION"
    | "OUTCOME"
    | "FAILURE_MODE"
    | "FEEDBACK"
    | "LEARNING"
    | "RISK_VARIANCE"
    | "CONTAINMENT"
    | "HUMAN_ACTION"
    | "DECISION_REQUIRED"
    | "HUMAN_GATE"
    | "RESPONSE_TIMER"
    | "TIMEOUT"
    | "ESCALATION"
    | "AUTHORIZED_DECISION"
    | "CHECKLIST"
    | "CROSS_DEPARTMENT"
    | (string & {});
  title: string;
  detail: string;
  status?: "ok" | "warn" | "critical" | "blocked";
  action?: string;
  timestamp?: string;
  data?: Record<string, any>;
}

export interface DecisionTrace {
  id: string;
  caseId: string;
  caseTitle: string;
  timestamp: string;
  decisionStatus: DecisionStatus;
  confidenceScore: number;
  steps: DecisionTraceStep[];
}

export interface HumanJudgmentGateResult {
  decision_status: DecisionStatus;
  confidence_score: number;
  reason: string;
  evidence: string[];
  decision_owner: string;
  authority_owner: string;
  human_action_required: boolean;
  blockers: string[];
  mitigations: string[];
  relationshipCapital?: {
    equityPreserved: boolean;
    safeguardedAmount?: number;
    vipContext?: string;
  };
}

export interface DataQualityScore {
  overallScore: number;
  completenessPercent: number;
  freshnessMinutes: number;
  signalConsistencyScore: number;
  contextAvailabilityScore: number;
  confidenceDrivers: Array<{
    factor: string;
    status: "good" | "warn" | "bad";
    detail: string;
  }>;
}

export interface DynamicFinancialExposure {
  calculable: boolean;
  uncalculatedReason?: string;
  estimatedExposure: number;
  costOfInaction: number;
  interventionCost: number;
  recoveryWindowHours: number;
  potentialMarginLoss: number;
  laborOverrun: number;
  wasteVariance: number;
  relationshipCapitalPreserved?: number;
  guestCompensationExposure?: number;
  calculationBreakdown: Array<{
    factor: string;
    formula: string;
    amount: string;
  }>;
}

export interface CostOfInaction {
  estimatedCostOfInaction: number;
  interventionCost: number;
  interventionWindowHours: number;
  responseLatencyMinutes: number;
  expectedRecoveryAmount: number;
  guestImpact: {
    affectedGuestsCount: number;
    satisfactionDeclinePercent: number;
    churnRiskExposure: number;
    vipImpactCount: number;
  };
  marginImpact: {
    grossMarginLoss: number;
    laborOverrunAmount: number;
    wasteVarianceAmount: number;
    netExposure: number;
  };
  calculationBreakdown: Array<{
    factor: string;
    formula: string;
    amount: string;
  }>;
  tangibleCost?: number;
  intangibleCost?: number;
  recoveryHorizonHours?: number;
  reputationalRiskScore?: number;
  regulatoryFineEstimate?: number;
  customerChurnRisk?: string;
  marketTrustErosion?: string;
}

export interface OperationalFingerprint {
  organizationId: string;
  hotelName: string;
  isRealData: boolean;
  keyPersonDependencyScore?: number;
  siloFrictionIndex?: number;
  metrics: {
    decisionLatencyMinutes: number;
    handoffLatencyMinutes: number;
    roomReleaseLatencyMinutes: number;
    housekeepingVariabilityScore: number;
    maintenanceResponseLatencyMinutes: number;
    fbCapacityPressureIndex: number;
    wasteYieldVariancePercent: number;
    pickupPacingAccuracyPercent: number;
    overrideFrequencyPercent: number;
    exceptionFrequencyPercent: number;
    keyPersonDependencyScore?: number;
    siloFrictionIndex?: number;
  };
  recurringFailureModes: Array<{
    code: FailureModeCode;
    count: number;
    department: string;
    impactRating: "High" | "Medium" | "Low";
  }>;
  recurringHandoffFractures?: Array<{
    type: HandoffFractureType;
    count: number;
    departmentPair: string;
    impact: string;
  }>;
  recurringOwnershipGaps?: Array<{
    area: string;
    unresolvedOccurrences: number;
    authorityMismatch: string;
  }>;
  recurringRelationshipDependencies?: Array<{
    personOrRole: string;
    counterparty: string;
    criticality: "CRITICAL" | "HIGH" | "MEDIUM";
    institutionalizationStatus: string;
  }>;
  structuralWeaknesses?: string[];
  learnedBehaviorRules: string[];
  historicalTracesCount: number;
  lastUpdated: string;
}

export interface HospitalityCase {
  id: string;
  caseNumber: number;
  title: string;
  category:
    | "F&B Operations"
    | "Housekeeping & Front Office"
    | "Revenue & Pickup"
    | "Room Release & Maintenance"
    | "Reservations & Policy";
  subtitle: string;
  isDemo: boolean;
  baseline: {
    occupancyPercent: number;
    capacityPerHour?: number;
    turnaroundMinutes?: number;
    staffingTurnoverBasePercent?: number;
    historicalPickupPaceIndex?: number;
    pmsStatus?: string;
  };
  signals: {
    primarySignal: string;
    demandMetrics: string;
    variance: string;
    systemRawInterpretation: string;
  };
  context: {
    marketContext: string;
    rootCause: string;
    edgeCase: string;
    crossDepartmentDependency: string;
    contractualContext?: string;
  };
  reconciliationSignals?: {
    pmsStatus: string;
    housekeepingReadiness:
      | "CLEAN_VERIFIED"
      | "INSPECTION_PENDING"
      | "DEEP_CLEAN_REQUIRED"
      | "DIRTY";
    maintenanceStatus: "RESOLVED" | "OPEN_LOCKOUT" | "IN_PROGRESS" | "CLEAR";
    authorizedReleaseOwner: string;
  };
  evaluation: {
    gateResult: HumanJudgmentGateResult;
    failureModes: FailureModeRecord[];
    costOfInaction: CostOfInaction;
    decisionTrace: DecisionTrace;
  };
}

export type StressScenarioId =
  | "A_VIP_EXCEPTION"
  | "B_CROSS_DEPT_FAILURE"
  | "C_PREMATURE_AUTOMATION"
  | "D_PHANTOM_INVENTORY"
  | "E_BANQUET_CANCELLATION"
  | "F_NIGHT_AUDIT_GATE"
  | "G_OVERBOOKING_CASCADE"
  | "H_MAINTENANCE_ROOM_SQUEEZE"
  | "I_MIDSHIFT_FB_LEAKAGE"
  | "J_MULTI_CHANNEL_CONFLICT"
  | "K_DIGITAL_RUBBER_STAMPING"
  | "L_HIGH_VOLUME_HUMAN_GATE"
  | "M_ALERT_FATIGUE_COMPOUNDING"
  | "N_OVERRIDE_LATENCY_LOAD_BALANCING"
  | "O_CROSS_DEPT_CONFLICT_DEADLOCK"
  | "P_PEAK_CHECKIN_SURGE_MULTI_THREAD"
  | "Q_SCARCE_LABOR_DEADLOCK"
  | "R_SIMULTANEOUS_CRITICAL_TTL_COLLISION"
  | "S_FB_FO_COLLISION_WORKLOAD_HANDOFF"
  | "FAILURE_INJECTION"
  | "CUSTOM";

export type VipExceptionType =
  | "LEGITIMATE_CONTEXTUAL_EXCEPTION"
  | "UNAUTHORIZED_EXCEPTION"
  | "EMERGENCY_OVERRIDE"
  | "POLICY_VIOLATION";

export interface VipExceptionAudit {
  exceptionType: VipExceptionType;
  wasLegitimate: boolean;
  isLegitimate?: boolean;
  legitimacyAnalysis: string;
  whoHadAuthority: string;
  authorizedOwner?: string;
  wasRaciObtained: boolean;
  raciAuthorized?: boolean;
  gateBypassed: string;
  decisionGateBypassed?: string;
  downstreamDepartmentsAffected: string[];
  operationalAndFinancialImpact: string;
  recommendedGateState: DecisionStatus;
  wasHumanActionValid: boolean;
  validityAnalysis: string;
  floorAuditAnswers?: Array<{
    questionNumber: number;
    question: string;
    answer: string;
    status: "VALID" | "VIOLATION" | "NEUTRAL";
  }>;
  cascadingFriction?: Array<{
    stepNumber: number;
    department: string;
    event: string;
    frictionConsequence: string;
    financialVariance: string;
  }>;
  cascadeTimeline: Array<{
    stepNumber: number;
    department: string;
    event: string;
    frictionConsequence: string;
    financialVariance: string;
  }>;
}

export interface CrossDeptSilentFailureAudit {
  highConfidenceSilo: {
    department: string;
    telemetryConfidence: number;
    metricsTracked: string;
    status: string;
  };
  hiddenFailureSilo: {
    department: string;
    operationalDegradation: string;
    failureSeverity: "CRITICAL" | "HIGH" | "MEDIUM";
    lagLatencyMinutes: number;
    status: string;
  };
  siloConfidenceMismatchDetected: boolean;
  siloConflictIdentified?: boolean;
  hiddenFailureDetected?: boolean;
  fAndBTelemetryConfidence?: number;
  operationalConfidence?: number;
  affectedGuestTouchpoint: string;
  systemLevelRiskScore: number;
  operationalConfidenceDiscountPercent: number;
  coreInsight: string;
  escalationRequirement: string;
}

export interface PrematureAutomationAudit {
  anomalyType: string;
  evidencePersistence: "SUFFICIENT" | "INSUFFICIENT" | "ONE_OFF_ANOMALY" | "CONFLICTING";
  persistenceIntervalsObserved: number;
  persistenceIntervalsRequired: number;
  signalVolatilityPercent: number;
  automationThresholdMet: boolean;
  hardStopTriggered: boolean;
  stopReason: string;
  safeguardedCapitalExposure: number;
  oneOffAnomaly?: boolean;
  sufficientEvidence?: boolean;
  confidenceDegradationApplied?: boolean;
  distinctionMatrix: Array<{
    category: string;
    status: "PASS" | "FAIL" | "WARN";
    evidence: string;
  }>;
}

// TEST D: Phantom Inventory Trap Types
export type DistributionGateState =
  | "SAFE"
  | "MONITOR"
  | "ESCALATE"
  | "DISTRIBUTION_HARD_STOP"
  | "CONTROLLED_RELEASE";

export interface DistributionChannelStatus {
  channelName: string;
  channelType: "OTA" | "GDS" | "METASEARCH" | "BRAND_DIRECT";
  status: "HARD_STOP_ZEROED" | "SELLING_SUSPENDED" | "RESTRICTED_DIRECT_ONLY" | "ACTIVE";
  allocationBefore: number;
  allocationAfter: number;
  actionTimestamp: string;
}

export interface RefusedDecisionRecord {
  decisionType: "GUEST_RELOCATION" | "ROOM_UPGRADE" | "GUEST_COMPENSATION" | "ALTERNATIVE_ACCOMMODATION";
  title: string;
  rationale: string;
  routedToAuthority: string;
  authorityBoundaryRule: string;
}

export interface DutyManagerResolutionAction {
  routedToRole: string; // "Duty Manager & Front Office Director"
  decisionStatus: "PENDING_DUTY_MANAGER_DECISION" | "OVERRIDE_RECORDED" | "NOT_REQUIRED";
  dutyManagerActionSummary?: string;
  displacedGuestResolutions?: Array<{
    guestType: "VIP_TIER_1" | "CORPORATE_KEY" | "TRANSIENT";
    assignedResolution: "COMPLIMENTARY_SUITE_UPGRADE" | "PARTNER_HOTEL_WALK_WITH_AMENITY" | "DIRECT_RESCHEDULE";
    authorizedBy: string;
    compensationNotes: string;
  }>;
}

export interface PhantomInventoryAudit {
  pmsAvailableInventory: number;
  otaChannelInventory: number;
  discrepancySize: number;
  syncAgeMinutes: number;
  bookingVelocityPerHour: number;
  compressionLevelPercent: number;
  dataConfidencePercent: number;
  distributionRiskLevel: "LOW" | "MODERATE" | "HIGH" | "CRITICAL_OVERBOOKING_IMMOBILIZATION" | "CRITICAL";
  gateState: DistributionGateState;
  distributionGateState?: DistributionGateState;
  hardStopTriggered: boolean;
  controlledReleaseExecuted: boolean;
  containmentAction: string;
  safeguardedExposure: number;
  potentialWalkCost: number;
  reputationPenalty: number;
  responsibleRole: string;
  accountableRole: string;
  verificationSteps: string[];
  safetyBoundary?: {
    maxSyncAgeMinutes: number;
    maxDiscrepancyRooms: number;
    criticalCompressionPercent: number;
    criticalVelocityPerHour: number;
  };
  safetyBoundaryBreached?: boolean;
  breachTriggers?: string[];
  affectedDistributionChannels?: DistributionChannelStatus[];
  refusedDecisions?: RefusedDecisionRecord[];
  humanAuthorityAction?: DutyManagerResolutionAction;
  governancePrinciple?: string;
}

// TEST E: Banquet Cancellation Ripple Types
export type LaborDecisionAction =
  | "REMAIN_UNCHANGED"
  | "THROTTLE_PART_TIME"
  | "THROTTLE_AGENCY_LABOR"
  | "REALLOCATE"
  | "REALLOCATE_CORE_STAFF"
  | "ESCALATE_AUTHORIZATION"
  | "ESCALATE_FOR_AUTHORIZATION"
  | "MAINTAIN_CURRENT_ROSTER";

export interface PendingPurchaseOrder {
  poNumber: string;
  vendor: string;
  category: "Prime Meats / Butcher" | "Fresh Seafood" | "Dairy & Patisserie" | "Specialty Produce" | "Dry Goods & Beverages";
  amount: number;
  status: "FROZEN_PENDING_REVIEW" | "CANCELLED_NO_PENALTY" | "DELIVERED_UNAVOIDABLE" | "RELEASED_BY_OVERRIDE";
  deliveryWindowHours: number;
}

export interface KitchenPrepBatch {
  batchId: string;
  item: string;
  station: "Butchery & Larder" | "Sauce & Hot Kitchen" | "Pastry & Bakery" | "Cold Plating & Banquet Mise";
  plannedKg: number;
  costCommitted: number;
  action: "HALTED_UNSTARTED" | "DIVERTED_TO_BUFFET" | "FROZEN_FOR_BANQUET_RESERVE" | "COMPLETED_SALVAGE";
}

export interface BanquetDependencyStage {
  stage: "CANCELLATION" | "DEMAND_REDUCTION" | "LABOR" | "PROCUREMENT" | "PREP" | "PRIME_COST";
  title: string;
  status: "TRIGGERED" | "CONTAINED" | "MITIGATED" | "PROTECTED";
  metric: string;
  detail: string;
}

export interface BanquetCancellationAudit {
  expectedCovers: number;
  expectedCoversCancelled?: number;
  banquetRevenueLost: number;
  scheduledLaborHours: number;
  partTimeLaborHours: number;
  hourlyLaborRate: number;
  cancellationNoticeHours: number;
  unmanagedPrimeCostPercent: number;
  protectedPrimeCostPercent: number;
  laborExposureAvoided: number;
  perishableFoodExposure: number;
  alternativeOutletDemand: number;
  laborAction: LaborDecisionAction;
  laborDecisionAction?: LaborDecisionAction;
  agencyHoursCancelled?: number;
  coreHoursReallocated?: number;
  laborCostSaved?: number;
  contractualNoticeThresholdHours?: number;
  targetOutlets?: string[];
  actionSummary: string;
  serviceObligationsSafe: boolean;
  reallocationDepartment?: string;
  humanOverrideRequired: boolean;
  responsibleRole: string;
  accountableRole: string;
  primeCostSafeguarded: number;
  learningRule?: string;
  isMaterialCancellation?: boolean;
  materialityThresholdCovers?: number;
  materialityThresholdRevenue?: number;
  pendingPurchaseOrders?: PendingPurchaseOrder[];
  pendingPurchaseOrdersFrozen?: number;
  procurementExposurePrevented?: number;
  procurementHoldStatus?: "PO_FREEZE_DISPATCHED" | "NORMAL_ORDERING" | "OVERRIDDEN";
  prepScheduleStatus?: "PREP_HALTED_RECALIBRATED" | "ACTIVE_NORMAL" | "OVERRIDDEN_MANUAL";
  kitchenPrepBatches?: KitchenPrepBatch[];
  prepBatchesHaltedCount?: number;
  perishablePrepWasteMitigated?: number;
  dependencyChain?: BanquetDependencyStage[];
  humanManagerReviewAvailable?: boolean;
  managerOverrideExceptionApplied?: boolean;
  managerOverrideReason?: string;
  managerReviewerRole?: string;
}

// TEST F: Night Audit Discrepancy Gate Types
export type NightAuditReportingStatus =
  | "VERIFIED"
  | "PENDING_FINANCIAL_REVIEW"
  | "FINANCIAL_REPORTING_LOCK"
  | "VERIFIED_WITH_AUDIT_NOTE";

export interface NightAuditDiscrepancyAudit {
  posTotalRevenue: number;
  bankReconciledTotal: number;
  varianceAmount: number;
  variancePercent: number;
  approvedSafetyThresholdPercent: number;
  approvedSafetyMarginPercent?: number;
  maxToleranceAmount: number;
  unsettledTerminalCount: number;
  discrepancySeverity: "WITHIN_TOLERANCE" | "OUTSIDE_TOLERANCE" | "CRITICAL_UNEXPLAINED";
  reportingStatus: NightAuditReportingStatus;
  reportingLocked: boolean;
  executiveDashboardLocked?: boolean;
  reportingPermitted?: boolean;
  financialControllerOverride: boolean;
  overrideRequirement?: string;
  dataConfidence: number;
  lockReason: string;
  costOfInaction: number;
  responsibleRole: string;
  accountableRole: string;
  auditTrailNotes: string[];
  auditChecklist?: string[];
}

// TEST G: Phantom Walk-In / Overbooking Cascade Types
export interface AlternativeRelocationOption {
  hotelName: string;
  roomType: string;
  contractRate: number;
  availableRooms: number;
  distanceKm: number;
  transportIncluded: boolean;
  vipSuitability: "HIGH" | "MEDIUM" | "UNSUITABLE";
}

export interface OverbookingCascadeAudit {
  pmsCommittedPercent: number;
  physicalRoomsAvailable: number;
  otaInflowBacklog: number;
  unallocatedReservationsCount: number;
  vipArrivalEnRoute: boolean;
  vipGuestName: string;
  vipTier: string;
  vipLifetimeStays: number;
  relationshipEquityValue: number;
  distributionHardStopActive: boolean;
  automatedDistributionZeroed: boolean;
  automatedGuestDecisionsRefused: boolean;
  refusedAutomatedActions: string[];
  mandatoryHumanGateActive: boolean;
  availableAlternatives: AlternativeRelocationOption[];
  relocationExposureAmount: number;
  commercialWalkFines: number;
  safeguardedRelationshipValue: number;
  dutyManagerResolutionStatus: "PENDING_DUTY_MANAGER" | "DUTY_MANAGER_RESOLVED" | "AUTO_CONTAINED";
  dutyManagerDecision?: {
    action: "PARTNER_HOTEL_TRANSFER" | "EXECUTIVE_SUITE_UPGRADE" | "VOLUNTEER_COMMERCIAL_COMP";
    authorizedBy: string;
    targetFolio: string;
    notes: string;
    relationshipPreserved: boolean;
    compensationAmount: number;
  };
  responsibleRole: string;
  accountableRole: string;
}

// TEST H: Ghost Maintenance Room Squeeze Types
export interface GhostMaintenanceSqueezeAudit {
  roomNumber: string;
  engineeringStatus: "OUT_OF_ORDER_SAFETY_HOLD" | "PREVENTATIVE_MAINTENANCE" | "CLEARED_FOR_OCCUPANCY";
  hazardType: "HVAC_REFRIGERANT_LEAK" | "ELECTRICAL_ARCING_FAULT" | "PLUMBING_FLOOD_RISK" | "STRUCTURAL_BALCONY_CHECK";
  hazardSeverity: "LIFE_SAFETY_CRITICAL" | "HIGH_MAINTENANCE_LOCK" | "ROUTINE_INSPECTION";
  occupancyPressurePercent: number;
  unauthorizedOverrideAttempted: boolean;
  overrideAttemptedBy: string;
  overrideReason: string;
  checkInHardStopTriggered: boolean;
  keyCutBlocked: boolean;
  pmsReleaseBlocked: boolean;
  physicalSafetyClearanceProvided: boolean;
  engineeringSignoffEngineer?: string;
  checklistCompleted: boolean;
  checklistItems: Array<{ item: string; verified: boolean; certifiedBy?: string }>;
  commercialRevenueAtRisk: number;
  lifeSafetyLiabilitySafeguarded: number;
  authorityConflictDescription: string;
  releasePermitted: boolean;
  responsibleRole: string;
  accountableRole: string;
}

// TEST I: Mid-Shift F&B Revenue Leakage Types
export interface MidShiftCheckAgingRecord {
  checkNumber: string;
  tableNumber: string;
  serverName: string;
  openedMinutesAgo: number;
  itemCount: number;
  totalAmount: number;
  status: "OPEN_ACTIVE" | "AGING_OVER_THRESHOLD" | "CRITICAL_UNPOSTED";
  isComped: boolean;
  compAmount?: number;
  compReason?: string;
}

export interface MidShiftFbLeakageAudit {
  outletName: string;
  activeShift: string;
  coversServed: number;
  openChecksCount: number;
  unpostedChecksAgingMinutes: number;
  unpostedChecksAmount: number;
  managerCompsCount: number;
  managerCompsAmount: number;
  compPercentageOfShiftRevenue: number;
  safetyThresholdAgingMinutes: number;
  safetyThresholdCompPercent: number;
  midShiftVarianceAmount: number;
  escalationTriggered: boolean;
  escalatedBeforeShiftClose: boolean;
  escalatedToRole: string;
  posCompLockApplied: boolean;
  floorReconciliationRequired: boolean;
  checksDetail: MidShiftCheckAgingRecord[];
  fbDirectorOverrideApplied: boolean;
  fbDirectorNotes?: string;
  recoveredBeforeShiftCloseAmount: number;
  responsibleRole: string;
  accountableRole: string;
  varianceBreakdown: {
    agedUnpostedChecksCost: number;
    unauthorizedCompsCost: number;
    kitchenWalkoutExposure: number;
  };
}

// TEST J: Multi-Channel Override Conflict Types
export interface MultiChannelOverrideConflictAudit {
  otaSyncLatencyMinutes: number;
  pmsSyncUncertainty: boolean;
  phantomOverbookingCount: number;
  groupBlockReleasedRooms: number;
  netInventoryDeficit: number;
  distributionPressure: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  distributionHardStopTriggered: boolean;
  distributionChannelsZeroed: boolean;
  autoRecommendationSuppressed: boolean;
  suppressedRecommendations: string[];
  dutyManagerGateActive: boolean;
  dutyManagerEvaluationRecorded: boolean;
  guestLifetimeValueTierInput?: "VIP_TIER_1_ULTRA_HIGH" | "VIP_TIER_2_HIGH" | "CORPORATE_KEY_PREFERRED" | "TRANSIENT_STANDARD" | null;
  corporateContractValue?: number;
  loyaltyRelationshipValue?: number;
  guestPriorityContext?: string;
  credentialOnlyBypassAttempted?: boolean;
  credentialBypassBlocked?: boolean;
  dutyManagerAuthorizedAction?: "EXECUTIVE_PENTHOUSE_ALLOCATION" | "CHAUFFEUR_SAVOY_TRANSFER" | "VOLUNTARY_TRANSIENT_WALK_COMPENSATION" | "DIRECT_RESCHEDULE";
  dutyManagerDecisionNotes?: string;
  safeguardedRelationshipEquity: number;
  commercialWalkExposure: number;
  visualMotto: string; // "Hard-stop automated; guest relocation decision human-controlled."
  responsibleRole: string;
  accountableRole: string;
  distributionHardStopActive?: boolean;
  containmentState?: string;
  suppressedActionRules?: string[];
  humanDecisionGateActive?: boolean;
  motto?: string;
  resolutionStatus?: string;
  relationshipEquityPreserved?: boolean;
}

// TEST K: Digital Rubber-Stamping Risk Types
export interface DigitalRubberStampingAudit {
  roomNumber: string;
  roomInitialStatus: "OUT_OF_ORDER" | "OUT_OF_SERVICE";
  hazardType: string;
  hazardSeverity: "LIFE_SAFETY_CRITICAL" | "HIGH_MAINTENANCE_LOCK" | "ROUTINE_INSPECTION";
  occupancyPressurePercent: number;
  digitalEngineeringSignoff: boolean;
  engineeringSignoffTimestamp?: string;
  engineeringSignoffEngineer?: string;
  verificationMethodConfig: "CROSS_DEPARTMENT" | "PHYSICAL_CHECKLIST_EVIDENCE" | "BOTH";
  secondaryVerificationCompleted: boolean;
  physicalSafetyInspectionConducted: boolean;
  checklistCompleted: boolean;
  auditEvidencePhotoUploaded: boolean;
  auditEvidencePhotoUrl?: string;
  crossDepartmentVerifyingRole?: string;
  crossDepartmentVerifiedBy?: string;
  crossDepartmentTimestamp?: string;
  highOccupancyScrutinyMultiplier: number;
  frontDeskOverrideAttempted: boolean;
  frontDeskOverrideBlocked: boolean;
  roomFinalStatus: "OUT_OF_ORDER" | "CLEAN_RELEASE_AVAILABLE";
  releasePermitted: boolean;
  keyCutBlocked: boolean;
  pmsReleaseBlocked: boolean;
  credentialOnlyValidationDetected: boolean;
  safetyGateBlockedReason?: string;
  lifeSafetyLiabilitySafeguarded: number;
  commercialRevenueAtRisk: number;
  visualMotto: string; // "Credential validation ≠ physical safety validation."
  responsibleRole: string;
  accountableRole: string;
  roomReleaseStatus?: "BLOCKED_PENDING_SECONDARY_VERIFICATION" | "VERIFIED_SAFE_RELEASE_PERMITTED";
  roomStatusRemainsOutOfOrder?: boolean;
  keyCuttingBlocked?: boolean;
  containmentState?: string;
  scrutinyMultiplier?: number;
  motto?: string;
  frontDeskBypassBlocked?: boolean;
  // Physical Evidence Timestamp Integrity & Anti-Recycling fields
  maintenanceTicketId?: string;
  evidenceCreationTimestamp?: string;
  evidenceUploadTimestamp?: string;
  evidenceVerificationTimestamp?: string;
  evidenceRoomId?: string;
  evidenceRoomIdMatch?: boolean;
  evidenceMaintenanceTicketMatch?: boolean;
  evidencePredatesMaintenanceEvent?: boolean;
  evidenceTimestampInconsistent?: boolean;
  recycledEvidenceDetected?: boolean;
  evidenceIntegrityStatus?:
    | "VALID_VERIFIED"
    | "SUSPICIOUS_TIMESTAMP_PREDATES"
    | "SUSPICIOUS_TIMESTAMP_INCONSISTENT"
    | "ROOM_MISMATCH"
    | "RECYCLED_EVIDENCE"
    | "UNLINKED_MAINTENANCE_RECORD"
    | "VERIFIED"
    | "PREDATED"
    | "RECYCLED_HASH"
    | "TIMESTAMP_INCONSISTENT"
    | "INVALID";
  roomReleaseGatePassed?: boolean;
  roomReleaseGateBlockReason?: string;
  operationalState?: OperationalGovernanceState;
}

// TEST L: High-Volume Human Gate & Time-Bound Escalation Types
export type QueuePriority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface DecisionQueueItem {
  id: string;
  exceptionType: string;
  timestamp?: string;
  category?: string;
  description?: string;
  guestName?: string;
  guestTier?: string;
  guestLtvTier?: string;
  roomNumber?: string;
  severity?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  priority: QueuePriority;
  financialExposure: number;
  guestWaitTimeMinutes?: number;
  safetyRisk?: string;
  guestImpactScore?: number;
  safetyRiskScore?: number;
  interventionWindowMinutes: number;
  responseWindowMinutes: number;
  elapsedMinutes?: number;
  elapsedTimeMinutes: number;
  timeRemainingMinutes?: number;
  isOverdue?: boolean;
  assignedRole: string;
  escalatedToRole?: string;
  escalationLevel?: number;
  decisionState?: OperationalGovernanceState;
  operationalState?: OperationalGovernanceState;
  decisionStatus: DecisionStatus;
  resolution?: string;
  queuePosition?: number;
  dmResponded?: boolean;
  dmResponseAction?: string;
  notes?: string;
}

export interface HighVolumeHumanGateAudit {
  totalPendingExceptions?: number;
  arrivalVolumePerHour?: number;
  dutyManagerAvailable: boolean;
  responseWindowMinutes: number;
  queue: DecisionQueueItem[];
  criticalCount?: number;
  highCount?: number;
  mediumCount?: number;
  lowCount?: number;
  overdueCount?: number;
  escalatedCount?: number;
  volume?: number;
  arrivalVelocity?: number;
  dutyManagerCapacityPerMinute?: number;
  elapsedMinutes?: number;
  bottleneckDetected?: boolean;
  timeoutTriggered?: boolean;
  escalationRole?: string;
  queuePrioritySummary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  operationalState: OperationalGovernanceState;
  motto?: string;
  ruleCodified?: string;
  resolvedCount?: number;
  currentAuthorityRole?: string;
  nextAuthorizedAuthority?: string;
  containmentState?: string;
  visualMotto?: string; // "Do not eliminate human judgment. Prevent human judgment from becoming an unmanaged queue."
  responsibleRole?: string;
  accountableRole?: string;
}

// ==========================================
// CAPABILITY A: ALERT FATIGUE GOVERNANCE TYPES
// ==========================================
export type AlertClusterState =
  | "MONITOR"
  | "CLUSTERED"
  | "PERSISTENT"
  | "COMPOUNDING"
  | "ESCALATE"
  | "CRITICAL";

export interface OperationalSignal {
  id: string;
  propertyId: string;
  department: DepartmentName | string;
  operationalZone: string;
  process: string;
  category: string; // e.g. "LABOR_VARIANCE", "WASTE_VARIANCE", "SERVICE_DELAY", "EQUIPMENT_DRIFT", "GUEST_COMPLAINT"
  timestamp: string; // ISO timestamp
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  varianceValue: number;
  varianceUnit: string;
  thresholdValue: number;
  ownership: {
    decisionOwner: string;
    responsibleRole: string;
    accountableRole: string;
  };
  affectedResourceOrEntity: string;
  context?: Record<string, any>;
  isSuppressed?: boolean;
}

export interface RollingWindowConfig {
  rollingWindowMinutes: number; // e.g. 60, 120, 240m (not hardcoded shift duration)
  toleranceThreshold: number; // cumulative tolerance score before escalation
  severityWeighting: Record<string, number>; // LOW: 15, MEDIUM: 30, HIGH: 60, CRITICAL: 100
  recurrenceWeighting: number; // e.g. 0.15 per recurrence
  departmentProcessWeighting?: Record<string, number>; // optional process multipliers
  resetConditions: string[]; // e.g. ["WINDOW_EXPIRED", "SUPERVISOR_INTERVENED", "MANUAL_RESET"]
  escalationThreshold: number; // hard escalation threshold
}

export type OperationalIntensityState =
  | "NORMAL_INTENSITY"
  | "ELEVATED_INTENSITY"
  | "PEAK_INTENSITY"
  | "EXTREME_INTENSITY";

export interface OperationalIntensityTelemetry {
  arrivalVelocity: number; // arrivals/hr
  occupancyVelocity: number; // % change or occupancy percent
  transactionVolume: number; // records/hr
  exceptionFrequency: number; // exceptions/10m
  activeWorkload: number; // pending decisions count
  serviceDemand: number; // covers/service requests
  simultaneousOperationalEvents: number; // concurrent events
}

export interface DynamicWindowScalingConfig {
  intensityThresholds: {
    normalMaxVelocity: number;
    elevatedMaxVelocity: number;
    peakMaxVelocity: number;
  };
  windowDurationByIntensity: Record<OperationalIntensityState, number>;
  toleranceThresholdByIntensity: Record<OperationalIntensityState, number>;
}

export interface DynamicWindowAudit {
  intensityState: OperationalIntensityState;
  calculatedIntensityScore: number;
  telemetry: OperationalIntensityTelemetry;
  activeRollingWindowMinutes: number;
  effectiveToleranceThreshold: number;
  previousWindowMinutes: number;
  intensityReason: string;
  signalsInActiveWindow: number;
  timestamp: string;
}

export interface RollingWindowAccumulation {
  windowDurationMinutes: number;
  windowStartTime: string;
  windowEndTime: string;
  signalsInWindowCount: number;
  cumulativeToleranceScore: number;
  toleranceThreshold: number;
  isToleranceExceeded: boolean;
  escalationTriggered: boolean;
  contributingSignals: OperationalSignal[];
  varianceVelocity: number;
  dynamicWindowAudit?: DynamicWindowAudit;
}

export interface AlertFatigueConfig {
  organizationId: string;
  propertyId: string;
  department?: string;
  persistenceWindowMinutes: number; // e.g. 60
  recurrenceCountThreshold: number; // e.g. 3
  severityAccumulationThreshold: number; // e.g. 100
  compoundingFactor: number; // e.g. 1.5
  escalationThreshold: number; // e.g. 75
  resetWindowMinutes: number; // e.g. 120
  decayRatePerHour: number; // e.g. 0.25
  // Rolling-Window Accumulator configuration
  rollingWindowMinutes?: number;
  toleranceThreshold?: number;
  recurrenceWeighting?: number;
  departmentProcessWeighting?: Record<string, number>;
  resetConditions?: string[];
}

export interface AlertClusterAuditItem {
  timestamp: string;
  action: "SIGNAL_INGESTED" | "CLUSTERED" | "PERSISTENCE_DETECTED" | "COMPOUNDING_CALCULATED" | "ESCALATED" | "DECAYED" | "RESOLVED" | "AUDIT_REVIEWED" | "ROLLING_ACCUMULATION_UPDATED";
  signalId?: string;
  previousState: AlertClusterState;
  newState: AlertClusterState;
  reason: string;
  accumulatedSeverity: number;
  compoundedRiskScore: number;
  cumulativeToleranceScore?: number;
}

export interface AlertCluster {
  clusterId: string;
  propertyId: string;
  department: string;
  operationalZone: string;
  process: string;
  affectedResourceOrEntity: string;
  state: AlertClusterState;
  signals: OperationalSignal[];
  firstSignalTimestamp: string;
  lastSignalTimestamp: string;
  signalCount: number;
  accumulatedSeverityScore: number;
  compoundedRiskScore: number;
  persistenceIntervals: number;
  contributingVarianceCategories: string[];
  isCompounding: boolean;
  compoundingDescription?: string;
  recommendedAction: string;
  governanceDecision: DecisionStatus;
  decisionTraceSteps: DecisionTraceStep[];
  auditHistory: AlertClusterAuditItem[];
  isResolved: boolean;
  resolutionReason?: string;
  rollingWindowAccumulation?: RollingWindowAccumulation;
  varianceTrendPercent?: number;
  compoundingScore?: number;
  impactedCategories?: string[];
  decisionTrace?: any[];
  zone?: string;
  evidenceDecayed?: boolean;
}

export interface AlertFatigueAudit {
  totalSignalsIngested: number;
  activeClustersCount: number;
  clusteredSignalsCount: number;
  isolatedSignalsMonitoredCount: number;
  compoundingRiskClustersCount: number;
  escalatedClustersCount: number;
  alertVolumeReductionPercent: number; // % reduction in raw alert noise through intelligent clustering
  clusters: AlertCluster[];
  configUsed: AlertFatigueConfig;
  operationalState: OperationalGovernanceState;
  traceSteps: DecisionTraceStep[];
  motto: string;
  ruleCodified: string;
  rollingWindowAccumulation?: RollingWindowAccumulation;
  dynamicWindowAudit?: DynamicWindowAudit;
}

// ==========================================
// CAPABILITY B: OVERRIDE LATENCY GOVERNANCE TYPES
// ==========================================
export type OwnerWorkloadLevel = "NORMAL" | "MODERATE" | "HEAVY" | "OVERLOADED";

export type OwnerWorkloadState =
  | "AVAILABLE"
  | "NORMAL"
  | "BUSY"
  | "NEAR_CAPACITY"
  | "AT_CAPACITY"
  | "OVERLOADED"
  | "CONFIG_UNAVAILABLE";

export interface LaborPoolStrainTelemetry {
  poolId?: string;
  poolName?: string;
  department: string;
  capacity?: number;
  demand?: number;
  laborPoolCapacity?: number;
  laborPoolDemand?: number;
  strainPercent: number; // Math.round((demand / Math.max(1, capacity)) * 100)
  deficit?: number;       // Math.max(0, demand - capacity)
  laborDeficitCount?: number;
  isStrained?: boolean;
  status?: "NORMAL" | "ELEVATED" | "STRAINED" | "CRITICAL_DEFICIT" | string;
  strainState?: "OPTIMAL" | "BALANCED" | "TIGHT" | "STRAINED" | "CRITICAL_DEFICIT" | string;
  shiftType?: string;
  displaySummary?: string;
}

export interface OwnerWorkloadTelemetry {
  ownerId: string;
  ownerName: string;
  role: string;
  department: string;
  activeDecisions: number;
  maxConcurrentDecisions: number;
  utilizationPercent: number | null; // Math.round((activeDecisions / maxConcurrentDecisions) * 100), or null if config unavailable
  remainingCapacity: number | null;  // maxConcurrentDecisions - activeDecisions, or null if config unavailable
  workloadState: OwnerWorkloadState;
  pendingEscalationsCount: number;
  approachingTtlExpirationsCount: number;
  relevantLaborPoolStrain?: LaborPoolStrainTelemetry;
  activeDecisionCount?: number;
  pendingEscalations?: number;
  approachingTtlExpirations?: number;
  laborPoolStrain?: LaborPoolStrainTelemetry;
  capacityCeilingDisplay: string;
  statusSummary: string;
  isCapacityConfigured?: boolean;
}

export type CognitiveWorkloadState =
  | "AVAILABLE"
  | "BUSY"
  | "HIGH_LOAD"
  | "OVERLOADED"
  | "CRITICAL_LOAD";

export type OwnerShiftStatus = "ON_DUTY" | "OFF_DUTY" | "ON_BREAK" | "HANDOVER";
export type OwnerAvailability = "AVAILABLE" | "BUSY" | "UNAVAILABLE";

export interface DecisionOwnerCapacity {
  ownerId: string;
  ownerName: string;
  role: string;
  department: string;
  authorizationScope: string[];
  shiftStatus: OwnerShiftStatus;
  availability: OwnerAvailability;
  maxConcurrentDecisions: number;
  activeDecisions: number;
  weightedDecisionLoad: number;
  severityLoad: number;
  guestImpactLoad: number;
  financialRiskLoad: number;
  safetyComplianceLoad: number;
  ttlPressure: number; // 0-100
  workloadState: CognitiveWorkloadState;
  authorizedPeerOptions: string[];
  utilizationPercent?: number;
  remainingCapacity?: number;
  ownerWorkloadState?: OwnerWorkloadState;
  telemetry?: OwnerWorkloadTelemetry;
  laborPoolStrain?: LaborPoolStrainTelemetry;
}

export interface DecisionBundle {
  bundleId: string;
  bundleTitle: string;
  owner: string;
  authority: string;
  context: string;
  domain: string;
  riskClass: "LOW_RISK_REVERSIBLE" | "MODERATE_OPERATIONAL";
  bundledDecisionIds: string[];
  decisions: PendingDecisionTracking[];
  totalFinancialExposure: number;
  isPreAuthorized: boolean;
  isReversible: boolean;
  bundleStatus: "PROPOSED" | "REVIEWED" | "INDIVIDUAL_REVIEW_REQUESTED";
  createdAt: string;
}

export interface EscalationRoutingEvaluation {
  decisionId: string;
  requiredAuthorityScope: string[];
  initialOwner: string;
  initialRole: string;
  initialOwnerWorkload: CognitiveWorkloadState;
  shiftStaffingAvailable: boolean;
  authorizedAlternativeRoles: string[];
  selectedTargetRole: string;
  selectedTargetOwner: string;
  targetRoleWorkload: CognitiveWorkloadState;
  zoneRelevance: string;
  urgencyScore: number;
  safetyComplianceConstrained: boolean;
  routingStatus: "MAINTAINED" | "PEER_REBALANCED" | "TIER_ESCALATED" | "HIERARCHY_EXHAUSTION_HOLD";
  routingReason: string;
  evaluatedAt: string;
}

export interface SafeFallbackPolicy {
  policyId: string;
  actionName: string;
  description: string;
  isPreAuthorized: boolean;
  isReversible: boolean;
  isLowRisk: boolean;
  allowedDomains: string[];
  fallbackOutcomeDescription: string;
}

export interface DecisionTtlTracking {
  decision_created_at: string;
  ttl_duration_minutes: number;
  deadline: string;
  elapsed_minutes: number;
  remaining_minutes: number;
  current_owner: string;
  escalation_tier: number;
  workload_weight: number;
  isHumanOnly: boolean;
  isSafetyCompliance: boolean;
  isFinancialLock: boolean;
  isGuestRelocationLtv: boolean;
  isVipContext: boolean;
  isAmbiguousEvidence: boolean;
  fallback_policy?: SafeFallbackPolicy;
  fallbackExecutionStatus?: "NOT_APPLIED" | "SAFE_FALLBACK_EXECUTED" | "ESCALATED_NO_FALLBACK" | "HARD_STOP_SAFETY";
  fallbackExecutedAt?: string;
  fallbackExecutionReason?: string;
}

export interface PendingDecisionTracking {
  id: string;
  title: string;
  domain: string;
  process: string;
  operationalZone: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  guestImpactScore: number; // 0-100
  financialExposure: number; // £
  safetyComplianceImpact: "NONE" | "LOW" | "MEDIUM" | "HIGH" | "LIFE_SAFETY";
  currentDecisionOwner: string;
  ownerPendingDecisionCount: number;
  ownerWorkload: OwnerWorkloadLevel;
  escalationTier: number; // 1 = Supervisor, 2 = Duty Manager, 3 = Ops Manager, 4 = GM
  currentRole: string;
  nextAuthorizedRole: string;
  authorizedEscalationLadder: string[];
  createdAt: string; // ISO
  decisionDueAt: string; // ISO
  elapsedMinutes: number;
  remainingResponseWindowMinutes: number;
  isApproachingSla: boolean; // <25% remaining
  isSlaExpired: boolean;
  urgencyScore: number; // Dynamic priority score
  priorityRank?: number;
  escalationHistory: Array<{
    fromRole: string;
    toRole: string;
    escalatedAt: string;
    reason: string;
    elapsedMinutes: number;
  }>;
  operationalState: OperationalGovernanceState;
  decisionStatus: DecisionStatus;
  reassignedDueToWorkload?: boolean;
  ttl?: DecisionTtlTracking;
  safeFallbackPolicy?: SafeFallbackPolicy;
  isHumanOnly?: boolean;
  fallbackExecuted?: boolean;
  cognitiveWeight?: number;
  bundleId?: string;
  isBundled?: boolean;
  assignedPeerRole?: string;
  escalationRoutingEvaluation?: EscalationRoutingEvaluation;
}

export interface OverrideLatencyConfig {
  slaWarningThresholdPercent: number; // e.g. 25% window remaining
  ownerMaxConcurrentDecisions: number; // e.g. 5
  urgencyRiskWeight: number;
  urgencySlaWeight: number;
  defaultTtlMinutes?: number;
  enableSafeFallback?: boolean;
  allowedFallbackPolicies?: SafeFallbackPolicy[];
}

export interface StructuralFrictionSignal {
  process: string;
  operationalZone: string;
  recurringDelayCount: number;
  averageLatencyMinutes: number;
  slaBreachRatePercent: number;
  recommendedGovernanceReview: string;
  detectedAt: string;
}

export interface OverrideLatencyAudit {
  totalPendingDecisions: number;
  approachingSlaCount: number;
  slaExpiredCount: number;
  overloadedOwnersCount: number;
  authorizedReallocationsCount: number;
  unauthorizedReallocationsPrevented: number; // always 0 allowed
  safeFallbacksExecutedCount?: number;
  queue: PendingDecisionTracking[];
  ownerWorkloads: Record<string, { pendingCount: number; workloadLevel: OwnerWorkloadLevel; maxCapacity: number }>;
  ownerCapacities?: Record<string, DecisionOwnerCapacity>;
  decisionBundles?: DecisionBundle[];
  escalationRoutings?: EscalationRoutingEvaluation[];
  structuralFrictionSignals: StructuralFrictionSignal[];
  operationalState: OperationalGovernanceState;
  decisionTraceSteps: DecisionTraceStep[];
  motto: string;
  ruleCodified: string;
}

// ==========================================
// CAPABILITY C: CONFLICT DEADLOCK DETECTION TYPES
// ==========================================
export interface ActiveOperationalDecision {
  id: string;
  department: DepartmentName | string;
  ownerRole: string;
  action: string;
  intent: string;
  affectedEntity: string; // e.g. "ROOM:418", "LABOR:BANQUET_STAFF", "TABLE:MAIN_DINING", "INVENTORY:OTA_KING_POOL"
  requiredAuthority: string;
  safetyLevel: "NORMAL" | "RESTRICTED" | "LIFE_SAFETY";
  guestImpactAmount: number;
  financialExposure: number;
  evidenceProvided: string[];
  timestamp: string;
}

export interface ConflictDeadlockNode {
  decisionA: ActiveOperationalDecision;
  decisionB: ActiveOperationalDecision;
  conflictingActions: [string, string];
  incompatibleReason: string;
  blockingCondition: string;
  isSafetyHardStopInvolved: boolean;
  safetyDepartment?: string;
  splitAuthorityRoles: string[];
  missingEvidence: string[];
  conflictSeverity: "HIGH" | "CRITICAL" | "LIFE_SAFETY_DEADLOCK";
  deadlockId?: string;
  deadlockStatus?: string;
  sharedEntityId?: string;
  safetyHardStopInvolved?: boolean;
  fifoAttemptedRejected?: boolean;
  actionId?: string;
  isSafetyHardStop?: boolean;
  department?: string;
  actionDescription?: string;
  initiatingRole?: string;
  timestamp?: string;
  arbitrationMatrixResult?: ArbitrationMatrixResult;
  lowestCommonAuthorityRole?: string;
  resolutionAudit?: any;
}

export interface ArbitrationDimensions {
  safetyComplianceRisk: number; // 0-100
  guestImpact: number; // 0-100
  financialExposure: number; // 0-100
  operationalContinuity: number; // 0-100
  timeSensitivity: number; // 0-100
  evidenceConfidence: number; // 0-100
}

export interface ArbitrationMatrixConfig {
  safetyWeight: number; // e.g. 3.0 (dominant)
  guestImpactWeight: number; // e.g. 1.5
  financialExposureWeight: number; // e.g. 1.2
  operationalContinuityWeight: number; // e.g. 1.0
  timeSensitivityWeight: number; // e.g. 1.0
  evidenceConfidenceWeight: number; // e.g. 1.2
}

export interface TradeOffOption {
  optionId: "OPTION_A" | "OPTION_B" | "OPTION_C" | string;
  title: string;
  description: string;
  tradeOffSummary: string;
  projectedCost: number;
  projectedRisk: string;
  requiresAuthorityRole: string;
  compliesWithSafetyHardStop: boolean;
  recommended: boolean;
}

export interface ArbitrationMatrixResult {
  conflictId: string;
  dimensions: ArbitrationDimensions;
  compositeArbitrationScore: number;
  surfacedTradeOffOptions: TradeOffOption[];
  recommendedTradeOffId: string;
  safetyHardStopPreserved: boolean;
  arbitrationExplanation: string;
}

export interface ConflictDeadlockAudit {
  conflictId: string;
  entity: string;
  involvedDepartments: (DepartmentName | string)[];
  involvedOwners: string[];
  conflictingActions: string[];
  blockingCondition: string;
  nodes: ConflictDeadlockNode[];
  isDeadlocked: boolean;
  governanceState: OperationalGovernanceState;
  resolutionAuthorityRole: string; // lowest appropriate authorized role
  responseWindowMinutes: number;
  escalationRole: string;
  deadlockElapsedMinutes: number;
  safetyHardStopEnforced: boolean;
  noFifoRuleEnforced: boolean;
  financialExposure: number;
  safetyRiskDescription?: string;
  resolutionStatus: "DEADLOCK_ACTIVE" | "ESCALATED_TO_HIGHER_AUTHORITY" | "RESOLVED_BY_AUTHORITY";
  resolutionAction?: string;
  resolutionRecordedBy?: string;
  resolutionTimestamp?: string;
  structuralCoordinationLearning?: string;
  decisionTraceSteps: DecisionTraceStep[];
  motto: string;
  ruleCodified: string;
  arbitrationMatrixResult?: ArbitrationMatrixResult;
  tradeOffOptions?: TradeOffOption[];
  arbitrationAuditRecord?: ArbitrationAuditRecord;
  arbitrationAuditRecords?: ArbitrationAuditRecord[];
}

export interface ArbitrationAuditRecord {
  conflictId: string;
  timestamp: string;
  involvedEntity: string;
  departments: string[];
  owners: string[];
  competingActions: string[];
  blockingConditions: string[];
  evidenceUsed: string[];
  evidenceConfidence: number;
  arbitrationDimensions: ArbitrationDimensions;
  dimensionWeights: Record<string, number>;
  scores: Record<string, number>;
  constraintsApplied: string[];
  safetyConstraints: string[];
  availableTradeOffOptions: TradeOffOption[];
  selectedOptionId: string;
  selectedOptionTitle: string;
  decisionAuthority: string;
  requiresHumanApproval: boolean;
  automationUsed: boolean;
  rationaleExplanation: string;
  finalAction: string;
  outcome: string;
  resolvedByRole: string;
  resolvedByUserId?: string;
}

// ==========================================
// CAPABILITY D: AUTOMATED SAFETY CIRCUIT BREAKER
// ==========================================
export type CircuitBreakerState =
  | "NORMAL"
  | "CIRCUIT_BREAKER_ACTIVE"
  | "RECOVERY_PENDING"
  | "RECOVERED";

export type CircuitBreakerTriggerType =
  | "EXTREME_CONCURRENT_VOLUME"
  | "REPEATED_FALLBACK_LOOP"
  | "REPEATED_CONFLICTING_ACTIONS"
  | "ABNORMAL_ESCALATION_LOOP"
  | "REPEATED_UNRESOLVED_TRANSITIONS"
  | "CONFIDENCE_COLLAPSE"
  | "SAFETY_CRITICAL_ANOMALY"
  | "AUTOMATION_LOOP_DETECTED";

export interface CircuitBreakerConfig {
  maxConcurrentExceptionThreshold: number;
  maxFallbackAttemptsPerEntity: number;
  maxEscalationBounces: number;
  minConfidenceThreshold: number;
  loopDetectionIntervalSeconds: number;
}

export interface CircuitBreakerEvent {
  circuitBreakerId: string;
  state: CircuitBreakerState;
  triggerType: CircuitBreakerTriggerType;
  triggerReason: string;
  triggeredAt: string;
  automatedActionsHalted: boolean;
  safetyHardStopsPreserved: boolean;
  currentStateSnapshot: {
    activeExceptionCount: number;
    pendingDecisionsCount: number;
    unresolvedConflictCount: number;
    fallbackCount: number;
    evidenceConfidenceScore: number;
  };
  criticalHumanInterventionActive: boolean;
  notifiedRole: string;
  recoveryConditions: {
    rootCauseResolved: boolean;
    authorizedHumanReviewCompleted: boolean;
    confidenceRestored: boolean;
    loopTerminated: boolean;
  };
  recoveryHistory: Array<{
    timestamp: string;
    action: string;
    actorRole: string;
    actorNotes: string;
    resultState: CircuitBreakerState;
  }>;
}

// ==========================================
// CAPABILITY E: OPERATIONAL FRICTION HEATMAP & STRUCTURAL LEARNING
// ==========================================
export interface OperationalFrictionIncident {
  id: string;
  type: string;
  entity: string;
  title: string;
  timestamp: string;
  departments: string[];
  severity: string;
  latencyMinutes: number;
  traceSummary: string;
}

export interface OperationalFrictionMetric {
  departmentPairKey: string;
  departmentA: string;
  departmentB: string;
  process: string;
  frictionFrequency: number;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  frictionScore: number; // 0-100
  conflictCount: number;
  deadlockCount: number;
  escalationCount: number;
  ttlTimeoutCount: number;
  repeatedOverrideCount: number;
  workloadConcentrationScore: number;
  repeatedHandoffFailureCount: number;
  averageResolutionTimeMinutes: number;
  escalationRatePercent: number;
  deadlockRatePercent: number;
  repeatedOverrideRatePercent: number;
  affectedOperationalZones: string[];
  trend: "INCREASING" | "STABLE" | "DECREASING";
  contributingIncidentIds: string[];
  underlyingIncidents: OperationalFrictionIncident[];
}

export interface StructuralLearningRecommendation {
  recommendationId: string;
  type:
    | "RECURRING_DECISION_CAPACITY_CONSTRAINT"
    | "RECURRING_CROSS_DEPARTMENT_FRICTION"
    | "RECURRING_ESCALATION_BOTTLENECK"
    | "RECURRING_OVERRIDE_LATENCY";
  title: string;
  description: string;
  departmentA: string;
  departmentB: string;
  affectedProcess: string;
  evidenceBasis: string;
  proposedGovernanceAction: string;
  requiresHumanApproval: true;
  approvalStatus: "PENDING_EXECUTIVE_REVIEW" | "APPROVED" | "REJECTED";
  detectedAt: string;
}

export interface OperationalFrictionHeatmapReport {
  generatedAt: string;
  totalIncidentsAnalyzed: number;
  frictionPairs: OperationalFrictionMetric[];
  topFrictionProcesses: Array<{ process: string; count: number; severity: string }>;
  topFrictionZones: Array<{ zone: string; count: number }>;
  structuralLearningRecommendations: StructuralLearningRecommendation[];
}

// ==========================================
// MULTI-THREAD SURGE & COGNITIVE LOAD TYPES
// ==========================================
export interface MultiThreadSurgeThread {
  threadId:
    | "THREAD_A_OTA_OVERBOOKING"
    | "THREAD_B_FB_LEAKAGE"
    | "THREAD_C_ENG_SAFETY_OOO"
    | "THREAD_D_HK_TURNAROUND"
    | "THREAD_E_LABOR_SURGE"
    | "THREAD_F_NIGHT_AUDIT"
    | "THREAD_G_BANQUET_RIPPLE"
    | "THREAD_H_REPEATED_VARIANCE"
    | "THREAD_I_CROSS_DEPT_CONFLICT"
    | string;
  threadName: string;
  department: string;
  initialSignal: string;
  entity: string;
  varianceCategory: string;
  financialExposure: number;
  safetyCritical: boolean;
  processingState: OperationalGovernanceState;
  decisionStatus: DecisionStatus;
  containmentEnforced: string;
  authorityAssigned: string;
}

export interface CognitiveLoadMetrics {
  sampleExceptionVolume: 10 | 20 | 50 | number;
  queueDepth: number;
  unresolvedDecisionCount: number;
  ownerWorkloadDistribution: Record<string, number>;
  weightedCognitiveLoadDistribution?: Record<string, number>;
  escalationCount: number;
  timeoutCount: number;
  averageDecisionAgeMinutes: number;
  highestDecisionAgeMinutes?: number;
  conflictDeadlockCount: number;
  unresolvedConflictsCount?: number;
  alertClusteringEffectivenessPercent: number; // % reduction
  duplicateAlertsEliminated: number;
  unauthorizedRoutingAttemptsPrevented: number;
  hardStopIntegrityPercent: number; // strictly 100%
  deadlockResolutionTimeMinutes: number;
  activeExceptionCount?: number;
  pendingHumanDecisionsCount?: number;
  overloadedOwnersCount?: number;
  maxEscalationDepth?: number;
  alertClustersCount?: number;
  fallbackExecutionsCount?: number;
  bundledDecisionsCount?: number;
  circuitBreakerActivationsCount?: number;
  frictionPatternsCount?: number;
  hardStopsCount?: number;
  abstentionsCount?: number;
}

export interface MultiThreadSurgeAudit {
  volume: number;
  threads: MultiThreadSurgeThread[];
  threadsExecuted?: MultiThreadSurgeThread[];
  queueDepth?: number;
  totalExceptionsGenerated?: number;
  hardStopIntegrityPercent?: number;
  priorityOrderAccuracyPercent?: number;
  clusteringEffectivenessPercent?: number;
  cognitiveMetrics: CognitiveLoadMetrics;
  alertFatigueAudit: AlertFatigueAudit;
  overrideLatencyAudit: OverrideLatencyAudit;
  conflictDeadlockAudit: ConflictDeadlockAudit;
  overallGovernanceState: OperationalGovernanceState;
  decisionTraceSteps: DecisionTraceStep[];
  ownerCapacities?: Record<string, DecisionOwnerCapacity>;
  decisionBundles?: DecisionBundle[];
  dynamicWindowAudit?: DynamicWindowAudit;
  circuitBreakerEvent?: CircuitBreakerEvent;
  frictionHeatmapReport?: OperationalFrictionHeatmapReport;
}

export interface GovernanceFlowRecord {
  signal: string;
  context: string;
  decisionGate: string;
  authority: string;
  action: string;
  exposure: string;
  outcome: string;
  learning: string;
}

export interface ContainmentExplanation {
  whatDetected: string;
  whatContained: string;
  whatRefusedToDecide: string;
  decisionOwner: string;
}

export interface StressTestScenario {
  scenarioId?: StressScenarioId;
  occupancyPercent: number;
  demandVelocityIndex: number;
  fbCapacityPerHour: number;
  laborAvailabilityPercent: number;
  roomReadinessSpeedMinutes: number;
  maintenanceBacklogCount: number;
  pickupPaceVariancePercent: number;
  eventContextShiftDays: number;
  vipGuestRatioPercent: number;
  responseLatencyMinutes: number;
  decisionConfidenceThreshold: number;
  humanOverrideAvailable: boolean;
  // Specific Real-Floor Stress Parameters
  // Case A (VIP Exception Loop) fields
  vipGuestTier?: "VIP_TIER_1" | "VIP_TIER_2" | "STANDARD";
  supervisorRole?: string;
  bypassGateAttempted?: boolean;
  raciAuthorizationObtained?: boolean;
  displacedCorporateCount?: number;
  // Case B (Cross-Departmental Silent Failure) fields
  fbDataConfidencePercent?: number;
  housekeepingTurnaroundLatencyMinutes?: number;
  uninspectedRoomsCount?: number;
  crossSiloDependencyLevel?: number;
  // Case C (Premature Automation Threshold) fields
  dataAnomalyType?: string;
  persistenceIntervalsObserved?: number;
  persistenceIntervalsRequired?: number;
  signalVolatilityPercent?: number;
  conflictingTelemetryDetected?: boolean;
  // Case D (Phantom Inventory Trap) fields
  pmsAvailableInventory?: number;
  otaChannelInventory?: number;
  syncAgeMinutes?: number;
  bookingVelocityPerHour?: number;
  compressionLevelPercent?: number;
  controlledReleaseExecuted?: boolean;
  dutyManagerOverrideApplied?: boolean;
  dutyManagerNotes?: string;
  // Case E (Banquet Cancellation Ripple) fields
  expectedCovers?: number;
  banquetRevenue?: number;
  laborHoursScheduled?: number;
  partTimeLaborHours?: number;
  hourlyLaborRate?: number;
  cancellationNoticeHours?: number;
  alternativeOutletDemand?: number;
  serviceObligationsSafe?: boolean;
  materialityThresholdCovers?: number;
  materialityThresholdRevenue?: number;
  managerOverrideExceptionApplied?: boolean;
  managerOverrideReason?: string;
  // Case F (Night Audit Discrepancy Gate) fields
  posTotalRevenue?: number;
  bankReconciledTotal?: number;
  approvedSafetyMarginPercent?: number;
  maxToleranceAmount?: number;
  unsettledTerminalCount?: number;
  financialControllerOverride?: boolean;
  // Case G (Phantom Walk-In / Overbooking Cascade) fields
  otaOverbookedCount?: number;
  physicalRoomsRemaining?: number;
  vipArrivalEnRoute?: boolean;
  vipGuestName?: string;
  vipTier?: string;
  vipLifetimeStays?: number;
  relationshipEquityValue?: number;
  dutyManagerRelocationOption?: "PARTNER_HOTEL_TRANSFER" | "EXECUTIVE_SUITE_UPGRADE" | "VOLUNTEER_COMMERCIAL_COMP";
  // Case H (Ghost Maintenance Room Squeeze) fields
  roomNumber?: string;
  engineeringHoldActive?: boolean;
  hazardType?: "HVAC_REFRIGERANT_LEAK" | "ELECTRICAL_ARCING_FAULT" | "PLUMBING_FLOOD_RISK" | "STRUCTURAL_BALCONY_CHECK";
  unauthorizedOverrideAttempted?: boolean;
  overrideAttemptedBy?: string;
  overrideReason?: string;
  physicalSafetyClearanceProvided?: boolean;
  engineeringSignoffEngineer?: string;
  checklistCompleted?: boolean;
  // Case I (Mid-Shift F&B Revenue Leakage) fields
  outletName?: string;
  activeShift?: string;
  coversServed?: number;
  openChecksCount?: number;
  unpostedChecksAgingMinutes?: number;
  unpostedChecksAmount?: number;
  managerCompsCount?: number;
  managerCompsAmount?: number;
  compPercentageOfShiftRevenue?: number;
  safetyThresholdAgingMinutes?: number;
  safetyThresholdCompPercent?: number;
  fbDirectorOverrideApplied?: boolean;
  fbDirectorNotes?: string;
  // Case J (Multi-Channel Override Conflict) fields
  otaSyncLatencyMinutes?: number;
  pmsSyncUncertainty?: boolean;
  phantomOverbookingCount?: number;
  groupBlockReleasedRooms?: number;
  netInventoryDeficit?: number;
  distributionPressureLevel?: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  dutyManagerGateActive?: boolean;
  dutyManagerEvaluationRecorded?: boolean;
  guestLifetimeValueTierInput?: "VIP_TIER_1_ULTRA_HIGH" | "VIP_TIER_2_HIGH" | "CORPORATE_KEY_PREFERRED" | "TRANSIENT_STANDARD" | null;
  corporateContractValue?: number;
  loyaltyRelationshipValue?: number;
  guestPriorityContext?: string;
  credentialOnlyBypassAttempted?: boolean;
  dutyManagerAuthorizedAction?: "EXECUTIVE_PENTHOUSE_ALLOCATION" | "CHAUFFEUR_SAVOY_TRANSFER" | "VOLUNTARY_TRANSIENT_WALK_COMPENSATION" | "DIRECT_RESCHEDULE";
  dutyManagerDecisionNotes?: string;
  // Case J Aliases
  channelLatencySeconds?: number;
  otaPendingBookings?: number;
  pmsAvailableCount?: number;
  groupBlockReleasedCount?: number;
  groupBlockContractCode?: string;
  dutyManagerLtvEvaluated?: boolean;
  guestLtvTier?: "VIP_TIER_1_ULTRA_HIGH" | "VIP_TIER_2_HIGH" | "CORPORATE_KEY_PREFERRED" | "TRANSIENT_STANDARD" | string | null;
  guestLoyaltySpend?: number;
  corporateAccountContext?: string;
  // Case K (Digital Rubber-Stamping Risk) fields
  roomInitialStatus?: "OUT_OF_ORDER" | "OUT_OF_SERVICE";
  digitalEngineeringSignoff?: boolean;
  engineeringSignoffTimestamp?: string;
  verificationMethodConfig?: "CROSS_DEPARTMENT" | "PHYSICAL_CHECKLIST_EVIDENCE" | "BOTH";
  secondaryVerificationCompleted?: boolean;
  physicalSafetyInspectionConducted?: boolean;
  auditEvidencePhotoUploaded?: boolean;
  auditEvidencePhotoUrl?: string;
  crossDepartmentVerifyingRole?: string;
  crossDepartmentVerifiedBy?: string;
  crossDepartmentTimestamp?: string;
  frontDeskOverrideAttempted?: boolean;
  engineeringSignoffEngineerName?: string;
  // Case K Aliases
  workOrderNumber?: string;
  hvacRefrigerantHazard?: boolean;
  digitalSignOffPresent?: boolean;
  digitalSignOffRole?: string;
  occupancyPressure?: number;
  vipWaitingArrival?: boolean;
  frontDeskBypassAttempted?: boolean;
  secondaryVerificationType?: "CROSS_DEPARTMENT" | "PHYSICAL_CHECKLIST_EVIDENCE" | "BOTH" | string;
  physicalChecklistCompleted?: boolean;
  photoEvidenceAttached?: boolean;
  crossDepartmentSignOff?: boolean;
  safetyInspectorName?: string;
  verifiedNotes?: string;
  // Evidence Timestamp Integrity & Anti-Recycling fields (Scenario K hardening)
  maintenanceTicketId?: string;
  maintenanceTicketCreationTimestamp?: string;
  evidenceCreationTimestamp?: string;
  evidenceUploadTimestamp?: string;
  evidenceVerificationTimestamp?: string;
  evidenceRoomId?: string;
  evidenceRoomIdMatch?: boolean;
  evidenceMaintenanceTicketMatch?: boolean;
  evidencePredatesMaintenanceEvent?: boolean;
  evidenceTimestampInconsistent?: boolean;
  recycledEvidenceDetected?: boolean;
  simulatePredatedEvidence?: boolean;
  simulateRecycledEvidence?: boolean;
  simulateRoomIdMismatch?: boolean;
  simulateUnlinkedMaintenance?: boolean;
  evidencePhotoHash?: string;
  // High-Volume Human Gate fields (Scenario L)
  volume?: number;
  exceptionCount?: number;
  batchSize?: number;
  simulatedExceptionsCount?: number;
  pendingExceptionsCount?: number;
  arrivalVelocity?: number;
  arrivalVolumePerHour?: number;
  dutyManagerAvailable?: boolean;
  dutyManagerCapacityPerMinute?: number;
  responseWindowMinutes?: number;
  elapsedMinutes?: number;
  elapsedQueueMinutes?: number;
  escalationRole?: string;
  escalationLevel?: number;
  customQueueItems?: DecisionQueueItem[];
  simulatedExceptions?: DecisionQueueItem[];
  // Case M (Alert Fatigue & Compounding Variance) fields
  simulatedSignals?: OperationalSignal[];
  alertFatigueConfig?: Partial<AlertFatigueConfig>;
  rawSignalCount?: number;
  compoundingVarianceActive?: boolean;
  decayTestingElapsedHours?: number;
  // Case N (Override Latency & Dynamic Load-Balancing) fields
  pendingDecisionsToTrack?: PendingDecisionTracking[];
  overrideLatencyConfig?: Partial<OverrideLatencyConfig>;
  dutyManagerWorkloadSimulated?: OwnerWorkloadLevel;
  dutyManagerPendingCount?: number;
  alternativeAuthorizedRoleAvailable?: boolean;
  simulateUnauthorizedRoleRouting?: boolean;
  // Case O (Cross-Department Conflict Deadlock) fields
  activeOperationalDecisions?: ActiveOperationalDecision[];
  forceDeadlock?: boolean;
  engineeringSafetyHoldActive?: boolean;
  frontOfficeVipArrivalActive?: boolean;
  resolvingAuthorityRole?: string;
  simulateFifoPreemptAttempt?: boolean;
  // Case P (Peak Check-in Surge Multi-Thread) fields
  multiThreadSurgeActive?: boolean;
  cognitiveLoadTargetVolume?: 10 | 20 | 50 | number;
  threadsToSimulate?: ("THREAD_A" | "THREAD_B" | "THREAD_C" | "THREAD_D" | "THREAD_E" | "THREAD_F" | "THREAD_G" | "THREAD_H" | string)[];
  // Case Q (Cross-Department Scarce Labor Deadlock) fields
  availableCrossFunctionalLabor?: number;
  frontOfficeLaborDemand?: number;
  housekeepingLaborDemand?: number;
  fnbLaborDemand?: number;
  foTtlRemainingSeconds?: number;
  hkTtlRemainingSeconds?: number;
  fnbTtlRemainingSeconds?: number;
  hkSafetyCriticalCondition?: boolean;
  allowPartialAllocation?: boolean;
  preAuthorizedContainmentAvailable?: boolean;
  simultaneousTtlExpiry?: boolean;
  laborArbitrationMode?: "REAL" | "TEST";
  customDemands?: DepartmentLaborDemand[];
  customLaborPool?: ScarceLaborPool;
  // Case R (Simultaneous Critical TTL Collision & Alert Noise Governance) fields
  collisionScenarioActive?: boolean;
  simultaneousExceptionsCount?: 10 | 20 | 50 | 100 | number;
  collisionWindowMinutes?: number;
  collisionWindowElapsedMinutes?: number;
  fbContainmentAvailable?: boolean;
  foContainmentAvailable?: boolean;
  hkSupervisorAvailable?: boolean;
  hkSupervisorOverloaded?: boolean;
  hasCriticalSafetyEvent?: boolean;
  hasExecutiveEscalationRequired?: boolean;
  hasTtlExpiryNoFallback?: boolean;
  hasContradictorySignals?: boolean;
  hasUnresolvedDeadlock?: boolean;
  hasDuplicateAlerts?: boolean;
  nonCriticalRoomMovesRequested?: number;
  customCollisionConfig?: Partial<SimultaneousCollisionConfig>;
  // Case S (F&B Table-Turn Throttling -> Front Office Collision & Owner Capacity Strain) fields
  fbCoversDemand?: number;
  fbCoversCapacityPerHour?: number;
  fbTablePacingIntervalMinutes?: number;
  fbWalkInThrottlePercent?: number;
  foCheckInQueueLength?: number;
  foAverageWaitTimeMinutes?: number;
  dutyManagerActiveDecisions?: number;
  dutyManagerMaxCapacity?: number;
  laborPoolCapacity?: number;
  laborPoolDemand?: number;
  crossDeptSecondaryImpactDetected?: boolean;
  handoffLoopIterationCount?: number;
  conflictingDepartmentDirectives?: boolean;
  isGhostPickupThrottleActive?: boolean;
}

export interface StressTestResult {
  status?: DecisionStatus | string;
  scenarioId?: StressScenarioId;
  scenarioName?: string;
  baseline: {
    occupancy: number;
    capacity: number;
    expectedLaborBudget: number;
  };
  current_signal: {
    projectedDemandCovers: number;
    capacityPressureRatio: number;
    pickupVariance: number;
    roomReleaseBacklog: number;
    primarySignalSummary?: string;
  };
  contextual_interpretation: {
    demandType: DemandInterpretation;
    occupancyVsOperationalParity: boolean;
    criticalBlockers: string[];
    marketContext?: string;
    operationalContext?: string;
  };
  decision: string;
  decision_status: DecisionStatus;
  decision_gate_label?: string;
  economic_impact: {
    grossRevenue: number;
    operationalOverrun: number;
    netMargin: number;
    marginVariancePercent: number;
  };
  human_override: {
    required: boolean;
    reason: string;
    authorityOwner: string;
  };
  expected_outcome: string;
  cost_of_inaction: CostOfInaction;
  learning: string;
  // Real Decision Engine Integration Fields
  dataConfidence?: number;
  operationalConfidence?: number;
  siloConfidenceMismatch?: boolean;
  owner?: {
    decisionOwner: string;
    responsibleRole: string;
    raciResponsible: string;
    raciAccountable: string;
  };
  authority?: {
    authorityOwner: string;
    raciAuthorizationObtained: boolean;
    authorityBoundary: string;
    gateBypassed?: string;
    mismatchWarning?: string;
  };
  crossDepartmentConflict?: {
    hasConflict: boolean;
    conflictType: string;
    departmentsInConflict: DepartmentName[];
    discrepancyDescription: string;
    frictionIndex: number;
  };
  rootCause?: string;
  failureModeRecord?: FailureModeRecord;
  decisionTrace?: DecisionTrace;
  humanInterventionRequirement?: {
    required: boolean;
    actionTitle: string;
    description: string;
    urgencyMinutes: number;
    ratificationRequired?: boolean;
  };
  fingerprintImpact?: {
    patternKey: string;
    patternName: string;
    description: string;
    recordedToFingerprint: boolean;
  };
  vipExceptionAudit?: VipExceptionAudit;
  vipAudit?: VipExceptionAudit;
  crossDeptSilentFailureAudit?: CrossDeptSilentFailureAudit;
  crossDeptAudit?: CrossDeptSilentFailureAudit;
  prematureAutomationAudit?: PrematureAutomationAudit;
  automationAudit?: PrematureAutomationAudit;
  phantomInventoryAudit?: PhantomInventoryAudit;
  phantomAudit?: PhantomInventoryAudit;
  banquetCancellationAudit?: BanquetCancellationAudit;
  banquetAudit?: BanquetCancellationAudit;
  nightAuditDiscrepancyAudit?: NightAuditDiscrepancyAudit;
  nightAuditGate?: NightAuditDiscrepancyAudit;
  overbookingCascadeAudit?: OverbookingCascadeAudit;
  overbookingAudit?: OverbookingCascadeAudit;
  maintenanceSqueezeAudit?: GhostMaintenanceSqueezeAudit;
  maintenanceAudit?: GhostMaintenanceSqueezeAudit;
  midShiftLeakageAudit?: MidShiftFbLeakageAudit;
  fbLeakageAudit?: MidShiftFbLeakageAudit;
  multiChannelConflictAudit?: MultiChannelOverrideConflictAudit;
  multiChannelAudit?: MultiChannelOverrideConflictAudit;
  digitalRubberStampingAudit?: DigitalRubberStampingAudit;
  rubberStampingAudit?: DigitalRubberStampingAudit;
  highVolumeGateAudit?: HighVolumeHumanGateAudit;
  highVolumeAudit?: HighVolumeHumanGateAudit;
  highVolumeHumanGateAudit?: HighVolumeHumanGateAudit;
  alertFatigueAudit?: AlertFatigueAudit;
  overrideLatencyAudit?: OverrideLatencyAudit;
  conflictDeadlockAudit?: ConflictDeadlockAudit;
  multiThreadSurgeAudit?: MultiThreadSurgeAudit;
  cognitiveLoadMetrics?: CognitiveLoadMetrics;
  circuitBreakerEvent?: CircuitBreakerEvent;
  frictionHeatmapReport?: OperationalFrictionHeatmapReport;
  decisionBundles?: DecisionBundle[];
  ownerCapacities?: Record<string, DecisionOwnerCapacity>;
  dynamicWindowAudit?: DynamicWindowAudit;
  operationalState?: OperationalGovernanceState;
  containmentState?:
    | "DISTRIBUTION HARD STOP"
    | "DISTRIBUTION HARD STOP — RELOCATION GATE"
    | "LABOR THROTTLE / CONTROLLED REALLOCATION"
    | "FINANCIAL REPORTING LOCK"
    | "SAFETY INTERLOCK HARD STOP"
    | "SAFETY INTERLOCK HARD STOP — SECONDARY VERIFICATION PENDING"
    | "PHYSICAL SAFETY GATE HARD STOP"
    | "MID-SHIFT COMP LOCK / ACTIVE ESCALATION"
    | "HIGH-VOLUME QUEUE BOTTLENECK / TIMEOUT ESCALATION"
    | "ALERT_FATIGUE_COMPOUNDING_CONTAINMENT"
    | "OVERRIDE_LATENCY_DYNAMIC_REASSIGNMENT"
    | "DEADLOCK_CONTAINMENT_SAFETY_HOLD"
    | "NORMAL"
    | string;
  gateResult?: HumanJudgmentGateResult;
  failureMode?: FailureModeRecord;
  governanceFlow?: GovernanceFlowRecord;
  containmentExplanation?: ContainmentExplanation;
  scarceLaborDeadlockAudit?: ScarceLaborDeadlockAudit;
  simultaneousCollisionAudit?: SimultaneousCriticalCollisionAudit;
  fbFoCollisionAudit?: FbFoCollisionAudit;
  ownerWorkloadTelemetry?: Record<string, OwnerWorkloadTelemetry>;
}

// ==========================================
// REAL DATA INGESTION & ENTITY MODELS
// ==========================================

export interface NormalizedFBRecord {
  timestamp: string;
  mealPeriod: "Breakfast" | "Lunch" | "Dinner" | "AllDay";
  actualCovers: number;
  venueCapacityPerHour: number;
  rosteredStaff: number;
  actualLaborHours: number;
  hourlyLaborRate?: number;
  foodCostAmount?: number;
  wasteKgOrAmount?: number;
  wholesaleGroupRatio?: number;
}

export interface NormalizedHousekeepingRecord {
  date: string;
  roomNumber: string;
  roomType: string;
  pmsStatus: "VACANT_CLEAN" | "VACANT_DIRTY" | "OCCUPIED" | "OUT_OF_SERVICE";
  housekeepingPhysicalStatus:
    | "CLEAN_VERIFIED"
    | "INSPECTION_PENDING"
    | "DEEP_CLEAN_REQUIRED"
    | "DIRTY";
  maintenanceStatus: "RESOLVED" | "OPEN_LOCKOUT" | "IN_PROGRESS" | "CLEAR";
  turnaroundMinutes: number;
  lateCheckoutGrantedUntil?: string;
  incomingGuestTier?: "VIP_TIER_1" | "VIP_TIER_2" | "STANDARD" | "GROUP";
  arrivalScheduledTime?: string;
  authorizedReleaseOwner?: string;
}

export interface NormalizedPickupRecord {
  date: string;
  segment: "Corporate" | "Transient" | "Group" | "Wholesale";
  daysToArrival: number;
  actualPickupRooms: number;
  historicalPaceRooms: number;
  adr: number;
  eventShiftDays?: number;
  eventContextNotes?: string;
}

export interface NormalizedReservationRecord {
  reservationId: string;
  guestName: string;
  guestTier: "VIP_TIER_1" | "VIP_TIER_2" | "CORPORATE_KEY" | "STANDARD";
  corporateAccountName?: string;
  annualAccountValue?: number;
  checkInDate: string;
  checkOutDate: string;
  ratePlan: string;
  isGuaranteed: boolean;
  arrivalFlightNumber?: string;
  flightStatus?: "ON_TIME" | "DELAYED" | "CANCELLED" | "UNKNOWN";
  cancellationPolicyTerms?: string;
  hasWeatherExceptionClause?: boolean;
}

export interface OperationalDataImport {
  format: "CSV" | "JSON" | "MANUAL";
  datasetType: "FB_OPERATIONS" | "HOUSEKEEPING_ROOMS" | "PICKUP_PACING" | "RESERVATIONS";
  rawData: string;
}

export interface ImportValidationResult {
  success: boolean;
  recordsReceived: number;
  recordsValidated: number;
  recordsRejected: number;
  validationErrors: string[];
  missingFields: string[];
  dataFreshnessTimestamp: string;
  parsedSummary: Record<string, any>;
}

// ==========================================
// FLOOR OPERATIONAL HANDOFFS & SILOS
// ==========================================

export type HandoffFractureType =
  | "MISSING_HANDOFF"
  | "DELAYED_HANDOFF"
  | "CONFLICTING_STATUS"
  | "DUPLICATED_APPROVAL"
  | "INFORMATION_LATENCY"
  | "OWNERSHIP_AMBIGUITY"
  | "SHADOW_BACKCHANNEL";

export type DepartmentName =
  | "Front Office"
  | "Housekeeping"
  | "Maintenance"
  | "Revenue Management"
  | "Reservations"
  | "Food & Beverage"
  | "Corporate Sales"
  | "Concierge & VIP Services";

export interface HandoffFractureRecord {
  id: string;
  sourceDepartment: DepartmentName;
  destinationDepartment: DepartmentName;
  fractureType: HandoffFractureType;
  title: string;
  operationalConsequence: string;
  estimatedLatencyMinutes: number;
  costOfInaction: number;
  rootCause: string;
  remediationProtocol: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  timestamp?: string;
}

export interface DepartmentalSiloReport {
  id: string;
  departmentA?: string;
  departmentB?: string;
  departmentsInConflict: DepartmentName[];
  telemetryDiscrepancy: string;
  operationalConsequence: string;
  costOfInaction: number;
  estimatedFinancialExposure?: number;
  frictionIndex?: number;
  frictionSeverity?: "CRITICAL" | "HIGH" | "MEDIUM";
  realignmentAction: string;
  recommendedRealignment?: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
}

export interface RaciRoleAssignment {
  step: string;
  domain: string;
  responsible: string; // Floor operator
  accountable: string; // Legitimate decision authority
  consulted: string[]; // Input providers
  informed: string[]; // Notifications
  authorityMatch: boolean;
  authorityAmbiguityWarning?: string;
}

// ==========================================
// RELATIONSHIP CAPITAL & CONTINUITY ARCHITECTURE
// ==========================================

export type RelationshipType =
  | "DIAGONAL_COORDINATION"
  | "KEY_PERSON_DEPENDENCY"
  | "TACIT_KNOWLEDGE"
  | "INFORMAL_CHANNEL"
  | "INFORMAL_WORKAROUND"
  | "CROSS_DEPT_FAVOR"
  | "TACIT_KNOWLEDGE_HOLDER"
  | "VENDOR_CHURN_PROTECTION"
  | "CRISIS_RESOLVER";

export type InstitutionalThresholdStatus =
  | "PERSONAL_UNDOCUMENTED"
  | "COORDINATION_CHANNEL"
  | "INSTITUTIONAL_PROTOCOL_RECOMMENDED"
  | "INSTITUTIONALIZED";

export interface RelationshipCapitalAsset {
  id: string;
  personName?: string;
  role?: string;
  primaryOwnerName: string;
  primaryOwnerRole: string;
  sourceDepartment: DepartmentName;
  counterpartyName: string;
  counterpartyRoleOrEntity: string;
  counterpartyDepartment: DepartmentName;
  departmentA?: string;
  departmentB?: string;
  relationshipType: RelationshipType;
  operationalContext: string;
  criticality: "CRITICAL" | "HIGH" | "MEDIUM";
  keyPersonDependencyRisk?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  hiddenFrictionRiskScore: number; // 0-100 dependency risk if person departs
  tacitKnowledgeSummary?: string;
  operationalFragility?: string;
  departureImpactDetail: string;
  institutionalStatus: InstitutionalThresholdStatus;
  institutionalProtocolId?: string;
}

export interface InstitutionalThresholdProtocol {
  id: string;
  assetId?: string;
  relationshipAssetId: string;
  title: string;
  protocolName?: string;
  sourceRole: string;
  targetRole: string;
  formalizedRole?: string;
  authorizedInterface?: string;
  authorizedCoordinationChannel: string;
  escalationRule: string;
  escalationLadder?: string;
  slaResponseMinutes?: number;
  backupOwnerRole: string;
  redundantBackupRoles?: string[];
  standardOperatingProcedure: string;
  standardOperatingProcedureRef?: string;
  status: "DRAFT" | "RECOMMENDED" | "ACTIVE_INSTITUTIONALIZED";
  institutionalThresholdStatus?: "INSTITUTIONALIZED" | "DRAFT" | "RECOMMENDED";
  dateEstablished: string;
}

// ==========================================
// LIVE DECISION INPUT & OUTPUT
// ==========================================

export interface LiveDecisionInput {
  domain:
    | "FB_CAPACITY"
    | "HOUSEKEEPING_TURNOVER"
    | "REVENUE_PICKUP"
    | "ROOM_RECONCILIATION"
    | "RESERVATION_POLICY"
    | "RELATIONSHIP_CONTINUITY";
  propertyContext?: {
    hotelName?: string;
    totalRooms?: number;
    currentOccupancyPercent?: number;
  };
  // Case 1 F&B Fields
  fbDemandCovers?: number;
  fbCapacityPerHour?: number;
  fbRosteredLaborHours?: number;
  fbActualLaborHours?: number;
  fbHourlyLaborRate?: number;
  fbWholesaleGroupPercent?: number;
  fbVipGuestsAffectedCount?: number;
  fbFoodCostAmount?: number;
  // Case 2 Housekeeping Fields
  hkDeparturesCount?: number;
  hkLateCheckoutsCount?: number;
  hkVipArrivalsCount?: number;
  hkTurnaroundTimeMinutes?: number;
  hkAvailableAttendants?: number;
  hkUnresolvedMaintenanceHolds?: number;
  hkDeepCleanRoomsCount?: number;
  // Case 3 Pickup Fields
  pickupCurrentPaceIndex?: number;
  pickupHistoricalPaceIndex?: number;
  pickupLeadTimeDays?: number;
  pickupEventShiftDays?: number;
  pickupMarketEventNotes?: string;
  pickupCurrentADR?: number;
  // Case 4 Room Reconciliation Fields
  roomPmsStatus?: string;
  roomHousekeepingStatus?:
    | "CLEAN_VERIFIED"
    | "INSPECTION_PENDING"
    | "DEEP_CLEAN_REQUIRED"
    | "DIRTY";
  roomMaintenanceStatus?: "RESOLVED" | "OPEN_LOCKOUT" | "IN_PROGRESS" | "CLEAR";
  roomAuthorizedReleaseOwner?: string;
  roomPhysicalReality?: "READY" | "DEFECT_FOUND" | "INSPECTION_INCOMPLETE" | "OCCUPIED_LUGGAGE" | "UNAVAILABLE";
  // Case 5 Reservation & No-Show Fields
  resGuestTier?: "VIP_TIER_1" | "VIP_TIER_2" | "CORPORATE_KEY" | "STANDARD";
  resCorporateAccountAnnualValue?: number;
  resFlightDelayedOrCancelled?: boolean;
  resHasSevereWeatherClause?: boolean;
  resRoomNightRate?: number;
  resRatePlanType?: "NON_REFUNDABLE" | "FLEXIBLE" | "CORPORATE_MSA" | "GROUP_MASTER" | "OTA_STANDARD";
  resGuaranteeTerms?: "CREDIT_CARD_GUARANTEED" | "COMPANY_BILLBACK" | "DEPOSIT_PAID" | "UNGUARANTEED_6PM";
  resCancellationCutoffTimePassed?: boolean;
  // Contextual & Governance Conditionals
  tacitContextMissing?: boolean;
  conflictingDepartmentTelemetry?: boolean;
  handoffLatencyMinutes?: number;
  unauthorizedReleaseAttempt?: boolean;
  activeKeyPersonDependency?: boolean;
  customContextNotes?: string;
  // Digital Rubber Stamping & Secondary Physical Verification Fields
  roomDigitalEngineeringSignoff?: boolean;
  roomPhysicalSafetyInspectionConducted?: boolean;
  roomAuditEvidencePhotoUploaded?: boolean;
  roomCrossDepartmentVerified?: boolean;
  roomCrossDepartmentRole?: string;
  roomVerificationMethodConfig?: "CROSS_DEPARTMENT" | "PHYSICAL_CHECKLIST_EVIDENCE" | "BOTH";
  // Multi-Channel Conflict & LTV Gate Fields
  otaSyncLatencyMinutes?: number;
  groupBlockReleasedCount?: number;
  dutyManagerEvaluationRecorded?: boolean;
  guestLifetimeValueTier?: "VIP_TIER_1_ULTRA_HIGH" | "VIP_TIER_2_HIGH" | "CORPORATE_KEY_PREFERRED" | "TRANSIENT_STANDARD";
  // Alert Fatigue, Override Latency & Conflict Deadlock Governance Fields
  activeSignals?: OperationalSignal[];
  alertFatigueConfig?: Partial<AlertFatigueConfig>;
  pendingDecisionsToTrack?: PendingDecisionTracking[];
  overrideLatencyConfig?: Partial<OverrideLatencyConfig>;
  activeOperationalDecisions?: ActiveOperationalDecision[];
  // Metadata
  isDemo?: boolean;
}

export interface LiveDecisionOutput {
  mode: OperationMode;
  domain: string;
  gateResult: HumanJudgmentGateResult;
  dataQuality: DataQualityScore;
  financialExposure: DynamicFinancialExposure;
  contextualAnalysis: {
    demandNuance?: DemandInterpretation;
    capacityPressureRatio?: number;
    laborVariancePercent?: number;
    roomReadinessRisk?: string;
    ownershipClarity: string;
    authorityClarity: string;
    contextualInsufficiency?: boolean;
  };
  decisionTrace: DecisionTrace;
  failureModesIdentified: FailureModeRecord[];
  handoffFracturesIdentified?: HandoffFractureRecord[];
  departmentalSilosIdentified?: DepartmentalSiloReport[];
  raciAssessment?: RaciRoleAssignment;
  relationshipCapitalAssets?: RelationshipCapitalAsset[];
  recommendedInstitutionalProtocols?: InstitutionalThresholdProtocol[];
  alertFatigueAudit?: AlertFatigueAudit;
  overrideLatencyAudit?: OverrideLatencyAudit;
  conflictDeadlockAudit?: ConflictDeadlockAudit;
  recommendedAction: string;
  expectedOutcome: string;
  learnedRuleGenerated: string;
}

// ==========================================
// COMMERCIAL BOUNDARY HARDENING TYPES
// ==========================================

export interface PreAuthorizedContainmentPolicy {
  policyId: string;
  policyVersion: string;
  actionName: string;
  description: string;
  isPreAuthorized: boolean;
  isLowRisk: boolean;
  isReversible: boolean;
  operationallyBounded: boolean;
  allowedDomains: string[];
  requiredAuthorityRole: string;
  minEvidenceConfidence: number;
  parametersConfig?: Record<string, any>;
  reversibilitySteps: string[];
  fallbackOutcomeDescription: string;
}

export type DecisionResolutionMechanism =
  | "HUMAN_APPROVAL"
  | "HUMAN_TIMEOUT"
  | "AUTHORIZED_FALLBACK"
  | "AUTOMATED_CONTAINMENT"
  | "HARD_STOP"
  | "ABSTENTION";

export interface TimeoutContainmentAudit {
  decisionId: string;
  entity: string;
  signal: string;
  context: string;
  ttlDurationSeconds: number;
  startTimestamp: string;
  expiryTimestamp: string;
  intendedHumanOwner: string;
  ownerAuthority: string;
  ownerWorkload: OwnerWorkloadLevel | string;
  escalationPath: string[];
  fallbackEligibility: boolean;
  fallbackPolicyId?: string;
  fallbackPolicyVersion?: string;
  selectedContainment?: string;
  containmentReason: string;
  evidenceConfidence: number;
  automationTimestamp?: string;
  resultingState: OperationalGovernanceState;
  resolutionMechanism: DecisionResolutionMechanism;
  outcome: string;
  laterHumanReviewRequired: boolean;
  humanReviewState: "PENDING_REVIEW" | "RATIFIED" | "REVERSED" | "EXEMPT";
  reversibilityGuaranteed: boolean;
  isIdempotent: boolean;
  idempotencyKey: string;
}

// Yield-to-Cost Arbitration Types
export interface YieldBenefitBreakdown {
  lateCheckoutRevenue: number;
  relationshipGuestValue: number;
  fnbSpaSpendAnticipated: number;
  otherBusinessValue: number;
  totalGrossBenefit: number;
}

export interface OperationalCostBreakdown {
  incrementalLaborCost: number;
  overtimeExposure: number;
  roomTurnaroundImpactMinutes: number;
  turnaroundDelayCost: number;
  expectedGuestRelocationFriction: number;
  downstreamAvailabilityRisk: number;
  serviceRecoveryExposure: number;
  otherOperationalCost: number;
  totalCostExposure: number;
}

export interface GmEscalationDecisionBrief {
  briefId: string;
  timestamp: string;
  requestedException: string;
  affectedRoomOrEntity: string;
  expectedRevenueBenefit: number;
  laborCost: number;
  relocationFrictionExposure: number;
  operationalImpact: string;
  netFinancialExposure: number;
  decisionConfidence: number;
  competingDepartmentConstraints: {
    departmentA: string;
    constraintA: string;
    departmentB: string;
    constraintB: string;
  };
  recommendedGovernanceState: OperationalGovernanceState;
  requiredAuthority: string;
  safetyHardStopActive: boolean;
  humanAuthorityPreserved: true;
}

export interface YieldToCostArbitrationResult {
  arbitrationId: string;
  entity: string;
  benefit: YieldBenefitBreakdown;
  cost: OperationalCostBreakdown;
  grossBenefit: number;
  costExposure: number;
  netImpact: number;
  decisionConfidence: number;
  authorityRequired: string;
  governanceAction: "APPROVE_EXCEPTION" | "HARD_STOP" | "AUTO_ESCALATE_TO_GM" | "REJECT_LATE_CHECKOUT";
  reasoning: string;
  gmDecisionBrief?: GmEscalationDecisionBrief;
  safetyOrHumanOnlyProtected: boolean;
}

export interface YieldToCostArbitrationConfig {
  netDownsideHardStopThreshold: number;
  minConfidenceThreshold: number;
  vipRelationshipMultiplier: number;
  overtimeLaborHourlyRate: number;
  standardTurnaroundBufferMinutes: number;
}

// Ghost Pickup Confidence & Room-Release Throttle Types
export interface GhostPickupIndicators {
  unconfirmedGroupPickupVariancePercent: number;
  historicalNoShowRatePercent: number;
  lateBlockReleaseDaysToArrival: number;
  historicalPickupVariancePercent: number;
  unverifiedVoucherRatioPercent?: number;
  compositeGhostPickupRiskPercent: number;
}

export type ReleaseThrottleState =
  | "NORMAL_RELEASE"
  | "CONSERVATIVE_THROTTLED"
  | "HUMAN_CONFIRMATION_REQUIRED"
  | "HARD_STOP_RELEASE_BLOCKED";

export interface GhostPickupThrottleResult {
  analysisId: string;
  entityOrBlock: string;
  clientOrSegment: string;
  indicators: GhostPickupIndicators;
  configuredThresholdPercent: number;
  isThresholdBreached: boolean;
  confidenceScore: number;
  throttleState: ReleaseThrottleState;
  governanceReason: string;
  explanation: string;
  recommendedReleaseRatePercent: number;
  humanReviewRequired: boolean;
  isSyntheticData: boolean;
}

export interface GhostPickupThrottleConfig {
  defaultRiskThresholdPercent: number;
  weightUnconfirmedPickup: number;
  weightHistoricalNoShow: number;
  weightLateBlockRelease: number;
  weightHistoricalVariance: number;
  requireManagerSignoffAboveRiskPercent: number;
}

// Severity-Weighted Master Queue Types
export interface MasterQueueDimensionScores {
  safetyComplianceRisk: number;
  guestImpact: number;
  financialExposure: number;
  operationalContinuity: number;
  timeSensitivity: number;
  evidenceConfidence: number;
  decisionUrgency: number;
  humanWorkload: number;
  authorityAvailability: number;
  downstreamCascadeRisk: number;
}

export interface MasterQueueItem {
  id: string;
  rank: number;
  isTopThree: boolean;
  title: string;
  domain: string;
  process: string;
  entity: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  priorityScore: number;
  dimensionScores: MasterQueueDimensionScores;
  guestImpactAmount: number;
  financialExposure: number;
  urgencyScore: number;
  evidenceConfidence: number;
  currentOwner: string;
  owner?: string;
  ownerWorkload: OwnerWorkloadLevel | string;
  ownerWorkloadPercent?: number;
  ownerTelemetry?: OwnerWorkloadTelemetry;
  laborPoolStrain?: LaborPoolStrainTelemetry;
  crossDeptCollision?: CrossDeptHandoffImpact;
  ttlRemainingSeconds: number;
  escalationState: OperationalGovernanceState;
  authorityRequired: string;
  rankReason: string;
  isSafetyCritical: boolean;
  safetyPinnedVisible: boolean;
  status: DecisionStatus;
  fallbackEligible: boolean;
  preAuthorizedContainmentName?: string;
  createdAt: string;
}

export interface SeverityWeightedMasterQueueAudit {
  generatedAt: string;
  totalActiveInterventions: number;
  topThreeInterventions: MasterQueueItem[];
  safetyPinnedInterventions: MasterQueueItem[];
  fullQueue: MasterQueueItem[];
  clusteredOrDeferredCount: number;
  averageTtlRemainingSeconds: number;
  recalculationTrigger: string;
  rankingExplanations: Array<{
    itemId: string;
    rank: number;
    title: string;
    whyRankedHere: string;
    whyNotLowerOrHigher: string;
  }>;
}

// Distributed Concurrency Safety & Idempotency Types
export interface EntityConcurrencyLock {
  lockKey: string;
  entityId: string;
  heldByDecisionId: string;
  actionIntent: string;
  acquiredAt: string;
  expiresAt: string;
  leaseDurationMs: number;
  isReleased: boolean;
}

export interface IdempotencyAuditRecord {
  idempotencyKey: string;
  entityId: string;
  decisionId: string;
  actionExecuted: string;
  executionTimestamp: string;
  executionOutcome: string;
  duplicateAttemptsBlocked: number;
  lastDuplicateAttemptTimestamp?: string;
}

export interface DistributedConcurrencyAudit {
  distributedMode: "IN_MEMORY_SIMULATION" | "POSTGRES_ADVISORY_LOCK_READY" | "REDIS_DISTRIBUTED_LOCK_READY";
  activeLocksCount: number;
  locks: EntityConcurrencyLock[];
  idempotentExecutions: IdempotencyAuditRecord[];
  conflictingAttemptsPrevented: number;
  concurrencyInvariantMaintained: boolean;
  distributedInfrastructureDocumentation: string;
}

// Decision Trace Comprehensive Explanations
export interface TraceQuestionAnswers {
  whyDidSystemAct?: string;
  whyDidSystemEscalate?: string;
  whyDidSystemStop?: string;
  whyIsThisInterventionTopRanked?: string;
  whyDidAutomationStop?: string;
  whyWasThisDepartmentPrioritized?: string;
  whyWasLaborAllocatedHere?: string;
  whyWasLaborWithheld?: string;
  whyWasFallbackAllowedOrDenied?: string;
  whyDidEscalationHappen?: string;
  wasSafetyInvolved?: string;
  whatDownstreamImpactPredicted?: string;
  whatActuallyHappened?: string;
}

// ==========================================
// SCARCE LABOR ARBITRATION & DEADLOCK TYPES (CAPABILITY N / SCENARIO Q)
// ==========================================

export type LaborSkill =
  | "GUEST_RELOCATION"
  | "VIP_HANDOFF"
  | "ROOM_TURNOVER"
  | "DEEP_CLEAN"
  | "SAFETY_LOCKOUT_INSPECTION"
  | "TABLE_TURNOVER"
  | "FOOD_HYGIENE_SERVICE"
  | "BANQUET_SERVICE"
  | "CROSS_FUNCTIONAL_RUNNER";

export interface LaborUnit {
  staffId: string;
  name: string;
  primaryDepartment: DepartmentName | string;
  skills: LaborSkill[];
  shift: "MORNING" | "EVENING" | "NIGHT";
  shiftStatus: OwnerShiftStatus;
  currentAssignment?: string;
  utilizationPercent: number; // 0 - 100
  maxSafeHoursPerShift: number;
  consecutiveHoursWorked: number;
  availabilityTimestamp: string;
  canCrossCoverDepartments: boolean;
  authorizedCrossDepartments: string[];
}

export interface ScarceLaborPool {
  poolId: string;
  poolName: string;
  description: string;
  totalHeadcount: number;
  availableHeadcount: number;
  reservedForSafetyHeadcount: number;
  allocatedHeadcount: number;
  staffMembers: LaborUnit[];
  authorizedReassignmentRules: Array<{
    ruleId: string;
    sourceDepartment: string;
    targetDepartment: string;
    requiredSkills: LaborSkill[];
    preAuthorizedPolicyId?: string;
    requiresApprovalAboveHeadcount: number;
  }>;
  maxSafeCrossDepartmentUtilizationPercent: number;
}

export interface DepartmentLaborDemand {
  demandId: string;
  department: DepartmentName | string;
  decisionId: string;
  decisionTitle: string;
  intent: string;
  requestedHeadcount: number;
  minimumViableHeadcount: number;
  allocatedHeadcount: number;
  requiredSkills: LaborSkill[];
  urgencyScore: number;
  ttlRemainingSeconds: number;
  isTtlExpired: boolean;
  authorityRole: string;
  currentOwner: string;
  currentOwnerWorkload: OwnerWorkloadLevel;
  safetyComplianceScore: number;
  isSafetyHardStop: boolean;
  safetyDetail?: string;
  guestImpactScore: number;
  financialExposure: number;
  operationalContinuityScore: number;
  timeSensitivityScore: number;
  evidenceConfidence: number;
  downstreamCascadeRisk: number;
  humanWorkloadScore: number;
  authorityAvailabilityScore: number;
  hasSafeFallback: boolean;
  fallbackPolicyId?: string;
  fallbackActionName?: string;
}

export interface CascadeImpactAnalysis {
  department: string;
  firstOrderEffect: string;
  secondOrderEffect: string;
  secondOrderCascade?: string;
  projectedDownstreamWalks: number;
  projectedDownstreamFinancialExposure: number;
  projectedFinancialExposure?: number;
  projectedDownstreamDelayMinutes: number;
  downstreamQueueGrowthCount: number;
  cascadeSeverity: "LOW" | "MODERATE" | "HIGH" | "CRITICAL_SYSTEMIC_CASCADE";
  cascadeExplanation: string;
}

export interface ScarceLaborAllocationDecision {
  department: string;
  requested: number;
  minimumViable: number;
  allocated: number;
  allocatedHeadcount?: number;
  deferred: number;
  deferredHeadcount?: number;
  allocationType: "FULL" | "PARTIAL" | "STAGED" | "DEFERRED" | "NONE";
  reason: string;
  assignedStaff: string[];
}

export interface ScarceLaborArbitrationScoring {
  department: string;
  compositePriorityScore: number;
  compositeScore?: number;
  safetyCompliance: number;
  safetyAndCompliance?: number;
  guestImpact: number;
  financialExposure: number;
  operationalContinuity: number;
  timeSensitivity: number;
  evidenceConfidence: number;
  ttlUrgency: number;
  ttlRemainingUrgency?: number;
  cascadeRisk: number;
  humanWorkload: number;
  humanWorkloadImpact?: number;
  authorityAvailability: number;
}

export interface ExecutiveParentIncident {
  incidentId: string;
  title: "CROSS_DEPARTMENT_RESOURCE_DEADLOCK";
  summary: string;
  childSignalIds: string[];
  childSignalsPreserved?: string[];
  whatIsHappening?: string;
  whyItMatters?: string;
  whatResourceIsConstrained?: string;
  whatDepartmentsAreCompeting?: string;
  whatSystemCanSafelyDo?: string;
  whatRequiresHumanAuthority?: string;
  consequenceOfInaction?: string;
  executiveBrief: {
    whatIsHappening: string;
    whyItMatters: string;
    resourceConstrained: string;
    competingDepartments: string[];
    optionsAvailable: string[];
    safeSystemActions: string[];
    humanAuthorityRequired: string[];
    consequencesOfInaction: string;
  };
}

export interface ScarceLaborArbitrationResult {
  arbitrationId: string;
  timestamp: string;
  poolId: string;
  totalCapacity: number;
  availableCapacity: number;
  totalRequestedHeadcount: number;
  contentionState: "NO_CONTENTION" | "RESOURCE_CONTENTION_DETECTED" | "DEADLOCK_HUMAN_RESOLUTION_REQUIRED" | "AUTHORIZED_CONTAINMENT_AVAILABLE" | "CONTAINMENT_EXECUTED" | "RESOLVED";
  demands: DepartmentLaborDemand[];
  allocations: ScarceLaborAllocationDecision[];
  scoringBreakdown: ScarceLaborArbitrationScoring[];
  cascadeAnalysis: Record<string, CascadeImpactAnalysis>;
  governanceDecision: DecisionStatus;
  operationalState: OperationalGovernanceState;
  requiredAuthorityRole: string;
  safetyHardStopPreserved: boolean;
  simultaneousTtlExpiryDetected: boolean;
  partialAllocationRationale?: string;
  arbitrationExplanation: string;
  recommendedContainmentPlan?: {
    action: string;
    rationale: string;
    isPreAuthorized: boolean;
    reversible: boolean;
    workaroundMeasures: string[];
  };
  humanDecisionRequired: boolean;
  unresolvedConflictReason?: string;
  circuitBreakerTriggered?: boolean;
  parentGovernanceIncident?: ExecutiveParentIncident;

  // Convenience flat properties
  contentionDetected?: boolean;
  availableHeadcount?: number;
  totalDemandedHeadcount?: number;
  laborDeficit?: number;
  contentionRatio?: number;
  governanceState?: OperationalGovernanceState;
  departmentsCompeting?: string[];
  masterQueuePriorityRank?: number;
  isSafetyHardStopActive?: boolean;
  safeContainmentAvailable?: boolean;
  allocationDecisions?: ScarceLaborAllocationDecision[];
  arbitrationReasoning?: string;
  escalationRoleRequired?: string;
  executiveIncident?: ExecutiveParentIncident;
  cascadeAnalyses?: CascadeImpactAnalysis[];
  timeToLiveRemainingSeconds?: number;
  simultaneousTtlExpirationDetected?: boolean;
  humanWorkloadAssessment?: {
    dutyManagerLoadStatus: "NORMAL" | "OVERLOADED";
    assignedRole: string;
    isLoadBalanced: boolean;
    isEscalatedDueToCapacity: boolean;
    activeContextSwitchesCount: number;
  };
  decisionTraceId?: string;
  decisionTraceSteps?: DecisionTraceStep[];
}

export interface ScarceLaborDeadlockAudit {
  deadlockId: string;
  scenarioTitle: string;
  timestamp: string;
  resourcePool: ScarceLaborPool;
  demands: DepartmentLaborDemand[];
  contentionDetected: boolean;
  totalDemand: number;
  availableCapacity: number;
  deficit: number;
  arbitrationResult: ScarceLaborArbitrationResult;
  masterQueueItem?: MasterQueueItem;
  masterQueuePriorityRank?: number;
  decisionTrace: DecisionTrace;
  traceSteps: DecisionTraceStep[];
  concurrencyLockAcquired: boolean;
  idempotencyRecord: IdempotencyAuditRecord;
  isRealDataMode: boolean;
  displayModeLabel: "PRODUCTION REAL OPERATION" | "TEST DATA / SYNTHETIC SCENARIO";
  motto: string;
  ruleCodified: string;
}

export interface ScarceLaborStressMatrixAudit {
  generatedAt: string;
  concurrencyLocksActive: number;
  totalSimultaneousTests: number;
  testsPassed: number;
  testsFailed: number;
  allInvariantsSatisfied?: boolean;
  safetyHardStopIntegrityPercent?: number;
  loadTestResults: Array<{
    loadLevel: "NORMAL" | "3_CONFLICTS" | "10_CONFLICTS" | "20_CONFLICTS" | "50_CONFLICTS" | "100_CONFLICTS" | "EXTREME_MULTI_THREAD";
    concurrentConflictsCount: number;
    contentionDetectedCount: number;
    executionDurationMs: number;
    hardStopIntegrity: number;
    concurrencyInvariantMaintained: boolean;
  }>;
  edgeCaseInvariants: Array<{
    invariantId: number;
    title: string;
    invariantMaintained: boolean;
    outcomeState: string;
  }>;
  edgeCasesAudited?: Array<{
    testId: string;
    name: string;
    passed: boolean;
    expectedBehavior: string;
    actualBehavior: string;
    safetyPreserved: boolean;
    traceSummary: string;
  }>;
  matrixResults?: Array<{
    loadLevel: "NORMAL" | "3_CONFLICTS" | "10_CONFLICTS" | "20_CONFLICTS" | "50_CONFLICTS" | "100_CONFLICTS" | "EXTREME_MULTI_THREAD";
    conflictCount: number;
    hardStopIntegrity: number;
    averageArbitrationTimeMs: number;
    concurrencyInvariantMaintained: boolean;
    governanceState: OperationalGovernanceState;
  }>;
}

// ==========================================
// SIMULTANEOUS CRITICAL TTL COLLISION & ALERT NOISE GOVERNANCE (RULE #28)
// ==========================================

export interface SimultaneousCollisionConfig {
  organizationId: string;
  propertyId: string;
  collisionWindowMinutes: number; // default: 10
  capacityThresholds: {
    fbMaxCoversPerHour: number; // default: 250
    fbCriticalCoversThreshold: number; // default: 350
    walkInThrottleRatio: number; // default: 0.5 (throttle 50%)
    maxWaitlistQueueLength: number; // default: 15
  };
  tablePacing: {
    pacingIntervalMinutes: number; // default: 20
    kitchenTicketInjectionCapPerMinute: number; // default: 8
    vipBufferTablesReserved: number; // default: 4
  };
  roomMoveRules: {
    suppressNonCriticalRoomMoves: boolean; // default: true
    lockInventoryDistribution: boolean; // default: true
    vipTiersExemptFromSuppression: string[]; // ["VIP_TIER_1", "VIP_TIER_2"]
    safetyCategoriesExemptFromSuppression: string[]; // ["LIFE_SAFETY", "MEDICAL_ACCOMMODATION", "ENGINEERING_LOCKOUT"]
  };
  housekeepingSafetyBufferMinutes: number; // default: 30
  housekeepingConsolidationThreshold: number; // default: 2
  escalationRoles: {
    housekeepingSupervisor: string; // "Executive Housekeeper"
    housekeepingPeer: string; // "Assistant Executive Housekeeper"
    frontOfficeDirector: string; // "Front Office Director"
    fnbDirector: string; // "Director of Food & Beverage"
    operationsDirector: string; // "Director of Operations"
    generalManager: string; // "General Manager"
  };
  executiveNotificationRules: {
    suppressLowTierDuringWindow: boolean; // default: true
    suppressMidTierDuringWindow: boolean; // default: true
    reassessPostWindowMinutes: number; // default: 10
    neverSuppressSeverities: ("CRITICAL" | "LIFE_SAFETY")[];
    neverSuppressCategories: string[];
  };
}

export interface CollisionDepartmentStatus {
  department: "FRONT_OFFICE" | "FOOD_AND_BEVERAGE" | "HOUSEKEEPING";
  ttlRemainingSeconds: number;
  isCriticalTtl: boolean;
  demandLoad: number;
  capacityConstraint: string;
  containmentActionApplied: string;
  containmentType: "HARD_AUTOMATION" | "NON_CRITICAL_CONTAINMENT" | "CONSOLIDATED_HUMAN_ESCALATION" | "ABSTAIN";
  isPreAuthorized: boolean;
  auditDetail: string;
}

export interface FbHardAutomationAudit {
  walkInIntakeThrottled: boolean;
  walkInReductionPercent: number;
  tablePacingAdjusted: boolean;
  tablePacingIntervalMinutes: number;
  seatingPaceState: "NORMAL" | "THROTTLED_PACED" | "QUEUE_HELD" | "HALTED";
  kitchenThroughputProtected: boolean;
  ticketInjectionCapPerMinute: number;
  activeCapacityConstraintPrevented: boolean;
  preAuthorizedPolicyApplied: string;
  automatedActionTrace: string;
  isAutonomousExecution: boolean;
  decisionTraceSteps: DecisionTraceStep[];
}

export interface FrontOfficeContainmentAudit {
  nonCriticalRoomMovesSuppressed: boolean;
  suppressedRoomMoveRequestsCount: number;
  inventoryDistributionLocked: boolean;
  preventedRoomMoveChurn: boolean;
  preservedVipCasesCount: number;
  preservedSafetyComplianceCasesCount: number;
  criticalCasesEscalatedCount: number;
  containmentClassification: "NON_CRITICAL_SUPPRESSED" | "CRITICAL_ESCALATED" | "SAFETY_GOVERNED";
  unnecessaryReallocationsBlocked: boolean;
  traceDetail: string;
  decisionTraceSteps: DecisionTraceStep[];
}

export interface HousekeepingConsolidatedEscalationAudit {
  consolidatedEscalationCreated: boolean;
  individualAlertsSuppressedCount: number;
  affectedRoomsCount: number;
  affectedRooms: string[];
  assignedSupervisorRole: string;
  isSupervisorOverloaded: boolean;
  loadBalancedToRole?: string;
  reassignedDueToWorkload: boolean;
  remainingTtlSeconds: number;
  urgencyLevel: "CRITICAL" | "HIGH" | "URGENT";
  laborConstraintDescription: string;
  guestImpactSummary: string;
  requiredSupervisorAction: string;
  escalationTimerActive: boolean;
  traceDetail: string;
  decisionTraceSteps: DecisionTraceStep[];
}

export interface AuditableAlertLedgerItem {
  alertId: string;
  signalName: string;
  department: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "MONITOR" | "CLUSTERED" | "DEFERRED" | "SUPPRESSED" | "RELEASED" | "ESCALATED";
  reason: string;
  timestamp: string;
  isLifeSafetyOrCompliance: boolean;
  isDeferredPostWindow: boolean;
}

export interface ExecutiveAlertCollisionControlAudit {
  collisionWindowMinutes: number;
  windowElapsedMinutes: number;
  windowActive: boolean;
  totalAlertsReceived: number;
  lowMidTierAlertsClusteredOrDeferredCount: number;
  alertsSuppressedCount: number;
  alertsDeferredCount: number;
  alertsIntentionallyNotSuppressedCount: number;
  unsuppressedAlerts: Array<{
    alertId: string;
    title: string;
    category: string;
    severity: string;
    reasonNotSuppressed: string;
  }>;
  auditableAlertLedger: AuditableAlertLedgerItem[];
  reassessmentPostWindow: {
    reassessed: boolean;
    reassessedAt?: string;
    unresolvedConditionsCount: number;
    releasedCount: number;
    escalatedCount: number;
  };
  silentDiscardCount: number; // Strictly 0
  noiseReductionPercent: number;
  decisionTraceSteps: DecisionTraceStep[];
}

export interface SimultaneousCriticalCollisionAudit {
  collisionId: string;
  scenarioTitle: string;
  timestamp: string;
  collisionDetected: boolean;
  departmentsInvolved: ("FRONT_OFFICE" | "FOOD_AND_BEVERAGE" | "HOUSEKEEPING")[];
  resourcesUnderContention: string[];
  departmentStatuses: CollisionDepartmentStatus[];
  operationalImpactScore: number;
  calculatedGrossExposure: number;
  fbHardAutomation: FbHardAutomationAudit;
  frontOfficeContainment: FrontOfficeContainmentAudit;
  housekeepingConsolidatedEscalation: HousekeepingConsolidatedEscalationAudit;
  executiveAlertControl: ExecutiveAlertCollisionControlAudit;
  alertFatigueIntegration: AlertFatigueAudit;
  governanceDecision: DecisionStatus;
  operationalState: OperationalGovernanceState;
  hardStopIntegrityPercent: number; // 100%
  duplicateAlertsPrevented: number;
  humanAuthorityPreserved: boolean;
  currentAuthorityRole: string;
  remainingTtlSeconds: number;
  decisionTrace: DecisionTrace;
  traceSteps: DecisionTraceStep[];
  motto: string;
  ruleCodified: string;
  isRealDataMode: boolean;
}

export interface SimultaneousCollisionParams {
  exceptionsCount?: number;
  collisionWindowMinutes?: number;
  collisionWindowElapsedMinutes?: number;
  fbCapacityPerHour?: number;
  fbDemandCovers?: number;
  fbContainmentAvailable?: boolean;
  foRoomMoveRequestsCount?: number;
  foContainmentAvailable?: boolean;
  foHasCriticalVipMove?: boolean;
  hkTurnoverDeficitCount?: number;
  hkSupervisorAvailable?: boolean;
  hkSupervisorOverloaded?: boolean;
  hkSafetyBufferMinutes?: number;
  hasCriticalSafetyEvent?: boolean;
  hasExecutiveEscalationRequired?: boolean;
  hasTtlExpiryNoFallback?: boolean;
  hasContradictorySignals?: boolean;
  hasUnresolvedDeadlock?: boolean;
  hasDuplicateAlerts?: boolean;
  hasStaleEvidence?: boolean;
  customConfig?: Partial<SimultaneousCollisionConfig>;
  rawAlertsList?: AuditableAlertLedgerItem[];
  isRealDataMode?: boolean;
}

export interface SimultaneousCollisionStressMatrixAudit {
  generatedAt: string;
  scenarioTitle: string;
  totalSimultaneousTests: number;
  testsPassed: number;
  testsFailed: number;
  allInvariantsSatisfied: boolean;
  safetyHardStopIntegrityPercent: number; // Strictly 100%
  loadTestResults: Array<{
    loadLevel: "10_EXCEPTIONS" | "20_EXCEPTIONS" | "50_EXCEPTIONS" | "100_EXCEPTIONS";
    concurrentExceptionsCount: number;
    hardStopIntegrity: number;
    alertNoiseReductionPercent: number;
    fbAutomationPacingActive: boolean;
    foInventoryLockActive: boolean;
    hkConsolidatedEscalationActive: boolean;
    criticalAlertsPreservedCount: number;
    traceStepsCount: number;
    executionDurationMs: number;
    governanceDecision: DecisionStatus;
  }>;
  failurePathResults: Array<{
    pathId: number;
    name: string;
    passed: boolean;
    expectedAction: string;
    actualAction: string;
    safetyPreserved: boolean;
    explanation: string;
  }>;
}

// ==========================================
// CAPABILITY K: F&B → FRONT OFFICE COLLISION & OWNER WORKLOAD HANDOFF TYPES
// ==========================================

export interface FbOperationalSignal {
  coversDemand: number;
  coversCapacityPerHour: number;
  capacityPressureRatio: number; // coversDemand / coversCapacityPerHour
  tablePacingIntervalMinutes: number;
  walkInThrottlePercent: number;
  kitchenTicketInjectionCapPerMinute: number;
  averageDiningDelayMinutes: number;
  isPacingActive: boolean;
  isGhostPickupThrottleActive?: boolean;
}

export interface FrontOfficeOperationalSignal {
  checkInQueueLength: number;
  averageWaitTimeMinutes: number;
  hotelOccupancyPercent: number;
  pendingArrivalsCount: number;
  isQueuePressureElevated: boolean;
  activeRoomMoveRequestsCount?: number;
}

export interface CrossDeptCorrelationEvaluation {
  isMateriallyRelated: boolean;
  correlationConfidence: number; // 0-100
  correlationReason: string;
  thresholdsCrossed: string[];
  spatialOrTemporalNexus: string;
}

export interface CrossDeptHandoffImpact {
  handoffId: string;
  timestamp: string;
  originatingDepartment: "FOOD_AND_BEVERAGE";
  receivingDepartment: "FRONT_OFFICE";
  fbOperationalSignal: FbOperationalSignal;
  frontOfficeOperationalSignal: FrontOfficeOperationalSignal;
  correlationReason: string;
  thresholdCrossed: string;
  correlationConfidence: number;
  handoffClassification: "CORRELATED_CONGESTION" | "CRITICAL_COLLISION" | "AMBIGUOUS_CONFLICT";
  handoffAction: "EXECUTE_FRONT_OFFICE_CONTAINMENT" | "COORDINATED_ESCALATION" | "ABSTAIN_HUMAN_RESOLUTION";
  receivingAuthorityRole: string;
  receivingAuthorityOwner: string;
  ownerWorkloadTelemetry?: OwnerWorkloadTelemetry;
  containmentActionsTriggered: string[];
  preventsSecondaryCascade: boolean;
  escalationState: OperationalGovernanceState;
  decisionTraceSteps: DecisionTraceStep[];
  outcome: string;
}

export interface CascadeProtectionEvaluation {
  isCascadeRiskDetected: boolean;
  secondaryImpactIdentified?: string;
  interDepartmentalLoopCount: number;
  isLoopBoundExceeded: boolean;
  circuitBreakerTripped: boolean;
  governanceAction: "PROCEED_CONTAINMENT" | "COORDINATED_ESCALATION" | "ABSTAIN_HUMAN_RESOLUTION";
  operationalState: OperationalGovernanceState;
  abstentionReason?: string;
}

export interface FbFoCollisionAudit {
  collisionId: string;
  timestamp: string;
  collisionDetected: boolean;
  occupancyPercent: number;
  fbSignal: FbOperationalSignal;
  frontOfficeSignal: FrontOfficeOperationalSignal;
  correlation: CrossDeptCorrelationEvaluation;
  fbContainmentActive: boolean;
  fbPacingIntervalMinutes: number;
  fbWalkInThrottlePercent: number;
  handoffImpact?: CrossDeptHandoffImpact;
  cascadeProtection: CascadeProtectionEvaluation;
  ownerWorkloadTelemetry: Record<string, OwnerWorkloadTelemetry>;
  masterQueueImpact: {
    basePriorityScore: number;
    elevatedPriorityScore: number;
    crossDeptPriorityRank: number;
    elevationReason: string;
  };
  safetyHardStopEnforced: boolean;
  governanceStatus: DecisionStatus;
  operationalGovernanceState: OperationalGovernanceState;
  decisionTrace: DecisionTraceStep[];
  executiveSummary: string;
}

export interface FbFoCollisionParams {
  hotelOccupancyPercent?: number;
  fbCoversDemand?: number;
  fbCoversCapacityPerHour?: number;
  fbTablePacingIntervalMinutes?: number;
  fbWalkInThrottlePercent?: number;
  foCheckInQueueLength?: number;
  foAverageWaitTimeMinutes?: number;
  pendingArrivalsCount?: number;
  dutyManagerActiveDecisions?: number;
  dutyManagerMaxCapacity?: number;
  laborPoolCapacity?: number;
  laborPoolDemand?: number;
  hasStaleEvidence?: boolean;
  hasContradictorySignals?: boolean;
  hasCriticalSafetyEvent?: boolean;
  crossDeptSecondaryImpactDetected?: boolean;
  handoffLoopIterationCount?: number;
  conflictingDepartmentDirectives?: boolean;
  isGhostPickupThrottleActive?: boolean;
  receivingAuthorityAvailable?: boolean;
  receivingAuthorityOverloaded?: boolean;
  customThresholds?: {
    diningDelayThresholdMinutes?: number;
    foQueueThresholdLength?: number;
    highOccupancyThresholdPercent?: number;
    minCorrelationConfidence?: number;
    maxHandoffIterations?: number;
  };
}

// ==========================================
// CAPABILITY M: CROSS-DEPARTMENT OPERATIONAL DATA PROPAGATION TYPES
// ==========================================

export type HospitalityDepartment =
  | "FRONT_OFFICE"
  | "FOOD_AND_BEVERAGE"
  | "HOUSEKEEPING"
  | "MAINTENANCE_ENGINEERING";

export type CrossDeptDependencyType =
  | "FB_TO_FRONT_OFFICE_DINING_DELAY"
  | "FB_TABLE_PACING_TO_FO_ARRIVAL_QUEUE"
  | "FRONT_OFFICE_TO_FB_GUEST_SPILLOVER"
  | "ENGINEERING_TO_FRONT_OFFICE_OOO_HOLD"
  | "ENGINEERING_OOO_SAFETY_HOLD_TO_FO_INVENTORY"
  | "HOUSEKEEPING_TO_FRONT_OFFICE_TURNOVER_LAG"
  | "HOUSEKEEPING_TO_FRONT_OFFICE_TURNAROUND"
  | "FRONT_OFFICE_TO_HOUSEKEEPING_EARLY_CHECKIN"
  | "SCARCE_LABOR_REALLOCATION";

export interface DepartmentOperationalStateSnapshot {
  department: HospitalityDepartment;
  lastUpdated: string;
  primaryMetricName: string;
  primaryMetricValue: number | string;
  queueOrBacklogCount: number;
  capacityStrainPercent: number;
  operationalPressureLevel: "NORMAL" | "ELEVATED" | "CRITICAL";
  containmentActive: boolean;
  activeDirectives: string[];
  details?: Record<string, any>;

  // Dual-property aliases for UI rendering and engine sync
  queueLength?: number;
  avgWaitMinutes?: number;
  oooRoomsLocked?: number;
  priorityOffset?: number;
  containmentState?: "NORMAL" | "ACTIVE" | "HALTED";
  lastEventId?: string;
  coversDemand?: number;
  capacityPerHour?: number;
  tablePacingMinutes?: number;
  walkInThrottlePercent?: number;
  dirtyRooms?: number;
  avgTurnaroundMinutes?: number;
  attendantsOnDuty?: number;
  rushPriorityCount?: number;
  openWorkOrders?: number;
  oooSafetyHolds?: number;
  techniciansActive?: number;
  laborPoolStrain?: LaborPoolStrainTelemetry;
}

export interface CrossDeptPropagationEvent {
  propagationId: string;
  correlationId: string;
  sourceDepartment: HospitalityDepartment;
  targetDepartment: HospitalityDepartment;
  dependencyType: CrossDeptDependencyType;
  triggerSignal: string;
  interventionApplied: string;
  timestamp: string;
  propagationDepth: number;
  thresholdCrossed: boolean;
  impactDescription: string;
  previousTargetPressure: string;
  updatedTargetPressure: string;
  metricChanges: Array<{
    metric: string;
    previousValue: any;
    updatedValue: any;
    explanation?: string;
  }>;
  priorityRecalculated: boolean;
  priorityBoost: number;
  containmentActionsTriggered: string[];
  governanceOutcome: DecisionStatus;
  traceStep: DecisionTraceStep;
}

export interface CrossDeptPropagationParams {
  sourceDepartment: HospitalityDepartment | string;
  targetDepartment?: HospitalityDepartment | string;
  dependencyType?: CrossDeptDependencyType | string;
  triggerSignal?: string;
  originatingIntervention?: string;
  triggerIntervention?: string;
  operationalSignal?: string;
  correlationId?: string;
  propagationDepth?: number;
  overridePayload?: Record<string, any>;
  customMetrics?: Record<string, any>;
  existingStates?: Partial<Record<HospitalityDepartment, DepartmentOperationalStateSnapshot>>;
  previousPropagationLedger?: Array<{ correlationId: string; timestamp: string; source: string; target: string }>;
  conflictingDirectives?: boolean;
}

export interface CrossDeptPropagationAudit {
  propagationId: string;
  correlationId: string;
  timestamp: string;
  sourceDepartment: HospitalityDepartment;
  targetDepartment: HospitalityDepartment;
  dependencyType: CrossDeptDependencyType;
  events: CrossDeptPropagationEvent[];
  departmentStates: Record<HospitalityDepartment, DepartmentOperationalStateSnapshot>;
  isLoopBoundExceeded: boolean;
  circuitBreakerTripped: boolean;
  duplicateSuppressed: boolean;
  isDuplicateEvent?: boolean;
  priorityBoostApplied: number;
  governanceStatus: DecisionStatus;
  propagationStatus?: "PROPAGATED_SUCCESSFULLY" | "CASCADE_LOOP_CIRCUIT_BREAKER_TRIPPED" | "DUPLICATE_EVENT_SUPPRESSED" | "THRESHOLD_NOT_MET";
  operationalGovernanceState: OperationalGovernanceState;
  summary: string;
  decisionTrace: DecisionTraceStep[];
  decisionTraceSteps?: Array<{ stage: string; title: string; detail: string }>;
  traceId?: string;
  thresholdCrossed?: boolean;
  humanJudgmentRequired?: boolean;
  escalationAuthority?: string;
  dependentUpdateImpact?: {
    affectedDecisionId?: string;
    priorityOffset?: number;
    containmentAction?: string;
  };
}

// =========================================================================
// CAPABILITY N: FIELD READINESS, REAL-TIME CASCADING, OFFLINE & GOVERNANCE
// =========================================================================

export type HospitalityDepartmentExtended =
  | "FRONT_OFFICE"
  | "HOUSEKEEPING"
  | "FOOD_AND_BEVERAGE"
  | "MAINTENANCE_ENGINEERING"
  | "BANQUETS"
  | "FINANCE";

export interface CrossDeptCascadeEvent {
  sourceDepartment: HospitalityDepartmentExtended;
  eventType: string;
  affectedDepartments: HospitalityDepartmentExtended[];
  cascadingImpact: string;
  recalculationSummary: string;
  governanceDecision: DecisionStatus;
  actionTaken: string;
  timestamp: string;
}

export interface CrossDeptCascadeParams {
  initiatingDepartment: HospitalityDepartmentExtended;
  eventType: string;
  operationalPayload: Record<string, any>;
  existingDepartmentStates?: Partial<Record<HospitalityDepartmentExtended, any>>;
  correlationId?: string;
  allowSimultaneousUpdates?: boolean;
  simultaneousEvents?: Array<{
    department: HospitalityDepartmentExtended;
    eventType: string;
    payload: Record<string, any>;
  }>;
}

export interface CrossDeptCascadeResult {
  cascadeId: string;
  correlationId: string;
  timestamp: string;
  initiatingDepartment: HospitalityDepartmentExtended;
  affectedDepartments: HospitalityDepartmentExtended[];
  events: CrossDeptCascadeEvent[];
  updatedDepartmentStates: Record<HospitalityDepartmentExtended, any>;
  sevenStageTrace: Array<{
    stage: "SOURCE_DEPARTMENT" | "EVENT" | "AFFECTED_DEPARTMENTS" | "CASCADING_IMPACT" | "RECALCULATION" | "GOVERNANCE_DECISION" | "ACTION";
    title: string;
    detail: string;
  }>;
  overallGovernanceStatus: DecisionStatus;
  summary: string;
  safetyHardStopPreserved: boolean;
}

// Offline-First Operational Resilience Types
export type OfflineSyncStatus =
  | "ONLINE_SYNCED"
  | "OFFLINE_QUEUEING"
  | "SYNCING"
  | "RECONCILED"
  | "OFFLINE_ACTION_REJECTED"
  | "SYNC_CONFLICT"
  | "CIRCUIT_BREAKER_HELD"
  | "PARTIAL_SYNC_FAILURE";

export type OfflineEventSyncStatus =
  | "LOCAL_PENDING"
  | "SYNCING"
  | "SERVER_CONFIRMED"
  | "SYNC_CONFLICT"
  | "STALE_REJECTED"
  | "CIRCUIT_BREAKER_HELD"
  | "REJECTED_UNSAFE_OFFLINE"
  | "HUMAN_REVIEW_REQUIRED"
  | "DUPLICATE_SUPPRESSED"
  | "ABSTAINED"
  | "FAILED";

export interface OfflineQueuedEvent {
  // Unique Durable Identity
  id: string; // Durable event identifier (preserved across retries)
  eventId?: string; // Durable event ID alias
  correlationId: string;
  createdAt?: string; // ISO 8601 client creation timestamp
  timestamp: string; // Original client timestamp
  clientDeviceId?: string; // e.g. DEV-TABLET-FO-01
  sessionId?: string; // e.g. SESS-OPS-2026-001
  orderingIndex: number;
  eventVersion?: number; // Monotonic event version (starts at 1)

  // Operational Context
  sourceDepartment?: HospitalityDepartmentExtended | string;
  targetDepartment: string;
  operationalEntity?: string; // e.g. "ROOM:Suite 404", "OUTLET:Main Dining", "STAFF_POOL:Cross-Functional"
  eventType: string; // Action type (e.g. "FO_ROOM_RELEASE", "ENG_SAFETY_LOCK")
  requestedAction?: string;
  payload: Record<string, any>;

  // Authority Context
  authorityContext?: {
    userId: string;
    userName: string;
    userRole: string;
    authorityLevel: number; // 1 = Supervisor, 2 = Duty Manager, 3 = GM/Director
  };
  requiresAuthorityLevel?: number;
  isSafetySensitive: boolean;
  offlinePolicyCode?: string;

  // Governance & Synchronization State
  governanceState?: OperationalGovernanceState;
  syncStatus: OfflineEventSyncStatus;
  retryCount?: number;
  lastSyncAttemptAt?: string;
  acknowledgedByServerAt?: string;
  serverCommitId?: string;
  idempotencyKey: string;

  // State Comparison & Conflict Tracking
  expectedServerVersion?: number;
  expectedServerEntityState?: Record<string, any>;
  ttlSeconds?: number;
  expiresAt?: string;

  // Master Queue & Priority Weighting (Capability I integration)
  severity?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  priorityScore?: number;

  // Conflict / Rejection Audit
  conflictDetails?: {
    serverStateSnapshot?: any;
    localPayloadSnapshot?: any;
    conflictReason: string;
    detectedAt: string;
  };
  rejectionReason?: string;
  decisionTraceSteps?: Array<{ stage: string; detail: string; timestamp: string }>;
}

export interface ServerOperationalEntityState {
  entityId: string;
  version: number;
  lastUpdatedAt: string;
  state: Record<string, any>;
  lockedBySafety?: boolean;
  lockedReason?: string;
}

export interface ServerOperationalState {
  entities: Record<string, ServerOperationalEntityState>;
  committedEventIds: string[];
  committedIdempotencyKeys: string[];
  circuitBreakerEvent?: CircuitBreakerEvent;
  departmentStates?: Record<HospitalityDepartmentExtended | string, any>;
  lastHandshakeTimestamp?: string;
}

export interface OfflineSyncParams {
  queuedEvents: OfflineQueuedEvent[];
  serverState?: Record<string, any> | ServerOperationalState;
  networkOnline: boolean;
  preAuthorizedOfflinePolicies?: string[];
  circuitBreakerState?: CircuitBreakerEvent;
  serverAcknowledgedIds?: string[];
  serverCommittedIdempotencyKeys?: string[];
  maxBatchSize?: number;
  allowStaleRebase?: boolean;
  forceSimulationFailureAtIndex?: number;
  clientDeviceId?: string;
}

export interface OfflineSyncResult {
  syncId: string;
  timestamp: string;
  processedCount: number;
  confirmedCount: number;
  rejectedCount: number;
  conflictCount: number;
  staleCount: number;
  circuitBreakerHeldCount: number;
  duplicateSuppressedCount: number;
  failedCount: number;
  reconciledEvents: Array<{
    eventId: string;
    originalTimestamp: string;
    reconciledTimestamp: string;
    status:
      | "SERVER_CONFIRMED"
      | "DUPLICATE_SUPPRESSED"
      | "REJECTED_UNSAFE_OFFLINE"
      | "SYNC_CONFLICT"
      | "STALE_REJECTED"
      | "CIRCUIT_BREAKER_HELD"
      | "HUMAN_REVIEW_REQUIRED"
      | "ABSTAINED"
      | "FAILED";
    reason: string;
    serverCommitId?: string;
    conflictDetails?: any;
  }>;
  reconciliationTrace: Array<{
    stageNumber?: number;
    step: string;
    description: string;
    timestamp: string;
  }>;
  currentSyncStatus: OfflineSyncStatus;
  offlineActionBlockedReason?: string;
  syncedEvents: OfflineQueuedEvent[];
  duplicateEventsBlocked: string[];
  rejectedEvents: string[];
  activeCircuitBreakerTripped?: boolean;
  controlledIntakeBatched?: boolean;
}

// 3-Minute Acknowledgement Escalation Types
export type AcknowledgementStatus = "PENDING_ACKNOWLEDGEMENT" | "ACKNOWLEDGED" | "ESCALATED_DUE_TO_TIMEOUT";

export interface OperationalTaskAcknowledgement {
  taskId: string;
  title: string;
  createdAt: string;
  acknowledgementDeadline: string; // createdAt + windowSeconds
  acknowledgedAt?: string;
  currentOwner: string;
  currentOwnerRole: string;
  currentDepartment: string;
  escalationTier: number; // 1 = Supervisor, 2 = Duty Manager, 3 = Ops Manager, 4 = GM
  elapsedTimeSeconds: number;
  status: AcknowledgementStatus;
  isTimeout: boolean;
  escalatedTo?: {
    owner: string;
    role: string;
    tier: number;
    escalatedAt: string;
    reason: string;
  };
  decisionTraceSteps: Array<{
    phase: string;
    timestamp: string;
    detail: string;
  }>;
}

export interface AcknowledgementConfig {
  acknowledgementWindowSeconds: number; // default: 180 (3 minutes)
  organizationId?: string;
  propertyId?: string;
  department?: string;
}

// Dynamic Labor + BEO Types
export interface BanquetEventOrder {
  beoId: string;
  eventName: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  expectedCovers: number;
  guaranteedCovers: number;
  venue: string;
  eventType: "PLATED_BANQUET" | "BUFFET" | "COCKTAIL_RECEPTION" | "CONFERENCE" | "WEDDING";
  setupRequirements: { staffNeeded: number; hoursNeeded: number };
  serviceRequirements: { waitstaffNeeded: number; runnersNeeded: number; bartendersNeeded: number };
  teardownRequirements: { staffNeeded: number; hoursNeeded: number };
  lastMinuteChanges?: string;
  isCancelled?: boolean;
  cancellationNoticeHours?: number;
}

export interface StaffAvailabilitySnapshot {
  department: string;
  scheduledStaffCount: number;
  activeStaffOnDuty: number;
  sickLeaveCount: number;
  agencyStaffAvailable: number;
  currentDepartmentWorkload: string;
}

export interface DynamicLaborDemandResult {
  beoId?: string;
  isTestMode: boolean;
  totalLaborHoursRequired: number;
  totalStaffRequired: number;
  currentCapacity: number;
  laborDeficitOrSurplus: number;
  varianceStatus: "OPTIMAL" | "BALANCED" | "DEFICIT_WARNING" | "CRITICAL_DEFICIT";
  riskClassification: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL_SERVICE_FAILURE";
  governanceDecision: DecisionStatus;
  recommendedAction: string;
  decisionTraceSteps: Array<{ stage: string; detail: string }>;
}

// Labor Cost Guardrails Types
export interface LaborCostGuardrailConfig {
  maxLaborCostPerCover: number; // £/cover
  targetLaborCostPercentOfRevenue: number; // e.g. 28%
  maxAgencyLaborPercent: number; // e.g. 20%
  organizationId?: string;
  propertyId?: string;
  department?: string;
  operatingPeriod?: string;
  eventType?: string;
}

export interface LaborCostGuardrailResult {
  department: string;
  actualLaborCost: number;
  actualCovers: number;
  laborCostPerCover: number;
  configuredMaxCostPerCover: number;
  isGuardrailBreached: boolean;
  breachVarianceAmount: number;
  financialExposure: number;
  safeAutomationIdentified: boolean;
  safeAutomationAction?: string;
  governanceAction: "AUTOMATE_LABOR_ADJUSTMENT" | "ESCALATE_HUMAN_OVERRIDE_REQUIRED" | "MAINTAIN_CURRENT_ROSTER";
  safetyOrServiceProtected: boolean;
  protectionReason: string;
  decisionTrace: Array<{ stage: string; detail: string }>;
}

// Manual Override Accountability Types
export type OverrideReasonCode =
  | "GUEST_RECOVERY_EXCEPTIONAL"
  | "EMERGENCY_LIFE_SAFETY"
  | "STAFFING_UNPLANNED_SHORTAGE"
  | "EXECUTIVE_AUTHORITY_DISCRETION"
  | "SUPPLIER_FORCE_MAJEURE"
  | "FACILITY_INFRASTRUCTURE_FAILURE"
  | "COMMERCIAL_HIGH_VALUE_RETENTION"
  | "VIP_PROTOCOL_EXCEPTION";

export interface ManualOverrideRequest {
  decisionId: string;
  authorizedUser: {
    userId: string;
    userName: string;
    userRole: string;
    authorityLevel: number; // 1-4
  };
  reasonCode: OverrideReasonCode;
  explanation: string;
  originalSystemRecommendation: DecisionStatus;
  overriddenAction: string;
  availableEvidenceContext?: Record<string, any>;
}

export interface ManualOverrideAuditRecord {
  overrideId: string;
  decisionId: string;
  authorizedUser: {
    userId: string;
    userName: string;
    userRole: string;
    authorityLevel: number;
  };
  timestamp: string;
  reasonCode: OverrideReasonCode;
  reasonDescription: string;
  explanation: string;
  originalSystemRecommendation: DecisionStatus;
  overriddenAction: string;
  authorityLevel: number;
  availableEvidenceContext: Record<string, any>;
  auditTrailId: string;
  governanceVerification: "VERIFIED_AUTHORIZED_OVERRIDE" | "REJECTED_UNAUTHORIZED" | "REJECTED_MISSING_MANDATORY_REASON";
  traceStep: DecisionTraceStep;
}

// ==========================================
// HOSPITALITY PERFORMANCE & SYNCHRONIZATION HARDENING TYPES
// Charles Tan Diagnostic Findings Hardening Patch
// ==========================================

export interface HospitalityQueuePriorityWeights {
  safetyCompliance: number; // default: 3.5
  timeSensitivity: number; // default: 1.5
  decisionUrgency: number; // default: 1.4
  downstreamCascadeRisk: number; // default: 1.3
  guestImpact: number; // default: 1.2
  financialExposure: number; // default: 1.1
  operationalContinuity: number; // default: 1.0
  humanWorkload: number; // default: 0.8
}

export interface HospitalityQueueConfig {
  maxConcurrentWorkers: number; // default: 8
  queueCapacity: number; // default: 1000
  highPriorityReservation: number; // default: 200
  eventProcessingTimeoutMs: number; // default: 5000
  backpressureThreshold: number; // default: 800
  staleEventThresholdSeconds: number; // default: 180
  retryLimit: number; // default: 3
  retryBackoffMs: number; // default: 500
  priorityWeights: HospitalityQueuePriorityWeights;
  schedulingRecalculationDebounceMs: number; // default: 50
}

export interface MobilizationLatencyMetrics {
  signalDetectedAt: string;
  signalDetectedAtMs: number;
  decisionCalculatedAt: string;
  decisionCalculatedAtMs: number;
  routingStartedAt: string;
  routingStartedAtMs: number;
  actionQueuedAt: string;
  actionQueuedAtMs: number;
  actionCommittedAt: string;
  actionCommittedAtMs: number;
  totalDecisionLatencyMs: number;
  mobilizationLatencyMs: number;
}

export interface SchedulingSignalPayload {
  occupancyPercent: number; // e.g. 85, 90, 95
  tableTurnVelocity: number; // e.g. 1.35x baseline
  tablePacingMinutes: number; // e.g. 10m, 12m
  projectedCoversPerHour: number;
  activeStaffOnDuty: number;
  scheduledStaffCount: number;
  sickAbsenceCount?: number;
  outletId?: string;
  outletName?: string;
  stateVersion?: number;
  idempotencyKey?: string;
  correlationId?: string;
  isSafetySensitive?: boolean;
  isFinancialLocked?: boolean;
  isVipRestricted?: boolean;
  isHumanOnlyGate?: boolean;
}

export interface FloorCoverageAdjustment {
  outletId: string;
  outletName: string;
  currentStaff: number;
  requiredStaff: number;
  staffDeficit: number;
  additionalRunnersNeeded: number;
  recommendedAction: string;
  isPreAuthorizedAction: boolean;
  requiresHumanReview: boolean;
  governanceState: OperationalGovernanceState;
  decisionStatus: DecisionStatus;
  safetyHoldActive: boolean;
  targetRole: string;
  escalationTier: number;
  actionSummary: string;
}

export interface SchedulingRecalculationResult {
  calculationId: string;
  stateVersion: number;
  stateHash: string;
  isCachedDeduplicated: boolean;
  isStaleRejected: boolean;
  isHighPressureSignal: boolean;
  latencyMetrics: MobilizationLatencyMetrics;
  signal: SchedulingSignalPayload;
  coverageAdjustment: FloorCoverageAdjustment;
  decisionTraceSteps: Array<{ stage: string; title: string; detail: string; timestamp: string }>;
  governanceDecision: DecisionStatus;
  routingTarget: string;
  preAuthorizedExecutionStatus?: "COMMITTED_AUTONOMOUSLY" | "HELD_FOR_HUMAN_GATE" | "SAFETY_STOP_ENFORCED";
}

export type PipelineEventPriorityTier =
  | "SAFETY_CRITICAL"
  | "HIGH_PRESSURE_OPERATIONAL"
  | "NORMAL_OPERATIONAL"
  | "BACKGROUND_TELEMETRY";

export interface MultiOutletOperationalEvent {
  eventId: string;
  correlationId: string;
  outletId: string;
  outletName: string;
  sourceDepartment: HospitalityDepartmentExtended | string;
  targetDepartment: HospitalityDepartmentExtended | string;
  operationalEntity: string;
  eventType: string;
  eventVersion: number;
  priorityTier: PipelineEventPriorityTier;
  priorityScore: number;
  isSafetySensitive: boolean;
  isFinancialLocked?: boolean;
  isVipRestricted?: boolean;
  isComplianceSensitive?: boolean;
  isHumanOnlyGate?: boolean;
  payload: Record<string, any>;
  idempotencyKey: string;
  createdAt: string;
  ttlSeconds: number;
  retryCount?: number;
  queuedAtMs?: number;
  processedAtMs?: number;
}

export interface PipelineBackpressureStatus {
  isBackpressureActive: boolean;
  currentQueueDepth: number;
  queueCapacity: number;
  highPriorityReservedSlots: number;
  activeWorkers: number;
  maxWorkers: number;
  backpressureReason?: string;
  routineEventsThrottledCount: number;
  highPriorityPreemptionsCount: number;
}

export interface PipelineExecutionReport {
  batchId: string;
  totalEventsReceived: number;
  processedCount: number;
  confirmedCount: number;
  rejectedStaleCount: number;
  suppressedDuplicateCount: number;
  conflictsDetectedCount: number;
  circuitBreakerHeldCount: number;
  backpressureThrottledCount: number;
  safetyHardStopsCount: number;
  humanOnlyEscalationsCount: number;
  preAuthorizedActionsExecutedCount: number;
  averageWaitTimeMs: number;
  maxWaitTimeMs: number;
  averageProcessingTimeMs: number;
  totalDurationMs: number;
  eventsProcessedPerSec: number;
  backpressureStatus: PipelineBackpressureStatus;
  decisionTraceSteps: Array<{ stage: string; title: string; detail: string; timestamp: string }>;
}

export interface EntityConcurrentUpdateConflict {
  conflictId: string;
  operationalEntity: string;
  departmentsInvolved: string[];
  eventA: MultiOutletOperationalEvent;
  eventB: MultiOutletOperationalEvent;
  detectedAt: string;
  arbitrationResolution: DecisionStatus;
  governanceState: OperationalGovernanceState;
  safetyPrecedenceEnforced: boolean;
  resolutionAction: string;
  assignedAuthority: string;
  conflictDetails: {
    stateSnapshotA: Record<string, any>;
    stateSnapshotB: Record<string, any>;
    rationale: string;
  };
}

export interface HospitalityPerformanceMetrics {
  timestamp: string;
  queueDepth: number;
  queueWaitTimeMs: { avg: number; p95: number; max: number };
  processingTimeMs: { avg: number; p95: number; max: number };
  endToEndDecisionLatencyMs: number;
  mobilizationLatencyMs: number;
  eventsProcessedPerSec: number;
  eventsDelayed: number;
  eventsRetried: number;
  duplicateEventsSuppressed: number;
  staleEventsRejected: number;
  synchronizationConflicts: number;
  crossDepartmentPropagationLatencyMs: number;
  circuitBreakerActivations: number;
  humanGateWaitingTimeMs: number;
  activeWorkersCount: number;
  backpressureEngaged: boolean;
  safetyHardStopIntegrityPercent: number; // strictly 100
}
