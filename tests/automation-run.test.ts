import assert from "node:assert/strict";
import { query } from "../src/lib/db-postgres";
import { triggerAutomation } from "../src/lib/automation-engine";
import { ownershipIssue } from "../src/lib/ownership-issue";

const org = "org-auto";
await query(
  "INSERT INTO ownership (organization_id, step, process_owner, decision_owner, responsible, accountable, consulted, informed, data_owner, kpi_owner, ai_owner, issue) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING",
  [org, "Order entry", "Ann", "—", "Ann", "—", "—", "—", "—", "—", "—", "no-owner"],
);
const make = async (actions: unknown) =>
  (await query("INSERT INTO automations (organization_id, name, trigger_type, actions, status) VALUES ($1, $2, $3, $4, 'active') RETURNING id", [org, "T", "manual", actions])).rows[0].id;

const id = await make([{ type: "update_raci", step: "Order entry", field: "decision_owner", value: "Bob" }]);
const result = await triggerAutomation(id, {});
assert.equal(result.status, "completed", result.logs.join("\n"));
const row = (await query("SELECT step FROM ownership WHERE organization_id = $1", [org])).rows[0];
assert.equal(row.decisionOwner, "Bob");
assert.equal(row.issue, "missing-accountability", "naming one owner does not clear the other gaps");

const bad = await make([{ type: "update_raci", step: "Order entry", field: "organization_id", value: "x" }]);
assert.equal((await triggerAutomation(bad, {})).status, "failed");

const runs = await query("SELECT id FROM automation_runs WHERE organization_id = $1 AND automation_id = $2", [org, id]);
assert.equal(runs.rows.length, 1);
assert.equal(runs.rows[0].status, "completed");

assert.equal(ownershipIssue({ processOwner: "A", decisionOwner: "B", dataOwner: "C", kpiOwner: "D" }), "none");
assert.equal(ownershipIssue({ processOwner: "—", decisionOwner: "—" }), "no-owner");
assert.equal(ownershipIssue({ processOwner: "A", decisionOwner: "B / C" }), "multiple-accountable");
console.log("automation runs: ok");
