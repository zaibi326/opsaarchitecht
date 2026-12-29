// Layer 3 Outcomes, Learning & Resilience Engine
// Closed loop connecting Decision -> Action -> Outcome -> Learning -> Resilience

export type ResilienceSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type CapabilityStatus = "REAL_ORGANISATIONAL_CAPABILITY" | "RESCUED_BY_INDIVIDUAL";

export interface OutcomeRecord {
  id: string;
  decisionId: string;
  decisionTitle: string;
  domain: string;
  triggerSignal: string;
  decisionMade: string;
  actionTaken: string;
  authorizedActorRole: string;
  authorizedActorName: string;
  executionDate: string;
  expectedOutcome: string;
  actualOutcome: string;
  variancePercent: number; // e.g., +12% or -8%
  timeToOutcomeDays: number;
  interventionVerdict: "REPEAT_DECISION" | "ADJUST_RULE" | "STOP_DECISION";
  verdictRationale: string;
  status: "VALIDATED" | "MONITORING" | "VARIANCE_FLAGGED";
  financialDelta: number; // in $/yr
  cycleTimeSavedHours: number;
}

export interface LearningLoopItem {
  id: string;
  decisionId?: string;
  decisionContext: string;
  decisionMade?: string;
  authorizedActorRole?: string;
  actionTaken?: string;
  expectedOutcome?: string;
  actualOutcome?: string;
  variancePercent?: number;
  whatHappenedAfterDecision: string;
  didExpectedOutcomeOccur: boolean;
  outcomeEvidence: string;
  organisationalLearning: string;
  ruleChangeRecommended: string;
  policyUpdateStatus: "APPLIED" | "PENDING_BOARD_APPROVAL" | "UNDER_REVIEW";
  workflowChangeRequired: string;
  governanceSignOffRole: string;
}

export interface DependencyResilienceItem {
  id: string;
  title: string;
  dependencyType:
    | "SINGLE_PERSON_DEPENDENCY"
    | "UNDOCUMENTED_KNOWLEDGE"
    | "SINGLE_APPROVAL_POINT"
    | "CRITICAL_MANUAL_WORKAROUND"
    | "KEY_PERSON_OPERATIONAL_RESCUE"
    | "FRAGILE_PROCESS_DEPENDENCY"
    | "LACK_OF_BACKUP_OWNERSHIP";
  department: string;
  keyRoleInvolved: string;
  capabilityStatus: CapabilityStatus;
  rescuePattern: string; // How an individual is compensating for broken process
  underlyingProcessDefect: string;
  severity: ResilienceSeverity;
  riskIfPersonUnavailable: string;
  costOfRescueAnnually: number;
  recommendedRemediation: string;
  backupOwnershipAssigned: boolean;
  backupRole?: string;
  sopDocumented: boolean;
}

export interface CustomIndustryConfig {
  industryName: string;
  operationalSignals: Array<{
    id: string;
    name: string;
    threshold: string;
    frequency: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    ownerRole: string;
  }>;
  coreProcesses: Array<{
    id: string;
    name: string;
    ownerRole: string;
    authorityRole: string;
    latencyTarget: string;
  }>;
  decisionRules: Array<{
    id: string;
    condition: string;
    authority: string;
    escalationTrigger: string;
  }>;
  outcomeMetrics: Array<{
    id: string;
    name: string;
    target: string;
    unit: string;
  }>;
}

// ============================================================================
// PROOF OF VALUE / OPERATIONAL VALIDATION CAPABILITY (ACROSS LAYERS 1, 2, 3)
// ============================================================================

export type ValidationStatus =
  | "NOT STARTED"
  | "BASELINE CAPTURED"
  | "INTERVENTION ACTIVE"
  | "MEASURING"
  | "PARTIALLY VALIDATED"
  | "VALIDATED"
  | "INSUFFICIENT EVIDENCE";

export type InterventionStatus =
  | "PLANNED"
  | "IN PROGRESS"
  | "MEASURING"
  | "VALIDATED"
  | "FAILED"
  | "PAUSED";

export type EvidenceConfidence = "HIGH" | "MEDIUM" | "LOW" | "INSUFFICIENT";

export type ExecutiveVerdict =
  | "Validated"
  | "Partially Validated"
  | "Insufficient Evidence"
  | "Not Yet Measured";

export interface LeadingIndicator {
  id: string;
  name: string;
  baseline: number | string;
  current: number | string | null;
  target: number | string;
  unit: string;
  status: "IMPROVED" | "STABLE" | "DEGRADED" | "AWAITING_EVIDENCE";
  evidenceNotes?: string;
}

export interface LaggingIndicator {
  id: string;
  name: string;
  baseline: number | string;
  current: number | string | null;
  target: number | string;
  unit: string;
  status: "IMPROVED" | "STABLE" | "DEGRADED" | "AWAITING_EVIDENCE";
  evidenceNotes?: string;
}

export interface SustainabilityStatus {
  initialImprovement: string;
  d30Status: "SUSTAINED" | "AT_RISK" | "DEGRADED" | "NOT_YET_MEASURED";
  d60Status: "SUSTAINED" | "AT_RISK" | "DEGRADED" | "NOT_YET_MEASURED";
  d90Status: "SUSTAINED" | "AT_RISK" | "DEGRADED" | "NOT_YET_MEASURED";
  recurrenceStatus: "NO_RECURRENCE" | "OCCASIONAL_RECURRENCE" | "HIGH_RECURRENCE" | "NOT_YET_MEASURED";
  ownershipStability: "STABLE" | "TRANSITIONING" | "UNASSIGNED";
  authorityStability: "RESPECTED" | "BYPASSED" | "DISPUTED";
  signalStability: "DAMPENED" | "STABLE" | "VOLATILE";
  notes?: string;
}

export interface OperationalIntervention {
  id: string;
  organizationId?: string;
  isDemo?: boolean; // DEMO DATA / ILLUSTRATIVE DATA
  domain: "Core Enterprise" | "Healthcare" | "Hospitality" | "Custom Industry";
  process: string;
  problem: string;
  processOwner: string;
  decisionOwner: string;
  decisionAuthority: string;
  baselinePeriod: string;
  baselineValue: number | null;
  baselineUnit: string;
  interventionDate: string;
  actionDescription: string;
  targetOutcome: string;
  targetValue: number | null;
  currentValue: number | null;
  previousValue: number | null;
  leadingIndicators: LeadingIndicator[];
  laggingIndicators: LaggingIndicator[];
  operationalSignals: string[];
  expectedImprovement: string;
  riskConsequence: string;
  evidenceSources: string[];
  measurementPeriod: string;
  status: InterventionStatus;
  sustainability: SustainabilityStatus;
  estimatedFrictionAnnual: number;
  observedFrictionReduction: number | null;
  validationVerdict: ExecutiveVerdict;
  createdAt: string;
  updatedAt: string;
}

export interface EvidenceRecord {
  id: string;
  organizationId?: string;
  interventionId: string;
  evidenceId: string;
  process: string;
  problem: string;
  owner: string;
  decisionOwner: string;
  authority: string;
  baseline: string;
  intervention: string;
  measurement: string;
  outcome: string;
  evidenceSource: string;
  measurementPeriod: string;
  beforeValue: number | null;
  afterValue: number | null;
  targetValue: number | null;
  unit: string;
  confidence: EvidenceConfidence;
  confidenceRationale: string;
  validationStatus: ValidationStatus;
  sustainability30d: string;
  sustainability60d: string;
  sustainability90d: string;
  recurrenceStatus: string;
  notes: string;
  timestamp: string;
}

export interface DecisionExecutionAudit {
  id: string;
  organizationId?: string;
  interventionId: string;
  workflowName: string;
  decisionMade: boolean;
  madeWithinExpectedTime: boolean;
  correctAuthorityInvolved: boolean;
  requiredInfoAvailable: boolean;
  exceptionEncountered: boolean;
  whatHappenedAfter: string;
  expectedOutcomeOccurred: boolean;
  auditNotes: string;
  auditedAt: string;
}

/**
 * Transparent, explainable evidence confidence evaluation
 * Assesses: completeness, measurement duration, consistency, baseline quality, ownership, and signal reliability.
 */
export function calculateEvidenceConfidence(record: Partial<EvidenceRecord>): {
  level: EvidenceConfidence;
  score: number;
  rationale: string;
  factors: Array<{ factor: string; pass: boolean; note: string }>;
} {
  const factors: Array<{ factor: string; pass: boolean; note: string }> = [];

  // Factor 1: Baseline Quality
  const hasBaseline = record.beforeValue !== null && record.beforeValue !== undefined && Boolean(record.baseline);
  factors.push({
    factor: "Baseline Quality",
    pass: hasBaseline,
    note: hasBaseline ? "Empirical baseline value and period captured." : "Baseline value missing or unverified.",
  });

  // Factor 2: Outcome Measurement
  const hasOutcome = record.afterValue !== null && record.afterValue !== undefined && Boolean(record.outcome);
  factors.push({
    factor: "Outcome Measurement",
    pass: hasOutcome,
    note: hasOutcome ? "Post-intervention measurement recorded." : "Awaiting post-intervention measurement.",
  });

  // Factor 3: Evidence Source Reliability
  const hasReliableSource = Boolean(record.evidenceSource && record.evidenceSource.trim().length > 5);
  factors.push({
    factor: "Verifiable Evidence Source",
    pass: hasReliableSource,
    note: hasReliableSource ? `Direct evidence from: ${record.evidenceSource}` : "Source unreferenced or verbal only.",
  });

  // Factor 4: Ownership & Authority Clarity
  const hasClearAuthority = Boolean(record.owner && record.owner !== "—" && record.authority && record.authority !== "—");
  factors.push({
    factor: "Accountable Decision Authority",
    pass: hasClearAuthority,
    note: hasClearAuthority ? `Named Owner (${record.owner}) and Authority (${record.authority}) verified.` : "Authority or ownership ambiguous.",
  });

  // Factor 5: Measurement Duration (30+ days preferred)
  const durationPass = Boolean(record.measurementPeriod && (record.measurementPeriod.includes("30") || record.measurementPeriod.includes("60") || record.measurementPeriod.includes("90") || record.measurementPeriod.includes("Month")));
  factors.push({
    factor: "Measurement Duration",
    pass: durationPass,
    note: durationPass ? "Measurement window >= 30 operating days." : "Transitory window (<30 days); correlation observed but preliminary.",
  });

  const passedCount = factors.filter((f) => f.pass).length;
  const score = Math.round((passedCount / factors.length) * 100);

  let level: EvidenceConfidence = "INSUFFICIENT";
  let rationale = "Evidence lacks baseline or verifiable operational sources.";

  if (passedCount === 5) {
    level = "HIGH";
    rationale = "Comprehensive evidence: Validated baseline, verifiable data source, stable authority, and >=30 day measurement.";
  } else if (passedCount >= 4) {
    level = "MEDIUM";
    rationale = "Satisfactory evidence: Core indicators documented; sustained multi-month observation ongoing.";
  } else if (passedCount >= 2) {
    level = "LOW";
    rationale = "Preliminary evidence: Initial correlation observed, but evidence source or authority verification incomplete.";
  } else {
    level = "INSUFFICIENT";
    rationale = "Insufficient evidence: Data points missing. Do not present assumptions as measured results.";
  }

  return { level, score, rationale, factors };
}

/**
 * Computes deterministic change and improvement direction
 */
export function computeOutcomeDelta(
  baseline: number | null,
  current: number | null,
  target: number | null,
  direction: "LOWER_IS_BETTER" | "HIGHER_IS_BETTER" = "LOWER_IS_BETTER"
) {
  if (baseline === null || current === null) {
    return {
      change: null,
      percentChange: null,
      isImproved: false,
      statusLabel: "Awaiting evidence",
      description: "Not yet validated in real operations.",
    };
  }

  const change = Number((current - baseline).toFixed(2));
  const percentChange = baseline !== 0 ? Number((((current - baseline) / Math.abs(baseline)) * 100).toFixed(1)) : 0;
  const isImproved = direction === "LOWER_IS_BETTER" ? change < 0 : change > 0;

  return {
    change,
    percentChange,
    isImproved,
    statusLabel: isImproved ? "Observed improvement" : change === 0 ? "Stable" : "Degraded",
    description: isImproved
      ? `Evidence supports ${Math.abs(percentChange)}% improvement (${change > 0 ? `+${change}` : change} delta).`
      : `Outcome moved away from target by ${Math.abs(percentChange)}%.`,
  };
}

/**
 * Evaluates operational validation status based on evidence completeness
 */
export function computeValidationStatus(
  intervention: Partial<OperationalIntervention>,
  evidenceCount: number = 0,
  confidence: EvidenceConfidence = "INSUFFICIENT"
): ValidationStatus {
  if (!intervention.baselineValue && intervention.baselineValue !== 0) {
    return "NOT STARTED";
  }
  if (!intervention.interventionDate || intervention.status === "PLANNED") {
    return "BASELINE CAPTURED";
  }
  if (intervention.currentValue === null || intervention.currentValue === undefined) {
    return "INTERVENTION ACTIVE";
  }
  if (evidenceCount === 0 || confidence === "INSUFFICIENT") {
    return "MEASURING";
  }
  if (confidence === "LOW") {
    return "PARTIALLY VALIDATED";
  }
  if (confidence === "HIGH" || confidence === "MEDIUM") {
    return "VALIDATED";
  }
  return "INSUFFICIENT EVIDENCE";
}

/**
 * Compares Estimated Friction vs Observed Impact vs Validated Savings
 * Explicitly guards against representing model estimates as realized cash savings.
 */
export function compareFrictionImpact(
  estimatedAnnualFriction: number,
  observedReductionDuringPeriod: number | null,
  measurementDays: number = 30
) {
  const isObserved = observedReductionDuringPeriod !== null && observedReductionDuringPeriod !== undefined;
  const annualizedObserved = isObserved ? Math.round((observedReductionDuringPeriod / measurementDays) * 365) : null;
  const varianceVsEstimate = (isObserved && annualizedObserved !== null && estimatedAnnualFriction > 0)
    ? Math.round(((annualizedObserved - estimatedAnnualFriction) / estimatedAnnualFriction) * 100)
    : null;

  return {
    estimatedAnnualFriction,
    observedReductionDuringPeriod,
    annualizedRunRate: annualizedObserved,
    varianceVsEstimatePercent: varianceVsEstimate,
    status: isObserved
      ? annualizedObserved! >= estimatedAnnualFriction * 0.7
        ? "Corroborated by Observed Data"
        : "Partially Realized"
      : "Awaiting Empirical Measurement",
    cautionNote: "Distinguish Estimated Friction Model from Realized Operational Savings. Never claim causation without audit trails.",
  };
}

export const DEFAULT_OUTCOME_RECORDS: OutcomeRecord[] = [
  {
    id: "out-1",
    decisionId: "dec-1",
    decisionTitle: "Commercial Pricing & Margin Delegation",
    domain: "Sales & Finance",
    triggerSignal: "Customer Quote Turnaround Exceeded 96h on Tier-1 Accounts",
    decisionMade: "Publish Delegated Authority Matrix: Sales Director sole sign-off for GM >32% up to $50k.",
    actionTaken: "Decommissioned dual Controller sign-off requirement; embedded floor guardrail in CRM.",
    authorizedActorRole: "Regional Sales Director",
    authorizedActorName: "Sales Director",
    executionDate: "2026-08-15",
    expectedOutcome: "Reduce quote turnaround from 4.2 days to <4 hours; improve Tier-1 win-rate by 15%.",
    actualOutcome: "Average turnaround dropped to 3.2 hours. Win-rate on Tier-1 bids increased from 24% to 37%.",
    variancePercent: 8.5,
    timeToOutcomeDays: 14,
    interventionVerdict: "REPEAT_DECISION",
    verdictRationale: "High-confidence outcome: Zero sub-32% margin leakage recorded; velocity gain validated by CRM audit.",
    status: "VALIDATED",
    financialDelta: 72000,
    cycleTimeSavedHours: 92,
  },
  {
    id: "out-2",
    decisionId: "dec-2",
    decisionTitle: "Emergency Spare Parts Purchasing Card",
    domain: "Plant Maintenance",
    triggerSignal: "Machine Hold Waiting on $450 Replacement Sensor",
    decisionMade: "Empower Plant Lead with $2,500 Emergency Purchase Authority with 4h post-reconciliation.",
    actionTaken: "Issued controlled emergency card; established weekly Finance post-audit.",
    authorizedActorRole: "Plant Shift Supervisor",
    authorizedActorName: "Plant Supervisor",
    executionDate: "2026-08-20",
    expectedOutcome: "Eliminate 18-hour line stoppage delays; save $15k downtime per incident.",
    actualOutcome: "Part acquired and fitted in 45 minutes. Machine uptime restored to 98.4%.",
    variancePercent: 4.2,
    timeToOutcomeDays: 1,
    interventionVerdict: "REPEAT_DECISION",
    verdictRationale: "Audit passed cleanly. Direct downtime savings of $14,800 recorded on first operational incident.",
    status: "VALIDATED",
    financialDelta: 54000,
    cycleTimeSavedHours: 17,
  },
  {
    id: "out-3",
    decisionId: "dec-3",
    decisionTitle: "Prior-Authorization Preemption at Referral Intake",
    domain: "Healthcare Revenue Cycle",
    triggerSignal: "Scheduled Inpatient Procedure with Auth Pending at T-72 Hours",
    decisionMade: "Enforce electronic payer guideline validation at scheduling rather than at arrival.",
    actionTaken: "Shifted clinical necessity validation to Central Scheduling; automated 278 EDI submission.",
    authorizedActorRole: "Revenue Cycle Director",
    authorizedActorName: "Utilization Review Lead",
    executionDate: "2026-08-28",
    expectedOutcome: "Zero day-of-surgery cancellations due to missing insurance clearance.",
    actualOutcome: "3 same-day cancellations prevented in first month; initial denials dropped 42%.",
    variancePercent: 12.0,
    timeToOutcomeDays: 30,
    interventionVerdict: "REPEAT_DECISION",
    verdictRationale: "Operating room schedule maintained without idling surgical teams or emergency re-schedules.",
    status: "VALIDATED",
    financialDelta: 68000,
    cycleTimeSavedHours: 48,
  },
  {
    id: "out-4",
    decisionId: "dec-4",
    decisionTitle: "F&B Overtime Threshold & Staff Rebalancing",
    domain: "Hospitality Operations",
    triggerSignal: "F&B Covers Exceeded Hourly Seating Capacity by 48%",
    decisionMade: "Authorized temporary banquet runner redeployment rather than agency overtime call-in.",
    actionTaken: "Front Desk cross-trained runner assigned to dining room for 90-minute peak window.",
    authorizedActorRole: "Operations Duty Manager",
    authorizedActorName: "Duty Manager",
    executionDate: "2026-09-02",
    expectedOutcome: "Prevent meal pacing delay while avoiding $1,800 emergency agency overtime expense.",
    actualOutcome: "Service delays capped at 8 minutes; zero agency spend incurred; guest feedback scored 4.8/5.",
    variancePercent: -2.1,
    timeToOutcomeDays: 1,
    interventionVerdict: "REPEAT_DECISION",
    verdictRationale: "Relationship capital between F&B and Front Desk successfully absorbed transient demand surge.",
    status: "VALIDATED",
    financialDelta: 21600,
    cycleTimeSavedHours: 12,
  },
  {
    id: "out-5",
    decisionId: "dec-5",
    decisionTitle: "Shadow WhatsApp Expedite Lane Decommissioning",
    domain: "Supply Chain & Operations",
    triggerSignal: "22% of Orders Routed Through Unmonitored Group Chat",
    decisionMade: "Mandate ERP priority flag with 2-hour SLA instead of offline chat expedite.",
    actionTaken: "Decommissioned WhatsApp group; trained sales reps on sanctioned expedite lane.",
    authorizedActorRole: "Head of Operations",
    authorizedActorName: "Operations Lead",
    executionDate: "2026-09-04",
    expectedOutcome: "Full inventory tracking with zero lost rush orders.",
    actualOutcome: "Initial turnaround increased by 30 minutes due to warehouse learning curve; 2 rush orders delayed.",
    variancePercent: -18.0,
    timeToOutcomeDays: 5,
    interventionVerdict: "ADJUST_RULE",
    verdictRationale: "Intervention was necessary for governance, but warehouse dispatch threshold was too rigid. Threshold adjusted from 2h to 1h SLA.",
    status: "VARIANCE_FLAGGED",
    financialDelta: 12000,
    cycleTimeSavedHours: -4,
  },
];

export const DEFAULT_LEARNING_LOOP_ITEMS: LearningLoopItem[] = [
  {
    id: "learn-1",
    decisionId: "dec-1",
    decisionContext: "Dual Approval Matrix for Commercial Quotes",
    decisionMade: "Publish Delegated Authority Matrix: Sales Director sole sign-off for GM >32% up to $50k.",
    authorizedActorRole: "Regional Sales Director",
    actionTaken: "Decommissioned dual Controller sign-off requirement; embedded automated floor guardrail in CRM.",
    expectedOutcome: "Reduce quote turnaround from 4.2 days to <4 hours; improve Tier-1 win-rate by 15%.",
    actualOutcome: "Average turnaround dropped to 3.2 hours. Win-rate on Tier-1 bids increased from 24% to 37%.",
    variancePercent: 8.5,
    whatHappenedAfterDecision: "Quote velocity quadrupled immediately once Controller re-approval was removed.",
    didExpectedOutcomeOccur: true,
    outcomeEvidence: "CRM audit shows quote latency fell from 101 hours to 3.2 hours across 64 enterprise bids.",
    organisationalLearning: "Controllers were acting as redundant quality checkers rather than risk mitigators. Hard floor rules in CRM outperform manual human checkpoints.",
    ruleChangeRecommended: "Codify margin floor rule in CRM permanent schema; remove finance review below $75k.",
    policyUpdateStatus: "APPLIED",
    workflowChangeRequired: "Workflow Step 4 updated to single-signature path.",
    governanceSignOffRole: "CFO & Sales Director",
  },
  {
    id: "learn-2",
    decisionId: "dec-2",
    decisionContext: "Emergency Plant Spare Parts Purchasing Authority",
    decisionMade: "Empower Plant Lead with $2,500 Emergency Purchase Authority with 4h post-reconciliation.",
    authorizedActorRole: "Plant Shift Supervisor",
    actionTaken: "Issued controlled emergency purchasing card; established weekly Finance post-audit.",
    expectedOutcome: "Eliminate 18-hour line stoppage delays; save $15k downtime per incident.",
    actualOutcome: "Part acquired and fitted in 45 minutes. Machine uptime restored to 98.4%.",
    variancePercent: 4.2,
    whatHappenedAfterDecision: "Downtime per sensor failure dropped from 18 hours to 45 minutes; $14.8k downtime avoided.",
    didExpectedOutcomeOccur: true,
    outcomeEvidence: "Maintenance maintenance logs verify plant machinery was back online before shift change.",
    organisationalLearning: "Requiring 5 executive signatures for a $450 part cost the business $850/hr in idle machinery. Decentralizing small-spend emergency authority delivers 30x ROI.",
    ruleChangeRecommended: "Expand emergency p-card authority to all certified shift leads across manufacturing plants.",
    policyUpdateStatus: "PENDING_BOARD_APPROVAL",
    workflowChangeRequired: "Plant emergency purchasing SOP revised.",
    governanceSignOffRole: "COO & Head of Procurement",
  },
  {
    id: "learn-3",
    decisionId: "dec-5",
    decisionContext: "WhatsApp Shadow Expedite Group Lane",
    decisionMade: "Mandate ERP priority flag with 2-hour SLA instead of offline chat expedite.",
    authorizedActorRole: "Head of Operations",
    actionTaken: "Decommissioned WhatsApp group; trained sales reps on sanctioned expedite lane.",
    expectedOutcome: "Full inventory tracking with zero lost rush orders.",
    actualOutcome: "Initial turnaround increased by 30 minutes due to warehouse learning curve; 2 rush orders delayed.",
    variancePercent: -18.0,
    whatHappenedAfterDecision: "Initial shutdown of chat caused temporary friction; warehouse needed clearer priority visibility in ERP.",
    didExpectedOutcomeOccur: false,
    outcomeEvidence: "Two customer rush orders lagged by 30 minutes until warehouse UI alert was deployed.",
    organisationalLearning: "Eliminating an informal workaround without matching its speed in the core system creates frontline resistance. The formal process must be as fast as the workaround.",
    ruleChangeRecommended: "Add audio-visual banner alert in warehouse dispatch UI for rush priority orders.",
    policyUpdateStatus: "APPLIED",
    workflowChangeRequired: "Warehouse tablet interface upgraded with real-time priority queue.",
    governanceSignOffRole: "Head of Operations & Logistics Director",
  },
];

export const DEFAULT_RESILIENCE_ITEMS: DependencyResilienceItem[] = [
  {
    id: "res-1",
    title: "Senior Pricing Controller Single-Person Sign-Off Dependency",
    dependencyType: "SINGLE_PERSON_DEPENDENCY",
    department: "Finance",
    keyRoleInvolved: "Commercial Finance Controller",
    capabilityStatus: "RESCUED_BY_INDIVIDUAL",
    rescuePattern: "Individual works late nights and weekends to clear quote queue during quarter-end; process collapses if controller takes leave.",
    underlyingProcessDefect: "No delegated pricing threshold; all quotes regardless of margin require individual manual check.",
    severity: "CRITICAL",
    riskIfPersonUnavailable: "Complete halt of enterprise deal quoting; estimated $280k pipeline slippage per week of absence.",
    costOfRescueAnnually: 42000,
    recommendedRemediation: "Enforce automated margin floor rules and name Assistant Controller as authorized backup sign-off.",
    backupOwnershipAssigned: false,
    sopDocumented: true,
  },
  {
    id: "res-2",
    title: "Undocumented Custom Warehouse Routing Rules",
    dependencyType: "UNDOCUMENTED_KNOWLEDGE",
    department: "Logistics",
    keyRoleInvolved: "Lead Warehouse Dispatcher",
    capabilityStatus: "RESCUED_BY_INDIVIDUAL",
    rescuePattern: "Lead dispatcher remembers which carriers accept oversized pallet configurations without excess charges; routing knowledge is kept in personal notebook.",
    underlyingProcessDefect: "Carrier contract dimension restrictions not codified in SAP Transportation Management.",
    severity: "HIGH",
    riskIfPersonUnavailable: "High freight surcharge penalties ($12k/month) and rejected pickups from standard carriers.",
    costOfRescueAnnually: 28000,
    recommendedRemediation: "Extract carrier dimension constraints into master ERP configuration rules; eliminate reliance on personal notes.",
    backupOwnershipAssigned: false,
    sopDocumented: false,
  },
  {
    id: "res-3",
    title: "Manual Re-keying Bridge Between Salesforce and SAP",
    dependencyType: "CRITICAL_MANUAL_WORKAROUND",
    department: "Sales Operations",
    keyRoleInvolved: "Sales Operations Specialist",
    capabilityStatus: "RESCUED_BY_INDIVIDUAL",
    rescuePattern: "Two analysts spend 61 hours/week manually verifying line-item codes and re-typing closed deals into ERP.",
    underlyingProcessDefect: "Missing field-level integration contract between CRM opportunity products and ERP inventory SKUs.",
    severity: "CRITICAL",
    riskIfPersonUnavailable: "Order backlog swells to 5+ days; shipping delays cascade across operations.",
    costOfRescueAnnually: 54600,
    recommendedRemediation: "Implement automated webhook sync between Salesforce and SAP with exception-only alerting.",
    backupOwnershipAssigned: true,
    backupRole: "Junior Sales Ops Analyst",
    sopDocumented: true,
  },
  {
    id: "res-4",
    title: "Night Shift Machine Calibration Rescue",
    dependencyType: "KEY_PERSON_OPERATIONAL_RESCUE",
    department: "Plant Production",
    keyRoleInvolved: "Senior Maintenance Technician",
    capabilityStatus: "RESCUED_BY_INDIVIDUAL",
    rescuePattern: "Senior technician is phoned at 2:00 AM on personal mobile to diagnose line jams that junior operators cannot clear.",
    underlyingProcessDefect: "Standard operating procedures for sensor reset and feeder alignment have never been digitized or trained.",
    severity: "HIGH",
    riskIfPersonUnavailable: "Unplanned nighttime plant stoppages extending into morning shift (estimated $6,800 loss per event).",
    costOfRescueAnnually: 31000,
    recommendedRemediation: "Publish digital step-by-step visual diagnostic guides on shop floor tablets and conduct shift operator cross-training.",
    backupOwnershipAssigned: false,
    sopDocumented: false,
  },
  {
    id: "res-5",
    title: "Single Sign-Off Point on Payer Clinical Denial Appeals",
    dependencyType: "SINGLE_APPROVAL_POINT",
    department: "Healthcare Revenue Cycle",
    keyRoleInvolved: "Appeals Lead Clinician",
    capabilityStatus: "RESCUED_BY_INDIVIDUAL",
    rescuePattern: "All clinical necessity peer-to-peer appeal briefs pass across one physician's desk before payer deadline.",
    underlyingProcessDefect: "No secondary clinical appeal reviewer assigned; lack of tiered triage based on appeal dollar value.",
    severity: "HIGH",
    riskIfPersonUnavailable: "Timely filing deadlines missed on insurance claims, causing permanent uncollectible write-offs.",
    costOfRescueAnnually: 68000,
    recommendedRemediation: "Establish rota of 3 credentialed peer-to-peer physicians and prioritize claims with >$25k balance.",
    backupOwnershipAssigned: false,
    sopDocumented: true,
  },
  {
    id: "res-6",
    title: "Housekeeping Priority Room VIP Balancing",
    dependencyType: "FRAGILE_PROCESS_DEPENDENCY",
    department: "Hospitality Operations",
    keyRoleInvolved: "Executive Housekeeper",
    capabilityStatus: "REAL_ORGANISATIONAL_CAPABILITY",
    rescuePattern: "System utilizes institutional priority protocol: rooms flagged in PMS are automatically sorted by guest arrival window.",
    underlyingProcessDefect: "Process is codified; assistant executive housekeeper holds identical access and authority.",
    severity: "LOW",
    riskIfPersonUnavailable: "Low; protocol executes through PMS tablet without manual intervention.",
    costOfRescueAnnually: 0,
    recommendedRemediation: "Maintain quarterly system audit to ensure mobile tablet synchronization remains robust.",
    backupOwnershipAssigned: true,
    backupRole: "Assistant Executive Housekeeper",
    sopDocumented: true,
  },
];

export const DEFAULT_CUSTOM_INDUSTRY_CONFIG: CustomIndustryConfig = {
  industryName: "Advanced Manufacturing & Supply Chain",
  operationalSignals: [
    {
      id: "sig-mfg-1",
      name: "Line Takt Time Variance > 15%",
      threshold: "> 15% deviation from scheduled pace",
      frequency: "Real-time (15-min rolling)",
      severity: "HIGH",
      ownerRole: "Line Lead",
    },
    {
      id: "sig-mfg-2",
      name: "Component Stock Runout within 4 Hours",
      threshold: "Bin weight sensor < 10% threshold",
      frequency: "Hourly automated telemetry",
      severity: "CRITICAL",
      ownerRole: "Materials Handler",
    },
    {
      id: "sig-mfg-3",
      name: "First-Pass Quality Yield < 94%",
      threshold: "Optical inspection reject rate > 6%",
      frequency: "Shift end summary",
      severity: "MEDIUM",
      ownerRole: "Quality Assurance Lead",
    },
  ],
  coreProcesses: [
    {
      id: "proc-mfg-1",
      name: "Emergency Tooling Replacement",
      ownerRole: "Maintenance Technician",
      authorityRole: "Plant Supervisor",
      latencyTarget: "< 30 Minutes",
    },
    {
      id: "proc-mfg-2",
      name: "Supplier Expedited Order Authorization",
      ownerRole: "Procurement Specialist",
      authorityRole: "Supply Chain Director",
      latencyTarget: "< 2 Hours",
    },
    {
      id: "proc-mfg-3",
      name: "Out-of-Spec Batch Deviation Sign-off",
      ownerRole: "QA Inspector",
      authorityRole: "Chief Quality Officer",
      latencyTarget: "< 4 Hours",
    },
  ],
  decisionRules: [
    {
      id: "rule-mfg-1",
      condition: "Tooling wear exceeds safety margin",
      authority: "Line Lead holds immediate stop authority",
      escalationTrigger: "Downtime exceeds 15 minutes",
    },
    {
      id: "rule-mfg-2",
      condition: "Expedite cost < $3,000 to prevent line halt",
      authority: "Shift Supervisor holds sole sign-off",
      escalationTrigger: "Expedite cost > $3,000",
    },
  ],
  outcomeMetrics: [
    {
      id: "met-mfg-1",
      name: "Overall Equipment Effectiveness (OEE)",
      target: ">= 85%",
      unit: "%",
    },
    {
      id: "met-mfg-2",
      name: "Unplanned Stoppage Hours",
      target: "< 5 hrs / month",
      unit: "Hours",
    },
    {
      id: "met-mfg-3",
      name: "On-Time In-Full Delivery (OTIF)",
      target: ">= 98%",
      unit: "%",
    },
  ],
};

/** One dependency as a team enters it. The rest of the record is worked out from these answers. */
export interface OwnDependency {
  id: string;
  title: string;
  department: string;
  keyRoleInvolved: string;
  backupRole: string;
  sopDocumented: boolean;
  severity: DependencyResilienceItem["severity"];
  riskIfPersonUnavailable: string;
  rescuePattern: string;
  underlyingProcessDefect: string;
  costOfRescueAnnually: number;
  recommendedRemediation: string;
}

export function toResilienceItem(d: OwnDependency): DependencyResilienceItem {
  const hasBackup = d.backupRole.trim() !== "";
  return {
    ...d,
    backupRole: d.backupRole.trim() || undefined,
    backupOwnershipAssigned: hasBackup,
    capabilityStatus: hasBackup && d.sopDocumented ? "REAL_ORGANISATIONAL_CAPABILITY" : "RESCUED_BY_INDIVIDUAL",
    dependencyType: !hasBackup
      ? "SINGLE_PERSON_DEPENDENCY"
      : !d.sopDocumented
        ? "UNDOCUMENTED_KNOWLEDGE"
        : "FRAGILE_PROCESS_DEPENDENCY",
    recommendedRemediation:
      d.recommendedRemediation ||
      [!hasBackup && "Name and train a backup.", !d.sopDocumented && "Write down how the work is done."]
        .filter(Boolean)
        .join(" ") ||
      "Test the backup by letting them run it for a week.",
  };
}

/** The team's own open dependencies that touch a process step or the person deciding it. */
export function findOwnDependencies(step: string, role: string | undefined, own: OwnDependency[] = []) {
  const clean = (v?: string) => (v ?? "").toLowerCase().trim();
  const s = clean(step);
  const r = clean(role);
  return own
    .map(toResilienceItem)
    .filter((i) => i.capabilityStatus === "RESCUED_BY_INDIVIDUAL")
    .filter((i) => {
      const title = clean(i.title);
      const sameStep = s !== "" && title !== "" && (title.includes(s) || s.includes(title));
      return sameStep || (r !== "" && r !== "\u2014" && clean(i.keyRoleInvolved) === r);
    });
}

export function getResilienceAnalysis(items: DependencyResilienceItem[] = DEFAULT_RESILIENCE_ITEMS) {
  const criticalCount = items.filter((i) => i.severity === "CRITICAL").length;
  const highCount = items.filter((i) => i.severity === "HIGH").length;
  const mediumCount = items.filter((i) => i.severity === "MEDIUM").length;
  const lowCount = items.filter((i) => i.severity === "LOW").length;

  const rescuedCount = items.filter((i) => i.capabilityStatus === "RESCUED_BY_INDIVIDUAL").length;
  const realCapabilityCount = items.filter((i) => i.capabilityStatus === "REAL_ORGANISATIONAL_CAPABILITY").length;
  // Work with a backup and written steps is covered, so it does not lower the score.
  const exposed = items.filter((i) => i.capabilityStatus === "RESCUED_BY_INDIVIDUAL");
  const exposedAt = (severity: string) => exposed.filter((i) => i.severity === severity).length;
  const totalRescueCost = items.reduce((acc, curr) => acc + curr.costOfRescueAnnually, 0);

  const unassignedBackupCount = items.filter((i) => !i.backupOwnershipAssigned).length;
  const undocumentedSopCount = items.filter((i) => !i.sopDocumented).length;

  // Resilience Health Score (0-100): High rescued ratio or critical gaps penalize score
  const resilienceScore = Math.max(
    15,
    Math.round(100 - (exposedAt("CRITICAL") * 22) - (exposedAt("HIGH") * 12) - (exposedAt("MEDIUM") * 5) - (unassignedBackupCount * 6))
  );

  return {
    items,
    resilienceScore,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    rescuedCount,
    realCapabilityCount,
    rescuedRatioPercent: Math.round((rescuedCount / items.length) * 100),
    totalRescueCost,
    unassignedBackupCount,
    undocumentedSopCount,
  };
}

// ----------------------------------------------------------------------------
// CROSS-ARCHITECTURE DEPENDENCY & RESILIENCE DIAGNOSTIC LENS HELPERS
// ----------------------------------------------------------------------------

/**
 * Finds dependency & resilience signals relevant to a specific role.
 */
export function findResilienceSignalsForRole(
  role: string,
  items: DependencyResilienceItem[] = DEFAULT_RESILIENCE_ITEMS
): DependencyResilienceItem[] {
  if (!role || role === "—") return [];
  const normalized = role.toLowerCase().trim();
  return items.filter(
    (item) =>
      item.keyRoleInvolved.toLowerCase().includes(normalized) ||
      (item.backupRole && item.backupRole.toLowerCase().includes(normalized)) ||
      normalized.includes(item.keyRoleInvolved.toLowerCase())
  );
}

/**
 * Finds dependency & resilience signals relevant to a specific workflow step or process name.
 */
export function findResilienceSignalsForProcess(
  processOrStepName: string,
  items: DependencyResilienceItem[] = DEFAULT_RESILIENCE_ITEMS
): DependencyResilienceItem[] {
  if (!processOrStepName) return [];
  const normalized = processOrStepName.toLowerCase().trim();
  return items.filter((item) => {
    const itemTitle = item.title.toLowerCase();
    const itemDefect = item.underlyingProcessDefect.toLowerCase();
    const itemRescue = item.rescuePattern.toLowerCase();
    const itemDept = item.department.toLowerCase();

    // Contextual matching across core enterprise flows
    if (normalized.includes("quote") || normalized.includes("pricing") || normalized.includes("commercial")) {
      return item.id === "res-1" || itemTitle.includes("pricing") || itemTitle.includes("quote");
    }
    if (normalized.includes("warehouse") || normalized.includes("dispatch") || normalized.includes("logistics") || normalized.includes("carrier")) {
      return item.id === "res-2" || itemTitle.includes("warehouse") || itemTitle.includes("routing");
    }
    if (normalized.includes("order entry") || normalized.includes("sap") || normalized.includes("salesforce") || normalized.includes("crm")) {
      return item.id === "res-3" || itemTitle.includes("salesforce") || itemTitle.includes("re-keying");
    }
    if (normalized.includes("machine") || normalized.includes("maintenance") || normalized.includes("plant") || normalized.includes("spare parts") || normalized.includes("sensor")) {
      return item.id === "res-4" || itemTitle.includes("maintenance") || itemTitle.includes("calibration");
    }
    if (normalized.includes("denial") || normalized.includes("appeal") || normalized.includes("clinical") || normalized.includes("prior auth") || normalized.includes("payer")) {
      return item.id === "res-5" || itemTitle.includes("denial") || itemTitle.includes("clinical");
    }
    if (normalized.includes("housekeeping") || normalized.includes("room") || normalized.includes("vip") || normalized.includes("hotel") || normalized.includes("guest")) {
      return item.id === "res-6" || itemTitle.includes("housekeeping") || itemTitle.includes("room");
    }

    return (
      itemTitle.includes(normalized) ||
      itemDefect.includes(normalized) ||
      itemRescue.includes(normalized) ||
      itemDept.includes(normalized)
    );
  });
}

/**
 * Returns human-readable diagnostic tag for dependency type
 */
export function getDependencyTypeLabel(type: DependencyResilienceItem["dependencyType"]): string {
  switch (type) {
    case "SINGLE_PERSON_DEPENDENCY":
      return "Single-Person Dependency";
    case "SINGLE_APPROVAL_POINT":
      return "Single Approval-Point";
    case "UNDOCUMENTED_KNOWLEDGE":
      return "Undocumented Knowledge";
    case "CRITICAL_MANUAL_WORKAROUND":
      return "Critical Manual Workaround";
    case "KEY_PERSON_OPERATIONAL_RESCUE":
      return "Key Person Operational Rescue";
    case "FRAGILE_PROCESS_DEPENDENCY":
      return "Fragile Process Dependency";
    case "LACK_OF_BACKUP_OWNERSHIP":
      return "Lack of Backup Ownership";
    default:
      return "Operational Dependency";
  }
}

// ============================================================================
// ILLUSTRATIVE OPERATIONAL VALIDATION BENCHMARK CASES (TAGGED DEMO DATA)
// ============================================================================

export const DEFAULT_OPERATIONAL_INTERVENTIONS: OperationalIntervention[] = [
  {
    id: "int-healthcare-los",
    isDemo: true,
    domain: "Healthcare",
    process: "Inpatient Discharge & Post-Acute Placement",
    problem: "Discharge delays caused by unresolved post-acute placement barriers, fragmented authorizations, and missing single escalation authority.",
    processOwner: "Lead Discharge Coordinator",
    decisionOwner: "Director of Case Management",
    decisionAuthority: "Expedited Out-of-Network Placement Authority (Delegated up to $15k buffer)",
    baselinePeriod: "Q1 2026 (90 Operating Days Baseline)",
    baselineValue: 4.8,
    baselineUnit: "Avoidable Days / Complex Episode",
    interventionDate: "2026-05-01",
    actionDescription: "Established single accountable discharge coordinator role, enforced daily 09:00 AM barrier triage huddle, and granted direct escalation authority to bypass multi-layer authorization committee.",
    targetOutcome: "Reduce avoidable inpatient days by >=35% and cut case escalation latency from 18h to <3h.",
    targetValue: 2.5,
    currentValue: 2.1,
    previousValue: 3.4,
    leadingIndicators: [
      {
        id: "lead-hc-1",
        name: "Unresolved Placement Barriers at T-48h",
        baseline: 8.4,
        current: 2.1,
        target: 2.5,
        unit: "Cases / Week",
        status: "IMPROVED",
        evidenceNotes: "Telemetry from EHR Case Management Worklist indicates 75% reduction in barrier backlogs.",
      },
      {
        id: "lead-hc-2",
        name: "Escalation Latency to Authority",
        baseline: 18.5,
        current: 2.8,
        target: 3.0,
        unit: "Hours",
        status: "IMPROVED",
        evidenceNotes: "Direct mobile exception escalation protocol established; zero committee delays.",
      },
      {
        id: "lead-hc-3",
        name: "Pending Payer Authorization Queue Age",
        baseline: 54,
        current: 12,
        target: 18,
        unit: "Hours in Queue",
        status: "IMPROVED",
        evidenceNotes: "Automated 278 status check alerts coordinator at 12h threshold.",
      },
    ],
    laggingIndicators: [
      {
        id: "lag-hc-1",
        name: "Inpatient Length of Stay (LOS)",
        baseline: 6.8,
        current: 5.1,
        target: 5.4,
        unit: "Days / Episode",
        status: "IMPROVED",
        evidenceNotes: "Hospital EHR ADT feed confirms 1.7 day aggregate LOS reduction across surgical and geriatric beds.",
      },
      {
        id: "lag-hc-2",
        name: "Avoidable Bed Days Monthly",
        baseline: 142,
        current: 68,
        target: 75,
        unit: "Bed Days / Mo",
        status: "IMPROVED",
        evidenceNotes: "Direct monthly hospital census audit confirms 74 bed days saved per month.",
      },
      {
        id: "lag-hc-3",
        name: "Avoidable Bed Cost Exposure",
        baseline: 213000,
        current: 102000,
        target: 112500,
        unit: "$ / Month",
        status: "IMPROVED",
        evidenceNotes: "Finance ledger accounts for $111k/month in recovered bed day opportunity value.",
      },
    ],
    operationalSignals: [
      "Discharge barrier flagged in EHR at 48h pre-target",
      "Payer authorization delay exceeding 24 hours",
      "Post-acute facility bed transport availability window",
    ],
    expectedImprovement: "Reduces hospital census strain, frees critical beds for elective surgical admissions, and eliminates uncompensated patient lodging days.",
    riskConsequence: "Without single authority, complex elderly patients stall 4+ days post-medical clearance, creating severe ED boarding bottlenecks.",
    evidenceSources: [
      "Hospital EHR ADT (Admission-Discharge-Transfer) telemetry log",
      "Payer Utilization Review Electronic Authorization Stream (EDI 278)",
      "Hospital Bi-Weekly Discharge Audit & Finance Billing Ledger",
    ],
    measurementPeriod: "60 Operating Days (May 1 - Jun 30, 2026)",
    status: "VALIDATED",
    sustainability: {
      initialImprovement: "Avoidable days dropped by 42% in first 2 weeks.",
      d30Status: "SUSTAINED",
      d60Status: "SUSTAINED",
      d90Status: "NOT_YET_MEASURED",
      recurrenceStatus: "NO_RECURRENCE",
      ownershipStability: "STABLE",
      authorityStability: "RESPECTED",
      signalStability: "DAMPENED",
      notes: "Daily exception triage established as permanent standard operating procedure.",
    },
    estimatedFrictionAnnual: 240000,
    observedFrictionReduction: 111000,
    validationVerdict: "Validated",
    createdAt: "2026-05-01T08:00:00Z",
    updatedAt: "2026-07-02T14:30:00Z",
  },
  {
    id: "int-hospitality-labor",
    isDemo: true,
    domain: "Hospitality",
    process: "F&B Labor Surge Mobilization & Banquet Cross-Deployment",
    problem: "Kitchen and floor labor lagging occupancy spikes and banquet surges, triggering emergency agency overtime calls and degraded guest meal pacing.",
    processOwner: "Food & Beverage Operations Lead",
    decisionOwner: "Director of Operations",
    decisionAuthority: "Cross-Department Staff Mobilization Mandate (Front Desk & Facilities to F&B floor)",
    baselinePeriod: "April 2026 (30 Operating Days Baseline)",
    baselineValue: 12.8,
    baselineUnit: "% Overtime Wage Ratio",
    interventionDate: "2026-05-10",
    actionDescription: "Deployed dynamic cover pacing trigger connected to PMS room occupancy; cross-trained Front Desk runners for 90-minute peak meal assistance.",
    targetOutcome: "Reduce F&B overtime ratio to <5% and cap kitchen ticket turnaround latency at <20 minutes during banquet surges.",
    targetValue: 4.5,
    currentValue: 4.1,
    previousValue: 7.2,
    leadingIndicators: [
      {
        id: "lead-hosp-1",
        name: "Kitchen Ticket Queue Age >25 Min",
        baseline: 38,
        current: 6,
        target: 10,
        unit: "Instances / Week",
        status: "IMPROVED",
        evidenceNotes: "Kitchen Display System (KDS) telemetry records 84% reduction in order hold delays.",
      },
      {
        id: "lead-hosp-2",
        name: "Mobilization Latency for Floor Runners",
        baseline: 45,
        current: 8,
        target: 12,
        unit: "Minutes",
        status: "IMPROVED",
        evidenceNotes: "Operational protocol mobilized cross-trained staff within 8 minutes of cover warning.",
      },
    ],
    laggingIndicators: [
      {
        id: "lag-hosp-1",
        name: "Overtime Premium Expense",
        baseline: 18400,
        current: 5200,
        target: 6500,
        unit: "$ / Month",
        status: "IMPROVED",
        evidenceNotes: "Bi-weekly payroll audit verifies $13,200 monthly reduction in agency overtime costs.",
      },
      {
        id: "lag-hosp-2",
        name: "Guest Service Pacing Dissatisfaction",
        baseline: 14.2,
        current: 2.8,
        target: 3.5,
        unit: "% Negative Feedback",
        status: "IMPROVED",
        evidenceNotes: "Guest survey metrics verified zero wait-time complaints over 60 operating days.",
      },
    ],
    operationalSignals: [
      "PMS guest arrival velocity exceeding 35 rooms/hr",
      "KDS active orders exceeding 40 tickets simultaneously",
      "Shift attendance discrepancy at banquet briefing",
    ],
    expectedImprovement: "Stabilizes Prime Cost labor margin, protects service reputation, and prevents burned-out kitchen staff turnover.",
    riskConsequence: "Without pre-authorized mobilization, managers resort to agency staffing at 2.4x standard billing rate.",
    evidenceSources: [
      "Micros/Symphony POS order timestamp stream",
      "Kronos Time & Attendance payroll ledger",
      "Medallia Guest Satisfaction survey stream",
    ],
    measurementPeriod: "60 Operating Days (May 10 - Jul 10, 2026)",
    status: "VALIDATED",
    sustainability: {
      initialImprovement: "Overtime dropped by 50% in first billing cycle.",
      d30Status: "SUSTAINED",
      d60Status: "SUSTAINED",
      d90Status: "NOT_YET_MEASURED",
      recurrenceStatus: "NO_RECURRENCE",
      ownershipStability: "STABLE",
      authorityStability: "RESPECTED",
      signalStability: "DAMPENED",
      notes: "Cross-departmental incentive agreement approved by Department Managers.",
    },
    estimatedFrictionAnnual: 156000,
    observedFrictionReduction: 79200,
    validationVerdict: "Validated",
    createdAt: "2026-05-10T10:00:00Z",
    updatedAt: "2026-07-12T16:00:00Z",
  },
  {
    id: "int-enterprise-pricing",
    isDemo: true,
    domain: "Core Enterprise",
    process: "Commercial Pricing & Discount Delegation",
    problem: "Redundant dual Controller sign-off loops adding 4.2 days to customer quote turnarounds on enterprise proposals >$25k.",
    processOwner: "Commercial Sales Manager",
    decisionOwner: "Finance Controller",
    decisionAuthority: "Delegated Sign-off Matrix: Sales Director sole approval for GM >32% up to $50k",
    baselinePeriod: "Q1 2026 (90 Operating Days Baseline)",
    baselineValue: 98,
    baselineUnit: "Hours Quote Turnaround",
    interventionDate: "2026-04-15",
    actionDescription: "Eliminated Controller sign-off on non-standard bids that meet gross margin floor of 32%; embedded automated margin validation in CRM.",
    targetOutcome: "Reduce quote turnaround from 98 hours to <8 hours and improve competitive RFP win rate by 12%.",
    targetValue: 8,
    currentValue: 4.5,
    previousValue: 14,
    leadingIndicators: [
      {
        id: "lead-ent-1",
        name: "Pending Approval Queue Age",
        baseline: 72,
        current: 3.2,
        target: 6.0,
        unit: "Hours",
        status: "IMPROVED",
        evidenceNotes: "Salesforce CRM approval audit log records immediate sign-off by Sales Director.",
      },
      {
        id: "lead-ent-2",
        name: "Redundant Re-approval Iterations",
        baseline: 2.8,
        current: 0.1,
        target: 0.2,
        unit: "Iterations / Bid",
        status: "IMPROVED",
        evidenceNotes: "CRM rules prevent submitting proposals below floor, removing review ping-pong.",
      },
    ],
    laggingIndicators: [
      {
        id: "lag-ent-1",
        name: "Enterprise RFP Win Rate",
        baseline: 24,
        current: 38,
        target: 36,
        unit: "% Bids Won",
        status: "IMPROVED",
        evidenceNotes: "CRM pipeline reports 14% increase in deal conversion due to rapid response time.",
      },
      {
        id: "lag-ent-2",
        name: "Annual Delayed Revenue Friction",
        baseline: 180000,
        current: 24000,
        target: 35000,
        unit: "$ / Year",
        status: "IMPROVED",
        evidenceNotes: "Finance audit confirms zero margin dilution; average realized GM increased by 1.2%.",
      },
    ],
    operationalSignals: [
      "Quote request idle in Finance queue > 24 hours",
      "Gross margin calculation variance between Sales and ERP",
      "Customer procurement deadline < 48 hours",
    ],
    expectedImprovement: "Accelerates commercial decision velocity, wins competitive bids requiring fast turnarounds, and preserves finance oversight via automated exception thresholds.",
    riskConsequence: "Without delegation, quotes stall until customer signs with faster competitor.",
    evidenceSources: [
      "Salesforce CRM opportunity history & approval timestamp logs",
      "SAP ERP sales order billing & margin reconciliation ledger",
      "Commercial Deal Desk weekly governance audit report",
    ],
    measurementPeriod: "60 Operating Days (Apr 15 - Jun 15, 2026)",
    status: "VALIDATED",
    sustainability: {
      initialImprovement: "Turnaround dropped from 4.2 days to 6 hours within 5 operating days.",
      d30Status: "SUSTAINED",
      d60Status: "SUSTAINED",
      d90Status: "SUSTAINED",
      recurrenceStatus: "NO_RECURRENCE",
      ownershipStability: "STABLE",
      authorityStability: "RESPECTED",
      signalStability: "DAMPENED",
      notes: "Finance Controller confirmed zero compliance deviations over 90 consecutive operating days.",
    },
    estimatedFrictionAnnual: 180000,
    observedFrictionReduction: 156000,
    validationVerdict: "Validated",
    createdAt: "2026-04-15T09:00:00Z",
    updatedAt: "2026-07-16T11:00:00Z",
  },
];

export const DEFAULT_OPERATIONAL_EVIDENCE: EvidenceRecord[] = [
  {
    id: "evid-1",
    interventionId: "int-healthcare-los",
    evidenceId: "EVID-HC-2026-01",
    process: "Inpatient Discharge & Post-Acute Placement",
    problem: "Discharge delays caused by unresolved post-acute placement barriers and unowned escalation authority.",
    owner: "Lead Discharge Coordinator",
    decisionOwner: "Director of Case Management",
    authority: "Expedited Out-of-Network Placement Authority",
    baseline: "4.8 avoidable days per complex patient episode; 18.5h escalation latency.",
    intervention: "Single accountable discharge coordinator; daily barrier triage; delegated out-of-network placement buffer.",
    measurement: "EHR ADT discharge timestamps and utilization review case logs evaluated across 60 days.",
    outcome: "Avoidable bed days dropped from 4.8 to 2.1 (-56.2%). Inpatient LOS decreased by 1.7 days.",
    evidenceSource: "Hospital EHR ADT telemetry stream & Payer 278 EDI authorization log",
    measurementPeriod: "60 Operating Days (May 1 - Jun 30, 2026)",
    beforeValue: 4.8,
    afterValue: 2.1,
    targetValue: 2.5,
    unit: "Avoidable Days",
    confidence: "HIGH",
    confidenceRationale: "High confidence: Direct electronic telemetry from EHR ADT feed verified across 60 consecutive operating days with stable named authority.",
    validationStatus: "VALIDATED",
    sustainability30d: "Sustained - Avoidable days maintained at 2.2",
    sustainability60d: "Sustained - Avoidable days dropped to 2.1",
    sustainability90d: "Not yet measured",
    recurrenceStatus: "No recurrence of barrier escalation delays",
    notes: "Evidence fully verified by Chief Medical Officer and Finance Director in Q2 operational review.",
    timestamp: "2026-07-02T14:30:00Z",
  },
  {
    id: "evid-2",
    interventionId: "int-hospitality-labor",
    evidenceId: "EVID-HOSP-2026-02",
    process: "F&B Labor Surge Mobilization & Banquet Cross-Deployment",
    problem: "F&B labor hours lagging occupancy velocity, triggering emergency agency overtime calls.",
    owner: "Food & Beverage Operations Lead",
    decisionOwner: "Director of Operations",
    authority: "Cross-Department Staff Mobilization Mandate",
    baseline: "12.8% overtime ratio; 38 kitchen ticket delay incidents per week.",
    intervention: "PMS room occupancy pacing alerts; 90-minute peak Front Desk runner mobilization protocol.",
    measurement: "KDS ticket hold timestamps and bi-weekly payroll clock audit across 60 days.",
    outcome: "Overtime ratio dropped from 12.8% to 4.1% (-67.9%). Ticket delays decreased from 38 to 6 incidents/week.",
    evidenceSource: "Micros/Symphony POS timestamp log & Kronos payroll ledger",
    measurementPeriod: "60 Operating Days (May 10 - Jul 10, 2026)",
    beforeValue: 12.8,
    afterValue: 4.1,
    targetValue: 4.5,
    unit: "% Overtime Wage Ratio",
    confidence: "HIGH",
    confidenceRationale: "High confidence: Corroborated by dual data sources (POS order timestamps and bi-weekly payroll ledger) over 60 operating days.",
    validationStatus: "VALIDATED",
    sustainability30d: "Sustained - Overtime at 4.8%",
    sustainability60d: "Sustained - Overtime at 4.1%",
    sustainability90d: "Not yet measured",
    recurrenceStatus: "No recurrence of agency overtime call-ins",
    notes: "Cross-training certified for 12 front desk staff members.",
    timestamp: "2026-07-12T16:00:00Z",
  },
  {
    id: "evid-3",
    interventionId: "int-enterprise-pricing",
    evidenceId: "EVID-ENT-2026-03",
    process: "Commercial Pricing & Discount Delegation",
    problem: "Redundant dual Controller sign-off loops adding 4.2 days to quote turnarounds.",
    owner: "Commercial Sales Manager",
    decisionOwner: "Finance Controller",
    authority: "Delegated Discount Matrix ($25k sole limit at >32% GM)",
    baseline: "98 hours quote turnaround; 2.8 approval loops per bid.",
    intervention: "Sole approval authority for Sales Director when GM >32%; embedded CRM floor validation.",
    measurement: "Salesforce CRM approval history and SAP billing ledger across 60 days.",
    outcome: "Quote turnaround dropped from 98h to 4.5h (-95.4%). Win rate improved from 24% to 38%.",
    evidenceSource: "Salesforce CRM approval audit log & SAP ERP billing ledger",
    measurementPeriod: "60 Operating Days (Apr 15 - Jun 15, 2026)",
    beforeValue: 98,
    afterValue: 4.5,
    targetValue: 8.0,
    unit: "Hours Turnaround",
    confidence: "HIGH",
    confidenceRationale: "High confidence: Complete CRM audit trail matches ERP billing logs; 90-day stability validated with zero compliance bypasses.",
    validationStatus: "VALIDATED",
    sustainability30d: "Sustained - Turnaround 5.2h",
    sustainability60d: "Sustained - Turnaround 4.5h",
    sustainability90d: "Sustained - Turnaround 4.2h",
    recurrenceStatus: "No recurrence of dual approval bottlenecks",
    notes: "Policy incorporated into permanent Enterprise Delegated Authority Manual.",
    timestamp: "2026-07-16T11:00:00Z",
  },
];

export const DEFAULT_DECISION_AUDITS: DecisionExecutionAudit[] = [
  {
    id: "audit-1",
    interventionId: "int-healthcare-los",
    workflowName: "Post-Acute Placement Expedited Transfer Sign-Off",
    decisionMade: true,
    madeWithinExpectedTime: true,
    correctAuthorityInvolved: true,
    requiredInfoAvailable: true,
    exceptionEncountered: false,
    whatHappenedAfter: "Discharge coordinator dispatched patient to partner rehabilitation facility within 4 hours of medical discharge order.",
    expectedOutcomeOccurred: true,
    auditNotes: "Single authority successfully bypassed 48h committee bottleneck; bed cleared for scheduled cardiac surgery.",
    auditedAt: "2026-06-15T11:00:00Z",
  },
  {
    id: "audit-2",
    interventionId: "int-hospitality-labor",
    workflowName: "Transient Surge Runner Cross-Deployment Trigger",
    decisionMade: true,
    madeWithinExpectedTime: true,
    correctAuthorityInvolved: true,
    requiredInfoAvailable: true,
    exceptionEncountered: false,
    whatHappenedAfter: "Front Desk runner reported to dining room; cleared 32 backed-up table turns in 75 minutes.",
    expectedOutcomeOccurred: true,
    auditNotes: "Zero agency staffing needed; dinner service guest pacing maintained without food temperature degradation.",
    auditedAt: "2026-06-20T20:30:00Z",
  },
  {
    id: "audit-3",
    interventionId: "int-enterprise-pricing",
    workflowName: "Enterprise Tier-1 Bid Discount Authorization",
    decisionMade: true,
    madeWithinExpectedTime: true,
    correctAuthorityInvolved: true,
    requiredInfoAvailable: true,
    exceptionEncountered: false,
    whatHappenedAfter: "Proposal dispatched to customer procurement 2 hours prior to competitor deadline.",
    expectedOutcomeOccurred: true,
    auditNotes: "Deal secured at $42,000 value with 34.5% gross margin. Customer cited turnaround speed as primary deciding factor.",
    auditedAt: "2026-06-25T15:00:00Z",
  },
];

