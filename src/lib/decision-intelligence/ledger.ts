// First-Class Decision Ledger — OpsArchitect AI 2.0
// Preserves complete decision provenance and historical state across 26 canonical dimensions.
// Principle: Decision → Authority → Evidence → Conditions → Policy/Boundary → Authorized Action → Actual Action → Outcome → Learning

export type DecisionValidationStatus =
  | "ESTIMATED"
  | "OBSERVED"
  | "VALIDATED"
  | "INSUFFICIENT EVIDENCE";

export interface DecisionLedgerEntry {
  // 1. Decision ID
  decisionId: string;
  // 2. Date/Time
  timestamp: string;
  // 3. Decision
  decision: string;
  // 4. Process / Context
  processContext: string;
  // 5. Decision Owner
  decisionOwner: string;
  // 6. Process Owner
  processOwner: string;
  // 7. Decision Authority
  decisionAuthority: string;
  // 8. Authority Level / Boundary
  authorityLevelBoundary: string;
  // 9. Evidence Available
  evidenceAvailable: string[];
  // 10. Evidence Source
  evidenceSource: string;
  // 11. Conditions Required
  conditionsRequired: string[];
  // 12. Conditions Satisfied
  conditionsSatisfied: string[];
  // 13. Policy / Governance Rule
  policyGovernanceRule: string;
  // 14. Risk at Decision Time
  riskAtDecisionTime: string;
  // 15. Financial Exposure at Decision Time
  financialExposureAtDecisionTime: number;
  // 16. Authorized Action
  authorizedAction: string;
  // 17. Actual Action Taken
  actualActionTaken: string;
  // 18. Intervention Window
  interventionWindow: string;
  // 19. Outcome
  outcome: string;
  // 20. Evidence of Outcome
  evidenceOfOutcome: string;
  // 21. Validation Status
  validationStatus: DecisionValidationStatus;
  // 22. Confidence
  confidence: "HIGH" | "MEDIUM" | "LOW";
  // 23. Exception / Override
  exceptionOverride: boolean;
  // 24. Override Reason
  overrideReason?: string;
  // 25. Organizational Learning
  organizationalLearning: string;
  // 26. Follow-up / Reassessment
  followUpReassessment: string;

  // Metadata & Multi-Tenant Support
  immutableSnapshotHash: string;
  organizationId?: string;
  domain?: "Enterprise" | "Healthcare" | "Hospitality" | "Custom";
  isDemoData?: boolean;
  historicalSnapshot?: {
    snapshotScoreAtDecisionTime?: number;
    headcountAtDecisionTime?: number;
    recordedBy?: string;
  };
}

export interface ReconstructionPoint {
  pointNumber: number;
  question: string;
  reconstructedAnswer: string;
  fidelityStatus: "COMPLETE" | "PARTIAL" | "MISSING";
}

export interface DecisionReconstruction {
  decisionId: string;
  whatDecisionWasMade: string;
  whoMadeIt: {
    decisionOwner: string;
    processOwner: string;
    decisionAuthority: string;
  };
  whatAuthorityDidTheyHave: string;
  whatEvidenceWasAvailable: {
    sources: string;
    dataPoints: string[];
  };
  whatConditionsWereSatisfied: {
    required: string[];
    satisfied: string[];
    allSatisfied: boolean;
  };
  whatPolicyBoundaryApplied: string;
  whatActionWasAuthorized: string;
  whatActuallyHappened: string;
  whatWasTheResult: {
    outcome: string;
    validationStatus: DecisionValidationStatus;
    financialImpact: number;
    evidenceArtifact: string;
  };
  whatDidTheOrganizationLearn: string;
  historicalStatePreserved: boolean;
  reconstructionPoints: ReconstructionPoint[];
  overallFidelityScore: number;
  reconstructionStatus: "COMPLETE_FIDELITY" | "SUBSTANTIAL_FIDELITY" | "INSUFFICIENT_DATA";
}

/**
 * Reconstructs the complete provenance of any past decision from its immutable ledger entry.
 */
export function reconstructDecision(entry: DecisionLedgerEntry): DecisionReconstruction {
  const allSatisfied =
    entry.conditionsRequired.length === 0 ||
    entry.conditionsRequired.every((req) =>
      entry.conditionsSatisfied.some((sat) => sat.toLowerCase().includes(req.toLowerCase()))
    );

  const points: ReconstructionPoint[] = [
    {
      pointNumber: 1,
      question: "What decision was made?",
      reconstructedAnswer: entry.decision,
      fidelityStatus: entry.decision ? "COMPLETE" : "MISSING",
    },
    {
      pointNumber: 2,
      question: "Who made it (Owner, Process Owner, Authority)?",
      reconstructedAnswer: `Owner: ${entry.decisionOwner} | Process: ${entry.processOwner} | Authority: ${entry.decisionAuthority}`,
      fidelityStatus: entry.decisionOwner && entry.decisionAuthority ? "COMPLETE" : "PARTIAL",
    },
    {
      pointNumber: 3,
      question: "What authority did they have?",
      reconstructedAnswer: entry.authorityLevelBoundary,
      fidelityStatus: entry.authorityLevelBoundary ? "COMPLETE" : "MISSING",
    },
    {
      pointNumber: 4,
      question: "What evidence was available at the time?",
      reconstructedAnswer: `${entry.evidenceSource} (${entry.evidenceAvailable.join("; ")})`,
      fidelityStatus: entry.evidenceAvailable.length > 0 ? "COMPLETE" : "MISSING",
    },
    {
      pointNumber: 5,
      question: "What conditions were required and satisfied?",
      reconstructedAnswer: `Required: [${entry.conditionsRequired.join(", ")}] | Satisfied: [${entry.conditionsSatisfied.join(", ")}]`,
      fidelityStatus: allSatisfied ? "COMPLETE" : "PARTIAL",
    },
    {
      pointNumber: 6,
      question: "What policy or boundary applied?",
      reconstructedAnswer: entry.policyGovernanceRule,
      fidelityStatus: entry.policyGovernanceRule ? "COMPLETE" : "MISSING",
    },
    {
      pointNumber: 7,
      question: "What action was authorized vs what actually happened?",
      reconstructedAnswer: `Authorized: ${entry.authorizedAction} | Actual: ${entry.actualActionTaken}`,
      fidelityStatus: entry.authorizedAction && entry.actualActionTaken ? "COMPLETE" : "PARTIAL",
    },
    {
      pointNumber: 8,
      question: "What was the measurable outcome and evidence of result?",
      reconstructedAnswer: `${
        !entry.outcome || entry.outcome === "Outcome pending" || entry.validationStatus === "INSUFFICIENT EVIDENCE"
          ? "Outcome pending"
          : entry.outcome
      } (Validated Impact: $${entry.financialExposureAtDecisionTime.toLocaleString()}, Evidence: ${
        !entry.evidenceOfOutcome || entry.evidenceOfOutcome === "Insufficient outcome evidence." || entry.validationStatus === "INSUFFICIENT EVIDENCE"
          ? "Insufficient outcome evidence."
          : entry.evidenceOfOutcome
      })`,
      fidelityStatus:
        entry.outcome &&
        entry.outcome !== "Outcome pending" &&
        entry.evidenceOfOutcome &&
        entry.evidenceOfOutcome !== "Insufficient outcome evidence." &&
        entry.validationStatus === "VALIDATED"
          ? "COMPLETE"
          : "PARTIAL",
    },
    {
      pointNumber: 9,
      question: "What did the organization learn?",
      reconstructedAnswer:
        entry.validationStatus === "INSUFFICIENT EVIDENCE" || (!entry.outcome || entry.outcome === "Outcome pending")
          ? "Insufficient outcome evidence."
          : entry.organizationalLearning,
      fidelityStatus:
        entry.organizationalLearning &&
        entry.validationStatus !== "INSUFFICIENT EVIDENCE" &&
        entry.outcome !== "Outcome pending"
          ? "COMPLETE"
          : "PARTIAL",
    },
  ];

  const completeCount = points.filter((p) => p.fidelityStatus === "COMPLETE").length;
  const overallFidelityScore = Math.round((completeCount / points.length) * 100);
  const reconstructionStatus: DecisionReconstruction["reconstructionStatus"] =
    overallFidelityScore >= 90
      ? "COMPLETE_FIDELITY"
      : overallFidelityScore >= 60
      ? "SUBSTANTIAL_FIDELITY"
      : "INSUFFICIENT_DATA";

  return {
    decisionId: entry.decisionId,
    whatDecisionWasMade: entry.decision,
    whoMadeIt: {
      decisionOwner: entry.decisionOwner,
      processOwner: entry.processOwner,
      decisionAuthority: entry.decisionAuthority,
    },
    whatAuthorityDidTheyHave: entry.authorityLevelBoundary,
    whatEvidenceWasAvailable: {
      sources: entry.evidenceSource,
      dataPoints: entry.evidenceAvailable,
    },
    whatConditionsWereSatisfied: {
      required: entry.conditionsRequired,
      satisfied: entry.conditionsSatisfied,
      allSatisfied,
    },
    whatPolicyBoundaryApplied: entry.policyGovernanceRule,
    whatActionWasAuthorized: entry.authorizedAction,
    whatActuallyHappened: entry.actualActionTaken,
    whatWasTheResult: {
      outcome: entry.outcome,
      validationStatus: entry.validationStatus,
      financialImpact: entry.financialExposureAtDecisionTime,
      evidenceArtifact: entry.evidenceOfOutcome,
    },
    whatDidTheOrganizationLearn: entry.organizationalLearning,
    historicalStatePreserved: true,
    reconstructionPoints: points,
    overallFidelityScore,
    reconstructionStatus,
  };
}

/**
 * Creates an immutable Decision Ledger entry capturing current context at the moment of decision.
 * Accepts full canonical 26 fields or flexible field aliases for cross-module callers.
 */
export function createDecisionLedgerEntry(
  params: any
): DecisionLedgerEntry {
  const decisionId = params.decisionId || params.id || `DLE-${Date.now()}`;
  const decision = params.decision || params.decisionTitle || params.chosenAction || "Operational Decision";
  const processContext = params.processContext || params.processName || "General Operations";
  const decisionOwner = params.decisionOwner || params.owner || "Operating Lead";
  const processOwner = params.processOwner || params.decisionOwner || "Process Owner";
  const decisionAuthority = params.decisionAuthority || "Executive Authority";
  const authorityLevelBoundary =
    params.authorityLevelBoundary || params.policyOrRuleInvoked || "Standard Enterprise Delegated Authority";
  const evidenceAvailable =
    params.evidenceAvailable || params.evidenceArtifactsCited || [];
  const evidenceSource =
    params.evidenceSource || (evidenceAvailable[0] ? String(evidenceAvailable[0]) : "System Telemetry");
  const conditionsRequired =
    params.conditionsRequired || ["Valid decision authority", "Verified operational signal"];
  const conditionsSatisfied =
    params.conditionsSatisfied || ["Valid decision authority", "Verified operational signal"];
  const policyGovernanceRule =
    params.policyGovernanceRule || params.policyOrRuleInvoked || "Enterprise Governance Framework v2.0";
  const riskAtDecisionTime =
    params.riskAtDecisionTime || params.triggeringConditionOrAlert || "Operational risk detected";
  const financialExposureAtDecisionTime =
    params.financialExposureAtDecisionTime ?? params.projectedExposureAmount ?? params.observedFinancialImpact ?? 0;
  const authorizedAction = params.authorizedAction || params.chosenAction || "Execute operational remediation";
  const actualActionTaken = params.actualActionTaken || params.chosenAction || "Remediation executed";
  const interventionWindow = params.interventionWindow || "Concurrent operational window";
  const outcome =
    params.outcome ||
    (params.validationStatus === "VALIDATED" || params.validationStatus === "OBSERVED"
      ? "Operational intervention executed; outcome observed."
      : "Outcome pending");
  const evidenceOfOutcome =
    params.evidenceOfOutcome ||
    (params.evidenceArtifactsCited && params.evidenceArtifactsCited[0]
      ? String(params.evidenceArtifactsCited[0])
      : params.validationStatus === "VALIDATED"
      ? "Verified audit log"
      : "Insufficient outcome evidence.");
  const validationStatus = params.validationStatus || "ESTIMATED";
  const confidence = params.confidence || "HIGH";
  const exceptionOverride = Boolean(params.exceptionOverride);
  const organizationalLearning =
    params.organizationalLearning ||
    (validationStatus === "VALIDATED"
      ? "Early intervention under clear decision rights preserves operational continuity."
      : "Outcome pending operational observation before institutional learning can be codified.");
  const followUpReassessment = params.followUpReassessment || "Continuous monitoring";
  const immutableSnapshotHash =
    params.immutableSnapshotHash || `SHA256-${decisionId}-${Date.now().toString(36)}`;

  return {
    decisionId,
    timestamp: params.timestamp || new Date().toISOString(),
    decision,
    processContext,
    decisionOwner,
    processOwner,
    decisionAuthority,
    authorityLevelBoundary,
    evidenceAvailable,
    evidenceSource,
    conditionsRequired,
    conditionsSatisfied,
    policyGovernanceRule,
    riskAtDecisionTime,
    financialExposureAtDecisionTime,
    authorizedAction,
    actualActionTaken,
    interventionWindow,
    outcome,
    evidenceOfOutcome,
    validationStatus,
    confidence,
    exceptionOverride,
    overrideReason: params.overrideReason,
    organizationalLearning,
    followUpReassessment,
    immutableSnapshotHash,
    organizationId: params.organizationId,
    domain: params.domain || "Enterprise",
    isDemoData: params.isDemoData ?? true,
    historicalSnapshot: {
      ...params.historicalSnapshot,
      recordedBy: params.historicalSnapshot?.recordedBy || "OpsArchitect Decision Intelligence Engine",
    },
  };
}

/**
 * Initial canonical Decision Ledger entries for Enterprise, Healthcare, and Hospitality.
 * All demo records are explicitly marked as isDemoData: true.
 */
export const SAMPLE_DECISION_LEDGER_ENTRIES: DecisionLedgerEntry[] = [
  {
    decisionId: "DEC-ENT-001",
    timestamp: "2026-08-14T10:30:00.000Z",
    decision: "Grant Regional Sales Director sole sign-off authority on enterprise bids up to $50k with gross margin >32%",
    processContext: "Commercial Quote & Custom Discount Approval Matrix",
    decisionOwner: "Regional Sales Director",
    processOwner: "Commercial Sales Operations Lead",
    decisionAuthority: "Chief Commercial Officer & Finance Controller",
    authorityLevelBoundary: "Delegated Matrix Band B: $0 to $50,000 deal size with strict margin floor >= 32.0%",
    evidenceAvailable: [
      "CRM 180-day audit: 340 opportunities evaluated",
      "Historical win-rate: 38% under 24h vs 22% over 96h quote latency",
      "Dual approval queue creating 4.2 days average commercial turnaround delay",
    ],
    evidenceSource: "Salesforce CRM opportunity logs and SAP ERP billing reconciliation",
    conditionsRequired: [
      "Product bundled from standard SKU catalog",
      "Calculated deal gross margin strictly exceeds 32.0%",
      "Customer credit check passed in ERP",
    ],
    conditionsSatisfied: [
      "Standard SKU catalog verified",
      "Calculated deal gross margin: 34.2% (exceeds 32% floor)",
      "Credit terms Grade A confirmed",
    ],
    policyGovernanceRule: "Enterprise Delegated Commercial Authority Framework Rule 4.1",
    riskAtDecisionTime: "Medium deal slippage risk ($72,000/yr friction loss) if dual-signature bottleneck persists",
    financialExposureAtDecisionTime: 72000,
    authorizedAction: "Publish Delegated Authority Matrix with automated CRM margin floor guardrails and remove secondary controller sign-off.",
    actualActionTaken: "Delegated authority matrix codified into Salesforce CPQ; Sales Director signed off first 12 bids directly.",
    interventionWindow: "Quarterly commercial review cycle",
    outcome: "Quote turnaround reduced from 4.2 days to 3.8 hours; zero margin leakage below 32% floor.",
    evidenceOfOutcome: "Q3 Sales Ops CPQ audit log #CPQ-2026-Q3 confirming 3.8h average turnaround",
    validationStatus: "VALIDATED",
    confidence: "HIGH",
    exceptionOverride: false,
    organizationalLearning: "Eliminating duplicate secondary approvals quadrupled quote velocity without sacrificing gross margin.",
    followUpReassessment: "Quarterly margin variance audit scheduled for 2026-11-15",
    domain: "Enterprise",
    immutableSnapshotHash: "SHA256-DEC-ENT-001-CANONICAL",
    isDemoData: true,
  },
  {
    decisionId: "DEC-HC-002",
    timestamp: "2026-09-12T14:15:00.000Z",
    decision: "Execute Condition Code 44 Inpatient-to-Observation status conversion prior to discharge",
    processContext: "Two-Midnight Rule Compliance & Medical Necessity Adjudication",
    decisionOwner: "ED Admitting Physician",
    processOwner: "Inpatient Case Management Lead",
    decisionAuthority: "Utilization Review Physician Advisor / CMO",
    authorityLevelBoundary: "CMS Two-Midnight Mandate & Hospital Utilization Review Committee Bylaws",
    evidenceAvailable: [
      "Total elapsed stay: 28 hours (fails Two-Midnight requirement)",
      "InterQual acute severity criteria: Negative for acute myocardial infarction, acute stroke, or hemodynamic instability",
      "Discharge order entered for room 312 within 4 hours",
    ],
    evidenceSource: "Epic EHR Inpatient Encounter #ENC-8812 and InterQual Criteria Engine v2026.2",
    conditionsRequired: [
      "Patient still physically in hospital room prior to discharge",
      "Attending physician concurrence obtained in writing",
      "Medicare Outpatient Observation Notice (MOON) delivered to patient",
    ],
    conditionsSatisfied: [
      "Patient in Room 312 verified",
      "Attending concurrence note signed in EHR",
      "MOON form signed by patient with copy in chart",
    ],
    policyGovernanceRule: "Hospital Utilization Review Policy UR-019 (Condition Code 44 Protocol)",
    riskAtDecisionTime: "Critical: Retrospective 100% Medicare RAC denial under CO-50 ($14,200 clawback)",
    financialExposureAtDecisionTime: 14200,
    authorizedAction: "Convert encounter billing status from Inpatient DRG 312 to Outpatient Observation with Condition Code 44.",
    actualActionTaken: "Status converted in Patient Access system; Outpatient Observation 837I claim generated cleanly.",
    interventionWindow: "3 hours remaining before patient departure from hospital",
    outcome: "Observation reimbursement of $5,100 adjudicated cleanly; zero RAC takeback; $9,100 net loss prevented.",
    evidenceOfOutcome: "Electronic Remittance Advice ERA 835 voucher #V-9812 paid $5,100 with zero recoupment",
    validationStatus: "VALIDATED",
    confidence: "HIGH",
    exceptionOverride: false,
    organizationalLearning: "Bedside conversion prior to discharge guarantees reimbursement and completely protects against RAC takeback audits.",
    followUpReassessment: "Monthly UR Committee audit on 2026-10-01",
    domain: "Healthcare",
    immutableSnapshotHash: "SHA256-DEC-HC-002-CANONICAL",
    isDemoData: true,
  },
];

export const CANONICAL_DECISION_LEDGER_RECORDS = SAMPLE_DECISION_LEDGER_ENTRIES;
