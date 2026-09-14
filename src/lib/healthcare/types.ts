// Healthcare Decision Intelligence Domain Intelligence Types

export type HealthcareValueChainStep =
  | "Referral"
  | "Authorization"
  | "Scheduling"
  | "Registration"
  | "Eligibility"
  | "Clinical Documentation"
  | "Coding"
  | "Charge Capture"
  | "Billing"
  | "Denial"
  | "Payment";

export interface HealthcareHandoffPoint {
  id: string;
  stepName: HealthcareValueChainStep;
  sequenceOrder: number;
  decisionOwnerRole: string;
  decisionAuthorityRole: string;
  requiredInformation: string[];
  wrongDecisionImpact: string;
  delayedDecisionImpact: string;
  downstreamPatientImpact: string;
  downstreamOperationalImpact: string;
  downstreamFinancialImpact: number; // in $ or £
  authorityToActRole: string;
  triggerSignal: string;
  expectedOutcome: string;
  leadingIndicators: string[];
  laggingIndicators: string[];
  isBottleneckActive: boolean;
}

export interface LOSRolePerspective {
  role: "Physician" | "Nurse" | "Case Management" | "Operations" | "Discharge Planning" | "Executive Leadership";
  localPriority: string;
  perceivedConstraint: string;
  decisionAuthority: string;
  barrierContribution: string;
  incentiveAlignment: string;
}

export interface LOSPatientScenario {
  patientId: string;
  unit: string;
  attendingPhysician: string;
  currentDayOfStay: number;
  expectedDischargeDay: number;
  avoidableDaysCount: number;
  costPerAvoidableDay: number;
  primaryBarrierCategory:
    | "Post-Acute Placement"
    | "Pending Specialist Consult"
    | "Pending Diagnostic Imaging / Lab"
    | "Transportation & DME Equipment"
    | "Payer Authorization Hold"
    | "Physician Discharge Order Latency";
  barrierDetails: string;
  leadingSignals: {
    daysApproachingTargetLOS: number;
    pendingConsultsCount: number;
    pendingLabsOrImaging: string[];
    placementSearchStatus: string;
    escalationLatencyHours: number;
  };
  roleDecisions: LOSRolePerspective[];
  closedLoopReview: {
    decisionMade: string;
    decisionOwner: string;
    barrierRemoved: boolean;
    movedCloserToDischarge: boolean;
    leadingSignalImproved: boolean;
    laggingLOSImpact: string;
    actualDischargeOutcome?: string;
    systemicImprovement?: string;
  };
}

export interface RevenueCycleDenialPreemption {
  caseId: string;
  patientName: string;
  serviceScheduled: string;
  serviceDate: string;
  estimatedClaimValue: number;
  operationalHandoffBreakdown: {
    authorizationStatus: "CONFIRMED" | "PENDING_PAYER" | "MISSING_DOCS" | "DENIED";
    schedulingCapacityImpact: string;
    patientFlowDisruption: string;
    claimRiskRating: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    preEmptiveActionRequired: string;
    actionDeadlineHoursBeforeService: number;
    potentialDenialReason: string;
    financialExposure: number;
  };
}

// ============================================================================
// Patient-to-Claim-to-Cash Revenue Cycle Intelligence Types
// ============================================================================

export type PatientToCashStage =
  | "Scheduling & Intake"
  | "Prior-Authorization"
  | "Registration & Eligibility"
  | "Clinical Documentation"
  | "HIM & Coding"
  | "Charge Capture"
  | "Billing & Clearinghouse"
  | "Denial & Appeals"
  | "Payment & Cash Posting";

export type RevenueCycleRiskCategory =
  | "DOCUMENTATION_GAP"
  | "AUTHORIZATION_DELAY"
  | "ELIGIBILITY_REGISTRATION"
  | "CODING_PROBLEM"
  | "BILLING_DELAY"
  | "CLAIM_DENIAL_RISK"
  | "DELAYED_PAYMENT"
  | "INCREASING_AR";

export type SignalUrgency =
  | "CRITICAL_IMMEDIATE"
  | "HIGH_PRIORITY"
  | "MODERATE_WARNING"
  | "MONITORED";

export interface RevenueCycleLeadingSignal {
  signalId: string;
  signalName: string;
  operationalCondition: string;
  detectionTimestamp: string;
  actionTimeframeRemainingHours: number; // hours remaining before becoming an unrecoverable lagging loss
  evidenceData: string[];
  isActionable: boolean;
  metricCurrentValue: string;
  metricSafetyThreshold: string;
}

export interface RevenueCycleLaggingIndicator {
  indicatorId: string;
  indicatorName: string;
  financialImpactAmount: number;
  operationalConsequence: string;
  downstreamPatientImpact: string;
  daysInArImpact: number;
  denialCodeReference?: string;
}

export interface PatientToCashCase {
  id: string;
  patientIdentifier: string;
  serviceLine: string;
  stage: PatientToCashStage;
  riskCategory: RevenueCycleRiskCategory;
  urgency: SignalUrgency;
  operationalCondition: string; // What operational condition is creating the problem
  workflowBreakdownLocation: string; // Where the workflow or handoff broke down
  decisionOwnerRole: string; // Who owns the decision
  decisionAuthorityRole: string; // Who has authority to act
  evidenceAvailable: string[]; // What evidence or information is available
  recommendedIntervention: string; // What action/intervention should happen
  financialConsequenceDeveloping: {
    estimatedGrossClaim: number;
    developingLossExposure: number;
    preventableLossAmount: number;
    potentialDaysInArIncrease: number;
    description: string;
  };
  downstreamImpact: {
    patientImpact: string;
    operationalImpact: string;
  };
  leadingSignals: RevenueCycleLeadingSignal[];
  laggingIndicatorsIfUnresolved: RevenueCycleLaggingIndicator[];
  interventionOutcome: {
    status: "PENDING_INTERVENTION" | "INTERVENTION_EXECUTED" | "UNRESOLVED_EXPIRED";
    actionTaken?: string;
    authorizedBy?: string;
    executedAt?: string;
    netLossPrevented?: number;
    actualDaysInArSaved?: number;
    outcomeSummary?: string;
  };
}

export interface RevenueCycleExposureSummary {
  totalInFlightCases: number;
  criticalCasesCount: number;
  totalGrossClaimExposure: number;
  totalDevelopingLossExposure: number;
  totalPreventableLossAmount: number;
  averageInterventionLeadTimeHours: number;
  stageBreakdown: {
    stage: PatientToCashStage;
    caseCount: number;
    financialExposure: number;
  }[];
  riskCategoryBreakdown: {
    category: RevenueCycleRiskCategory;
    caseCount: number;
    financialExposure: number;
    preventableLoss: number;
  }[];
}

export interface LeadingVsLaggingBridgeItem {
  riskCategory: RevenueCycleRiskCategory;
  categoryLabel: string;
  operationalCondition: string;
  leadingSignal: {
    signal: string;
    actionWindow: string;
    actionableTrigger: string;
  };
  laggingIndicator: {
    metric: string;
    financialDamage: string;
    postEventVisibility: string;
  };
  decisionAuthority: string;
  interventionAdvantage: string;
}

