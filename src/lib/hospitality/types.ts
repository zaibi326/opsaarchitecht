export type OperationMode = "DEMO" | "REAL";

export type DecisionStatus =
  | "RECOMMEND"
  | "ESCALATE"
  | "HUMAN_OVERRIDE_REQUIRED"
  | "ABSTAIN";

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
  | "POLICY_EXCEPTION";

export interface FailureModeRecord {
  code: FailureModeCode;
  title: string;
  signal: string;
  context: string;
  affectedDepartment: string;
  failedHandoff: string;
  decisionOwner: string;
  authorityOwner: string;
  intervention: string;
  outcome: string;
  financialExposure: string;
  learning: string;
}

export interface DecisionTraceStep {
  stage:
    | "SIGNAL"
    | "CONTEXT"
    | "CONFIDENCE"
    | "OWNERSHIP"
    | "AUTHORITY"
    | "DECISION"
    | "ACTION"
    | "OUTCOME"
    | "FEEDBACK"
    | "LEARNING";
  title: string;
  detail: string;
  status?: "ok" | "warn" | "critical" | "blocked";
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
}

export interface OperationalFingerprint {
  organizationId: string;
  hotelName: string;
  isRealData: boolean;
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
  };
  recurringFailureModes: Array<{
    code: FailureModeCode;
    count: number;
    department: string;
    impactRating: "High" | "Medium" | "Low";
  }>;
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

export interface StressTestScenario {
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
}

export interface StressTestResult {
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
  };
  contextual_interpretation: {
    demandType: DemandInterpretation;
    occupancyVsOperationalParity: boolean;
    criticalBlockers: string[];
  };
  decision: string;
  decision_status: DecisionStatus;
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

export interface LiveDecisionInput {
  domain:
    | "FB_CAPACITY"
    | "HOUSEKEEPING_TURNOVER"
    | "REVENUE_PICKUP"
    | "ROOM_RECONCILIATION"
    | "RESERVATION_POLICY";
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
  // Case 5 Reservation & No-Show Fields
  resGuestTier?: "VIP_TIER_1" | "VIP_TIER_2" | "CORPORATE_KEY" | "STANDARD";
  resCorporateAccountAnnualValue?: number;
  resFlightDelayedOrCancelled?: boolean;
  resHasSevereWeatherClause?: boolean;
  resRoomNightRate?: number;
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
  };
  decisionTrace: DecisionTrace;
  failureModesIdentified: FailureModeRecord[];
  recommendedAction: string;
  expectedOutcome: string;
  learnedRuleGenerated: string;
}
