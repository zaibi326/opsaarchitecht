import assert from "node:assert/strict";
import { deleteOrgDocuments, readOrgDocument, validateOrgDocument, writeOrgDocument } from "../src/lib/org-documents";
import { parseCasesFromCsv } from "../src/lib/healthcare/engine";

const kind = "healthcare_cases" as const;
assert.equal((await readOrgDocument("org-a", kind)).version, 0);

assert.deepEqual(await writeOrgDocument("org-a", kind, [{ id: "1" }], 0, "a@x"), { ok: true, version: 1 });
assert.deepEqual((await readOrgDocument("org-a", kind)).payload, [{ id: "1" }]);
assert.equal((await readOrgDocument("org-b", kind)).payload, null, "another organization sees nothing");

const stale = await writeOrgDocument("org-a", kind, [{ id: "2" }], 0, "b@x");
assert.equal(stale.ok, false, "a save from old data is refused");
assert.deepEqual((await readOrgDocument("org-a", kind)).payload, [{ id: "1" }]);

await deleteOrgDocuments("org-a");
assert.equal((await readOrgDocument("org-a", kind)).payload, null);

assert.throws(() => validateOrgDocument("other", []));
assert.throws(() => validateOrgDocument(kind, { id: "1" }));
assert.throws(() => validateOrgDocument(kind, [{ id: "1" }, { id: "1" }]), "duplicate case IDs are refused");
assert.throws(() => validateOrgDocument(kind, [{ id: "1", note: "x".repeat(2_000_001) }]));
validateOrgDocument(kind, [{ id: "1" }]);

const csv = parseCasesFromCsv("Case ID,Patient Reference,Claim Amount\nA,PT-1,100\nB,PT-2,");
assert.deepEqual(csv.cases.map((c) => c.id), ["A"], "a row with no claim amount is not given an invented one");
assert.equal(csv.errors.length, 1);
console.log("org documents: ok");

import { getCostOfFrictionSummary, frictionLabel } from "../src/lib/cost-of-friction/engine";
import { computeMetrics } from "../src/lib/scoring";
const costs = [{ id: "c1", name: "Re-typing", category: "Rework", hoursPerWeek: 10, hourlyCost: 30, otherAnnualCost: 400 }];
validateOrgDocument("friction_costs", costs);
assert.throws(() => validateOrgDocument("friction_costs", [{ ...costs[0], hoursPerWeek: -1 }]));
const own = getCostOfFrictionSummary(undefined, { friction_costs: costs });
assert.equal(own.totalEstimatedAnnualFriction, 10 * 52 * 30 + 400);
assert.equal(own.isExample, false);
assert.match(frictionLabel(getCostOfFrictionSummary(undefined, {})), /example figure/);
const metrics = computeMetrics({ friction_costs: costs, company: { headcount: 0 } });
assert.equal(metrics.operatingModelHealth.costOfFriction, 16000, "every page uses the same cost");
assert.match(metrics.roleInsights.CEO.summary, /\$16,000\/yr\./);
console.log("friction costs: ok");

const signal = {
  id: "s1", signalName: "Late estimate", signalOwnerRole: "Office", decisionOwnerRole: "Owner", authorityLevel: "Frontline",
  hasDirectAuthority: false, escalationPath: "", impactOfDelay: "", governanceFix: "",
  expectedResponseTimeHours: 24, actualResponseTimeHours: 48, costOfDelayPerDay: 0,
};
validateOrgDocument("signals", [signal]);
assert.throws(() => validateOrgDocument("signals", [{ ...signal, actualResponseTimeHours: -1 }]));
assert.throws(() => validateOrgDocument("signals", [{ ...signal, signalName: undefined }]));
assert.throws(() => validateOrgDocument("signals", [signal, signal]));
assert.throws(() => validateOrgDocument("escalations", [signal]));
console.log("signals and escalations: ok");
