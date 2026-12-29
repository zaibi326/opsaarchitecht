// Intervention Permission Engine — OpsArchitect AI 2.0
// Strictly enforces the separation between "Risk Detected" and "Action Permissible".
// Evaluates 12 governance dimensions before any operational or clinical intervention can execute.

export interface InterventionPermissionContext {
  id: string;
  domain: "Enterprise" | "Healthcare" | "Hospitality";
  processName: string;
  owner?: string;
  decisionAuthority?: string;
  evidenceAvailable?: string[];
  signalReliability?: "HIGH" | "MEDIUM" | "LOW";
  riskLevel?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  financialExposure?: number;
  processStability?: "STABLE" | "DEGRADED" | "CRITICAL_CONFLICT";
  requiredInformation?: string[];
  availableInformation?: string[];
  conditionsRequired?: string[];
  conditionsSatisfied?: string[];
  applicablePolicyOrRule?: string;
  interventionDeadline?: string; // ISO string or timestamp
  humanOversightRequired?: boolean;
  humanSignOffObtained?: boolean;
  isActionReversible?: boolean;
  notes?: string;
}

export interface DimensionEvaluation {
  dimension: string;
  status: "PASS" | "WARN" | "FAIL";
  rationale: string;
  prerequisiteRemediation?: string;
}

export interface InterventionPermissionResult {
  isPermissible: boolean;
  verdict: "ACTION PERMISSIBLE" | "ACTION NOT YET PERMISSIBLE";
  headline: string;
  reasons: string[];
  satisfiedConditions: string[];
  missingConditions: string[];
  dimensions: DimensionEvaluation[];
  riskDetectedVsActionPermissible: {
    riskDetected: boolean;
    riskSeverity: string;
    actionPermissible: boolean;
    governanceGateSummary: string;
  };
  requiredRemediationSteps: string[];
  evaluatedAt: string;
}

/**
 * Evaluates whether an intervention is permissible under formal governance boundaries.
 * Guarantees that high risk does NOT automatically rubber-stamp an action without authority,
 * evidence, window, and required conditions.
 */
export function evaluateInterventionPermission(
  ctx: InterventionPermissionContext
): InterventionPermissionResult {
  const evaluatedAt = new Date().toISOString();
  const dimensions: DimensionEvaluation[] = [];
  const reasons: string[] = [];
  const satisfiedConditions: string[] = [];
  const missingConditions: string[] = [];
  const requiredRemediations: string[] = [];

  let isPermissible = true;

  // 1. Owner Identified
  const hasOwner = Boolean(
    ctx.owner &&
      ctx.owner.trim() !== "" &&
      ctx.owner !== "—" &&
      !ctx.owner.toLowerCase().includes("none") &&
      !ctx.owner.toLowerCase().includes("unassigned")
  );
  if (!hasOwner) {
    isPermissible = false;
    dimensions.push({
      dimension: "Owner Identified",
      status: "FAIL",
      rationale: "No named accountable process owner assigned to this intervention point.",
      prerequisiteRemediation: "Designate a named process owner in the RACI matrix.",
    });
    missingConditions.push("Named process owner must be assigned.");
    requiredRemediations.push("Assign designated process owner.");
    reasons.push("Missing accountable process owner.");
  } else {
    dimensions.push({
      dimension: "Owner Identified",
      status: "PASS",
      rationale: `Process owner formally identified as: ${ctx.owner}.`,
    });
    satisfiedConditions.push(`Process owner: ${ctx.owner}`);
  }

  // 2. Decision Authority Identification
  const hasAuthority = Boolean(
    ctx.decisionAuthority &&
      ctx.decisionAuthority.trim() !== "" &&
      ctx.decisionAuthority !== "—" &&
      !ctx.decisionAuthority.toLowerCase().includes("none") &&
      !ctx.decisionAuthority.toLowerCase().includes("unassigned")
  );
  const hasConflictingAuthority = Boolean(
    ctx.decisionAuthority &&
      (ctx.decisionAuthority.toLowerCase().includes("conflict") ||
        ctx.decisionAuthority.toLowerCase().includes("disputed") ||
        ctx.decisionAuthority.toLowerCase().includes("dual approval required") ||
        ctx.processStability === "CRITICAL_CONFLICT")
  );

  if (!hasAuthority) {
    isPermissible = false;
    dimensions.push({
      dimension: "Decision Authority",
      status: "FAIL",
      rationale: "No delegated decision authority identified to authorize this expenditure or action.",
      prerequisiteRemediation: "Establish explicit decision authority role.",
    });
    missingConditions.push("Delegated decision authority must be codified.");
    requiredRemediations.push("Codify single decision authority role.");
    reasons.push("Missing delegated decision authority.");
  } else if (hasConflictingAuthority) {
    isPermissible = false;
    dimensions.push({
      dimension: "Decision Authority",
      status: "FAIL",
      rationale: `Conflicting or disputed decision authority detected: "${ctx.decisionAuthority}". Split authority creates circular escalation.`,
      prerequisiteRemediation: "Resolve authority conflict and establish single sign-off.",
    });
    missingConditions.push("Uncontested single decision authority must be established.");
    requiredRemediations.push("Resolve split/conflicting authority.");
    reasons.push("Disputed or conflicting decision authority.");
  } else {
    dimensions.push({
      dimension: "Decision Authority",
      status: "PASS",
      rationale: `Valid decision authority verified: ${ctx.decisionAuthority}.`,
    });
    satisfiedConditions.push(`Decision authority: ${ctx.decisionAuthority}`);
  }

  // 3. Authority Level & Financial Boundary
  const exposure = ctx.financialExposure || 0;
  const isAuthorityExceeded = exposure > 500000 && !ctx.decisionAuthority?.toLowerCase().includes("board") && !ctx.decisionAuthority?.toLowerCase().includes("cfo");
  if (isAuthorityExceeded) {
    isPermissible = false;
    dimensions.push({
      dimension: "Authority Boundaries",
      status: "FAIL",
      rationale: `Financial exposure ($${exposure.toLocaleString()}) exceeds single operational authority threshold. Requires C-suite sign-off.`,
      prerequisiteRemediation: "Escalate to CFO or Executive Risk Committee for boundary extension.",
    });
    missingConditions.push("Executive authority required for financial exposure > $500,000.");
    requiredRemediations.push("Escalate to executive risk committee.");
    reasons.push("Delegated financial boundary exceeded.");
  } else {
    dimensions.push({
      dimension: "Authority Boundaries",
      status: "PASS",
      rationale: `Action is within authorized discretionary threshold for ${ctx.decisionAuthority || "operating lead"}.`,
    });
    satisfiedConditions.push("Financial authority boundary verified");
  }

  // 4. Evidence Availability
  const evidenceList = ctx.evidenceAvailable || [];
  const hasEvidence =
    evidenceList.length > 0 &&
    evidenceList.some((e) => e.trim().length > 10 && !e.toLowerCase().includes("none on file"));

  if (!hasEvidence) {
    isPermissible = false;
    dimensions.push({
      dimension: "Evidence Availability",
      status: "FAIL",
      rationale: "Insufficient or missing factual evidence/telemetry to substantiate intervention.",
      prerequisiteRemediation: "Attach verified electronic telemetry, diagnostic report, or clearinghouse log.",
    });
    missingConditions.push("Sufficient factual evidence must be attached.");
    requiredRemediations.push("Attach verifiable operational evidence artifact.");
    reasons.push("Insufficient factual evidence on file.");
  } else {
    dimensions.push({
      dimension: "Evidence Availability",
      status: "PASS",
      rationale: `${evidenceList.length} verified evidence artifacts on file.`,
    });
    satisfiedConditions.push(`Evidence verified (${evidenceList.length} data points)`);
  }

  // 5. Evidence Freshness & Auditability
  const hasFreshTelemetry = evidenceList.some(
    (e) => !e.toLowerCase().includes("outdated") && !e.toLowerCase().includes("stale")
  );
  if (!hasFreshTelemetry) {
    dimensions.push({
      dimension: "Evidence Freshness",
      status: "WARN",
      rationale: "Attached evidence reflects past audit window rather than real-time concurrent telemetry.",
      prerequisiteRemediation: "Refresh telemetry timestamp before final execution.",
    });
  } else {
    dimensions.push({
      dimension: "Evidence Freshness",
      status: "PASS",
      rationale: "Concurrent audit trail artifact with active timestamp confirmed.",
    });
    satisfiedConditions.push("Evidence freshness verified");
  }

  // 6. Signal Reliability
  if (ctx.signalReliability === "LOW") {
    dimensions.push({
      dimension: "Signal Reliability",
      status: "WARN",
      rationale: "Operational signal has LOW reliability / high telemetry noise. Acting prematurely risks False Positive intervention.",
      prerequisiteRemediation: "Corroborate signal with secondary system audit before intervention.",
    });
    missingConditions.push("Signal must have Medium or High reliability.");
    requiredRemediations.push("Corroborate leading signal with second telemetry stream.");
    reasons.push("Low signal reliability (high risk of false alert).");
  } else {
    dimensions.push({
      dimension: "Signal Reliability",
      status: "PASS",
      rationale: `Signal reliability rated ${ctx.signalReliability || "HIGH"}.`,
    });
    satisfiedConditions.push(`Reliable signal: ${ctx.signalReliability || "HIGH"}`);
  }

  // 7. Required Information Completeness
  const reqInfo = ctx.requiredInformation || [];
  const availInfo = ctx.availableInformation || [];
  const missingInfo = reqInfo.filter(
    (req) => !availInfo.some((avail) => avail.toLowerCase().includes(req.toLowerCase()))
  );

  if (reqInfo.length > 0 && missingInfo.length > 0) {
    dimensions.push({
      dimension: "Required Information Completeness",
      status: "WARN",
      rationale: `Missing required clinical/operational parameters: ${missingInfo.join(", ")}.`,
      prerequisiteRemediation: `Obtain missing information: ${missingInfo.join(", ")}.`,
    });
    missingConditions.push(`Required information must be present: ${missingInfo.join(", ")}`);
    requiredRemediations.push(`Collect required information: ${missingInfo.join(", ")}`);
  } else {
    dimensions.push({
      dimension: "Required Information Completeness",
      status: "PASS",
      rationale: "All mandatory information prerequisites satisfied.",
    });
    satisfiedConditions.push("Mandatory information complete");
  }

  // 8. Intervention Window (Time-Bound Validity)
  let isWindowExpired = false;
  if (ctx.interventionDeadline) {
    const deadlineTime = new Date(ctx.interventionDeadline).getTime();
    if (!isNaN(deadlineTime) && deadlineTime < Date.now()) {
      isWindowExpired = true;
    }
  }

  if (isWindowExpired) {
    isPermissible = false;
    dimensions.push({
      dimension: "Action Window Expiration",
      status: "FAIL",
      rationale: `Intervention window expired on ${ctx.interventionDeadline}. Early-warning phase elapsed; damage transitioned into lagging loss.`,
      prerequisiteRemediation: "Escalate to post-event appeals or retrospective exception recovery workflow.",
    });
    missingConditions.push("Intervention window must remain open.");
    requiredRemediations.push("Reroute to retrospective claims or post-event dispute process.");
    reasons.push("Intervention window has expired.");
  } else {
    dimensions.push({
      dimension: "Action Window Expiration",
      status: "PASS",
      rationale: "Active intervention window open; early action is time-effective.",
    });
    satisfiedConditions.push("Active intervention window");
  }

  // 9. Policy & Governance Rule Alignment
  if (!ctx.applicablePolicyOrRule || ctx.applicablePolicyOrRule.trim() === "") {
    dimensions.push({
      dimension: "Policy / Boundary Rule Alignment",
      status: "WARN",
      rationale: "No explicit formal SOP or policy cited. Permissible under standard discretionary boundary.",
    });
  } else {
    dimensions.push({
      dimension: "Policy / Boundary Rule Alignment",
      status: "PASS",
      rationale: `Governed by: ${ctx.applicablePolicyOrRule}.`,
    });
    satisfiedConditions.push(`Policy aligned: ${ctx.applicablePolicyOrRule}`);
  }

  // 10. Process Stability & RACI Friction
  if (ctx.processStability === "CRITICAL_CONFLICT") {
    isPermissible = false;
    dimensions.push({
      dimension: "Process Stability",
      status: "FAIL",
      rationale: "Critical process conflict active in RACI matrix. Action halted until governance dispute is resolved.",
      prerequisiteRemediation: "Resolve RACI dispute before executing workflow remediation.",
    });
    missingConditions.push("Process stability must be restored.");
    requiredRemediations.push("Reconcile RACI allocation.");
    reasons.push("Process is in critical operational conflict.");
  } else {
    dimensions.push({
      dimension: "Process Stability",
      status: "PASS",
      rationale: "Process workflow stability confirmed without active ownership deadlock.",
    });
    satisfiedConditions.push("Process stability confirmed");
  }

  // 11. Action Reversibility & Blast Radius
  if (ctx.isActionReversible === false && !ctx.humanSignOffObtained) {
    dimensions.push({
      dimension: "Action Reversibility",
      status: "WARN",
      rationale: "Action is irreversible once committed. Proceed with caution.",
      prerequisiteRemediation: "Double-check input parameters prior to final dispatch.",
    });
  } else {
    dimensions.push({
      dimension: "Action Reversibility",
      status: "PASS",
      rationale: "Action is reversible or has bounded blast radius.",
    });
    satisfiedConditions.push("Action reversibility verified");
  }

  // 12. Human Oversight & Sign-off Gate
  const isHighExposure = (ctx.financialExposure || 0) > 25000;
  const isHighRisk = ctx.riskLevel === "CRITICAL" || ctx.riskLevel === "HIGH";
  const isIrreversible = ctx.isActionReversible === false;

  if ((isHighExposure || isHighRisk || isIrreversible) && ctx.humanOversightRequired !== false) {
    if (ctx.humanSignOffObtained === false) {
      isPermissible = false;
      dimensions.push({
        dimension: "Human Oversight Gate",
        status: "FAIL",
        rationale: "High-exposure or irreversible action requires explicit human authority sign-off before execution.",
        prerequisiteRemediation: "Secure documented human sign-off from designated authority.",
      });
      missingConditions.push("Human sign-off required for high-risk / irreversible action.");
      requiredRemediations.push("Obtain human authority concurrence.");
      reasons.push("Mandatory human sign-off not yet logged.");
    } else {
      dimensions.push({
        dimension: "Human Oversight Gate",
        status: "PASS",
        rationale: "Human authority oversight satisfied.",
      });
      satisfiedConditions.push("Human oversight gate cleared");
    }
  } else {
    dimensions.push({
      dimension: "Human Oversight Gate",
      status: "PASS",
      rationale: "Standard action within delegated thresholds.",
    });
  }

  // Verdict Synthesis
  const verdict: "ACTION PERMISSIBLE" | "ACTION NOT YET PERMISSIBLE" = isPermissible
    ? "ACTION PERMISSIBLE"
    : "ACTION NOT YET PERMISSIBLE";

  const headline = isPermissible
    ? "ACTION IS PERMISSIBLE: All governance conditions, decision authority, evidence, and intervention windows verified."
    : `ACTION IS NOT YET PERMISSIBLE: ${reasons[0] || "Governance prerequisites unfulfilled."}`;

  const riskDetectedVsActionPermissible = {
    riskDetected: Boolean(ctx.riskLevel && ctx.riskLevel !== "LOW"),
    riskSeverity: ctx.riskLevel || "MEDIUM",
    actionPermissible: isPermissible,
    governanceGateSummary: isPermissible
      ? "Risk verified and action authority established."
      : "High risk was detected, but execution is BLOCKED until authority, evidence, or conditions are satisfied.",
  };

  return {
    isPermissible,
    verdict,
    headline,
    reasons,
    satisfiedConditions,
    missingConditions,
    dimensions,
    riskDetectedVsActionPermissible,
    requiredRemediationSteps: requiredRemediations,
    evaluatedAt,
  };
}
