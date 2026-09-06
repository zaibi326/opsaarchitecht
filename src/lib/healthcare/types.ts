// Giovanni Amato Healthcare Decision Intelligence Layer 3 Types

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
