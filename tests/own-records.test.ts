import assert from "node:assert/strict";
import {
  GATE_QUESTIONS, ownAlignment, toAssessments, toCandidate, toSignal,
  type OwnCandidate, type OwnDecision, type OwnProcessStep,
} from "../src/lib/own-records";
import { evaluateAutomationGate } from "../src/lib/governance/automation-gate";
import { readOrgLists, validateOrgDocument, writeOrgDocument } from "../src/lib/org-documents";

const yes = Object.fromEntries(GATE_QUESTIONS.map(([k]) => [k, true])) as Omit<OwnCandidate, "id" | "name" | "department" | "benefit">;
const all: OwnCandidate = { id: "c", name: "Reminders", department: "", benefit: "", ...yes };
assert.equal(GATE_QUESTIONS.reduce((s, q) => s + q[2], 0), 100);
assert.equal(toCandidate(all).gateStatus, "GREEN");
assert.equal(toCandidate({ ...all, reversible: false }).gateStatus, "YELLOW");
assert.equal(toCandidate({ ...all, owned: false }).gateStatus, "RED", "a missing owner blocks on its own");
assert.equal(toCandidate({ ...all, notCritical: false, fewExceptions: false, lowRegulation: false, smallFailure: false }).gateStatus, "YELLOW");
assert.equal(toCandidate({ ...all, notCritical: false, fewExceptions: false, lowRegulation: false, smallFailure: false, reversible: false }).gateStatus, "RED");
const gate = evaluateAutomationGate(undefined, { automation_candidates: [{ ...all, owned: false }] });
assert.equal(gate.isExample, false);
assert.equal(gate.blockedCount, 1);
assert.equal(evaluateAutomationGate(undefined, {}).isExample, true);

const step: OwnProcessStep = {
  id: "s", processName: "Estimate", department: "", stepName: "Send", designedFlow: "Email", actualFlow: "WhatsApp",
  frequency: "Constant", whoCompensates: "", whyItHappens: "", operationalConsequence: "", financialConsequence: 500, recommendedRemediation: "",
};
const grouped = toAssessments([step, { ...step, id: "t", processName: " estimate ", frequency: "Never", financialConsequence: 0 }]);
assert.equal(grouped.length, 1, "the same process is not split by spaces or capitals");
assert.equal(grouped[0].designedVsActualFrictionScore, 50);
assert.equal(grouped[0].unfollowedStepsCount, 1);

const decision: OwnDecision = {
  id: "d", title: "Discount", area: "", signal: "Asked", severity: "HIGH", owner: "Ali", approver: "ali ", goal: "", action: "",
  deadline: "", informationNeeded: "", systemMay: "", humanMust: "", escalation: "", outcomeOwner: "", financialRisk: 0,
};
const alignment = ownAlignment([decision, { ...decision, id: "e", approver: "Sara" }], []);
assert.equal(alignment.score, 50);
assert.equal(alignment.gaps.length, 1);
assert.equal(toSignal({ expectedResponseTimeHours: 5, actualResponseTimeHours: 2 } as any).latencyGapHours, 0);

validateOrgDocument("decisions", [decision]);
validateOrgDocument("process_steps", [step]);
validateOrgDocument("automation_candidates", [all]);
assert.throws(() => validateOrgDocument("automation_candidates", [{ ...all, owned: "yes" }]));
assert.throws(() => validateOrgDocument("toString", []));

await writeOrgDocument("org-l", "decisions", [decision], 0, "a@x");
assert.deepEqual(await readOrgLists("org-l", ["decisions", "signals"]), { decisions: [decision], signals: [] });
import { assertLedgerKept, toImpactNodes, toLedgerEntry, toStrategyBridges, type OwnLedgerEntry } from "../src/lib/own-records";
import { reconstructDecision } from "../src/lib/decision-intelligence/ledger";
const entry: OwnLedgerEntry = {
  id: "own-abcdef", recordedAt: "2026-12-29T10:00:00.000Z", decision: "Discount", context: "", madeBy: "Ali", approvedBy: "Sara",
  action: "12% off", knownFacts: "Old customer", rule: "", risk: "", financialRisk: 100, actualAction: "", outcome: "", evidence: "",
  learning: "", followUp: "",
};
validateOrgDocument("ledger", [entry]);
const done = { ...entry, outcome: "Won", evidence: "Signed", learning: "Ask early" };
assertLedgerKept([entry], [done, { ...entry, id: "own-2" }]);
assert.throws(() => assertLedgerKept([entry], []), /cannot be changed or removed/);
assert.throws(() => assertLedgerKept([entry], [{ ...done, financialRisk: 5 }]), /cannot be changed/);
assert.throws(() => assertLedgerKept([entry], [{ ...done, extra: 1 } as any]), /cannot be changed/);
assert.equal(toLedgerEntry(entry).validationStatus, "INSUFFICIENT EVIDENCE");
assert.equal(toLedgerEntry({ ...entry, outcome: "Won" }).validationStatus, "OBSERVED");
assert.equal(toLedgerEntry(done).validationStatus, "VALIDATED");
assert.ok(reconstructDecision(toLedgerEntry(entry)));

assert.equal(toStrategyBridges([decision], []).length, 0, "a decision without a goal has no strategy link");
const [bridge] = toStrategyBridges([{ ...decision, goal: "Win more jobs", approver: "Sara" }], [done]);
assert.equal(bridge.learningGenerated, "Ask early");
assert.equal(bridge.authorityGapIdentified, true);
assert.equal(toImpactNodes(decision).length, 6);
assert.ok(toImpactNodes(decision).every((n) => n.description && n.actionRequired && n.impactMetrics));
console.log("own records: ok");
