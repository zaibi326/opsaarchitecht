// Preventable Denial Early-Warning & Intervention Domain Types
// Commercial MVP for OpsArchitect AI Healthcare Intelligence

export type PreventableDenialValidationStatus =
  | "OPEN"
  | "INTERVENTION ACTIVE"
  | "RESOLVED"
  | "PARTIALLY VALIDATED"
  | "VALIDATED"
  | "INSUFFICIENT EVIDENCE";

export type PreventableDenialCaseStatus =
  | "OPEN"
  | "INTERVENTION ACTIVE"
  | "RESOLVED";

export interface PreventableDenialCase {
  id: string; // Case ID (e.g. PD-2026-001)
  patientCaseReference: string; // Patient/case reference (e.g. PT-9104 / ACCT-48201)
  serviceLine: string; // Service line (e.g. Cardiovascular Surgery, Orthopedic Spine, Oncology Infusion)
  riskCategory: string; // Risk category (e.g. Prior-Authorization Gap, Clinical Documentation Deficit)
  operationalCause: string; // Operational cause / root breakdown
  claimAmount: number; // Gross claim amount in $
  developingFinancialExposure: number; // Developing financial exposure in $
  owner: string; // Operational / clinical process owner
  decisionAuthority: string; // Decision authority empowered to act
  requiredAction: string; // Action required to prevent denial
  interventionDeadline: string; // Deadline timestamp / ISO string
  status: PreventableDenialCaseStatus; // Workflow status (OPEN, INTERVENTION ACTIVE, RESOLVED)
  beforeValue: string; // Baseline metric before intervention
  afterValue: string; // Metric after intervention
  outcome: string; // Description of the outcome
  evidence: string; // Concrete proof / audit artifact reference
  validationStatus: PreventableDenialValidationStatus; // Strict validation status
  observedImpact: number; // Reported loss prevented upon intervention
  validatedImpact: number; // Evidence-backed verified savings ($0 if insufficient evidence)
  potentialDaysInArSaved?: number; // Days in A/R saved
  partialValidationPercent?: number; // Prorated percentage if PARTIALLY VALIDATED (default 50%)
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface PreventableDenialsExposureSummary {
  totalClaimsCount: number;
  totalGrossClaimValue: number;
  totalEstimatedExposure: number; // Loss at risk prior to resolution
  totalObservedImpact: number; // Reported post-intervention recovery
  totalValidatedImpact: number; // Strictly evidence-verified savings
  unverifiedExposureGap: number; // totalObservedImpact - totalValidatedImpact (prevents fake savings)
  openCasesCount: number;
  activeInterventionsCount: number;
  resolvedCount: number;
  validatedCount: number;
  partiallyValidatedCount: number;
  insufficientEvidenceCount: number;
  serviceLineBreakdown: {
    serviceLine: string;
    caseCount: number;
    claimAmount: number;
    estimatedExposure: number;
    validatedImpact: number;
  }[];
  riskCategoryBreakdown: {
    riskCategory: string;
    caseCount: number;
    estimatedExposure: number;
    validatedImpact: number;
  }[];
}

export interface PreventableDenialsExecutiveRoiReport {
  generatedAt: string;
  totalCasesEvaluated: number;
  totalGrossClaimValue: number;
  totalEstimatedExposure: number;
  totalObservedImpact: number;
  totalValidatedImpact: number;
  netValidatedRoiRatio: number; // totalValidatedImpact / totalEstimatedExposure
  exposureValidationRate: number; // (totalValidatedImpact / totalObservedImpact) * 100
  preventableDenialAvoidanceRate: number; // (% of high risk claims averted)
  totalAvoidedDaysInAr: number;
  topOperationalCauses: {
    cause: string;
    caseCount: number;
    financialExposure: number;
    preventedImpact: number;
  }[];
  authorityPerformance: {
    authority: string;
    casesAssigned: number;
    interventionsCompleted: number;
    validatedSavings: number;
  }[];
  auditedEvidenceTrail: {
    caseId: string;
    patientCaseReference: string;
    serviceLine: string;
    evidence: string;
    validationStatus: PreventableDenialValidationStatus;
    validatedImpact: number;
    verifiedAt: string;
  }[];
}
