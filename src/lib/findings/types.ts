// Persistent Operational Findings & SaaS Product Lifecycle Types
// Central recurring loop: Evidence -> Finding -> Owner -> Decision Right -> Action -> Outcome -> Learning

export type FindingStatus =
  | "OPEN"
  | "ASSIGNED"
  | "DECISION_REQUIRED"
  | "ACTION_IN_PROGRESS"
  | "OUTCOME_PENDING"
  | "VALIDATED"
  | "LEARNED"
  | "ESCALATED"
  | "BLOCKED"
  | "OVERRIDDEN"
  | "REJECTED";

export type FindingSeverity = "Critical" | "High" | "Medium" | "Low";

export type AttentionCategory =
  | "UNCLEAR_AUTHORITY"
  | "REPEATED_ESCALATION"
  | "OWNERSHIP_GAP"
  | "FAILED_HANDOFF"
  | "SINGLE_PERSON_DEPENDENCY"
  | "UNDOCUMENTED_KNOWLEDGE"
  | "DECISION_CONFLICT"
  | "UNVALIDATED_OUTCOME"
  | "RECURRING_BOTTLENECK"
  | "HIGH_OPERATIONAL_RISK"
  | "HIGH_COST_OF_INACTION";

export interface FindingAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  fieldChanged?: string;
  previousValue?: string;
  newValue?: string;
  notes?: string;
}

export interface FollowThroughMilestone {
  targetDay: 0 | 30 | 60 | 90;
  name: "Baseline" | "Progress Check" | "Outcome Validation" | "Learning / Reassessment";
  dueDate: string;
  status: "COMPLETED" | "ON_TRACK" | "AT_RISK" | "PENDING";
  evidenceNotes?: string;
  metricSnapshot?: string;
}

export interface OperationalFinding {
  id: string; // e.g. "FIND-101"
  organizationId: string;
  sourceEvidence: string;
  operatingContext: "Core Enterprise" | "Hospitality" | "Healthcare" | "Custom Industry";
  process: string;
  signal: string;
  category: AttentionCategory;
  severity: FindingSeverity;
  businessImpact: string;
  owner: string; // Process owner
  decisionOwner: string; // Decision owner
  decisionRight: string; // Delegated authority boundary
  requiredAction: string;
  status: FindingStatus;
  dueDate: string;
  escalationState: {
    isEscalated: boolean;
    escalatedToRole?: string;
    escalationThreshold?: string;
    mandatoryHumanBoundary?: string;
    unresolvedConsequence?: string;
  };
  targetOutcome: string;
  actualOutcome?: string;
  outcomeVariancePercent?: number;
  validationStatus:
    | "NOT_STARTED"
    | "BASELINE_CAPTURED"
    | "IN_PROGRESS"
    | "MEASURING"
    | "PARTIALLY_VALIDATED"
    | "VALIDATED"
    | "INSUFFICIENT_EVIDENCE";
  learningGenerated?: string;
  policyOrRuleUpdate?: string;
  createdAt: string;
  updatedAt: string;
  auditHistory: FindingAuditEntry[];
  // Links to existing OpsArchitect entities
  sourceBottleneckId?: string;
  sourceOwnershipStep?: string;
  sourceSignalId?: string;
  sourceCaseId?: string;
  costOfInactionAnnual?: number;
  // 60-90 Day Follow-Through Tracking
  milestones: FollowThroughMilestone[];
  isDemo?: boolean;
}

export interface ScoreEvidenceFactor {
  name: string;
  weightPercent: number;
  impactScore: number;
  description: string;
  isPositive: boolean;
}

export interface ScoreEvidenceTrace {
  metricKey: string;
  metricLabel: string;
  currentScore: number;
  band: "good" | "warn" | "bad";
  plainEnglishExplanation: string;
  mathematicalFormula: string;
  factors: ScoreEvidenceFactor[];
  contributingEvidence: Array<{
    source: string;
    finding: string;
    severity: "Critical" | "High" | "Medium" | "Low";
    linkTo?: string;
  }>;
  affectedProcesses: string[];
  ownershipGapsIdentified: string[];
  decisionAuthorityConflicts: string[];
  relevantSignalsOrCases: string[];
  recommendationTriggered: string;
  recommendationWhy: string;
  isRealCalculatedData: boolean;
  evaluatedAt: string;
}
