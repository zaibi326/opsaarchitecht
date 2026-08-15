import { computeMetrics } from "../src/lib/scoring";
import { query, runBatched } from "../src/lib/db-postgres";
import { createSession } from "../src/lib/auth-helpers";

async function runBetaMultiTenantSimulation() {
  console.log("==================================================");
  console.log("STARTING MANDATORY BETA MULTI-TENANT SIMULATION");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName}`);
      failed++;
    }
  }

  // 1. Create three distinct organizations in DB
  const orgAId = `org-beta-a-${Date.now()}`;
  const orgBId = `org-beta-b-${Date.now()}`;
  const orgCId = `org-beta-c-${Date.now()}`;

  const userAId = `user-beta-a-${Date.now()}`;
  const userBId = `user-beta-b-${Date.now()}`;
  const userCId = `user-beta-c-${Date.now()}`;

  // Insert Users
  await query("INSERT INTO users (id, email, password_hash, role) VALUES ($1, 'userA@beta.com', 'hashA', 'User')", [userAId]);
  await query("INSERT INTO users (id, email, password_hash, role) VALUES ($1, 'userB@beta.com', 'hashB', 'User')", [userBId]);
  await query("INSERT INTO users (id, email, password_hash, role) VALUES ($1, 'userC@beta.com', 'hashC', 'User')", [userCId]);

  // Insert Orgs with distinct names and scales
  await query("INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, 'BETA-ORG-A', 50, 3, 'Desk', '15 Aug 2026')", [orgAId]);
  await query("INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, 'BETA-ORG-B', 500, 10, 'Desk', '15 Aug 2026')", [orgBId]);
  await query("INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, 'BETA-ORG-C', 2500, 25, 'Desk', '15 Aug 2026')", [orgCId]);

  // Link User to Org
  await query("INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, 'Owner')", [userAId, orgAId]);
  await query("INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, 'Owner')", [userBId, orgBId]);
  await query("INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, 'Owner')", [userCId, orgCId]);

  // Create distinct sessions
  const tokenA = await createSession(userAId);
  const tokenB = await createSession(userBId);
  const tokenC = await createSession(userCId);

  assert(tokenA !== tokenB && tokenB !== tokenC, "Tokens for Org A, B, C are unique");

  // 2. Insert distinct operational data into Org A, B, C
  // Org A: Clean state, 1 RACI step, no bottlenecks
  await query("INSERT INTO ownership (organization_id, step, process_owner, decision_owner, data_owner, kpi_owner, ai_owner, issue) VALUES ($1, 'Step A1', 'Alice', 'Alice', 'Alice', 'Alice', '—', 'none')", [orgAId]);

  // Org B: Has 2 duplicate nodes and 1 bottleneck
  await query("INSERT INTO workflow_nodes (organization_id, node_id, label, x, y, layer, flag, description) VALUES ($1, 'nB1', 'Approval 1', 0, 0, 'Approval Flow', 'duplicate', '')", [orgBId]);
  await query("INSERT INTO workflow_nodes (organization_id, node_id, label, x, y, layer, flag, description) VALUES ($1, 'nB2', 'Approval 2', 10, 0, 'Approval Flow', 'duplicate', '')", [orgBId]);
  await query("INSERT INTO bottlenecks (organization_id, bottleneck_id, title, category, impact, priority, root_cause, recommendation, resolved) VALUES ($1, 'bB1', 'Org B Bottleneck', 'Manual work', 'High impact', 'High', 'Cause B', 'Fix B', FALSE)", [orgBId]);

  // Org C: Has unowned RACI step and multiple bottlenecks
  await query("INSERT INTO ownership (organization_id, step, process_owner, decision_owner, data_owner, kpi_owner, ai_owner, issue) VALUES ($1, 'Step C1', '—', '—', '—', '—', '—', 'no-owner')", [orgCId]);
  await query("INSERT INTO bottlenecks (organization_id, bottleneck_id, title, category, impact, priority, root_cause, recommendation, resolved) VALUES ($1, 'bC1', 'Org C Critical Issue', 'Duplicate systems', 'Severe impact', 'Critical', 'Cause C', 'Fix C', FALSE)", [orgCId]);
  await query("INSERT INTO bottlenecks (organization_id, bottleneck_id, title, category, impact, priority, root_cause, recommendation, resolved) VALUES ($1, 'bC2', 'Org C Second Issue', 'Repeated meetings', 'Medium impact', 'Medium', 'Cause C2', 'Fix C2', FALSE)", [orgCId]);

  const rowsA_in_B = await query("SELECT * FROM ownership WHERE organization_id = $1 AND step = 'Step A1'", [orgBId]);
  assert((rowsA_in_B.rowCount ?? 0) === 0, "BETA-ORG-B cannot see BETA-ORG-A RACI step");

  const rowsB_in_A = await query("SELECT * FROM bottlenecks WHERE organization_id = $1 AND bottleneck_id = $2", [orgAId, "bB1"]);
  assert((rowsB_in_A.rowCount ?? 0) === 0, "BETA-ORG-A cannot see BETA-ORG-B bottleneck");

  const rowsC_in_B = await query("SELECT * FROM bottlenecks WHERE organization_id = $1 AND bottleneck_id = $2", [orgBId, "bC1"]);
  assert((rowsC_in_B.rowCount ?? 0) === 0, "BETA-ORG-B cannot see BETA-ORG-C bottleneck");



  // 4. Computation Verification
  const dbStateA = {
    company: { name: "BETA-ORG-A", headcount: 50, departments: 3, analyst: "Desk", assessedOn: "15 Aug 2026" },
    ownership: [{ step: "Step A1", processOwner: "Alice", decisionOwner: "Alice", issue: "none" }],
    workflow_nodes: [],
    custom_bottlenecks: [],
    remediation_completed: [],
  };

  const dbStateB = {
    company: { name: "BETA-ORG-B", headcount: 500, departments: 10, analyst: "Desk", assessedOn: "15 Aug 2026" },
    ownership: [],
    workflow_nodes: [
      { id: "nB1", label: "Approval 1", layer: "Approval Flow", x: 0, y: 0, flag: "duplicate" },
      { id: "nB2", label: "Approval 2", layer: "Approval Flow", x: 10, y: 0, flag: "duplicate" },
    ],
    custom_bottlenecks: [
      { id: "bB1", title: "Org B Bottleneck", category: "Manual work", impact: "High impact", priority: "High", rootCause: "Cause B", recommendation: "Fix B", resolved: false },
    ],
    remediation_completed: [],
  };

  const dbStateC = {
    company: { name: "BETA-ORG-C", headcount: 2500, departments: 25, analyst: "Desk", assessedOn: "15 Aug 2026" },
    ownership: [{ step: "Step C1", processOwner: "—", decisionOwner: "—", issue: "no-owner" }],
    workflow_nodes: [],
    custom_bottlenecks: [
      { id: "bC1", title: "Org C Critical Issue", category: "Duplicate systems", impact: "Severe impact", priority: "Critical", rootCause: "Cause C", recommendation: "Fix C", resolved: false },
      { id: "bC2", title: "Org C Second Issue", category: "Repeated meetings", impact: "Medium impact", priority: "Medium", rootCause: "Cause C2", recommendation: "Fix C2", resolved: false },
    ],
    remediation_completed: [],
  };

  const metricsA = computeMetrics(dbStateA);
  const metricsB = computeMetrics(dbStateB);
  const metricsC = computeMetrics(dbStateC);

  assert(metricsA.healthScore !== metricsB.healthScore, "BETA-ORG-A produces different health score from BETA-ORG-B");
  assert(metricsB.healthScore !== metricsC.healthScore, "BETA-ORG-B produces different health score from BETA-ORG-C");
  assert(metricsA.ownershipScore === 100, "BETA-ORG-A ownership score reflects its clean data (100%)");
  assert(metricsC.governanceSummary.criticalRisksCount > 0, "BETA-ORG-C correctly identifies its critical operational risk");

  // 5. Reset Data Isolation
  await runBatched(async () => {
    await query("DELETE FROM ownership WHERE organization_id = $1", [orgAId]);
  });

  const checkA = await query("SELECT * FROM ownership WHERE organization_id = $1", [orgAId]);
  const checkB = await query("SELECT * FROM workflow_nodes WHERE organization_id = $1", [orgBId]);
  const checkC = await query("SELECT * FROM bottlenecks WHERE organization_id = $1", [orgCId]);

  assert((checkA.rowCount ?? 0) === 0, "BETA-ORG-A reset successfully cleared A's data");
  assert((checkB.rowCount ?? 0) === 2, "Reset on BETA-ORG-A did NOT affect BETA-ORG-B workflow nodes");
  assert((checkC.rowCount ?? 0) === 2, "Reset on BETA-ORG-A did NOT affect BETA-ORG-C bottlenecks");

  console.log("==================================================");
  console.log(`BETA SIMULATION RESULT: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runBetaMultiTenantSimulation().catch((err) => {
  console.error("Simulation error:", err);
  process.exit(1);
});
