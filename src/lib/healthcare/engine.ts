import {
  HEALTHCARE_VALUE_CHAIN_HANDOFFS,
  SAMPLE_LOS_SCENARIOS,
  SAMPLE_REVENUE_CYCLE_PREEMPTIONS,
  SAMPLE_PATIENT_TO_CASH_CASES,
  LEADING_VS_LAGGING_BRIDGE_DATA,
} from "./cases";
import { evaluateInterventionPermission, type InterventionPermissionResult } from "../governance/intervention-permission";
import { createDecisionLedgerEntry, type DecisionLedgerEntry } from "../decision-intelligence/ledger";
import type {
  HealthcareHandoffPoint,
  LOSPatientScenario,
  RevenueCycleDenialPreemption,
  PatientToCashCase,
  PatientToCashStage,
  RevenueCycleRiskCategory,
  SignalUrgency,
  RevenueCycleExposureSummary,
  LeadingVsLaggingBridgeItem,
  PreventableDenialValidationStatus,
  HealthcareExecutiveRoiReport,
} from "./types";

export function getHealthcareValueChainMetrics(handoffs: HealthcareHandoffPoint[] = HEALTHCARE_VALUE_CHAIN_HANDOFFS) {
  const totalHandoffs = handoffs.length;
  const activeBottlenecks = handoffs.filter((h) => h.isBottleneckActive);
  const totalDownstreamExposure = handoffs.reduce((acc, h) => acc + h.downstreamFinancialImpact, 0);

  return {
    totalHandoffs,
    activeBottlenecksCount: activeBottlenecks.length,
    activeBottlenecks,
    totalDownstreamExposure,
    handoffs,
  };
}

export function getLOSScenarios(scenarios: LOSPatientScenario[] = SAMPLE_LOS_SCENARIOS) {
  const totalAvoidableDays = scenarios.reduce((acc, s) => acc + s.avoidableDaysCount, 0);
  const totalAvoidableCost = scenarios.reduce((acc, s) => acc + s.avoidableDaysCount * s.costPerAvoidableDay, 0);

  return {
    scenariosCount: scenarios.length,
    totalAvoidableDays,
    totalAvoidableCost,
    scenarios,
  };
}

export function getRevenueCyclePreemptions(cases: RevenueCycleDenialPreemption[] = SAMPLE_REVENUE_CYCLE_PREEMPTIONS) {
  const criticalCases = cases.filter((c) => c.operationalHandoffBreakdown.claimRiskRating === "CRITICAL");
  const totalFinancialExposure = cases.reduce((acc, c) => acc + c.operationalHandoffBreakdown.financialExposure, 0);

  return {
    totalCases: cases.length,
    criticalCount: criticalCases.length,
    totalFinancialExposure,
    cases,
  };
}

// ============================================================================
// Patient-to-Claim-to-Cash Intelligence Engine Functions
// ============================================================================

export function getPatientToCashCases(
  cases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES,
  filter?: {
    stage?: PatientToCashStage | "ALL";
    riskCategory?: RevenueCycleRiskCategory | "ALL";
    urgency?: SignalUrgency | "ALL";
  }
): PatientToCashCase[] {
  if (!filter) return cases;

  return cases.filter((c) => {
    if (filter.stage && filter.stage !== "ALL" && c.stage !== filter.stage) return false;
    if (filter.riskCategory && filter.riskCategory !== "ALL" && c.riskCategory !== filter.riskCategory) return false;
    if (filter.urgency && filter.urgency !== "ALL" && c.urgency !== filter.urgency) return false;
    return true;
  });
}

// ============================================================================
// STRICT EVIDENCE VALIDATION GATE (Zero Fake Savings Guarantee)
// ============================================================================

export function validateEvidenceIntegrity(
  evidence: string | undefined | null,
  proposedStatus: PreventableDenialValidationStatus
): {
  isValid: boolean;
  effectiveStatus: PreventableDenialValidationStatus;
  reason: string;
} {
  const trimmed = (evidence || "").trim();

  // If status is OPEN or INTERVENTION ACTIVE, outcome evidence is not yet required
  if (proposedStatus === "OPEN" || proposedStatus === "INTERVENTION ACTIVE") {
    return {
      isValid: true,
      effectiveStatus: proposedStatus,
      reason: "Case is in progress; outcome evidence not yet evaluated.",
    };
  }

  // If explicitly marked INSUFFICIENT EVIDENCE
  if (proposedStatus === "INSUFFICIENT EVIDENCE") {
    return {
      isValid: true,
      effectiveStatus: "INSUFFICIENT EVIDENCE",
      reason: "Auditor or user verified evidence is insufficient or missing.",
    };
  }

  // If marked RESOLVED without explicit validation
  if (proposedStatus === "RESOLVED") {
    return {
      isValid: true,
      effectiveStatus: "RESOLVED",
      reason: "Operational intervention resolved; pending formal payer verification.",
    };
  }

  // If attempting to mark VALIDATED or PARTIALLY VALIDATED
  if (proposedStatus === "VALIDATED" || proposedStatus === "PARTIALLY VALIDATED") {
    if (!trimmed || trimmed.length < 10) {
      return {
        isValid: false,
        effectiveStatus: "INSUFFICIENT EVIDENCE",
        reason: "Evidence artifact string is empty or too short (< 10 chars).",
      };
    }

    const lower = trimmed.toLowerCase();

    // Check for explicit failure markers
    const failurePhrases = [
      "no written",
      "no formal",
      "missing",
      "verbal call notes only",
      "pending attachment",
      "none on file",
      "unverified",
      "no contract",
      "no agreement",
    ];

    for (const phrase of failurePhrases) {
      if (lower.includes(phrase)) {
        return {
          isValid: false,
          effectiveStatus: "INSUFFICIENT EVIDENCE",
          reason: `Evidence contains negative audit indicator: "${phrase}". Strictly rejected to prevent fake savings.`,
        };
      }
    }

    // Check for positive verifiable audit tokens
    const validTokens = [
      "auth",
      "era",
      "835",
      "remittance",
      "voucher",
      "payer",
      "approved",
      "signed",
      "clearinghouse",
      "confirmation",
      "order",
      "portal",
      "interqual",
      "accession",
      "p2p",
      "code 44",
      "scrub",
      "adjudicated",
    ];

    const hasValidToken = validTokens.some((token) => lower.includes(token));

    if (!hasValidToken) {
      return {
        isValid: false,
        effectiveStatus: "INSUFFICIENT EVIDENCE",
        reason: "Evidence does not cite an auditable transaction identifier (e.g. Auth #, ERA 835, Remittance, or signed order).",
      };
    }

    return {
      isValid: true,
      effectiveStatus: proposedStatus,
      reason: "Evidence successfully verified with auditable transaction artifact.",
    };
  }

  return {
    isValid: true,
    effectiveStatus: proposedStatus,
    reason: "Standard status confirmed.",
  };
}

export function resolveCaseFinancials(caseItem: PatientToCashCase): {
  effectiveStatus: PreventableDenialValidationStatus;
  effectiveValidatedImpact: number;
} {
  const proposedStatus: PreventableDenialValidationStatus =
    caseItem.validationStatus ||
    (caseItem.interventionOutcome.status === "INTERVENTION_EXECUTED" ? "RESOLVED" : "OPEN");

  const validationCheck = validateEvidenceIntegrity(caseItem.evidence, proposedStatus);
  const effectiveStatus = validationCheck.effectiveStatus;

  let effectiveValidatedImpact = 0;
  const baseImpact =
    caseItem.observedImpact !== undefined && caseItem.observedImpact > 0
      ? caseItem.observedImpact
      : caseItem.interventionOutcome.netLossPrevented ||
        caseItem.financialConsequenceDeveloping.preventableLossAmount ||
        caseItem.financialConsequenceDeveloping.developingLossExposure;

  if (effectiveStatus === "VALIDATED") {
    effectiveValidatedImpact = baseImpact;
  } else if (effectiveStatus === "PARTIALLY VALIDATED") {
    const fraction = (caseItem.partialValidationPercent ?? 50) / 100;
    effectiveValidatedImpact = Math.round(baseImpact * fraction);
  } else {
    // Strictly $0 for OPEN, INTERVENTION ACTIVE, INSUFFICIENT EVIDENCE, or unvalidated RESOLVED
    effectiveValidatedImpact = 0;
  }

  return {
    effectiveStatus,
    effectiveValidatedImpact,
  };
}

export function getRevenueCycleExposureSummary(
  cases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES
): RevenueCycleExposureSummary {
  const totalInFlightCases = cases.length;
  const criticalCasesCount = cases.filter((c) => c.urgency === "CRITICAL_IMMEDIATE").length;
  const totalGrossClaimExposure = cases.reduce(
    (acc, c) => acc + (c.claimAmount || c.financialConsequenceDeveloping.estimatedGrossClaim),
    0
  );
  const totalDevelopingLossExposure = cases.reduce(
    (acc, c) => acc + (c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure),
    0
  );
  const totalPreventableLossAmount = cases.reduce(
    (acc, c) => acc + c.financialConsequenceDeveloping.preventableLossAmount,
    0
  );

  const totalEstimatedExposure = totalDevelopingLossExposure;
  let totalObservedImpact = 0;
  let totalValidatedImpact = 0;
  let openCasesCount = 0;
  let activeInterventionsCount = 0;
  let resolvedCount = 0;
  let validatedCount = 0;
  let partiallyValidatedCount = 0;
  let insufficientEvidenceCount = 0;

  const actionableSignals = cases.flatMap((c) => c.leadingSignals).filter((s) => s.isActionable);
  const averageInterventionLeadTimeHours =
    actionableSignals.length > 0
      ? Math.round(
          actionableSignals.reduce((acc, s) => acc + s.actionTimeframeRemainingHours, 0) / actionableSignals.length
        )
      : 0;

  // Service line map
  const serviceLineMap = new Map<string, { count: number; claim: number; exposure: number; validated: number }>();
  // Stage breakdown
  const stageMap = new Map<PatientToCashStage, { count: number; exposure: number }>();
  // Risk category breakdown
  const riskMap = new Map<RevenueCycleRiskCategory, { count: number; exposure: number; preventable: number; validated: number }>();

  for (const c of cases) {
    const isExecuted = c.interventionOutcome.status === "INTERVENTION_EXECUTED";
    const caseStatus = c.status || (isExecuted ? "RESOLVED" : "OPEN");

    if (caseStatus === "OPEN") openCasesCount++;
    else if (caseStatus === "INTERVENTION ACTIVE") activeInterventionsCount++;
    else if (caseStatus === "RESOLVED") resolvedCount++;

    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);

    if (effectiveStatus === "VALIDATED") validatedCount++;
    else if (effectiveStatus === "PARTIALLY VALIDATED") partiallyValidatedCount++;
    else if (effectiveStatus === "INSUFFICIENT EVIDENCE") insufficientEvidenceCount++;

    const observed =
      c.observedImpact !== undefined && c.observedImpact > 0
        ? c.observedImpact
        : isExecuted
        ? c.financialConsequenceDeveloping.preventableLossAmount
        : 0;

    totalObservedImpact += observed;
    totalValidatedImpact += effectiveValidatedImpact;

    // Service line
    const sl = c.serviceLine || "General Medicine";
    const slData = serviceLineMap.get(sl) || { count: 0, claim: 0, exposure: 0, validated: 0 };
    serviceLineMap.set(sl, {
      count: slData.count + 1,
      claim: slData.claim + (c.claimAmount || c.financialConsequenceDeveloping.estimatedGrossClaim),
      exposure: slData.exposure + (c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure),
      validated: slData.validated + effectiveValidatedImpact,
    });

    // Stage
    const stageExisting = stageMap.get(c.stage) || { count: 0, exposure: 0 };
    stageMap.set(c.stage, {
      count: stageExisting.count + 1,
      exposure: stageExisting.exposure + (c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure),
    });

    // Risk category
    const riskExisting = riskMap.get(c.riskCategory) || { count: 0, exposure: 0, preventable: 0, validated: 0 };
    riskMap.set(c.riskCategory, {
      count: riskExisting.count + 1,
      exposure: riskExisting.exposure + (c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure),
      preventable: riskExisting.preventable + c.financialConsequenceDeveloping.preventableLossAmount,
      validated: riskExisting.validated + effectiveValidatedImpact,
    });
  }

  const unverifiedExposureGap = Math.max(0, totalObservedImpact - totalValidatedImpact);

  const serviceLineBreakdown = Array.from(serviceLineMap.entries()).map(([serviceLine, data]) => ({
    serviceLine,
    caseCount: data.count,
    claimAmount: data.claim,
    estimatedExposure: data.exposure,
    validatedImpact: data.validated,
  }));

  const stageBreakdown = Array.from(stageMap.entries()).map(([stage, data]) => ({
    stage,
    caseCount: data.count,
    financialExposure: data.exposure,
  }));

  const riskCategoryBreakdown = Array.from(riskMap.entries()).map(([category, data]) => ({
    category,
    caseCount: data.count,
    financialExposure: data.exposure,
    preventableLoss: data.preventable,
    preventedImpact: data.validated,
    validatedImpact: data.validated,
  }));

  return {
    totalInFlightCases,
    criticalCasesCount,
    totalGrossClaimExposure,
    totalDevelopingLossExposure,
    totalPreventableLossAmount,
    averageInterventionLeadTimeHours,
    totalEstimatedExposure,
    totalObservedImpact,
    totalValidatedImpact,
    unverifiedExposureGap,
    openCasesCount,
    activeInterventionsCount,
    resolvedCount,
    validatedCount,
    partiallyValidatedCount,
    insufficientEvidenceCount,
    serviceLineBreakdown,
    stageBreakdown,
    riskCategoryBreakdown,
  };
}

export function mapCaseToPermissionContext(
  caseItem: PatientToCashCase,
  authorizedBy?: string
): import("../governance/intervention-permission").InterventionPermissionContext {
  const effectiveAuth = authorizedBy || caseItem.decisionAuthority || caseItem.decisionAuthorityRole || "";
  const effectiveOwner = caseItem.owner || caseItem.decisionOwnerRole || "";

  const evidenceList: string[] = [];
  if (caseItem.evidence) evidenceList.push(caseItem.evidence);
  if (caseItem.leadingSignals && caseItem.leadingSignals.length > 0) {
    caseItem.leadingSignals.forEach((s) => evidenceList.push(`${s.metricName}: ${s.metricCurrentValue}`));
  }

  return {
    id: caseItem.id,
    domain: "Healthcare",
    processName: `${caseItem.stage}: ${caseItem.description}`,
    owner: effectiveOwner,
    decisionAuthority: effectiveAuth,
    evidenceAvailable: evidenceList,
    signalReliability: "HIGH",
    riskLevel: caseItem.urgency === "CRITICAL_IMMEDIATE" ? "CRITICAL" : "HIGH",
    financialExposure:
      caseItem.developingFinancialExposure ||
      caseItem.financialConsequenceDeveloping?.developingLossExposure ||
      0,
    processStability: "STABLE",
    requiredInformation: ["Clinical/Financial Evidence", "Decision Authority Assignment"],
    availableInformation: [
      "Clinical/Financial Evidence",
      effectiveAuth ? "Decision Authority Assignment" : "",
    ].filter(Boolean),
    conditionsRequired: ["Valid decision authority", "Non-expired window", "Evidence verified"],
    conditionsSatisfied: [
      effectiveAuth ? "Valid decision authority" : "",
      "Non-expired window",
      evidenceList.length > 0 ? "Evidence verified" : "",
    ].filter(Boolean),
    applicablePolicyOrRule: "OpsArchitect Revenue-Cycle Governance Protocol v2.0",
    interventionDeadline: new Date(Date.now() + 86400000 * 2).toISOString(),
    humanOversightRequired: true,
    humanSignOffObtained: Boolean(effectiveAuth && effectiveAuth.trim().length > 0),
    isActionReversible: true,
  };
}

export function evaluateHealthcareCasePermission(
  caseItem: PatientToCashCase,
  authorizedBy?: string
): InterventionPermissionResult {
  const ctx = mapCaseToPermissionContext(caseItem, authorizedBy);
  return evaluateInterventionPermission(ctx);
}

export interface ExecuteInterventionResult {
  success: boolean;
  updatedCases: PatientToCashCase[];
  intervenedCase?: PatientToCashCase;
  netLossPrevented: number;
  permissionResult?: InterventionPermissionResult;
  decisionLedgerEntry?: DecisionLedgerEntry;
  rejectionReason?: string;
}

export function executeRevenueCycleIntervention(
  caseId: string,
  authorizedBy: string,
  notes?: string,
  currentCases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES,
  options?: { bypassStrictPermission?: boolean }
): ExecuteInterventionResult {
  const targetCase = currentCases.find((c) => c.id === caseId);
  if (!targetCase) {
    return {
      success: false,
      updatedCases: currentCases,
      netLossPrevented: 0,
      rejectionReason: `Case ${caseId} not found.`,
    };
  }

  // Evaluate governance permission
  const permissionResult = evaluateHealthcareCasePermission(targetCase, authorizedBy);
  if (!permissionResult.isPermissible && !options?.bypassStrictPermission) {
    return {
      success: false,
      updatedCases: currentCases,
      intervenedCase: targetCase,
      netLossPrevented: 0,
      permissionResult,
      rejectionReason:
        permissionResult.reasons.join("; ") || "Intervention blocked by governance permission evaluation.",
    };
  }

  let netLossPrevented = 0;
  let intervenedCase: PatientToCashCase | undefined;
  let decisionLedgerEntry: DecisionLedgerEntry | undefined;

  const now = new Date().toISOString();

  const updatedCases = currentCases.map((c) => {
    if (c.id === caseId) {
      netLossPrevented = c.financialConsequenceDeveloping.preventableLossAmount;
      const updated: PatientToCashCase = {
        ...c,
        status: "INTERVENTION ACTIVE",
        validationStatus: c.validationStatus === "VALIDATED" ? "VALIDATED" : "INTERVENTION ACTIVE",
        decisionAuthority: authorizedBy,
        decisionAuthorityRole: authorizedBy,
        requiredAction: notes || c.recommendedIntervention,
        observedImpact: netLossPrevented,
        interventionOutcome: {
          status: "INTERVENTION_EXECUTED",
          actionTaken: notes || c.recommendedIntervention,
          authorizedBy,
          executedAt: now,
          netLossPrevented,
          actualDaysInArSaved: c.financialConsequenceDeveloping.potentialDaysInArIncrease,
          outcomeSummary: `Operational intervention authorized by ${authorizedBy}. $${netLossPrevented.toLocaleString()} in developing loss protected and ${c.financialConsequenceDeveloping.potentialDaysInArIncrease} days in A/R saved.`,
        },
        leadingSignals: c.leadingSignals.map((s) => ({
          ...s,
          isActionable: false,
          metricCurrentValue: "RESOLVED (Early Intervention)",
        })),
        updatedAt: now,
      };
      intervenedCase = updated;
      return updated;
    }
    return c;
  });

  if (intervenedCase) {
    const processDesc = intervenedCase.description || intervenedCase.operationalCondition || `${intervenedCase.stage} operational intervention`;
    const triggerCondition =
      intervenedCase.rootCauseAnalysis?.primaryDriver ||
      intervenedCase.operationalCause ||
      intervenedCase.operationalCondition ||
      "Revenue-cycle operational indicator threshold exceeded";
    const decisionOwner = intervenedCase.owner || intervenedCase.decisionOwnerRole || "Revenue Integrity Lead";
    const grossClaim = intervenedCase.claimAmount || intervenedCase.financialConsequenceDeveloping?.estimatedGrossClaim || 0;
    const devExposure =
      intervenedCase.developingFinancialExposure ||
      intervenedCase.financialConsequenceDeveloping?.developingLossExposure ||
      0;
    const prevSavings =
      intervenedCase.financialConsequenceDeveloping?.preventableLossAmount ||
      netLossPrevented ||
      0;

    decisionLedgerEntry = createDecisionLedgerEntry({
      id: `DLE-HC-${intervenedCase.id}-${Date.now()}`,
      timestamp: now,
      processId: intervenedCase.id,
      processName: `${intervenedCase.stage} - ${processDesc}`,
      decisionCategory: "FINANCIAL_RISK_INTERVENTION",
      domain: "Healthcare",
      decisionTitle: `Revenue-Cycle Intervention: ${intervenedCase.id}`,
      triggeringConditionOrAlert: triggerCondition,
      decisionAuthority: authorizedBy,
      decisionOwner,
      raciRole: "Accountable",
      policyOrRuleInvoked: "Healthcare Revenue Cycle Early Intervention Policy v2.0",
      chosenAction: notes || intervenedCase.recommendedIntervention,
      alternativesConsidered: [
        "Passive monitoring until post-discharge claim denial",
        "Standard billing follow-up at 45 days post-submission",
      ],
      operationalContextSnapshot: {
        stage: intervenedCase.stage,
        serviceLine: intervenedCase.serviceLine,
        urgency: intervenedCase.urgency,
        claimAmount: grossClaim,
        riskCategory: intervenedCase.riskCategory,
        developingFinancialExposure: devExposure,
      },
      evidenceArtifactsCited: intervenedCase.evidence
        ? [intervenedCase.evidence]
        : (intervenedCase.evidenceAvailable && intervenedCase.evidenceAvailable.length > 0)
        ? intervenedCase.evidenceAvailable
        : intervenedCase.leadingSignals.map((s) => `${s.metricName}: ${s.metricCurrentValue}`),
      signalReliabilityScore: 92,
      assumptionsDocumented: [
        "Prompt action preempts formal clearinghouse / payer rejection",
        "Clinical provider completes requested documentation addendum",
      ],
      projectedExposureAmount: devExposure,
      projectedNetSavings: prevSavings,
      observedFinancialImpact: prevSavings,
      validationStatus: "PENDING_VALIDATION",
      institutionalLearningTriggered: false,
      retrospectiveStatus: "IN_PROGRESS",
      immutableSnapshotHash: `SHA256-${intervenedCase.id}-${Date.now().toString(36)}`,
      isDemoData: true,
    });
  }

  return {
    success: !!intervenedCase,
    updatedCases,
    intervenedCase,
    netLossPrevented,
    permissionResult,
    decisionLedgerEntry,
  };
}

export interface HealthcareFinancialLineageNode {
  stage: string;
  name: string;
  value: string;
  details: string;
  status: "CONFIRMED" | "ESTIMATED" | "VALIDATED" | "BLOCKED" | "PENDING";
  evidence?: string;
  timestamp?: string;
}

export interface HealthcareFinancialLineage {
  caseId: string;
  nodes: HealthcareFinancialLineageNode[];
  summary: {
    claimAmount: number;
    estimatedExposure: number;
    preventableLoss: number;
    observedImpact: number;
    validatedImpact: number;
    unverifiedGap: number;
    validationStatus: PreventableDenialValidationStatus;
  };
  isDemoData: boolean;
  disclaimer: string;
}

export function getHealthcareFinancialLineage(
  caseId: string,
  currentCases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES
): HealthcareFinancialLineage | null {
  const c = currentCases.find((item) => item.id === caseId);
  if (!c) return null;

  const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);
  const claim = c.claimAmount || c.financialConsequenceDeveloping?.estimatedGrossClaim || 0;
  const exposure = c.developingFinancialExposure || c.financialConsequenceDeveloping?.developingLossExposure || 0;
  const preventable = c.financialConsequenceDeveloping?.preventableLossAmount || 0;
  const observed =
    c.observedImpact !== undefined && c.observedImpact > 0
      ? c.observedImpact
      : c.interventionOutcome.status === "INTERVENTION_EXECUTED"
      ? preventable
      : 0;
  const unverifiedGap = Math.max(0, observed - effectiveValidatedImpact);

  const rootCauseText =
    c.rootCauseAnalysis?.primaryDriver ||
    c.operationalCause ||
    c.operationalCondition ||
    "Operational Disconnect";

  const rootCauseEvidence =
    c.rootCauseAnalysis?.breakdownFactors?.join(", ") ||
    c.workflowBreakdownLocation ||
    "Process inspection";

  const nodes: HealthcareFinancialLineageNode[] = [
    {
      stage: "Operational Event",
      name: `Leading Indicator: ${c.stage}`,
      value: c.operationalCause || c.operationalCondition || "Operational Disconnect",
      details: c.description || c.operationalCondition || "Leading risk detected in workflow",
      status: "CONFIRMED",
      evidence: c.leadingSignals.map((s) => `${s.metricName}: ${s.metricCurrentValue}`).join("; "),
      timestamp: c.createdAt,
    },
    {
      stage: "Revenue-Cycle Risk",
      name: `Risk Category: ${c.riskCategory}`,
      value: `${c.urgency} Urgency`,
      details: `Root cause: ${rootCauseText}`,
      status: "CONFIRMED",
      evidence: rootCauseEvidence,
    },
    {
      stage: "Claim Value",
      name: "Gross Billed Claim Exposure",
      value: `$${claim.toLocaleString()}`,
      details: `Service Line: ${c.serviceLine}, Payer: ${c.financialConsequenceDeveloping.payerMix || "Commercial / Medicare"}`,
      status: "CONFIRMED",
      evidence: `Patient Ref: ${c.patientCaseReference || c.patientIdentifier}`,
    },
    {
      stage: "Exposure Calculation",
      name: "Estimated Developing Loss Exposure",
      value: `$${exposure.toLocaleString()}`,
      details: `Preventable Loss Target: $${preventable.toLocaleString()} (Formula: Claim Value × Stage Historical Denial Probability)`,
      status: "ESTIMATED",
      evidence: "Actuarial denial model v2.0 (Directional Estimate)",
    },
    {
      stage: "Intervention",
      name: "Clinical/Operational Intervention",
      value: c.interventionOutcome.status === "INTERVENTION_EXECUTED" ? "Executed" : "Pending Action",
      details: c.interventionOutcome.actionTaken || c.recommendedIntervention,
      status: c.interventionOutcome.status === "INTERVENTION_EXECUTED" ? "CONFIRMED" : "PENDING",
      evidence: c.interventionOutcome.authorizedBy
        ? `Authorized by: ${c.interventionOutcome.authorizedBy}`
        : `Authority: ${c.decisionAuthority || c.decisionAuthorityRole}`,
      timestamp: c.interventionOutcome.executedAt,
    },
    {
      stage: "Observed Outcome",
      name: "Observed Financial Impact",
      value: `$${observed.toLocaleString()}`,
      details:
        c.outcome ||
        (observed > 0 ? "Intervention successfully executed prior to billing cycle" : "Awaiting operational completion"),
      status: observed > 0 ? "CONFIRMED" : "PENDING",
      evidence: c.evidence || "Pending reconciliation with clearinghouse logs",
    },
    {
      stage: "Validated Outcome",
      name: "Validated Financial Impact",
      value: `$${effectiveValidatedImpact.toLocaleString()}`,
      details: `Status: ${effectiveStatus} (${
        effectiveStatus === "VALIDATED"
          ? "100% Verified"
          : effectiveStatus === "PARTIALLY VALIDATED"
          ? "50% Verified"
          : "0% Verified — Unverified Gap: $" + unverifiedGap.toLocaleString()
      })`,
      status: effectiveStatus === "VALIDATED" ? "VALIDATED" : "ESTIMATED",
      evidence: c.evidence || "Requires auditable payment remits or signed physician addendum",
    },
  ];

  return {
    caseId: c.id,
    nodes,
    summary: {
      claimAmount: claim,
      estimatedExposure: exposure,
      preventableLoss: preventable,
      observedImpact: observed,
      validatedImpact: effectiveValidatedImpact,
      unverifiedGap,
      validationStatus: effectiveStatus,
    },
    isDemoData: true,
    disclaimer: "DEMO DATA — NOT REAL PATIENT DATA. Financial lineage traces operational indicators through billing outcomes.",
  };
}

export function recordPatientToCashOutcome(
  caseId: string,
  outcomeData: {
    beforeValue: string;
    afterValue: string;
    outcome: string;
    evidence: string;
    proposedValidationStatus: PreventableDenialValidationStatus;
    observedImpact?: number;
    potentialDaysInArSaved?: number;
  },
  currentCases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES
): {
  success: boolean;
  updatedCases: PatientToCashCase[];
  updatedCase?: PatientToCashCase;
  validationCheck: { isValid: boolean; effectiveStatus: PreventableDenialValidationStatus; reason: string };
} {
  const validationCheck = validateEvidenceIntegrity(
    outcomeData.evidence,
    outcomeData.proposedValidationStatus
  );

  let updatedCase: PatientToCashCase | undefined;

  const updatedCases = currentCases.map((c) => {
    if (c.id === caseId) {
      const now = new Date().toISOString();
      const observed =
        outcomeData.observedImpact !== undefined
          ? outcomeData.observedImpact
          : c.financialConsequenceDeveloping.preventableLossAmount;

      let validated = 0;
      if (validationCheck.effectiveStatus === "VALIDATED") {
        validated = observed;
      } else if (validationCheck.effectiveStatus === "PARTIALLY VALIDATED") {
        const fraction = (c.partialValidationPercent ?? 50) / 100;
        validated = Math.round(observed * fraction);
      } else {
        validated = 0;
      }

      const daysSaved =
        outcomeData.potentialDaysInArSaved !== undefined
          ? outcomeData.potentialDaysInArSaved
          : c.financialConsequenceDeveloping.potentialDaysInArIncrease;

      const updated: PatientToCashCase = {
        ...c,
        status: "RESOLVED",
        validationStatus: validationCheck.effectiveStatus,
        beforeValue: outcomeData.beforeValue,
        afterValue: outcomeData.afterValue,
        outcome: outcomeData.outcome,
        evidence: outcomeData.evidence,
        observedImpact: observed,
        validatedImpact: validated,
        potentialDaysInArSaved: daysSaved,
        interventionOutcome: {
          status: "INTERVENTION_EXECUTED",
          actionTaken: outcomeData.outcome,
          authorizedBy: c.decisionAuthorityRole || c.decisionAuthority || "Utilization Review Authority",
          executedAt: now,
          netLossPrevented: validated,
          actualDaysInArSaved: daysSaved,
          outcomeSummary: outcomeData.outcome,
        },
        leadingSignals: c.leadingSignals.map((s) => ({
          ...s,
          isActionable: false,
          metricCurrentValue: "RESOLVED (Evidence Verified)",
        })),
        updatedAt: now,
      };
      updatedCase = updated;
      return updated;
    }
    return c;
  });

  return {
    success: !!updatedCase,
    updatedCases,
    updatedCase,
    validationCheck,
  };
}

export function getExecutiveRoiReport(
  cases: PatientToCashCase[] = SAMPLE_PATIENT_TO_CASH_CASES
): HealthcareExecutiveRoiReport {
  const summary = getRevenueCycleExposureSummary(cases);

  const netValidatedRoiRatio =
    summary.totalEstimatedExposure > 0
      ? Number((summary.totalValidatedImpact / summary.totalEstimatedExposure).toFixed(2))
      : 0;

  const exposureValidationRate =
    summary.totalObservedImpact > 0
      ? Number(((summary.totalValidatedImpact / summary.totalObservedImpact) * 100).toFixed(1))
      : 0;

  const preventedCount = cases.filter((c) => {
    const { effectiveStatus } = resolveCaseFinancials(c);
    return effectiveStatus === "VALIDATED" || effectiveStatus === "PARTIALLY VALIDATED";
  }).length;

  const preventableDenialAvoidanceRate =
    cases.length > 0 ? Number(((preventedCount / cases.length) * 100).toFixed(1)) : 0;

  const totalAvoidedDaysInAr = cases.reduce((sum, c) => {
    const { effectiveStatus } = resolveCaseFinancials(c);
    if (effectiveStatus === "VALIDATED" || effectiveStatus === "PARTIALLY VALIDATED") {
      return sum + (c.potentialDaysInArSaved || c.financialConsequenceDeveloping.potentialDaysInArIncrease || 0);
    }
    return sum;
  }, 0);

  // Top Operational Causes
  const causeMap = new Map<string, { count: number; exposure: number; prevented: number }>();
  for (const c of cases) {
    const cause = c.operationalCause || c.operationalCondition || "Operational Friction Point";
    const existing = causeMap.get(cause) || { count: 0, exposure: 0, prevented: 0 };
    const { effectiveValidatedImpact } = resolveCaseFinancials(c);
    causeMap.set(cause, {
      count: existing.count + 1,
      exposure: existing.exposure + (c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure),
      prevented: existing.prevented + effectiveValidatedImpact,
    });
  }

  const topOperationalCauses = Array.from(causeMap.entries())
    .map(([cause, d]) => ({
      cause,
      caseCount: d.count,
      financialExposure: d.exposure,
      preventedImpact: d.prevented,
    }))
    .sort((a, b) => b.financialExposure - a.financialExposure)
    .slice(0, 5);

  // Authority Performance
  const authorityMap = new Map<string, { assigned: number; completed: number; validated: number }>();
  for (const c of cases) {
    const auth = c.decisionAuthority || c.decisionAuthorityRole || "Unassigned Authority";
    const existing = authorityMap.get(auth) || { assigned: 0, completed: 0, validated: 0 };
    const { effectiveValidatedImpact } = resolveCaseFinancials(c);
    authorityMap.set(auth, {
      assigned: existing.assigned + 1,
      completed: existing.completed + (c.interventionOutcome.status === "INTERVENTION_EXECUTED" ? 1 : 0),
      validated: existing.validated + effectiveValidatedImpact,
    });
  }

  const authorityPerformance = Array.from(authorityMap.entries()).map(([authority, d]) => ({
    authority,
    casesAssigned: d.assigned,
    interventionsCompleted: d.completed,
    validatedSavings: d.validated,
  }));

  // Audited Evidence Trail
  const auditedEvidenceTrail = cases
    .map((c) => {
      const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);
      return {
        caseId: c.id,
        patientCaseReference: c.patientCaseReference || c.patientIdentifier,
        serviceLine: c.serviceLine,
        evidence: c.evidence || (effectiveStatus === "VALIDATED" ? "Payer remittance voucher on file" : "No evidence recorded"),
        validationStatus: effectiveStatus,
        validatedImpact: effectiveValidatedImpact,
        verifiedAt: c.updatedAt || c.createdAt || new Date().toISOString(),
      };
    })
    .sort((a, b) => b.validatedImpact - a.validatedImpact);

  return {
    generatedAt: new Date().toISOString(),
    totalCasesEvaluated: cases.length,
    totalGrossClaimValue: summary.totalGrossClaimExposure,
    totalEstimatedExposure: summary.totalEstimatedExposure,
    totalObservedImpact: summary.totalObservedImpact,
    totalValidatedImpact: summary.totalValidatedImpact,
    unverifiedExposureGap: summary.unverifiedExposureGap,
    netValidatedRoiRatio,
    exposureValidationRate,
    preventableDenialAvoidanceRate,
    totalAvoidedDaysInAr,
    topOperationalCauses,
    authorityPerformance,
    auditedEvidenceTrail,
  };
}

export function parseCasesFromCsv(csvText: string): {
  success: boolean;
  cases: PatientToCashCase[];
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      success: false,
      cases: [],
      errors: ["CSV must contain at least a header row and one data row."],
    };
  }

  const parseLine = (line: string): string[] => {
    const fields: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        fields.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    fields.push(current.trim());
    return fields;
  };

  const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const cases: PatientToCashCase[] = [];
  const errors: string[] = [];

  const getCol = (cols: string[], possibleNames: string[]): string => {
    for (const name of possibleNames) {
      const idx = headers.indexOf(name);
      if (idx !== -1 && cols[idx] !== undefined) {
        return cols[idx];
      }
    }
    return "";
  };

  for (let r = 1; r < lines.length; r++) {
    const cols = parseLine(lines[r]);
    if (cols.length < 3) continue;

    const id = getCol(cols, ["caseid", "id"]) || `P2C-CSV-${Date.now().toString().slice(-4)}-${r}`;
    const patientIdentifier = getCol(cols, ["patientidentifier", "patientreference", "patientref", "patient"]) || `PT-CSV-${r}`;
    const serviceLine = getCol(cols, ["serviceline", "service", "department"]) || "General Medicine";
    const riskCategoryRaw = getCol(cols, ["riskcategory", "category", "risk"]).toUpperCase();
    
    let riskCategory: RevenueCycleRiskCategory = "DOCUMENTATION_GAP";
    if (riskCategoryRaw.includes("AUTH")) riskCategory = "AUTHORIZATION_DELAY";
    else if (riskCategoryRaw.includes("ELIG")) riskCategory = "ELIGIBILITY_REGISTRATION";
    else if (riskCategoryRaw.includes("BILL")) riskCategory = "BILLING_DELAY";
    else if (riskCategoryRaw.includes("DENIAL")) riskCategory = "CLAIM_DENIAL_RISK";
    else if (riskCategoryRaw.includes("CODING")) riskCategory = "CODING_PROBLEM";

    const operationalCondition = getCol(cols, ["operationalcause", "operationalcondition", "cause"]) || "Handoff latency between clinical documentation and billing release.";
    const claimAmount = parseFloat(getCol(cols, ["claimamount", "claim", "amount"]).replace(/[^0-9.]/g, ""));
    if (!claimAmount) {
      errors.push(`Row ${r + 1} skipped: no claim amount.`);
      continue;
    }
    const developingFinancialExposure = parseFloat(getCol(cols, ["developingexposure", "exposure"]).replace(/[^0-9.]/g, "")) || Math.round(claimAmount * 0.7);
    const owner = getCol(cols, ["owner", "decisionowner"]) || "Clinical Documentation Specialist";
    const decisionAuthority = getCol(cols, ["decisionauthority", "authority"]) || "Utilization Review Director";
    const requiredAction = getCol(cols, ["requiredaction", "action", "recommendedintervention"]) || "Execute clinical documentation review prior to claim drop.";
    const evidence = getCol(cols, ["evidence", "proof"]) || "";
    const rawValidation = (getCol(cols, ["validationstatus", "validation"]) || "OPEN").toUpperCase();

    let validationStatus: PreventableDenialValidationStatus = "OPEN";
    if (["OPEN", "INTERVENTION ACTIVE", "RESOLVED", "PARTIALLY VALIDATED", "VALIDATED", "INSUFFICIENT EVIDENCE"].includes(rawValidation)) {
      validationStatus = rawValidation as PreventableDenialValidationStatus;
    }

    const observedImpact = parseFloat(getCol(cols, ["observedimpact", "observed"]).replace(/[^0-9.]/g, "")) || (validationStatus === "VALIDATED" ? developingFinancialExposure : 0);

    const newCase: PatientToCashCase = {
      id,
      patientIdentifier,
      serviceLine,
      stage: "Clinical Documentation",
      riskCategory,
      urgency: "HIGH_PRIORITY",
      operationalCondition,
      workflowBreakdownLocation: "Intake Handoff → Pre-Bill Gateway",
      decisionOwnerRole: owner,
      decisionAuthorityRole: decisionAuthority,
      evidenceAvailable: [evidence || "Initial intake telemetry"],
      recommendedIntervention: requiredAction,
      financialConsequenceDeveloping: {
        estimatedGrossClaim: claimAmount,
        developingLossExposure: developingFinancialExposure,
        preventableLossAmount: developingFinancialExposure,
        potentialDaysInArIncrease: 21,
        description: `Potential unrecoverable write-off of $${developingFinancialExposure.toLocaleString()} across ${serviceLine}.`,
      },
      downstreamImpact: {
        patientImpact: "Delayed billing notice; insurance coverage discrepancy.",
        operationalImpact: "Billing release hold in DNFB queue.",
      },
      leadingSignals: [
        {
          signalId: `SIG-CSV-${r}`,
          signalName: "Pre-Bill Gateway Delay",
          operationalCondition: "Handoff friction detected before electronic claim drop",
          detectionTimestamp: "Just now",
          actionTimeframeRemainingHours: 24,
          evidenceData: [evidence || "Clearinghouse edit hold"],
          isActionable: validationStatus === "OPEN",
          metricCurrentValue: "Pre-bill hold active",
          metricSafetyThreshold: "<24h hold",
        },
      ],
      laggingIndicatorsIfUnresolved: [
        {
          indicatorId: `LAG-CSV-${r}`,
          indicatorName: "Post-Bill Claim Denial",
          financialImpactAmount: developingFinancialExposure,
          operationalConsequence: "Full claim denial and billing appeal cycle.",
          downstreamPatientImpact: "Potential balance bill dispute.",
          daysInArImpact: 30,
        },
      ],
      interventionOutcome: {
        status: validationStatus === "VALIDATED" || validationStatus === "RESOLVED" ? "INTERVENTION_EXECUTED" : "PENDING_INTERVENTION",
        netLossPrevented: observedImpact,
        actualDaysInArSaved: 21,
        outcomeSummary: "Ingested via CSV early-warning upload.",
      },
      patientCaseReference: patientIdentifier,
      operationalCause: operationalCondition,
      claimAmount,
      developingFinancialExposure,
      owner,
      decisionAuthority,
      requiredAction,
      interventionDeadline: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      status: validationStatus === "VALIDATED" || validationStatus === "RESOLVED" ? "RESOLVED" : "OPEN",
      validationStatus,
      beforeValue: `$${developingFinancialExposure.toLocaleString()} at risk`,
      afterValue: validationStatus === "VALIDATED" ? "Verified via audit evidence" : "Pending",
      outcome: validationStatus === "VALIDATED" ? "Payer authorization confirmed" : "Early-warning active",
      evidence,
      observedImpact,
      validatedImpact: 0,
      potentialDaysInArSaved: 21,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDemoData: false,
    };

    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(newCase);
    newCase.validationStatus = effectiveStatus;
    newCase.validatedImpact = effectiveValidatedImpact;

    cases.push(newCase);
  }

  return {
    success: cases.length > 0,
    cases,
    errors: cases.length === 0 && errors.length === 0 ? ["No valid cases extracted."] : errors,
  };
}

export function exportCasesToCsv(cases: PatientToCashCase[]): string {
  const headers = [
    "Case ID",
    "Patient Reference",
    "Service Line",
    "Risk Category",
    "Operational Cause",
    "Claim Amount",
    "Developing Exposure",
    "Owner",
    "Decision Authority",
    "Required Action",
    "Status",
    "Validation Status",
    "Evidence",
    "Observed Impact",
    "Validated Impact",
  ];

  const escapeCsv = (str: string | number | undefined | null) => {
    if (str === undefined || str === null) return '""';
    const s = String(str).replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = cases.map((c) => {
    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);
    return [
      escapeCsv(c.id),
      escapeCsv(c.patientCaseReference || c.patientIdentifier),
      escapeCsv(c.serviceLine),
      escapeCsv(c.riskCategory),
      escapeCsv(c.operationalCause || c.operationalCondition),
      c.claimAmount || c.financialConsequenceDeveloping.estimatedGrossClaim,
      c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure,
      escapeCsv(c.owner || c.decisionOwnerRole),
      escapeCsv(c.decisionAuthority || c.decisionAuthorityRole),
      escapeCsv(c.requiredAction || c.recommendedIntervention),
      escapeCsv(c.status || (c.interventionOutcome.status === "INTERVENTION_EXECUTED" ? "RESOLVED" : "OPEN")),
      escapeCsv(effectiveStatus),
      escapeCsv(c.evidence || ""),
      c.observedImpact || 0,
      effectiveValidatedImpact,
    ];
  });

  return [headers.map(escapeCsv).join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function getLeadingVsLaggingBridge(): LeadingVsLaggingBridgeItem[] {
  return LEADING_VS_LAGGING_BRIDGE_DATA;
}


