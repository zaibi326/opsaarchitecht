import assert from "node:assert/strict";
import {
  findOwnDependencies,
  getResilienceAnalysis,
  toResilienceItem,
  type OwnDependency,
} from "../src/lib/outcomes-resilience/engine";
import { validateOrgDocument } from "../src/lib/org-documents";

const dep: OwnDependency = {
  id: "d1", title: "Pricing approval", department: "", keyRoleInvolved: "Ali", backupRole: "", sopDocumented: false,
  severity: "CRITICAL", riskIfPersonUnavailable: "No quotes go out", rescuePattern: "", underlyingProcessDefect: "",
  costOfRescueAnnually: 0, recommendedRemediation: "",
};
validateOrgDocument("resilience", [dep]);
assert.throws(() => validateOrgDocument("resilience", [{ ...dep, costOfRescueAnnually: -5 }]));

const open = toResilienceItem(dep);
assert.equal(open.backupOwnershipAssigned, false);
assert.equal(open.capabilityStatus, "RESCUED_BY_INDIVIDUAL");
assert.match(open.recommendedRemediation, /backup.*Write down/);

const covered: OwnDependency = { ...dep, backupRole: "Sara", sopDocumented: true };
assert.equal(toResilienceItem(covered).capabilityStatus, "REAL_ORGANISATIONAL_CAPABILITY");
assert.equal(getResilienceAnalysis([open]).resilienceScore, 72);
assert.equal(getResilienceAnalysis([toResilienceItem(covered)]).resilienceScore, 100, "covered work does not lower the score");

assert.equal(findOwnDependencies("Pricing approval", "—", [dep]).length, 1);
assert.equal(findOwnDependencies("Dispatch", "Ali", [dep]).length, 1);
assert.equal(findOwnDependencies("Dispatch", "Sara", [dep]).length, 0);
assert.equal(findOwnDependencies("Pricing approval", "Ali", [covered]).length, 0);
assert.equal(findOwnDependencies("Pricing approval", "Ali", undefined).length, 0, "no example data on a team's own steps");
console.log("own dependencies: ok");
