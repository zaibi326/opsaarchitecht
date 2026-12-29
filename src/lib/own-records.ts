import type {
  AccountabilityAuthorityGapItem,
  AutomationCandidateProcess,
  AutomationGateDimension,
  DecisionObject,
  ImpactGraphNode,
  ProcessRealityAssessment,
  SignalAuthorityAlignmentItem,
  StrategyToFrontlineBridge,
} from "./enterprise/types";
import type { DecisionLedgerEntry } from "./decision-intelligence/ledger";

/** Records a team enters, and how they turn into what the pages show. */

/** Names in the workspace state, and the saved list each one comes from. */
export const STATE_LISTS = {
  friction_costs: "friction_costs",
  dependencies: "resilience",
  signals: "signals",
  decisions: "decisions",
  automation_candidates: "automation_candidates",
} as const;

const NOT_FILLED = "Not filled in yet.";
const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ---------------------------------------------------------------- signals

export type OwnSignal = Omit<SignalAuthorityAlignmentItem, "latencyGapHours">;

export const toSignal = (s: OwnSignal): SignalAuthorityAlignmentItem => ({
  ...s,
  latencyGapHours: Math.max(0, Math.round((s.actualResponseTimeHours - s.expectedResponseTimeHours) * 10) / 10),
});

// ---------------------------------------------------------- process reality

export interface OwnProcessStep {
  id: string;
  processName: string;
  department: string;
  stepName: string;
  designedFlow: string;
  actualFlow: string;
  frequency: "Never" | "Rare" | "Occasional" | "Frequent" | "Constant";
  whoCompensates: string;
  whyItHappens: string;
  operationalConsequence: string;
  financialConsequence: number;
  recommendedRemediation: string;
}

/** How far a step strays from the plan, by how often people do it differently. */
export const DIVERGENCE = { Never: 0, Rare: 25, Occasional: 50, Frequent: 75, Constant: 100 } as const;

export function toAssessments(steps: OwnProcessStep[]): ProcessRealityAssessment[] {
  const groups = new Map<string, OwnProcessStep[]>();
  for (const step of steps) {
    const key = step.processName.trim().toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), step]);
  }
  return [...groups.values()].map((group) => {
    const strayed = group.filter((s) => s.frequency !== "Never");
    return {
      processName: group[0].processName,
      department: group.find((s) => s.department)?.department ?? "Not set",
      designedVsActualFrictionScore: Math.round(
        group.reduce((sum, s) => sum + DIVERGENCE[s.frequency], 0) / group.length,
      ),
      stepsCount: group.length,
      unfollowedStepsCount: strayed.length,
      shadowProcessDetected: false,
      keyEmployeeDependencies: [],
      totalAnnualCompensationCost: group.reduce((sum, s) => sum + s.financialConsequence, 0),
      workarounds: strayed.map((s) => ({
        title: s.stepName,
        type: "Manual Workaround" as const,
        compensatedBy: s.whoCompensates,
        trigger: s.whyItHappens,
        costImpact: s.financialConsequence,
      })),
      steps: group.map((s) => ({
        id: s.id,
        stepName: s.stepName,
        designedFlow: s.designedFlow,
        actualFlow: s.actualFlow,
        isCompliant: s.frequency === "Never",
        hasWorkaround: s.frequency !== "Never",
        whoCompensates: s.whoCompensates || NOT_FILLED,
        frequency: s.frequency === "Never" ? "Rare" : s.frequency,
        whyItHappens: s.whyItHappens || NOT_FILLED,
        operationalConsequence: s.operationalConsequence || NOT_FILLED,
        decisionConsequence: "",
        financialConsequence: s.financialConsequence,
        recommendedRemediation: s.recommendedRemediation || NOT_FILLED,
        evidence: { quality: "MEDIUM", confidence: "MEDIUM", type: "Estimated", source: "Entered by your team", assumptions: [] },
      })),
    };
  });
}

// ---------------------------------------------------------------- decisions

/** Entered once and shown on both Decision Intelligence and Governance. */
export interface OwnDecision {
  id: string;
  title: string;
  area: string;
  signal: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  owner: string;
  approver: string;
  goal: string;
  action: string;
  deadline: string;
  informationNeeded: string;
  systemMay: string;
  humanMust: string;
  escalation: string;
  outcomeOwner: string;
  financialRisk: number;
  /** Added after the first release, so older records may not have them. */
  expectedResult?: string;
  delayEffect?: string;
  customerEffect?: string;
}

export const ownerCanApprove = (d: OwnDecision) => same(d.owner, d.approver);

export const toDecisionObject = (d: OwnDecision): DecisionObject => ({
  id: d.id,
  strategicObjective: d.goal || NOT_FILLED,
  operationalSignal: d.signal,
  signalSeverity: d.severity,
  decisionPoint: d.title,
  decisionOwner: d.owner,
  decisionAuthority: d.approver,
  authorityMatch: ownerCanApprove(d),
  requiredInformation: lines(d.informationNeeded).length ? lines(d.informationNeeded) : [NOT_FILLED],
  currentState: "",
  availableOptions: [],
  recommendedAction: d.action || NOT_FILLED,
  riskOfDelay: "",
  riskOfWrongDecision: "",
  downstreamImpact: { customerOrPatient: "", operational: "", financial: d.financialRisk },
  humanOversightRequired: d.humanMust !== "",
  actionDeadline: d.deadline || "Not set",
  timeSensitivity: "WITHIN_48_HOURS",
  outcomeMetric: "",
  evidence: { quality: "MEDIUM", confidence: "MEDIUM", type: "Estimated", source: "Entered by your team", assumptions: [] },
});

export const toDecisionChain = (d: OwnDecision) => ({
  id: d.id,
  decisionTitle: d.title,
  decisionDomain: d.area || "Not set",
  decision: d.title,
  signal: d.signal,
  recommendedAction: d.action || NOT_FILLED,
  decisionOwner: d.owner,
  authorizedActor: d.approver,
  aiAuthority: d.systemMay || NOT_FILLED,
  humanBoundary: d.humanMust || NOT_FILLED,
  escalation: d.escalation || NOT_FILLED,
  accountability: d.outcomeOwner || NOT_FILLED,
});

/** Share of decisions whose owner can also approve them. */
export function ownAlignment(decisions: OwnDecision[], signals: SignalAuthorityAlignmentItem[]) {
  const blocked = decisions.filter((d) => !ownerCanApprove(d));
  const score = Math.round(((decisions.length - blocked.length) / decisions.length) * 100);
  const gaps: AccountabilityAuthorityGapItem[] = blocked.map((d) => ({
    id: d.id,
    role: d.owner,
    accountabilityArea: d.title,
    accountabilityLevel: "HIGH",
    decisionAuthorityLevel: "LOW",
    isMismatched: true,
    operationalRisk: "",
    riskSeverity: d.severity === "LOW" ? "MEDIUM" : d.severity,
    consequence: `${d.owner} owns this decision but has to wait for ${d.approver}.`,
    recommendedGovernanceChange: `Agree a limit up to which ${d.owner} can decide without ${d.approver}.`,
  }));
  return {
    gaps,
    score,
    rating: score < 50 ? "CRITICAL MISALIGNMENT" : score < 75 ? "MODERATE MISALIGNMENT" : "HEALTHY ALIGNMENT",
    totalAuditedRoles: decisions.length,
    mismatchedRolesCount: blocked.length,
    alignedRolesCount: decisions.length - blocked.length,
    avgEscalationLatencyHours: signals.length
      ? Math.round((signals.reduce((sum, s) => sum + s.latencyGapHours, 0) / signals.length) * 10) / 10
      : 0,
    totalCostOfDelayPerDay: signals.reduce((sum, s) => sum + s.costOfDelayPerDay, 0),
    keyGaps: blocked.map((d) => `${d.owner} owns "${d.title}", but ${d.approver} must approve it.`),
  };
}

/** What a business goal means for the person making the decision. Decisions without a goal are left out. */
export function toStrategyBridges(decisions: OwnDecision[], ledger: OwnLedgerEntry[]): StrategyToFrontlineBridge[] {
  return decisions
    .filter((d) => d.goal)
    .map((d) => {
      const learned = ledger.filter((l) => same(l.decision, d.title) && l.learning).at(-1)?.learning;
      const blocked = !ownerCanApprove(d);
      return {
        id: d.id,
        strategicPriority: d.goal,
        strategicContext: d.area,
        operationalSignal: d.signal,
        isLeadingSignal: true,
        decisionPoint: d.title,
        decisionOwnerRole: d.owner,
        decisionAuthorityRequired: blocked ? `${d.approver} has to approve.` : `${d.owner} can approve this alone.`,
        authorityGapIdentified: blocked,
        frontlineAction: d.action || NOT_FILLED,
        measurableOutcome: d.expectedResult || NOT_FILLED,
        feedbackLoop: "",
        learningGenerated: learned || "Nothing learned yet. Record this decision in the ledger and add its result.",
        frontlineQuestionAnswered: `${d.signal} → ${d.owner} decides${blocked ? `, after ${d.approver} approves` : ""}${d.action ? `: ${d.action}` : "."}`,
      };
    });
}

/** One decision followed from what starts it to what it leads to. */
export function toImpactNodes(d: OwnDecision): ImpactGraphNode[] {
  const severity = d.severity.toLowerCase() as ImpactGraphNode["severity"];
  const node = (
    type: ImpactGraphNode["type"],
    label: string,
    description: string | undefined,
    impactMetrics: string,
    actionRequired: string,
  ): ImpactGraphNode => ({
    id: type,
    type,
    label,
    owner: d.owner,
    authority: d.approver,
    severity,
    description: description || NOT_FILLED,
    impactMetrics,
    actionRequired,
  });
  return [
    node("SIGNAL", "What starts it", d.signal, d.severity, "Notice it early."),
    node(
      "DECISION",
      d.title,
      ownerCanApprove(d) ? `${d.owner} can decide alone.` : `${d.owner} owns it, but ${d.approver} must approve.`,
      ownerCanApprove(d) ? "1 person" : "2 people",
      d.action || NOT_FILLED,
    ),
    node("DELAY", "If it is late", d.delayEffect, d.deadline ? `Due: ${d.deadline}` : "No deadline set", d.escalation || NOT_FILLED),
    node("CUSTOMER_PATIENT_IMPACT", "What the customer feels", d.customerEffect, d.severity, "Tell the customer before they ask."),
    node(
      "FINANCIAL_IMPACT",
      "Money at risk",
      d.financialRisk > 0 ? "Your team's own estimate." : undefined,
      d.financialRisk > 0 ? `$${d.financialRisk.toLocaleString()}` : "Not estimated",
      "Check this figure after the decision is made.",
    ),
    node("OUTCOME", "Result you expect", d.expectedResult, "Goal", d.outcomeOwner ? `${d.outcomeOwner} answers for the result.` : NOT_FILLED),
  ];
}

// ----------------------------------------------------------------- ledger

/** A decision that was made. Everything except the result is fixed once saved. */
export interface OwnLedgerEntry {
  id: string;
  recordedAt: string;
  decision: string;
  context: string;
  madeBy: string;
  approvedBy: string;
  action: string;
  knownFacts: string;
  rule: string;
  risk: string;
  financialRisk: number;
  actualAction: string;
  outcome: string;
  evidence: string;
  learning: string;
  followUp: string;
}

export const LEDGER_RESULT_FIELDS = ["actualAction", "outcome", "evidence", "learning", "followUp"] as const;

/** Throws if a saved ledger entry was removed or changed in anything but its result. */
export function assertLedgerKept(before: OwnLedgerEntry[], after: OwnLedgerEntry[]) {
  const fixed = (e: OwnLedgerEntry) =>
    JSON.stringify(
      Object.entries(e)
        .filter(([key]) => !(LEDGER_RESULT_FIELDS as readonly string[]).includes(key))
        .sort(([a], [b]) => (a < b ? -1 : 1)),
    );
  for (const old of before) {
    const now = after.find((e) => e.id === old.id);
    if (!now || fixed(now) !== fixed(old))
      throw new Error("A recorded decision cannot be changed or removed. Only its result can be updated.");
  }
}

const NOT_RECORDED = "Not recorded";
export const ledgerNumber = (e: OwnLedgerEntry) => `DEC-${e.id.slice(-6).toUpperCase()}`;

export const toLedgerEntry = (e: OwnLedgerEntry): DecisionLedgerEntry => ({
  decisionId: ledgerNumber(e),
  timestamp: e.recordedAt,
  decision: e.decision,
  processContext: e.context || "General",
  decisionOwner: e.madeBy,
  processOwner: NOT_RECORDED,
  decisionAuthority: e.approvedBy,
  authorityLevelBoundary: same(e.madeBy, e.approvedBy) ? `${e.madeBy} decided alone` : `Approved by ${e.approvedBy}`,
  evidenceAvailable: lines(e.knownFacts),
  evidenceSource: "Entered by your team",
  conditionsRequired: [],
  conditionsSatisfied: [],
  policyGovernanceRule: e.rule || NOT_RECORDED,
  riskAtDecisionTime: e.risk || NOT_RECORDED,
  financialExposureAtDecisionTime: e.financialRisk,
  authorizedAction: e.action,
  actualActionTaken: e.actualAction || NOT_RECORDED,
  interventionWindow: NOT_RECORDED,
  outcome: e.outcome || "Outcome pending",
  evidenceOfOutcome: e.evidence || "Insufficient outcome evidence.",
  validationStatus: e.outcome ? (e.evidence ? "VALIDATED" : "OBSERVED") : "INSUFFICIENT EVIDENCE",
  confidence: e.outcome && e.evidence ? "HIGH" : "LOW",
  exceptionOverride: false,
  organizationalLearning: e.learning || NOT_RECORDED,
  followUpReassessment: e.followUp || NOT_RECORDED,
  immutableSnapshotHash: "",
  domain: "Enterprise",
  isDemoData: false,
});

// ---------------------------------------------------------- automation gate

type DimensionName = AutomationGateDimension["name"];

/** Key, dimension, weight, question (yes is the safe answer), must-have, and what to say when the answer is no. */
export const GATE_QUESTIONS = [
  ["owned", "Ownership Clarity", 15, "One named person owns this work", true, "Nobody is named as the owner."],
  ["authority", "Decision Authority", 15, "It is clear who approves exceptions", true, "It is not clear who approves exceptions."],
  ["notCritical", "Process Criticality", 15, "The business can carry on if it stops for a day", false, "The business stops if this work stops."],
  ["dataClean", "Data Quality", 10, "The data it uses is complete and correct", true, "The data it uses is incomplete or wrong."],
  ["fewExceptions", "Exception Frequency", 10, "Special cases are rare", false, "There are many special cases."],
  ["lowRegulation", "Regulatory Exposure", 10, "No law or contract is broken if it goes wrong", false, "A mistake could break a law or a contract."],
  ["humanCheck", "Human Oversight", 10, "A person will check the results", true, "Nobody will check the results."],
  ["smallFailure", "Failure Consequence", 5, "A mistake would be cheap to fix", false, "A mistake would be expensive."],
  ["reversible", "Decision Reversibility", 5, "A wrong result can be undone", false, "A wrong result cannot be undone."],
  ["reliableTrigger", "Signal Reliability", 5, "What starts it is reliable", false, "What starts it is not reliable."],
] as const satisfies readonly (readonly [string, DimensionName, number, string, boolean, string])[];

type GateKey = (typeof GATE_QUESTIONS)[number][0];

export type OwnCandidate = { id: string; name: string; department: string; benefit: string } & Record<GateKey, boolean>;

/** Red while a must-have is missing or readiness is under 60, green when every answer is yes, yellow otherwise. */
export function toCandidate(c: OwnCandidate): AutomationCandidateProcess {
  const open = GATE_QUESTIONS.filter(([key]) => !c[key]);
  const readiness = GATE_QUESTIONS.reduce((sum, [key, , weight]) => sum + (c[key] ? weight : 0), 0);
  const missing = open.filter(([, , , , mustHave]) => mustHave);
  const gateStatus = missing.length > 0 || readiness < 60 ? "RED" : open.length === 0 ? "GREEN" : "YELLOW";
  return {
    id: c.id,
    processName: c.name,
    department: c.department || "Not set",
    automationReadinessScore: readiness,
    automationRiskScore: 100 - readiness,
    gateStatus,
    isBlockedFromAutomation: gateStatus === "RED",
    blockedReasons: (missing.length > 0 ? missing : open).map(([, , , , , gap]) => gap),
    requiredRemediations: open.map(([, , , question]) => `Make this true: ${question}.`),
    humanOversightPolicy: c.humanCheck ? "A person checks the results." : "Nobody is assigned to check the results yet.",
    potentialBenefit: c.benefit,
    dimensions: GATE_QUESTIONS.map(([key, name, weight, question, mustHave, gap]) => ({
      name,
      weight,
      score: c[key] ? 100 : 0,
      status: c[key] ? "PASS" : mustHave ? "FAIL" : "WARN",
      findings: c[key] ? `${question}.` : gap,
    })),
  };
}
