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
  financialDelta: number; // in £/yr
  cycleTimeSavedHours: number;
}

export interface LearningLoopItem {
  id: string;
  decisionContext: string;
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

export const DEFAULT_OUTCOME_RECORDS: OutcomeRecord[] = [
  {
    id: "out-1",
    decisionId: "dec-1",
    decisionTitle: "Commercial Pricing & Margin Delegation",
    domain: "Sales & Finance",
    triggerSignal: "Customer Quote Turnaround Exceeded 96h on Tier-1 Accounts",
    decisionMade: "Publish Delegated Authority Matrix: Sales Director sole sign-off for GM >32% up to £50k.",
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
    triggerSignal: "Machine Hold Waiting on £450 Replacement Sensor",
    decisionMade: "Empower Plant Lead with £2,500 Emergency Purchase Authority with 4h post-reconciliation.",
    actionTaken: "Issued controlled emergency card; established weekly Finance post-audit.",
    authorizedActorRole: "Plant Shift Supervisor",
    authorizedActorName: "Plant Supervisor",
    executionDate: "2026-08-20",
    expectedOutcome: "Eliminate 18-hour line stoppage delays; save £15k downtime per incident.",
    actualOutcome: "Part acquired and fitted in 45 minutes. Machine uptime restored to 98.4%.",
    variancePercent: 4.2,
    timeToOutcomeDays: 1,
    interventionVerdict: "REPEAT_DECISION",
    verdictRationale: "Audit passed cleanly. Direct downtime savings of £14,800 recorded on first operational incident.",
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
    expectedOutcome: "Prevent meal pacing delay while avoiding £1,800 emergency agency overtime expense.",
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
    decisionContext: "Dual Approval Matrix for Commercial Quotes",
    whatHappenedAfterDecision: "Quote velocity quadrupled immediately once Controller re-approval was removed.",
    didExpectedOutcomeOccur: true,
    outcomeEvidence: "CRM audit shows quote latency fell from 101 hours to 3.2 hours across 64 enterprise bids.",
    organisationalLearning: "Controllers were acting as redundant quality checkers rather than risk mitigators. Hard floor rules in CRM outperform manual human checkpoints.",
    ruleChangeRecommended: "Codify margin floor rule in CRM permanent schema; remove finance review below £75k.",
    policyUpdateStatus: "APPLIED",
    workflowChangeRequired: "Workflow Step 4 updated to single-signature path.",
    governanceSignOffRole: "CFO & Sales Director",
  },
  {
    id: "learn-2",
    decisionContext: "Emergency Plant Spare Parts Purchasing Authority",
    whatHappenedAfterDecision: "Downtime per sensor failure dropped from 18 hours to 45 minutes; £14.8k downtime avoided.",
    didExpectedOutcomeOccur: true,
    outcomeEvidence: "Maintenance maintenance logs verify plant machinery was back online before shift change.",
    organisationalLearning: "Requiring 5 executive signatures for a £450 part cost the business £850/hr in idle machinery. Decentralizing small-spend emergency authority delivers 30x ROI.",
    ruleChangeRecommended: "Expand emergency p-card authority to all certified shift leads across manufacturing plants.",
    policyUpdateStatus: "PENDING_BOARD_APPROVAL",
    workflowChangeRequired: "Plant emergency purchasing SOP revised.",
    governanceSignOffRole: "COO & Head of Procurement",
  },
  {
    id: "learn-3",
    decisionContext: "WhatsApp Shadow Expedite Group Lane",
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
    riskIfPersonUnavailable: "Complete halt of enterprise deal quoting; estimated £280k pipeline slippage per week of absence.",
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
    riskIfPersonUnavailable: "High freight surcharge penalties (£12k/month) and rejected pickups from standard carriers.",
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
    riskIfPersonUnavailable: "Unplanned nighttime plant stoppages extending into morning shift (estimated £6,800 loss per event).",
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
      condition: "Expedite cost < £3,000 to prevent line halt",
      authority: "Shift Supervisor holds sole sign-off",
      escalationTrigger: "Expedite cost > £3,000",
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

export function getResilienceAnalysis(items: DependencyResilienceItem[] = DEFAULT_RESILIENCE_ITEMS) {
  const criticalCount = items.filter((i) => i.severity === "CRITICAL").length;
  const highCount = items.filter((i) => i.severity === "HIGH").length;
  const mediumCount = items.filter((i) => i.severity === "MEDIUM").length;
  const lowCount = items.filter((i) => i.severity === "LOW").length;

  const rescuedCount = items.filter((i) => i.capabilityStatus === "RESCUED_BY_INDIVIDUAL").length;
  const realCapabilityCount = items.filter((i) => i.capabilityStatus === "REAL_ORGANISATIONAL_CAPABILITY").length;
  const totalRescueCost = items.reduce((acc, curr) => acc + curr.costOfRescueAnnually, 0);

  const unassignedBackupCount = items.filter((i) => !i.backupOwnershipAssigned).length;
  const undocumentedSopCount = items.filter((i) => !i.sopDocumented).length;

  // Resilience Health Score (0-100): High rescued ratio or critical gaps penalize score
  const resilienceScore = Math.max(
    15,
    Math.round(100 - (criticalCount * 22) - (highCount * 12) - (unassignedBackupCount * 6))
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
