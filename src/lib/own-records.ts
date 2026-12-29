import type {
  AccountabilityAuthorityGapItem,
  AutomationCandidateProcess,
  AutomationGateDimension,
  DecisionObject,
  ProcessRealityAssessment,
  SignalAuthorityAlignmentItem,
} from "./enterprise/types";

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
