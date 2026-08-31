export type DecisionStatus =
  | "RECOMMEND"
  | "ESCALATE"
  | "HUMAN_OVERRIDE_REQUIRED"
  | "ABSTAIN";

export type DemandInterpretation =
  | "NO_DEMAND"
  | "DELAYED_DEMAND"
  | "COMPRESSED_DEMAND"
  | "CONTEXTUAL_ANOMALY";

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
  category: "F&B Operations" | "Housekeeping & Front Office" | "Revenue & Pickup" | "Room Release & Maintenance" | "Reservations & Policy";
  subtitle: string;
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
    housekeepingReadiness: "CLEAN_VERIFIED" | "INSPECTION_PENDING" | "DEEP_CLEAN_REQUIRED" | "DIRTY";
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
