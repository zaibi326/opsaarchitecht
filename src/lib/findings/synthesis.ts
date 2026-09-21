import { OperationalFinding, FollowThroughMilestone, FindingAuditEntry, AttentionCategory, FindingSeverity } from "./types";

export function createMilestonesForFinding(createdDateStr?: string): FollowThroughMilestone[] {
  const base = createdDateStr ? new Date(createdDateStr) : new Date();
  
  const d0 = new Date(base);
  const d30 = new Date(base);
  d30.setDate(d30.getDate() + 30);
  const d60 = new Date(base);
  d60.setDate(d60.getDate() + 60);
  const d90 = new Date(base);
  d90.setDate(d90.getDate() + 90);

  return [
    {
      targetDay: 0,
      name: "Baseline",
      dueDate: d0.toISOString().split("T")[0],
      status: "COMPLETED",
      evidenceNotes: "Initial operational baseline captured from active diagnostic audit and process metrics.",
      metricSnapshot: "Baseline established",
    },
    {
      targetDay: 30,
      name: "Progress Check",
      dueDate: d30.toISOString().split("T")[0],
      status: "ON_TRACK",
      evidenceNotes: "Verify owner appointment, decision right codification, and initial workflow intervention.",
      metricSnapshot: "Leading indicators underway",
    },
    {
      targetDay: 60,
      name: "Outcome Validation",
      dueDate: d60.toISOString().split("T")[0],
      status: "PENDING",
      evidenceNotes: "Measure real-floor performance against target outcome; calculate variance.",
      metricSnapshot: "Lagging indicator audit",
    },
    {
      targetDay: 90,
      name: "Learning / Reassessment",
      dueDate: d90.toISOString().split("T")[0],
      status: "PENDING",
      evidenceNotes: "Institutionalize learning into standard operating rules or automation boundaries.",
      metricSnapshot: "Permanent policy adjustment",
    },
  ];
}

export function createAuditEntry(
  actor: string,
  action: string,
  notes?: string,
  fieldChanged?: string,
  previousValue?: string,
  newValue?: string,
): FindingAuditEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    notes,
    fieldChanged,
    previousValue,
    newValue,
  };
}

export function synthesizeOperationalFindings(
  orgIdOrDbState: any,
  bottlenecksParam: any[] = [],
  ownershipParam: any[] = [],
  diagnosticsParam: any[] = [],
  interventionsParam: any[] = [],
): OperationalFinding[] {
  let organizationId = "default-org";
  let bottlenecks = bottlenecksParam;
  let ownership = ownershipParam;
  let diagnostics = diagnosticsParam;
  let interventions = interventionsParam;

  if (typeof orgIdOrDbState === "object" && orgIdOrDbState !== null) {
    organizationId = orgIdOrDbState.organizationId || orgIdOrDbState.company?.name || "default-org";
    bottlenecks = orgIdOrDbState.bottlenecks || bottlenecks;
    ownership = orgIdOrDbState.ownership || ownership;
    diagnostics = orgIdOrDbState.diagnostics || diagnostics;
    interventions = orgIdOrDbState.interventions || interventions;
  } else if (typeof orgIdOrDbState === "string") {
    organizationId = orgIdOrDbState;
  }

  const findings: OperationalFinding[] = [];
  const nowStr = new Date().toISOString();

  // Detect industry context from data
  const isHospitality =
    bottlenecks.some((b) => (b.title || "").toLowerCase().includes("shift") || (b.title || "").toLowerCase().includes("guest") || (b.title || "").toLowerCase().includes("table")) ||
    ownership.some((o) => (o.step || "").toLowerCase().includes("shift") || (o.step || "").toLowerCase().includes("guest") || (o.step || "").toLowerCase().includes("kitchen"));
  const operatingContext = isHospitality ? "Hospitality" : "Core Enterprise";

  // 1. Synthesize from Bottlenecks
  bottlenecks.forEach((b, idx) => {
    const isCritical = b.priority === "High";
    const category: AttentionCategory = isCritical ? "RECURRING_BOTTLENECK" : "HIGH_COST_OF_INACTION";
    const severity: FindingSeverity = isCritical ? "Critical" : "High";
    const costAnnual = isCritical ? 72000 : 34000;

    findings.push({
      id: `FIND-BOT-${idx + 1}`,
      title: b.title,
      organizationId,
      sourceEvidence: `Diagnostic Bottleneck detected: "${b.title}". Root cause: ${b.rootCause || "Operational execution friction"}. Impact rating: ${b.impact}. Priority: ${b.priority}.`,
      source: `Bottleneck Diagnostic Engine (ID: ${b.id || idx + 1})`,
      operatingContext,
      process: b.title.split(" - ")[0] || "Operations",
      signal: `Recurring Bottleneck [${b.priority}]: ${b.title}`,
      category,
      severity,
      businessImpact: b.impact || "Prolonged cycle times, manual workarounds, and unbudgeted operational friction.",
      owner: isHospitality ? "General Manager / Floor Operations Lead" : "Head of Operations",
      decisionOwner: isHospitality ? "Operations Director" : "Chief Operating Officer",
      decisionRight: "Full authority to adjust operational procedures, reallocate shift capacity, and deploy remediation steps.",
      requiredAction: b.recommendation || `Implement structured triage, assign execution lead, and clear ${b.title}.`,
      status: b.resolved ? "VALIDATED" : isCritical ? "DECISION_REQUIRED" : "ACTION_IN_PROGRESS",
      dueDate: new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString().split("T")[0],
      layer: "Layer 1 — Process Reality",
      readinessImpact: isCritical ? "BLOCKER" : "HIGH",
      escalationState: {
        isEscalated: isCritical,
        escalatedToRole: isCritical ? "COO / Board Ops Committee" : undefined,
        escalationThreshold: "Operational SLA exceeded by > 48 hours or cost variance > $5,000",
        mandatoryHumanBoundary: "Manual approval required for any process deviation above $2,500 exposure",
        unresolvedConsequence: "Continued loss of operational throughput and cascading team churn",
      },
      targetOutcome: `Reduce cycle time variance in ${b.title} by at least 35% within 60 days.`,
      validationStatus: b.resolved ? "VALIDATED" : "BASELINE_CAPTURED",
      milestones: createMilestonesForFinding(nowStr),
      sourceBottleneckId: b.id,
      costOfInactionAnnual: costAnnual,
      createdAt: nowStr,
      updatedAt: nowStr,
      auditHistory: [
        createAuditEntry(
          "Diagnostic Engine",
          "Finding Synthesized from Operational Reality",
          `Captured from active bottleneck "${b.title}". Priority: ${b.priority}.`,
        ),
      ],
    });
  });

  // 2. Synthesize from Ownership / RACI Gaps
  ownership.forEach((o, idx) => {
    const hasIssue = o.issue && o.issue !== "none";
    const missingAccountable = !o.accountable || o.accountable === "—" || !o.decisionOwner || o.decisionOwner === "—";
    const missingResponsible = !o.responsible || o.responsible === "—" || !o.processOwner || o.processOwner === "—";

    if (hasIssue || missingAccountable || missingResponsible) {
      const isConflict = hasIssue && (o.issue.includes("split") || o.issue.includes("conflict") || o.issue.includes("multiple"));
      const category: AttentionCategory = isConflict
        ? "DECISION_CONFLICT"
        : missingAccountable
        ? "UNCLEAR_AUTHORITY"
        : "OWNERSHIP_GAP";

      findings.push({
        id: `FIND-OWN-${idx + 1}`,
        title: `RACI Ownership & Decision Right Gap: ${o.step}`,
        organizationId,
        sourceEvidence: `RACI Matrix Audit on "${o.step}": Issue flagged as "${o.issue || 'Missing Accountable Owner'}". Accountable: ${o.accountable || o.decisionOwner || 'None'}, Responsible: ${o.responsible || o.processOwner || 'None'}.`,
        source: `Organizational RACI Governance Engine (${o.step})`,
        operatingContext,
        process: o.step,
        signal: `Governance Risk: ${o.issue || "Unassigned Authority"} on ${o.step}`,
        category,
        severity: "High",
        businessImpact: "Decision paralysis, circular escalations, and unassigned accountability during real operational exceptions.",
        owner: o.responsible !== "—" ? o.responsible : "Department Operations Lead",
        decisionOwner: o.accountable !== "—" ? o.accountable : "Executive Decision Owner",
        decisionRight: "Exclusive authority to resolve handoff exceptions and determine triage sequence without consensus delay.",
        requiredAction: `Formalize single accountable decision owner for "${o.step}" and eliminate split approval loops.`,
        status: "DECISION_REQUIRED",
        dueDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split("T")[0],
        layer: "Layer 2 — Decision & Governance",
        readinessImpact: "BLOCKER",
        escalationState: {
          isEscalated: false,
          escalatedToRole: "VP Operations",
          escalationThreshold: "Disputed decision authority unresolved past 7 business days",
          mandatoryHumanBoundary: "Both department leads must align in writing on single accountable owner",
          unresolvedConsequence: "Repeat finger-pointing and silent process failure during high-volume periods",
        },
        targetOutcome: `Single accountable owner established; zero conflicting approval escalations for ${o.step}.`,
        validationStatus: "NOT_STARTED",
        milestones: createMilestonesForFinding(nowStr),
        sourceOwnershipStep: o.step,
        costOfInactionAnnual: 52000,
        createdAt: nowStr,
        updatedAt: nowStr,
        auditHistory: [
          createAuditEntry(
            "Governance Auditor",
            "Ownership Discrepancy Promoted to Finding",
            `Identified RACI friction on step "${o.step}".`,
          ),
        ],
      });
    }
  });

  // 3. Fallback Synthesized Finding if none generated
  if (findings.length === 0) {
    findings.push({
      id: "FIND-GOV-1",
      title: "Establish Single-Threaded RACI Accountability and SLA Boundaries",
      organizationId,
      sourceEvidence: "Organizational readiness assessment indicates undocumented decision boundaries and missing SLA governance.",
      source: "Baseline Readiness Audit",
      operatingContext,
      process: "Core Operational Governance",
      signal: "Initial Operational Baseline Audit",
      category: "UNCLEAR_AUTHORITY",
      severity: "High",
      businessImpact: "Risk of delayed approvals and lack of operational transparency across departmental handoffs.",
      owner: "Operations Lead",
      decisionOwner: "Chief Operating Officer",
      decisionRight: "Authority to establish and enforce operational decision thresholds across all teams.",
      requiredAction: "Review initial diagnostic outputs, designate accountable process leads, and codify 60-day review cycle.",
      status: "OPEN",
      dueDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split("T")[0],
      layer: "Layer 2 — Decision & Governance",
      readinessImpact: "HIGH",
      escalationState: {
        isEscalated: false,
        escalatedToRole: "CEO",
        escalationThreshold: "Quarterly review uncompleted",
      },
      targetOutcome: "Complete operational RACI and establish recurring weekly attention review cadence.",
      validationStatus: "NOT_STARTED",
      milestones: createMilestonesForFinding(nowStr),
      costOfInactionAnnual: 45000,
      createdAt: nowStr,
      updatedAt: nowStr,
      auditHistory: [
        createAuditEntry("OpsArchitect Core", "Initial Follow-Through Finding Created", "Baseline governance finding initialized."),
      ],
    });
  }

  return findings;
}
