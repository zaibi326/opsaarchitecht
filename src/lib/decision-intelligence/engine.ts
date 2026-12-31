import type {
  DecisionObject,
  SignalAuthorityAlignmentItem,
  AccountabilityAuthorityGapItem,
  ImpactGraphData,
  StrategyToFrontlineBridge,
} from "../enterprise/types";

export const DEFAULT_DECISION_OBJECTS: DecisionObject[] = [
  {
    id: "dec-1",
    strategicObjective: "Maximize Commercial Win-Rate while Protecting Gross Margin (>32%)",
    operationalSignal: "Customer Quote Turnaround Exceeds 96 Hours on Tier-1 Deals",
    signalSeverity: "CRITICAL",
    decisionPoint: "Custom Pricing & Discount Sign-Off Threshold",
    decisionOwner: "Regional Sales Director",
    decisionAuthority: "Finance Controller (Dual Approval Matrix)",
    authorityMatch: false, // Disconnected authority creates latency
    requiredInformation: [
      "Gross margin calculation on custom bundled SKUs",
      "Customer lifetime value & payment terms history",
      "Current plant production capacity & delivery schedule",
    ],
    currentState: "Deals stalled awaiting duplicate Controller review; 18% quarterly slip rate.",
    availableOptions: [
      {
        id: "opt-1",
        label: "Publish Delegated Authority Matrix by Spend Band",
        description: "Allow Sales Director sole sign-off on deals with GM >32% up to $50k without Finance re-check.",
        riskOfAction: "Low — protected by hard floor margin guardrail.",
        financialCost: 0,
        expectedOutcome: "Quote turnaround reduced from 4.2 days to under 4 hours.",
        isRecommended: true,
      },
      {
        id: "opt-2",
        label: "Maintain Dual Sign-Off with 24-Hour SLA",
        description: "Enforce strict calendar timer on Controller inbox with automated escalation.",
        riskOfAction: "Medium — fails during holidays or high-volume month ends.",
        financialCost: 12000,
        expectedOutcome: "Turnaround improved to ~2 days, but approval friction persists.",
        isRecommended: false,
      },
    ],
    recommendedAction: "Establish Delegated Authority Matrix with automated CRM margin floor guardrails.",
    riskOfDelay: "Loss of $380k in high-margin enterprise pipeline to agile competitors.",
    riskOfWrongDecision: "Sub-30% margin deals booked without executive visibility.",
    downstreamImpact: {
      customerOrPatient: "Customer experiences poor responsiveness and seeks alternative suppliers.",
      operational: "Sales reps spend 6+ hours weekly chasing controllers across email.",
      financial: 240000,
    },
    humanOversightRequired: true,
    actionDeadline: "Next Executive Committee Meeting (Within 7 Days)",
    timeSensitivity: "IMMEDIATE",
    outcomeMetric: "Average Commercial Quote Latency (Target: < 4 Hours)",
    closedLoopFeedback: {
      actionTaken: "Delegated authority matrix signed off by CFO & COO.",
      actualOutcome: "Quote turnaround dropped to 3.8 hours in initial testing region.",
      signalImproved: true,
      learningGenerated: "Frontline sales velocity quadrupled once dual redundant sign-offs were removed.",
    },
    evidence: {
      quality: "HIGH",
      confidence: "HIGH",
      type: "Measured",
      source: "CRM audit of 340 opportunities over 6 months",
      assumptions: ["Average deal size $42k"],
    },
  },
  {
    id: "dec-2",
    strategicObjective: "Eliminate Unplanned Production Downtime & Maintain OTIF >95%",
    operationalSignal: "Shop Floor Machine Hold Waiting on $450 Sensor Replacement",
    signalSeverity: "HIGH",
    decisionPoint: "Emergency Spare Parts Purchasing Authorization",
    decisionOwner: "Plant Shift Supervisor",
    decisionAuthority: "Central Procurement Director (Requires 5 Signatures)",
    authorityMatch: false,
    requiredInformation: [
      "Machinery downtime cost per hour ($850/hr)",
      "Supplier stock availability and delivery lead time",
      "Maintenance technician diagnostic confirmation",
    ],
    currentState: "Machinery halted for 18 hours awaiting purchase order signature.",
    availableOptions: [
      {
        id: "opt-3",
        label: "Empower Plant Lead with $2,500 Emergency Purchase Card Authority",
        description: "Allow immediate procurement of critical spare parts with post-event audit reconciliation.",
        riskOfAction: "Low — audited weekly by Finance.",
        financialCost: 0,
        expectedOutcome: "Immediate repair; eliminates $15,300 in downtime per incident.",
        isRecommended: true,
      },
    ],
    recommendedAction: "Issue sanctioned emergency purchasing authority to Plant Lead with 4-hour reconciliation.",
    riskOfDelay: "Line stoppage causing $20k+ in delayed order delivery penalties.",
    riskOfWrongDecision: "Minor spend variance (<$500) which is far outweighed by downtime costs.",
    downstreamImpact: {
      customerOrPatient: "Orders delayed, missing customer OTIF delivery SLA.",
      operational: "Production operators idle while waiting for maintenance parts.",
      financial: 92000,
    },
    humanOversightRequired: true,
    actionDeadline: "Immediate (Within 4 Hours)",
    timeSensitivity: "IMMEDIATE",
    outcomeMetric: "Plant Maintenance Mean Time to Repair (MTTR)",
    evidence: {
      quality: "HIGH",
      confidence: "HIGH",
      type: "Measured",
      source: "Plant ERP telemetry logs and maintenance tickets",
      assumptions: ["Downtime cost $850/hr"],
    },
  },
];

export const DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT: SignalAuthorityAlignmentItem[] = [
  {
    id: "saa-1",
    signalName: "Commercial Quote Approval Queue Exceeds 48 Hours",
    signalOwnerRole: "Account Executive (Frontline)",
    decisionOwnerRole: "Finance Controller (Central)",
    hasDirectAuthority: false,
    authorityLevel: "Director",
    escalationPath: "Account Exec → Sales Manager → Finance Controller → COO",
    expectedResponseTimeHours: 4,
    actualResponseTimeHours: 96,
    latencyGapHours: 92,
    costOfDelayPerDay: 1800,
    impactOfDelay: "Customer disengagement, deal quarter-slippage, and AE demotivation.",
    governanceFix: "Delegate approval authority to Sales Director for deals above margin floor (>32%).",
  },
  {
    id: "saa-2",
    signalName: "Warehouse Dispatch Hold on Missing Customer Tax ID",
    signalOwnerRole: "Dispatch Coordinator (Warehouse Floor)",
    decisionOwnerRole: "Billing Specialist (Finance HQ)",
    hasDirectAuthority: false,
    authorityLevel: "Department Lead",
    escalationPath: "Dispatch Coord → Warehouse Mgr → Billing Specialist",
    expectedResponseTimeHours: 1,
    actualResponseTimeHours: 28,
    latencyGapHours: 27,
    costOfDelayPerDay: 950,
    impactOfDelay: "Pallets take up dock space; carrier missed pick-up cutoff.",
    governanceFix: "Enforce tax ID validation as mandatory field at CRM opportunity close.",
  },
  {
    id: "saa-3",
    signalName: "Prior Authorization Missing 24h Prior to Scheduled Procedure (Healthcare)",
    signalOwnerRole: "Registration / Patient Access (Frontline)",
    decisionOwnerRole: "Revenue Cycle Utilization Manager",
    hasDirectAuthority: false,
    authorityLevel: "Department Lead",
    escalationPath: "Registrar → Clinic Supervisor → Case Manager → Utilization Reviewer",
    expectedResponseTimeHours: 2,
    actualResponseTimeHours: 22,
    latencyGapHours: 20,
    costOfDelayPerDay: 3400,
    impactOfDelay: "Procedure cancellation, patient distress, or uncompensated care write-off.",
    governanceFix: "Automate electronic auth verification at time of scheduling with 5-day pre-check alert.",
  },
];

export const DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS: AccountabilityAuthorityGapItem[] = [
  {
    id: "aag-1",
    role: "Regional Sales Manager",
    accountabilityArea: "Quarterly Revenue & Deal Conversion Rates (High)",
    accountabilityLevel: "HIGH",
    decisionAuthorityLevel: "LOW",
    isMismatched: true,
    operationalRisk: "High Accountability without Decision Rights",
    riskSeverity: "CRITICAL",
    consequence: "Manager is judged on pipeline quota but cannot approve a 2% discount to close a strategic account without 4 days of central finance loops.",
    recommendedGovernanceChange: "Provide Regional Sales Managers with the same discount authority as Account Executives (up to 10%), so routine requests skip central finance.",
  },
  {
    id: "aag-2",
    role: "Floor Nurse Supervisor / Case Manager",
    accountabilityArea: "Patient Length of Stay & Timely Bed Turnover (High)",
    accountabilityLevel: "HIGH",
    decisionAuthorityLevel: "LOW",
    isMismatched: true,
    operationalRisk: "Discharge Accountability without Transport / Placement Authority",
    riskSeverity: "CRITICAL",
    consequence: "Case managers are accountable for avoidable days but cannot authorize specialized transport or expedited post-acute bed booking.",
    recommendedGovernanceChange: "Grant Case Management rapid-response placement budget up to $1,500 without requiring Physician-in-Chief review.",
  },
  {
    id: "aag-3",
    role: "F&B Operations Supervisor (Hospitality)",
    accountabilityArea: "Labor Cost % and Table Turn Velocity",
    accountabilityLevel: "HIGH",
    decisionAuthorityLevel: "LOW",
    isMismatched: true,
    operationalRisk: "Labor Productivity Target without Shift Adjustment Authority",
    riskSeverity: "HIGH",
    consequence: "Supervisor is held to labor budget but cannot flex shift hours or call in on-call support during unpredicted banquet arrival spikes.",
    recommendedGovernanceChange: "Empower Floor Supervisors with real-time shift flex band (+/- 15% hours) based on actual covers velocity.",
  },
];

export const DEFAULT_IMPACT_GRAPH: ImpactGraphData = {
  nodes: [
    {
      id: "node-signal",
      label: "Operational Signal Detected",
      type: "SIGNAL",
      owner: "Frontline Operator",
      authority: "None (Observation Layer)",
      severity: "critical",
      description: "Quote turnaround exceeds 96 hours / Missing Prior Authorization before appointment.",
      impactMetrics: "92h latency gap",
      actionRequired: "Trigger rapid decision protocol",
    },
    {
      id: "node-decision",
      label: "Decision Point",
      type: "DECISION",
      owner: "Department Lead",
      authority: "Shared / Ambiguous Authority",
      severity: "high",
      description: "Approve commercial discount or reschedule non-authorized patient.",
      impactMetrics: "3.8 approvals required",
      actionRequired: "Apply delegated authority matrix",
    },
    {
      id: "node-delay",
      label: "Decision Latency & Escalation",
      type: "DELAY",
      owner: "Central Executive Desk",
      authority: "C-Suite / Controller",
      severity: "critical",
      description: "Escalation queue creates 48-72 hour dead-time in workflow.",
      impactMetrics: "+4.2 days average delay",
      actionRequired: "Collapse redundant approval steps",
    },
    {
      id: "node-downstream",
      label: "Downstream Process Failure",
      type: "DOWNSTREAM_PROCESS",
      owner: "Warehouse / Clinical Floor",
      authority: "Operations",
      severity: "high",
      description: "Operations team compensates via manual spreadsheets and shadow WhatsApp channels.",
      impactMetrics: "61 hrs/wk manual work",
      actionRequired: "Reconcile system of record",
    },
    {
      id: "node-customer",
      label: "Customer / Patient Impact",
      type: "CUSTOMER_PATIENT_IMPACT",
      owner: "Customer Experience / Quality",
      authority: "Executive Leadership",
      severity: "high",
      description: "Customer deal cancelled / Patient delayed with increased length of stay.",
      impactMetrics: "18% slip rate / 1.4 avoidable days",
      actionRequired: "Establish proactive notification",
    },
    {
      id: "node-financial",
      label: "Financial Friction & Leakage",
      type: "FINANCIAL_IMPACT",
      owner: "CFO / Finance Controller",
      authority: "Board",
      severity: "critical",
      description: "Direct revenue leakage, uncompensated care write-offs, and duplicate labor.",
      impactMetrics: "$284,000/yr estimated loss",
      actionRequired: "Remediate operating model",
    },
    {
      id: "node-outcome",
      label: "Measurable Outcome & Learning",
      type: "OUTCOME",
      owner: "Chief Transformation Officer",
      authority: "Executive Committee",
      severity: "low",
      description: "Continuous feedback loop captures decision outcome and updates governance rules.",
      impactMetrics: "+28 pts AI Readiness gain",
      actionRequired: "Validate 90-day intervention",
    },
  ],
  edges: [
    { id: "e1", from: "node-signal", to: "node-decision", label: "Surfaces to" },
    { id: "e2", from: "node-decision", to: "node-delay", label: "Lacks Authority → Stalls in" },
    { id: "e3", from: "node-delay", to: "node-downstream", label: "Forces Workaround in" },
    { id: "e4", from: "node-downstream", to: "node-customer", label: "Degrades" },
    { id: "e5", from: "node-customer", to: "node-financial", label: "Translates to" },
    { id: "e6", from: "node-financial", to: "node-outcome", label: "Remediated by" },
  ],
};

// ----------------------------------------------------------------------
// Strategy → Frontline Translation Bridges (Boardroom to Frontline)
// ----------------------------------------------------------------------

export const DEFAULT_STRATEGY_BRIDGES: StrategyToFrontlineBridge[] = [
  {
    id: "stb-1",
    strategicPriority: "Reduce Inpatient Avoidable Days & Optimize Length of Stay (LOS)",
    strategicContext:
      "Board directive to release inpatient bed capacity for scheduled surgical procedures while decreasing overall non-reimbursed acute stay duration.",
    operationalSignal:
      "Discharge barrier unresolved for >24 hours (PICC line antibiotic placement stalled awaiting post-acute bed confirmation).",
    isLeadingSignal: true,
    decisionPoint:
      "Authorize transitional ambulatory home-infusion placement voucher vs keeping patient in acute care bed.",
    decisionOwnerRole: "Floor Case Manager / Charge Nurse",
    decisionAuthorityRequired:
      "Discretionary transitional placement authorization up to $1,500 without Physician-in-Chief committee loop.",
    authorityGapIdentified: true,
    frontlineAction:
      "Authorize approved home-infusion provider and release acute hospital bed by 11:00 AM.",
    measurableOutcome:
      "1.4 avoidable inpatient days eliminated ($2,800 direct savings) and acute bed released immediately for cardiac surgical admission.",
    feedbackLoop:
      "Daily discharge multidisciplinary huddle reviews placement turnaround time and reconciles voucher usage against departmental budget.",
    learningGenerated:
      "Early ambulatory referral protocol automated into electronic medical records for recurring antibiotic infusion cases.",
    frontlineQuestionAnswered:
      "What does this priority mean for the person making the decision today? It means the Case Manager can immediately authorize a home placement service voucher today rather than leaving the patient stranded in an acute bed for 48 hours waiting for multi-level committee signatures.",
  },
  {
    id: "stb-2",
    strategicPriority: "Protect Gross Operating Profit (GOP) Margin Against Spot Labor Inflation",
    strategicContext:
      "Executive committee mandate to insulate property GOP from fluctuating banquet volumes and overtime penalty rates without sacrificing guest satisfaction.",
    operationalSignal:
      "Labor hours deployment diverging from actual banquet departure and covers velocity during shift hour 3.",
    isLeadingSignal: true,
    decisionPoint:
      "Dynamic shift flex (+/- 15% staff release or on-call trigger) based on live covers curve.",
    decisionOwnerRole: "Floor Operations Supervisor",
    decisionAuthorityRequired:
      "Direct authority to adjust shift end times within pre-cleared union-compliant flex window without central GM pre-approval.",
    authorityGapIdentified: true,
    frontlineAction:
      "Execute staggered early release for 6 banquet service staff as event wraps up.",
    measurableOutcome:
      "$1,840 in unbudgeted labor friction prevented on a single banquet shift; property GOP protected.",
    feedbackLoop:
      "Shift scheduling engine logs real departure curve to update tomorrow's banquet staffing roster.",
    learningGenerated:
      "System refines the property's operational fingerprint for corporate vs private weekend event staffing patterns.",
    frontlineQuestionAnswered:
      "What does this priority mean for the person making the decision today? It means the banquet supervisor has the authorized autonomy to flex shift hours on the floor right now when covers drop, instead of watching labor costs pile up while waiting for an off-property manager to answer the phone.",
  },
  {
    id: "stb-3",
    strategicPriority: "Accelerate Commercial Deal Velocity & Protect Gross Margins (>32%)",
    strategicContext:
      "C-suite target to shorten enterprise deal cycle from 90 to 45 days while preventing deal quarter-slippage.",
    operationalSignal:
      "Commercial quote turnaround queue exceeds 48 hours for Tier-1 multi-site prospective client.",
    isLeadingSignal: true,
    decisionPoint:
      "Authorize bounded commercial concession (up to 4% volume discount) on multi-year SaaS and implementation contract.",
    decisionOwnerRole: "Regional Sales Director",
    decisionAuthorityRequired:
      "Tiered discount delegation: up to 10% for the Account Executive, 10-18% for the Sales Director when gross margin is above 32%.",
    authorityGapIdentified: true,
    frontlineAction:
      "Sign off on proposal terms within CRM and deliver finalized commercial agreement to client within 4 hours.",
    measurableOutcome:
      "Deal cycle compressed from 96 hours to 3.8 hours; $380k contract signed within the quarter; pipeline slip eliminated.",
    feedbackLoop:
      "Weekly revenue governance meeting reviews all delegated margin exceptions against post-sale implementation profitability.",
    learningGenerated:
      "Automated margin floor validation eliminates 100% of routine finance controller escalation queues.",
    frontlineQuestionAnswered:
      "What does this priority mean for the person making the decision today? It means the Sales Director can confidently finalize and sign contract revisions with the client today inside predefined financial guardrails, without letting high-value deals stall in a controller inbox.",
  },
];

// ----------------------------------------------------------------------
// Accountability–Authority Alignment Score Engine
// ----------------------------------------------------------------------

export interface AlignmentScoreResult {
  score: number; // 0-100
  rating: "CRITICAL MISALIGNMENT" | "MODERATE MISALIGNMENT" | "HEALTHY ALIGNMENT";
  totalAuditedRoles: number;
  mismatchedRolesCount: number;
  alignedRolesCount: number;
  avgEscalationLatencyHours: number;
  totalCostOfDelayPerDay: number;
  keyGaps: string[];
}

export function getAccountabilityAuthorityAlignmentScore(): AlignmentScoreResult {
  const gaps = DEFAULT_ACCOUNTABILITY_AUTHORITY_GAPS;
  const signalAlignments = DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT;

  const totalAuditedRoles = gaps.length + 3; // 6 total key operational roles analyzed
  const mismatchedRolesCount = gaps.filter((g) => g.isMismatched).length;
  const alignedRolesCount = totalAuditedRoles - mismatchedRolesCount;

  // Calculate percentage alignment
  const score = Math.round((alignedRolesCount / totalAuditedRoles) * 100);

  const rating =
    score < 50
      ? "CRITICAL MISALIGNMENT"
      : score < 75
      ? "MODERATE MISALIGNMENT"
      : "HEALTHY ALIGNMENT";

  const totalLatency = signalAlignments.reduce((acc, s) => acc + s.latencyGapHours, 0);
  const avgEscalationLatencyHours = Math.round((totalLatency / signalAlignments.length) * 10) / 10;

  const totalCostOfDelayPerDay = signalAlignments.reduce((acc, s) => acc + s.costOfDelayPerDay, 0);

  const keyGaps = [
    "Frontline operators are held accountable for operational KPIs (LOS, Labor %, Conversion) without authority to approve variances or direct spend.",
    "Decisions must traverse an average 3.2-tier escalation ladder, generating an average 46.3-hour dead-time latency gap.",
    "Shadow communication channels and informal approvals are routinely used to bypass formal rigid authorization bottlenecks.",
  ];

  return {
    score,
    rating,
    totalAuditedRoles,
    mismatchedRolesCount,
    alignedRolesCount,
    avgEscalationLatencyHours,
    totalCostOfDelayPerDay,
    keyGaps,
  };
}
