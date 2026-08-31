import type {
  DecisionStatus,
  DemandInterpretation,
  FailureModeCode,
  FailureModeRecord,
  HospitalityCase,
  HumanJudgmentGateResult,
  OperationalFingerprint,
  CostOfInaction,
  StressTestScenario,
  StressTestResult,
  DecisionTrace,
} from "./types";
import { HOSPITALITY_CASES } from "./cases";

// ==========================================
// 1. HUMAN JUDGMENT GATE EVALUATION LOGIC
// ==========================================

export interface EvaluationInput {
  caseId?: string;
  occupancyPercent?: number;
  demandRate?: number;
  capacityPerHour?: number;
  laborVariancePercent?: number;
  pmsStatus?: string;
  housekeepingStatus?: "CLEAN_VERIFIED" | "INSPECTION_PENDING" | "DEEP_CLEAN_REQUIRED" | "DIRTY";
  maintenanceStatus?: "RESOLVED" | "OPEN_LOCKOUT" | "IN_PROGRESS" | "CLEAR";
  authorizedReleaseOwner?: string;
  pacingVariancePercent?: number;
  eventShiftDays?: number;
  isVipImpacted?: boolean;
  contractualException?: boolean;
  missingContext?: boolean;
  conflictingSignals?: boolean;
}

export function evaluateDecisionGate(input: EvaluationInput): HumanJudgmentGateResult {
  const blockers: string[] = [];
  const mitigations: string[] = [];
  const evidence: string[] = [];
  let confidenceScore = 95;
  let status: DecisionStatus = "RECOMMEND";
  let reason = "All operational signals verified. Clear single-point authority and documented physical readiness.";
  let decisionOwner = "Operations Duty Manager";
  let authorityOwner = "General Manager";
  let humanActionRequired = false;

  // 1. Critical Missing Context or Corrupt Signals -> ABSTAIN
  if (input.missingContext || input.conflictingSignals) {
    status = "ABSTAIN";
    confidenceScore = Math.min(confidenceScore, 35);
    reason = "Critical operational context is missing or signals are in direct contradiction. AI abstains to prevent automated chaos.";
    evidence.push("Inconsistent or corrupted cross-department telemetry received");
    blockers.push("Context integrity verification failed");
    mitigations.push("Perform manual departmental audit before taking any action");
    humanActionRequired = true;
    return {
      decision_status: status,
      confidence_score: confidenceScore,
      reason,
      evidence,
      decision_owner: decisionOwner,
      authority_owner: authorityOwner,
      human_action_required: humanActionRequired,
      blockers,
      mitigations,
    };
  }

  // 2. Physical State Reconciliation (Case 4 logic)
  if (
    input.housekeepingStatus === "INSPECTION_PENDING" ||
    input.housekeepingStatus === "DEEP_CLEAN_REQUIRED" ||
    input.housekeepingStatus === "DIRTY" ||
    input.maintenanceStatus === "OPEN_LOCKOUT" ||
    input.maintenanceStatus === "IN_PROGRESS"
  ) {
    if (input.pmsStatus === "VACANT_CLEAN" || input.pmsStatus?.includes("VC")) {
      status = "ABSTAIN";
      confidenceScore = 30;
      reason = "Physical room release blocked: PMS reports 'Vacant Clean' but physical inspection is unverified or engineering lockout ticket is unresolved.";
      evidence.push(`PMS Status: ${input.pmsStatus}`);
      evidence.push(`Housekeeping Physical Readiness: ${input.housekeepingStatus}`);
      evidence.push(`Maintenance Engineering Status: ${input.maintenanceStatus}`);
      decisionOwner = "Floor Housekeeping Supervisor";
      authorityOwner = "Duty Engineer & Front Office Manager";
      blockers.push("Physical state discrepancy between PMS and operational floors");
      mitigations.push("Re-route incoming guest to alternate verified clean room");
      mitigations.push("Dispatch Duty Engineer to clear lockout on physical room");
      humanActionRequired = true;
      return {
        decision_status: status,
        confidence_score: confidenceScore,
        reason,
        evidence,
        decision_owner: decisionOwner,
        authority_owner: authorityOwner,
        human_action_required: humanActionRequired,
        blockers,
        mitigations,
      };
    }
  }

  // 3. Contractual / Policy / Weather Exception (Case 5 logic)
  if (input.contractualException) {
    status = "HUMAN_OVERRIDE_REQUIRED";
    confidenceScore = 55;
    reason = "Contractual force-majeure / weather exception identified. Automated penalty cancellation blocked to protect tier-1 corporate relationship.";
    evidence.push("Inbound flight cancellation / weather disruption verified");
    evidence.push("Corporate MSA contract contains non-penalty travel delay clause");
    decisionOwner = "Night Duty Manager";
    authorityOwner = "Director of Corporate Sales & Marketing";
    blockers.push("Standard automated night audit batch does not consider corporate MSA clauses");
    mitigations.push("Apply manual room hold; send personalized welcome message to guest");
    humanActionRequired = true;
    return {
      decision_status: status,
      confidence_score: confidenceScore,
      reason,
      evidence,
      decision_owner: decisionOwner,
      authority_owner: authorityOwner,
      human_action_required: humanActionRequired,
      blockers,
      mitigations,
    };
  }

  // 4. Market Event / Ghost Pickup Shift (Case 3 logic)
  if ((input.pacingVariancePercent && input.pacingVariancePercent < -10) || (input.eventShiftDays && input.eventShiftDays > 0)) {
    status = "HUMAN_OVERRIDE_REQUIRED";
    confidenceScore = 48;
    reason = "Contextual Anomaly detected: Demand is delayed/compressed due to external event date shift, not absent. Blind algorithmic price drop would cause massive yield dilution.";
    evidence.push(`Pickup pace is ${input.pacingVariancePercent ?? -15}% vs historical average`);
    evidence.push(`Anchor market event shifted by ${input.eventShiftDays ?? 7} days`);
    decisionOwner = "Director of Revenue Management";
    authorityOwner = "Commercial Director";
    blockers.push("RMS pricing algorithm acts on static calendar dates rather than shifted event windows");
    mitigations.push("Override RMS automated price reduction; maintain rate floor");
    mitigations.push("Prepare dynamic rate fences for compressed booking surge");
    humanActionRequired = true;
    return {
      decision_status: status,
      confidence_score: confidenceScore,
      reason,
      evidence,
      decision_owner: decisionOwner,
      authority_owner: authorityOwner,
      human_action_required: humanActionRequired,
      blockers,
      mitigations,
    };
  }

  // 5. Cross-Department Capacity / VIP Clash (Case 1 & Case 2 logic)
  if (
    (input.demandRate && input.capacityPerHour && input.demandRate > input.capacityPerHour) ||
    (input.laborVariancePercent && input.laborVariancePercent > 15) ||
    input.isVipImpacted
  ) {
    status = input.isVipImpacted ? "HUMAN_OVERRIDE_REQUIRED" : "ESCALATE";
    confidenceScore = 72;
    reason = "Operational capacity bottleneck detected. High paper occupancy is causing service friction, labor overruns, or VIP service degradation.";
    if (input.demandRate && input.capacityPerHour) {
      evidence.push(`Demand rate of ${input.demandRate} exceeds physical capacity of ${input.capacityPerHour} units/hr`);
    }
    if (input.laborVariancePercent) {
      evidence.push(`Labor cost overrun running at +${input.laborVariancePercent}% above standard budget`);
    }
    if (input.isVipImpacted) {
      evidence.push("VIP and long-stay guests actively impacted by operational queue backlog");
    }
    decisionOwner = "Department Head (F&B / Housekeeping)";
    authorityOwner = "Director of Operations / General Manager";
    blockers.push("Cross-department handoff lacked capacity load verification");
    mitigations.push("Deploy cross-department emergency staffing reallocation");
    mitigations.push("Open dedicated VIP hospitality station / lounge check-in buffer");
    humanActionRequired = true;
    return {
      decision_status: status,
      confidence_score: confidenceScore,
      reason,
      evidence,
      decision_owner: decisionOwner,
      authority_owner: authorityOwner,
      human_action_required: humanActionRequired,
      blockers,
      mitigations,
    };
  }

  // 6. Default Clear Path -> RECOMMEND
  return {
    decision_status: "RECOMMEND",
    confidence_score: 94,
    reason: "Standard operational procedure verified. Low friction risk, clear ownership, and physical readiness confirmed.",
    evidence: ["All multi-signal telemetry in agreement", "Single-point decision owner designated with clear authority"],
    decision_owner: "Duty Manager",
    authority_owner: "Department Supervisor",
    human_action_required: false,
    blockers: [],
    mitigations: ["Proceed with automated standard workflow"],
  };
}

// ==========================================
// 2. CASE EVALUATOR & TRACE RETRIEVAL
// ==========================================

export function getHospitalityCasesList(): HospitalityCase[] {
  return HOSPITALITY_CASES;
}

export function getHospitalityCaseById(caseId: string): HospitalityCase | undefined {
  return HOSPITALITY_CASES.find((c) => c.id === caseId || c.caseNumber.toString() === caseId);
}

export function evaluateHospitalityCase(caseId: string, customInput?: Partial<EvaluationInput>): HospitalityCase {
  const baseCase = getHospitalityCaseById(caseId) || HOSPITALITY_CASES[0];
  if (!customInput || Object.keys(customInput).length === 0) {
    return baseCase;
  }

  // Merge custom overrides
  const gateResult = evaluateDecisionGate({
    caseId: baseCase.id,
    occupancyPercent: customInput.occupancyPercent ?? baseCase.baseline.occupancyPercent,
    demandRate: customInput.demandRate,
    capacityPerHour: customInput.capacityPerHour ?? baseCase.baseline.capacityPerHour,
    laborVariancePercent: customInput.laborVariancePercent,
    pmsStatus: customInput.pmsStatus ?? baseCase.reconciliationSignals?.pmsStatus,
    housekeepingStatus: customInput.housekeepingStatus ?? baseCase.reconciliationSignals?.housekeepingReadiness,
    maintenanceStatus: customInput.maintenanceStatus ?? baseCase.reconciliationSignals?.maintenanceStatus,
    authorizedReleaseOwner: customInput.authorizedReleaseOwner ?? baseCase.reconciliationSignals?.authorizedReleaseOwner,
    pacingVariancePercent: customInput.pacingVariancePercent,
    eventShiftDays: customInput.eventShiftDays,
    isVipImpacted: customInput.isVipImpacted,
    contractualException: customInput.contractualException,
    missingContext: customInput.missingContext,
    conflictingSignals: customInput.conflictingSignals,
  });

  return {
    ...baseCase,
    evaluation: {
      ...baseCase.evaluation,
      gateResult,
      decisionTrace: {
        ...baseCase.evaluation.decisionTrace,
        decisionStatus: gateResult.decision_status,
        confidenceScore: gateResult.confidence_score,
      },
    },
  };
}

// ==========================================
// 3. STRESS TEST SIMULATOR ENGINE
// ==========================================

export function runStressTest(scenario: StressTestScenario): StressTestResult {
  const {
    occupancyPercent,
    demandVelocityIndex,
    fbCapacityPerHour,
    laborAvailabilityPercent,
    roomReadinessSpeedMinutes,
    maintenanceBacklogCount,
    pickupPaceVariancePercent,
    eventContextShiftDays,
    vipGuestRatioPercent,
    responseLatencyMinutes,
    decisionConfidenceThreshold,
    humanOverrideAvailable,
  } = scenario;

  // 1. Demand & covers projection
  const standardCoversPerOccupant = 1.35;
  const projectedDemandCovers = Math.round((occupancyPercent * 4) * standardCoversPerOccupant * (demandVelocityIndex / 100));
  const capacityPressureRatio = Number((projectedDemandCovers / Math.max(1, fbCapacityPerHour * 1.5)).toFixed(2));

  // 2. Demand interpretation classification
  let demandType: DemandInterpretation = "NO_DEMAND";
  if (eventContextShiftDays > 0) {
    demandType = "DELAYED_DEMAND";
  } else if (pickupPaceVariancePercent > 10 && demandVelocityIndex > 110) {
    demandType = "COMPRESSED_DEMAND";
  } else if (pickupPaceVariancePercent < -10 && occupancyPercent > 80) {
    demandType = "CONTEXTUAL_ANOMALY";
  } else if (occupancyPercent >= 70) {
    demandType = "COMPRESSED_DEMAND";
  }

  // 3. Labor & financial overrun modeling
  const baseRevenue = occupancyPercent * 220 * 3.5;
  const baseLabor = baseRevenue * 0.28;
  const laborShortagePenalty = laborAvailabilityPercent < 100 ? (100 - laborAvailabilityPercent) * 240 : 0;
  const capacityOverrunPenalty = capacityPressureRatio > 1.0 ? (capacityPressureRatio - 1.0) * 4500 : 0;
  const maintenancePenalty = maintenanceBacklogCount * 380;
  const operationalOverrun = Math.round(baseLabor + laborShortagePenalty + capacityOverrunPenalty + maintenancePenalty);
  const netMargin = Math.round(baseRevenue - operationalOverrun);
  const marginVariancePercent = Number((((netMargin - (baseRevenue - baseLabor)) / Math.max(1, baseRevenue - baseLabor)) * 100).toFixed(1));

  // 4. Decision Gate Evaluation
  let decisionStatus: DecisionStatus = "RECOMMEND";
  let decisionText = "Standard operational profile. Automated flow operating within tolerance.";
  let overrideRequired = false;
  let overrideReason = "None";
  let authorityOwner = "Duty Supervisor";
  const criticalBlockers: string[] = [];

  if (capacityPressureRatio > 1.25 || laborAvailabilityPercent < 80) {
    decisionStatus = "ESCALATE";
    decisionText = "F&B / Operations throughput capacity exceeded. Multi-department labor reallocation mandatory.";
    overrideRequired = true;
    overrideReason = "Service bottleneck exceeds floor capacity threshold.";
    authorityOwner = "Director of Operations";
    criticalBlockers.push("Dining room physical seating & kitchen production cap exceeded");
  }

  if (maintenanceBacklogCount > 5 || roomReadinessSpeedMinutes > 45) {
    decisionStatus = "HUMAN_OVERRIDE_REQUIRED";
    decisionText = "Room release integrity compromised by maintenance lockout or turnover delays.";
    overrideRequired = true;
    overrideReason = "Physical asset readiness unverified for incoming guest arrivals.";
    authorityOwner = "Executive Housekeeper & Chief Engineer";
    criticalBlockers.push("Room status reconciliation backlog exceeds 5 units");
  }

  if (eventContextShiftDays > 0 && pickupPaceVariancePercent < -5) {
    decisionStatus = "HUMAN_OVERRIDE_REQUIRED";
    decisionText = "External event date shift detected. Algorithmic rate drop blocked to protect yield.";
    overrideRequired = true;
    overrideReason = "Delayed booking compression window requires manual rate floor protection.";
    authorityOwner = "Director of Revenue Management";
    criticalBlockers.push("External calendar anomaly requires commercial override");
  }

  if (!humanOverrideAvailable && overrideRequired) {
    decisionStatus = "ABSTAIN";
    decisionText = "Mandatory human override was required but unavailable. AI abstains from action to prevent cascading failure.";
  }

  // 5. Cost of Inaction
  const estimatedCostOfInaction = Math.round(
    (capacityPressureRatio > 1 ? (capacityPressureRatio - 1) * 8000 : 0) +
    maintenanceBacklogCount * 650 +
    (vipGuestRatioPercent * occupancyPercent * 3.2) +
    (responseLatencyMinutes * 85)
  );

  const costOfInaction: CostOfInaction = {
    estimatedCostOfInaction,
    interventionCost: Math.round(operationalOverrun * 0.12),
    interventionWindowHours: Math.max(0.5, Number((4 - (responseLatencyMinutes / 30)).toFixed(1))),
    responseLatencyMinutes,
    expectedRecoveryAmount: Math.max(0, Math.round(estimatedCostOfInaction * 0.85)),
    guestImpact: {
      affectedGuestsCount: Math.round((occupancyPercent * 2.5) * (capacityPressureRatio > 1 ? 0.35 : 0.05)),
      satisfactionDeclinePercent: Math.min(100, Math.round((capacityPressureRatio - 1) * 45 + maintenanceBacklogCount * 4)),
      churnRiskExposure: Math.round(estimatedCostOfInaction * 0.6),
      vipImpactCount: Math.round((occupancyPercent * 0.4) * (vipGuestRatioPercent / 100)),
    },
    marginImpact: {
      grossMarginLoss: Math.round(estimatedCostOfInaction * 0.5),
      laborOverrunAmount: Math.round(laborShortagePenalty + capacityOverrunPenalty),
      wasteVarianceAmount: Math.round(capacityPressureRatio > 1 ? 1200 : 250),
      netExposure: estimatedCostOfInaction,
    },
    calculationBreakdown: [
      { factor: "Capacity Pressure Overrun", formula: `Load ratio ${capacityPressureRatio}x vs base`, amount: `£${Math.round(capacityOverrunPenalty)}` },
      { factor: "Maintenance Lockout Exposure", formula: `${maintenanceBacklogCount} backlog rooms x £650`, amount: `£${maintenanceBacklogCount * 650}` },
      { factor: "VIP Attrition Risk", formula: `${vipGuestRatioPercent}% VIP density on ${occupancyPercent}% occupancy`, amount: `£${Math.round(vipGuestRatioPercent * occupancyPercent * 3.2)}` },
      { factor: "Response Latency Penalty", formula: `${responseLatencyMinutes} mins delay x £85/min`, amount: `£${responseLatencyMinutes * 85}` },
    ],
  };

  return {
    baseline: {
      occupancy: occupancyPercent,
      capacity: fbCapacityPerHour,
      expectedLaborBudget: baseLabor,
    },
    current_signal: {
      projectedDemandCovers,
      capacityPressureRatio,
      pickupVariance: pickupPaceVariancePercent,
      roomReleaseBacklog: maintenanceBacklogCount,
    },
    contextual_interpretation: {
      demandType,
      occupancyVsOperationalParity: capacityPressureRatio <= 1.05 && maintenanceBacklogCount <= 2,
      criticalBlockers,
    },
    decision: decisionText,
    decision_status: decisionStatus,
    economic_impact: {
      grossRevenue: Math.round(baseRevenue),
      operationalOverrun,
      netMargin,
      marginVariancePercent,
    },
    human_override: {
      required: overrideRequired,
      reason: overrideReason,
      authorityOwner,
    },
    expected_outcome:
      decisionStatus === "RECOMMEND"
        ? "Smooth automated workflow execution with minimal operational friction."
        : decisionStatus === "ESCALATE"
        ? "Floor labor rebalanced; peak queues curtailed within 15 minutes."
        : decisionStatus === "HUMAN_OVERRIDE_REQUIRED"
        ? "Commercial or physical gate safeguarded by designated department authority."
        : "Automated engine halted safely. Awaiting floor supervisor intervention.",
    cost_of_inaction: costOfInaction,
    learning:
      capacityPressureRatio > 1.2
        ? "Learned: Group sales commitments above 85% occupancy require automatic breakfast time-slotting."
        : eventContextShiftDays > 0
        ? "Learned: City conference calendar dates must be cached in RMS to block premature rate slashing."
        : "Operational profile within learned historical tolerances.",
  };
}

// ==========================================
// 4. OPERATIONAL FINGERPRINT GENERATOR
// ==========================================

export function computeOperationalFingerprint(orgId: string, hotelName = "The Grand Opus Hotel & Suites"): OperationalFingerprint {
  return {
    organizationId: orgId,
    hotelName,
    metrics: {
      decisionLatencyMinutes: 24,
      handoffLatencyMinutes: 38,
      roomReleaseLatencyMinutes: 42,
      housekeepingVariabilityScore: 34,
      maintenanceResponseLatencyMinutes: 52,
      fbCapacityPressureIndex: 78,
      wasteYieldVariancePercent: 8.4,
      pickupPacingAccuracyPercent: 82,
      overrideFrequencyPercent: 18.5,
      exceptionFrequencyPercent: 12.2,
    },
    recurringFailureModes: [
      {
        code: "PROCESS_FAILURE",
        count: 14,
        department: "F&B Operations / Banqueting",
        impactRating: "High",
      },
      {
        code: "OWNERSHIP_FAILURE",
        count: 9,
        department: "Front Office / Housekeeping",
        impactRating: "High",
      },
      {
        code: "DATA_SYNC_FAILURE",
        count: 7,
        department: "Engineering / Room Assignment",
        impactRating: "Medium",
      },
      {
        code: "CONTEXT_FAILURE",
        count: 4,
        department: "Revenue Management",
        impactRating: "High",
      },
      {
        code: "POLICY_EXCEPTION",
        count: 6,
        department: "Night Audit / Corporate Accounts",
        impactRating: "Medium",
      },
    ],
    learnedBehaviorRules: [
      "Rule #1: Block late checkout approvals for suites with same-day VIP arrivals unless verified by Executive Housekeeper.",
      "Rule #2: Enforce 4-signal room release gate (PMS VC + Housekeeping Inspected + Maintenance Clear + Authorized Owner).",
      "Rule #3: Suppress automated RMS price drops when city convention bureau calendar indicates date shift.",
      "Rule #4: Auto-schedule satellite continental breakfast stations when wholesale occupancy > 80% with breakfast inclusion.",
      "Rule #5: Never auto-release tier-1 corporate no-shows during verified airport flight groundings.",
    ],
    historicalTracesCount: 142,
    lastUpdated: new Date().toISOString(),
  };
}

// ==========================================
// 5. FAILURE MODE CLASSIFICATION
// ==========================================

export function classifyFailureMode(event: {
  hasCorruptSignal?: boolean;
  missingMarketContext?: boolean;
  unassignedOwner?: boolean;
  conflictingAuthority?: boolean;
  siloedProcessHandoff?: boolean;
  desynchronizedSystems?: boolean;
  humanOverrideInvoked?: boolean;
  policyExceptionRequested?: boolean;
}): FailureModeCode {
  if (event.hasCorruptSignal) return "SIGNAL_FAILURE";
  if (event.missingMarketContext) return "CONTEXT_FAILURE";
  if (event.unassignedOwner) return "OWNERSHIP_FAILURE";
  if (event.conflictingAuthority) return "AUTHORITY_FAILURE";
  if (event.desynchronizedSystems) return "DATA_SYNC_FAILURE";
  if (event.humanOverrideInvoked) return "HUMAN_OVERRIDE";
  if (event.policyExceptionRequested) return "POLICY_EXCEPTION";
  return "PROCESS_FAILURE";
}
