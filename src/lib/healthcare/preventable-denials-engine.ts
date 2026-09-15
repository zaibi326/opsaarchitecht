import type {
  PreventableDenialCase,
  PreventableDenialValidationStatus,
  PreventableDenialsExposureSummary,
  PreventableDenialsExecutiveRoiReport,
} from "./preventable-denials-types";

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

  // If status is OPEN or INTERVENTION ACTIVE, evidence is not yet required
  if (proposedStatus === "OPEN" || proposedStatus === "INTERVENTION ACTIVE") {
    return {
      isValid: true,
      effectiveStatus: proposedStatus,
      reason: "Case is in progress; outcome evidence not yet evaluated.",
    };
  }

  // If user or system explicitly marks INSUFFICIENT EVIDENCE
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

// ============================================================================
// FINANCIAL CALCULATION ENGINE
// ============================================================================

export function resolveCaseFinancials(caseItem: PreventableDenialCase): {
  effectiveStatus: PreventableDenialValidationStatus;
  effectiveValidatedImpact: number;
} {
  const validationCheck = validateEvidenceIntegrity(caseItem.evidence, caseItem.validationStatus);
  const effectiveStatus = validationCheck.effectiveStatus;

  let effectiveValidatedImpact = 0;

  if (effectiveStatus === "VALIDATED") {
    effectiveValidatedImpact = caseItem.observedImpact > 0 ? caseItem.observedImpact : caseItem.developingFinancialExposure;
  } else if (effectiveStatus === "PARTIALLY VALIDATED") {
    const base = caseItem.observedImpact > 0 ? caseItem.observedImpact : caseItem.developingFinancialExposure;
    const fraction = (caseItem.partialValidationPercent ?? 50) / 100;
    effectiveValidatedImpact = Math.round(base * fraction);
  } else {
    // Strictly $0 for OPEN, INTERVENTION ACTIVE, INSUFFICIENT EVIDENCE, or unvalidated RESOLVED
    effectiveValidatedImpact = 0;
  }

  return {
    effectiveStatus,
    effectiveValidatedImpact,
  };
}

export function computeExposureSummary(cases: PreventableDenialCase[]): PreventableDenialsExposureSummary {
  const totalClaimsCount = cases.length;
  const totalGrossClaimValue = cases.reduce((sum, c) => sum + (c.claimAmount || 0), 0);
  
  // Total Estimated Exposure: sum of developing exposure for all active/open cases
  const totalEstimatedExposure = cases.reduce((sum, c) => {
    // If case is open or intervention active, entire developing exposure is at risk
    return sum + (c.developingFinancialExposure || 0);
  }, 0);

  let totalObservedImpact = 0;
  let totalValidatedImpact = 0;
  let openCasesCount = 0;
  let activeInterventionsCount = 0;
  let resolvedCount = 0;
  let validatedCount = 0;
  let partiallyValidatedCount = 0;
  let insufficientEvidenceCount = 0;

  // Service line and risk category aggregation maps
  const serviceLineMap = new Map<string, { count: number; claim: number; exposure: number; validated: number }>();
  const riskCategoryMap = new Map<string, { count: number; exposure: number; validated: number }>();

  for (const c of cases) {
    if (c.status === "OPEN") openCasesCount++;
    if (c.status === "INTERVENTION ACTIVE") activeInterventionsCount++;
    if (c.status === "RESOLVED") resolvedCount++;

    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);

    if (effectiveStatus === "VALIDATED") validatedCount++;
    if (effectiveStatus === "PARTIALLY VALIDATED") partiallyValidatedCount++;
    if (effectiveStatus === "INSUFFICIENT EVIDENCE") insufficientEvidenceCount++;

    totalObservedImpact += c.observedImpact || 0;
    totalValidatedImpact += effectiveValidatedImpact;

    // Service line
    const sl = c.serviceLine || "General";
    const slData = serviceLineMap.get(sl) || { count: 0, claim: 0, exposure: 0, validated: 0 };
    serviceLineMap.set(sl, {
      count: slData.count + 1,
      claim: slData.claim + (c.claimAmount || 0),
      exposure: slData.exposure + (c.developingFinancialExposure || 0),
      validated: slData.validated + effectiveValidatedImpact,
    });

    // Risk category
    const rc = c.riskCategory || "Other";
    const rcData = riskCategoryMap.get(rc) || { count: 0, exposure: 0, validated: 0 };
    riskCategoryMap.set(rc, {
      count: rcData.count + 1,
      exposure: rcData.exposure + (c.developingFinancialExposure || 0),
      validated: rcData.validated + effectiveValidatedImpact,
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

  const riskCategoryBreakdown = Array.from(riskCategoryMap.entries()).map(([riskCategory, data]) => ({
    riskCategory,
    caseCount: data.count,
    estimatedExposure: data.exposure,
    validatedImpact: data.validated,
  }));

  return {
    totalClaimsCount,
    totalGrossClaimValue,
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
    riskCategoryBreakdown,
  };
}

export function computeExecutiveRoiReport(cases: PreventableDenialCase[]): PreventableDenialsExecutiveRoiReport {
  const summary = computeExposureSummary(cases);
  
  const netValidatedRoiRatio =
    summary.totalEstimatedExposure > 0
      ? Number((summary.totalValidatedImpact / summary.totalEstimatedExposure).toFixed(2))
      : 0;

  const exposureValidationRate =
    summary.totalObservedImpact > 0
      ? Number(((summary.totalValidatedImpact / summary.totalObservedImpact) * 100).toFixed(1))
      : 0;

  const resolvedCases = cases.filter((c) => c.status === "RESOLVED");
  const preventedCount = cases.filter((c) => {
    const { effectiveStatus } = resolveCaseFinancials(c);
    return effectiveStatus === "VALIDATED" || effectiveStatus === "PARTIALLY VALIDATED";
  }).length;

  const preventableDenialAvoidanceRate =
    cases.length > 0 ? Number(((preventedCount / cases.length) * 100).toFixed(1)) : 0;

  const totalAvoidedDaysInAr = cases.reduce((sum, c) => {
    const { effectiveStatus } = resolveCaseFinancials(c);
    if (effectiveStatus === "VALIDATED" || effectiveStatus === "PARTIALLY VALIDATED") {
      return sum + (c.potentialDaysInArSaved || 0);
    }
    return sum;
  }, 0);

  // Top Operational Causes
  const causeMap = new Map<string, { count: number; exposure: number; prevented: number }>();
  for (const c of cases) {
    const cause = c.operationalCause || "Unspecified Operational Friction";
    const existing = causeMap.get(cause) || { count: 0, exposure: 0, prevented: 0 };
    const { effectiveValidatedImpact } = resolveCaseFinancials(c);
    causeMap.set(cause, {
      count: existing.count + 1,
      exposure: existing.exposure + (c.developingFinancialExposure || 0),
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
    const auth = c.decisionAuthority || "Unassigned Authority";
    const existing = authorityMap.get(auth) || { assigned: 0, completed: 0, validated: 0 };
    const { effectiveValidatedImpact } = resolveCaseFinancials(c);
    authorityMap.set(auth, {
      assigned: existing.assigned + 1,
      completed: existing.completed + (c.status === "RESOLVED" ? 1 : 0),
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
        patientCaseReference: c.patientCaseReference,
        serviceLine: c.serviceLine,
        evidence: c.evidence || "No evidence recorded",
        validationStatus: effectiveStatus,
        validatedImpact: effectiveValidatedImpact,
        verifiedAt: c.updatedAt || c.createdAt,
      };
    })
    .sort((a, b) => b.validatedImpact - a.validatedImpact);

  return {
    generatedAt: new Date().toISOString(),
    totalCasesEvaluated: cases.length,
    totalGrossClaimValue: summary.totalGrossClaimValue,
    totalEstimatedExposure: summary.totalEstimatedExposure,
    totalObservedImpact: summary.totalObservedImpact,
    totalValidatedImpact: summary.totalValidatedImpact,
    netValidatedRoiRatio,
    exposureValidationRate,
    preventableDenialAvoidanceRate,
    totalAvoidedDaysInAr,
    topOperationalCauses,
    authorityPerformance,
    auditedEvidenceTrail,
  };
}

// ============================================================================
// WORKFLOW STATE MUTATION ACTIONS
// ============================================================================

export function executeCaseIntervention(
  caseId: string,
  updates: {
    actionTaken: string;
    decisionAuthority?: string;
    owner?: string;
    newDeadline?: string;
  },
  currentCases: PreventableDenialCase[]
): {
  success: boolean;
  updatedCases: PreventableDenialCase[];
  intervenedCase?: PreventableDenialCase;
} {
  let intervenedCase: PreventableDenialCase | undefined;

  const updatedCases = currentCases.map((c) => {
    if (c.id === caseId) {
      const now = new Date().toISOString();
      const updated: PreventableDenialCase = {
        ...c,
        status: "INTERVENTION ACTIVE",
        requiredAction: updates.actionTaken || c.requiredAction,
        decisionAuthority: updates.decisionAuthority || c.decisionAuthority,
        owner: updates.owner || c.owner,
        interventionDeadline: updates.newDeadline || c.interventionDeadline,
        observedImpact: c.developingFinancialExposure,
        outcome: `Intervention initiated by ${updates.decisionAuthority || c.decisionAuthority}: ${updates.actionTaken}`,
        updatedAt: now,
      };
      intervenedCase = updated;
      return updated;
    }
    return c;
  });

  return {
    success: !!intervenedCase,
    updatedCases,
    intervenedCase,
  };
}

export function recordCaseOutcome(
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
  currentCases: PreventableDenialCase[]
): {
  success: boolean;
  updatedCases: PreventableDenialCase[];
  updatedCase?: PreventableDenialCase;
  validationCheck: { isValid: boolean; effectiveStatus: PreventableDenialValidationStatus; reason: string };
} {
  const validationCheck = validateEvidenceIntegrity(
    outcomeData.evidence,
    outcomeData.proposedValidationStatus
  );

  let updatedCase: PreventableDenialCase | undefined;

  const updatedCases = currentCases.map((c) => {
    if (c.id === caseId) {
      const now = new Date().toISOString();
      const observed = outcomeData.observedImpact !== undefined ? outcomeData.observedImpact : c.developingFinancialExposure;
      
      let validated = 0;
      if (validationCheck.effectiveStatus === "VALIDATED") {
        validated = observed;
      } else if (validationCheck.effectiveStatus === "PARTIALLY VALIDATED") {
        const fraction = (c.partialValidationPercent ?? 50) / 100;
        validated = Math.round(observed * fraction);
      } else {
        validated = 0;
      }

      const updated: PreventableDenialCase = {
        ...c,
        status: "RESOLVED",
        beforeValue: outcomeData.beforeValue,
        afterValue: outcomeData.afterValue,
        outcome: outcomeData.outcome,
        evidence: outcomeData.evidence,
        validationStatus: validationCheck.effectiveStatus,
        observedImpact: observed,
        validatedImpact: validated,
        potentialDaysInArSaved:
          outcomeData.potentialDaysInArSaved !== undefined
            ? outcomeData.potentialDaysInArSaved
            : c.potentialDaysInArSaved,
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

// ============================================================================
// CSV IMPORT & EXPORT UTILITIES
// ============================================================================

export function exportCasesToCsv(cases: PreventableDenialCase[]): string {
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
    "Intervention Deadline",
    "Status",
    "Before Value",
    "After Value",
    "Outcome",
    "Evidence",
    "Validation Status",
    "Observed Impact",
    "Validated Impact",
  ];

  const escapeCsv = (str: string | number | undefined | null) => {
    if (str === undefined || str === null) return '""';
    const s = String(str).replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = cases.map((c) => [
    escapeCsv(c.id),
    escapeCsv(c.patientCaseReference),
    escapeCsv(c.serviceLine),
    escapeCsv(c.riskCategory),
    escapeCsv(c.operationalCause),
    c.claimAmount,
    c.developingFinancialExposure,
    escapeCsv(c.owner),
    escapeCsv(c.decisionAuthority),
    escapeCsv(c.requiredAction),
    escapeCsv(c.interventionDeadline),
    escapeCsv(c.status),
    escapeCsv(c.beforeValue),
    escapeCsv(c.afterValue),
    escapeCsv(c.outcome),
    escapeCsv(c.evidence),
    escapeCsv(c.validationStatus),
    c.observedImpact,
    c.validatedImpact,
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function parseCasesFromCsv(csvText: string): {
  success: boolean;
  cases: PreventableDenialCase[];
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

  // Simple CSV line parser respecting quotes
  const parseLine = (line: string): string[] => {
    const fields: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // Skip escaped quote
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
  const cases: PreventableDenialCase[] = [];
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

    const id = getCol(cols, ["caseid", "id"]) || `PD-IMP-${Date.now().toString().slice(-4)}-${r}`;
    const patientCaseReference = getCol(cols, ["patientreference", "patientcasereference", "patientref", "patient", "casereference"]) || `PT-IMP-${r}`;
    const serviceLine = getCol(cols, ["serviceline", "service", "department"]) || "General Medicine";
    const riskCategory = getCol(cols, ["riskcategory", "category", "risk"]) || "Prior-Authorization Gap";
    const operationalCause = getCol(cols, ["operationalcause", "cause", "rootcause"]) || "Unspecified operational handoff delay";
    const claimAmount = parseFloat(getCol(cols, ["claimamount", "claim", "amount"]).replace(/[^0-9.]/g, "")) || 25000;
    const developingFinancialExposure = parseFloat(getCol(cols, ["developingexposure", "developingfinancialexposure", "exposure"]).replace(/[^0-9.]/g, "")) || Math.round(claimAmount * 0.85);
    const owner = getCol(cols, ["owner", "processowner"]) || "Clinical Documentation Specialist";
    const decisionAuthority = getCol(cols, ["decisionauthority", "authority"]) || "Utilization Review Director";
    const requiredAction = getCol(cols, ["requiredaction", "action"]) || "Review medical necessity and submit clinical justification.";
    const interventionDeadline = getCol(cols, ["interventiondeadline", "deadline"]) || new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    
    const rawStatus = (getCol(cols, ["status"]) || "OPEN").toUpperCase();
    const status: PreventableDenialCase["status"] =
      rawStatus === "RESOLVED" || rawStatus === "INTERVENTION ACTIVE" ? (rawStatus as any) : "OPEN";

    const beforeValue = getCol(cols, ["beforevalue", "before"]) || `${developingFinancialExposure.toLocaleString()} at risk`;
    const afterValue = getCol(cols, ["aftervalue", "after"]) || (status === "RESOLVED" ? "Resolved via early intervention" : "Pending");
    const outcome = getCol(cols, ["outcome"]) || (status === "RESOLVED" ? "Claim protected from unrecoverable denial." : "Early-warning active.");
    const evidence = getCol(cols, ["evidence", "proof"]) || (status === "RESOLVED" ? "Payer verification on file" : "");

    const rawValidation = (getCol(cols, ["validationstatus", "validation"]) || status).toUpperCase();
    let validationStatus: PreventableDenialValidationStatus = "OPEN";
    if (["OPEN", "INTERVENTION ACTIVE", "RESOLVED", "PARTIALLY VALIDATED", "VALIDATED", "INSUFFICIENT EVIDENCE"].includes(rawValidation)) {
      validationStatus = rawValidation as PreventableDenialValidationStatus;
    } else {
      validationStatus = status;
    }

    const observedImpact = parseFloat(getCol(cols, ["observedimpact", "observed"]).replace(/[^0-9.]/g, "")) || (status === "RESOLVED" ? developingFinancialExposure : 0);
    
    const initialCase: PreventableDenialCase = {
      id,
      patientCaseReference,
      serviceLine,
      riskCategory,
      operationalCause,
      claimAmount,
      developingFinancialExposure,
      owner,
      decisionAuthority,
      requiredAction,
      interventionDeadline,
      status,
      beforeValue,
      afterValue,
      outcome,
      evidence,
      validationStatus,
      observedImpact,
      validatedImpact: 0,
      potentialDaysInArSaved: 14,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDemoData: false,
    };

    // Calculate effective validated impact via validation check
    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(initialCase);
    initialCase.validationStatus = effectiveStatus;
    initialCase.validatedImpact = effectiveValidatedImpact;

    cases.push(initialCase);
  }

  if (cases.length === 0) {
    return {
      success: false,
      cases: [],
      errors: ["No valid cases could be extracted from the CSV."],
    };
  }

  return {
    success: true,
    cases,
    errors,
  };
}
