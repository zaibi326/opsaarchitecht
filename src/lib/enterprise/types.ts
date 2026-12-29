// Universal Enterprise Types for OpsArchitect AI
// Layer 1 Core Enterprise Operating Intelligence

export type OperatingContext = "enterprise" | "healthcare" | "hospitality" | "custom";

export type EvidenceQuality = "HIGH" | "MEDIUM" | "LOW";
export type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW";
export type MeasurementType = "Measured" | "Estimated" | "Assumption-based";

export type GateStatus = "GREEN" | "YELLOW" | "RED";

export interface EvidenceMetadata {
  quality: EvidenceQuality;
  confidence: ConfidenceLevel;
  type: MeasurementType;
  source: string;
  assumptions: string[];
  lastValidated?: string;
}

// ----------------------------------------------------------------------
// Process Reality Diagnostic Types
// ----------------------------------------------------------------------

export interface ProcessStepComparison {
  id: string;
  stepName: string;
  designedFlow: string;
  actualFlow: string;
  isCompliant: boolean;
  hasWorkaround: boolean;
  whoCompensates: string;
  frequency: "Constant" | "Frequent" | "Occasional" | "Rare";
  whyItHappens: string;
  operationalConsequence: string;
  decisionConsequence: string;
  financialConsequence: number; // in $/yr or $/yr
  recommendedRemediation: string;
  evidence: EvidenceMetadata;
}

export interface ProcessRealityAssessment {
  processName: string;
  department: string;
  designedVsActualFrictionScore: number; // 0-100 (100 = high friction/divergence)
  stepsCount: number;
  unfollowedStepsCount: number;
  shadowProcessDetected: boolean;
  shadowProcessDescription?: string;
  keyEmployeeDependencies: string[];
  workarounds: Array<{
    title: string;
    type: "Manual Workaround" | "Information Chasing" | "Unnecessary Escalation" | "Shadow Channel" | "Duplicate Entry" | "Senior Intervention";
    compensatedBy: string;
    trigger: string;
    costImpact: number;
  }>;
  totalAnnualCompensationCost: number;
  steps: ProcessStepComparison[];
}

// ----------------------------------------------------------------------
// Central Decision Object & Decision Intelligence
// ----------------------------------------------------------------------

export type SignalSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  riskOfAction: string;
  financialCost: number;
  expectedOutcome: string;
  isRecommended: boolean;
}

export interface DecisionObject {
  id: string;
  strategicObjective: string;
  operationalSignal: string;
  signalSeverity: SignalSeverity;
  decisionPoint: string;
  decisionOwner: string;
  decisionAuthority: string;
  authorityMatch: boolean; // false if signal owner or decision owner lacks authority
  requiredInformation: string[];
  currentState: string;
  availableOptions: DecisionOption[];
  recommendedAction: string;
  riskOfDelay: string;
  riskOfWrongDecision: string;
  downstreamImpact: {
    customerOrPatient: string;
    operational: string;
    financial: number;
  };
  humanOversightRequired: boolean;
  actionDeadline: string;
  timeSensitivity: "IMMEDIATE" | "WITHIN_4_HOURS" | "SAME_DAY" | "WITHIN_48_HOURS";
  outcomeMetric: string;
  closedLoopFeedback?: {
    actionTaken: string;
    actualOutcome: string;
    signalImproved: boolean;
    learningGenerated: string;
  };
  evidence: EvidenceMetadata;
}

// ----------------------------------------------------------------------
// Signal-to-Authority Alignment Diagnostics
// ----------------------------------------------------------------------

export interface SignalAuthorityAlignmentItem {
  id: string;
  signalName: string;
  signalOwnerRole: string;
  decisionOwnerRole: string;
  hasDirectAuthority: boolean; // false => "SIGNAL WITHOUT AUTHORITY"
  authorityLevel: "Frontline" | "Department Lead" | "Director" | "Executive / C-Suite";
  escalationPath: string;
  expectedResponseTimeHours: number;
  actualResponseTimeHours: number;
  latencyGapHours: number;
  costOfDelayPerDay: number;
  impactOfDelay: string;
  governanceFix: string;
}

export interface AccountabilityAuthorityGapItem {
  id: string;
  role: string;
  accountabilityArea: string;
  accountabilityLevel: "HIGH" | "MEDIUM" | "LOW";
  decisionAuthorityLevel: "HIGH" | "MEDIUM" | "LOW";
  isMismatched: boolean; // High Accountability + Low Authority
  operationalRisk: string;
  riskSeverity: "CRITICAL" | "HIGH" | "MEDIUM";
  consequence: string;
  recommendedGovernanceChange: string;
}

// ----------------------------------------------------------------------
// Strategy → Frontline Translation Layer (Boardroom to Floor Bridge)
// ----------------------------------------------------------------------

export interface StrategyToFrontlineBridge {
  id: string;
  strategicPriority: string;
  strategicContext: string;
  operationalSignal: string;
  isLeadingSignal: boolean;
  decisionPoint: string;
  decisionOwnerRole: string;
  decisionAuthorityRequired: string;
  authorityGapIdentified: boolean;
  frontlineAction: string;
  measurableOutcome: string;
  feedbackLoop: string;
  learningGenerated: string;
  frontlineQuestionAnswered: string; // "What does this priority mean for the person making the decision today?"
}

// ----------------------------------------------------------------------
// Cost of Friction Breakdown (Defensible & Transparent)
// ----------------------------------------------------------------------

export interface FrictionCalculationItem {
  /** Name the organization gave this cost; the category is used when absent. */
  label?: string;
  category:
    | "Decision Delay"
    | "Labor Duplication"
    | "Rework"
    | "Exception Handling"
    | "Revenue Leakage"
    | "Missed Capacity"
    | "Idle Capacity"
    | "Escalation Overhead"
    | "Downstream Impact";
  amount: number;
  measurementType: MeasurementType;
  dataTier?: "USER-PROVIDED DATA" | "ESTIMATED DATA" | "ASSUMPTIONS" | "CALCULATED VALUES";
  input: string;
  assumptions: string[];
  formula: string;
  calculation?: string;
  resolved?: boolean;
  evidenceQuality: EvidenceQuality;
  confidenceLevel: ConfidenceLevel;
}

export interface CostOfFrictionSummary {
  totalEstimatedAnnualFriction: number;
  breakdown: FrictionCalculationItem[];
  currencySymbol: string;
  confidenceScore: number;
  /** True until the organization enters its own costs. */
  isExample: boolean;
}

// ----------------------------------------------------------------------
// Risk-Based Automation Gate & "DO NOT AUTOMATE YET"
// ----------------------------------------------------------------------

export interface AutomationGateDimension {
  name:
    | "Process Criticality"
    | "Decision Authority"
    | "Data Quality"
    | "Ownership Clarity"
    | "Exception Frequency"
    | "Regulatory Exposure"
    | "Human Oversight"
    | "Failure Consequence"
    | "Decision Reversibility"
    | "Signal Reliability";
  score: number; // 0-100
  weight: number;
  status: "PASS" | "WARN" | "FAIL";
  findings: string;
  remediationPrerequisite?: string;
}

export interface AutomationCandidateProcess {
  id: string;
  processName: string;
  department: string;
  automationReadinessScore: number; // 0-100
  automationRiskScore: number; // 0-100 (high = dangerous to automate)
  gateStatus: GateStatus; // GREEN, YELLOW, RED
  isBlockedFromAutomation: boolean; // true = "DO NOT AUTOMATE YET"
  dimensions: AutomationGateDimension[];
  blockedReasons: string[];
  requiredRemediations: string[];
  humanOversightPolicy: string;
  potentialBenefit: string;
}

// ----------------------------------------------------------------------
// Cross-Functional Impact Graph Nodes & Edges
// ----------------------------------------------------------------------

export interface ImpactGraphNode {
  id: string;
  label: string;
  type: "SIGNAL" | "DECISION" | "DELAY" | "DOWNSTREAM_PROCESS" | "CUSTOMER_PATIENT_IMPACT" | "FINANCIAL_IMPACT" | "OUTCOME";
  owner: string;
  authority: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  impactMetrics: string;
  actionRequired: string;
}

export interface ImpactGraphEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  frictionMultiplier?: number;
}

export interface ImpactGraphData {
  nodes: ImpactGraphNode[];
  edges: ImpactGraphEdge[];
}

// ----------------------------------------------------------------------
// 90-Day Intervention Plan
// ----------------------------------------------------------------------

export interface InterventionPhase {
  phase: string;
  daysRange: string;
  title: string;
  focus: string;
  deliverables: Array<{
    item: string;
    owner: string;
    successMetric: string;
    isAutomatedPrecursor: boolean;
  }>;
}

export interface InterventionPlan {
  phases: InterventionPhase[];
  expectedFinancialRecovery: number;
  expectedReadinessGain: number;
  governanceSignOffRequired: string[];
}
