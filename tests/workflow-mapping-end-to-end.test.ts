import { query, runBatched } from "../src/lib/db-postgres";

async function runWorkflowMappingSuite() {
  console.log("==================================================");
  console.log("WORKFLOW MAPPING MODULE END-TO-END VALIDATION SUITE");
  console.log("==================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean, detail?: string) {
    if (condition) {
      passed++;
      console.log(`✓ [PASS] ${name}`);
    } else {
      failed++;
      console.error(`✗ [FAIL] ${name}${detail ? ` - ${detail}` : ""}`);
      process.exitCode = 1;
    }
  }

  // Setup dedicated test tenant
  const testOrgId = `test-org-workflow-${Date.now()}`;
  const testUserId = `test-user-workflow-${Date.now()}`;

  console.log("--- 1. TENANT SETUP & SALES BASELINE SEEDING ---");
  await query(
    "INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, 'Acme Global Corp', 150, 5, 'Analyst Desk', '12 September 2026')",
    [testOrgId],
  );
  await query(
    "INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, 'hash123', 'Owner')",
    [testUserId, `analyst-${Date.now()}@acmeglobal.com`],
  );
  await query(
    "INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, 'Owner')",
    [testUserId, testOrgId],
  );

  // Seed standard Sales baseline
  const salesSeedNodes = [
    { id: "s-n1", label: "Lead captured", department: "Sales", layer: "Information Flow", x: 32, y: 32 },
    { id: "s-n2", label: "Quote prepared", department: "Sales", layer: "Information Flow", x: 250, y: 32, flag: "delay" },
    { id: "s-n3", label: "Pricing approval", department: "Sales", layer: "Approval Flow", x: 468, y: 32, flag: "duplicate" },
    { id: "s-n4", label: "Finance re-approval", department: "Sales", layer: "Approval Flow", x: 686, y: 32, flag: "duplicate" },
    { id: "s-n5", label: "Order entered in SAP", department: "Sales", layer: "Information Flow", x: 32, y: 196, flag: "no-owner" },
    { id: "s-n6", label: "Production scheduled", department: "Sales", layer: "Decision Flow", x: 250, y: 196 },
    { id: "s-n7", label: "Dispatch confirmed", department: "Sales", layer: "Information Flow", x: 468, y: 196 },
    { id: "s-n8", label: "Invoice raised", department: "Sales", layer: "Approval Flow", x: 686, y: 196, flag: "delay" },
  ];

  for (const n of salesSeedNodes) {
    await query(
      "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [testOrgId, n.id, n.label, n.department, n.x, n.y, n.layer, n.flag || "none", ""],
    );
  }

  // Verify baseline state
  const initialNodesRes = await query(
    "SELECT node_id as id, label, department, layer, flag FROM workflow_nodes WHERE organization_id = $1",
    [testOrgId],
  );
  assert("1.1: Sales baseline seeded with 8 process steps", initialNodesRes.rows.length === 8);
  assert(
    "1.2: All 8 baseline steps belong exclusively to 'Sales'",
    initialNodesRes.rows.every((r: any) => r.department === "Sales"),
  );
  assert(
    "1.3: Marketing initially has 0 steps",
    initialNodesRes.rows.filter((r: any) => r.department === "Marketing").length === 0,
  );

  console.log("\n--- 2. STEP CREATION: MARKETING -> INFORMATION FLOW ---");
  // Transactional node creation under Marketing -> Information Flow
  const mktNodeId = `n-mkt-${Date.now()}`;
  const mktInsertRes = await query(
    "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [testOrgId, mktNodeId, "Brand Campaign Brief Review", "Marketing", 32, 32, "Information Flow", "none", ""],
  );

  assert("2.1: Transactional INSERT returns rowCount 1", (mktInsertRes.rowCount ?? 0) === 1);

  // Fetch created node
  const fetchMktRes = await query(
    "SELECT node_id as id, label, department, layer, flag, x, y FROM workflow_nodes WHERE organization_id = $1 AND node_id = $2",
    [testOrgId, mktNodeId],
  );
  const createdNode = fetchMktRes.rows[0];

  assert("2.2: Created node exists in persistence layer", !!createdNode);
  assert("2.3: Created node is assigned to department 'Marketing'", createdNode.department === "Marketing");
  assert("2.4: Created node is assigned to layer 'Information Flow'", createdNode.layer === "Information Flow");
  assert("2.5: Created node has label 'Brand Campaign Brief Review'", createdNode.label === "Brand Campaign Brief Review");

  console.log("\n--- 3. VERIFY PERSISTENCE & DEPARTMENT ISOLATION ---");
  // Query all nodes after Marketing step creation
  const afterAddRes = await query(
    "SELECT node_id as id, label, department, layer, flag FROM workflow_nodes WHERE organization_id = $1",
    [testOrgId],
  );

  const salesNodesAfter = afterAddRes.rows.filter((r: any) => r.department === "Sales");
  const mktNodesAfter = afterAddRes.rows.filter((r: any) => r.department === "Marketing");

  assert("3.1: Sales data is completely unchanged (still exactly 8 steps)", salesNodesAfter.length === 8);
  assert("3.2: Marketing now has exactly 1 persisted step", mktNodesAfter.length === 1);
  assert(
    "3.3: Marketing step is 'Brand Campaign Brief Review'",
    mktNodesAfter[0].label === "Brand Campaign Brief Review",
  );

  console.log("\n--- 4. MULTI-LAYER EXTENSION: DECISION FLOW & APPROVAL FLOW IN MARKETING ---");
  // Add Decision Flow step in Marketing
  const mktDecisionId = `n-mkt-dec-${Date.now()}`;
  await query(
    "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [testOrgId, mktDecisionId, "Campaign Budget Allocation Approval", "Marketing", 250, 32, "Decision Flow", "no-owner", ""],
  );

  // Add Approval Flow step in Marketing
  const mktApprovalId = `n-mkt-app-${Date.now()}`;
  await query(
    "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [testOrgId, mktApprovalId, "Legal Ad Copy Compliance Sign-off", "Marketing", 468, 32, "Approval Flow", "delay", ""],
  );

  // Re-verify department isolation
  const allNodesRes = await query(
    "SELECT node_id as id, label, department, layer, flag FROM workflow_nodes WHERE organization_id = $1",
    [testOrgId],
  );

  const mktAll = allNodesRes.rows.filter((r: any) => r.department === "Marketing");
  const salesAll = allNodesRes.rows.filter((r: any) => r.department === "Sales");

  assert("4.1: Marketing now has exactly 3 steps across 3 layers", mktAll.length === 3);
  assert("4.2: Sales still has exactly 8 steps untouched", salesAll.length === 8);
  assert("4.3: Marketing Information Flow count is 1", mktAll.filter((r: any) => r.layer === "Information Flow").length === 1);
  assert("4.4: Marketing Decision Flow count is 1", mktAll.filter((r: any) => r.layer === "Decision Flow").length === 1);
  assert("4.5: Marketing Approval Flow count is 1", mktAll.filter((r: any) => r.layer === "Approval Flow").length === 1);

  console.log("\n--- 5. OPERATIONS DEPARTMENT PERSISTENCE ISOLATION ---");
  const opsNodeId = `n-ops-${Date.now()}`;
  await query(
    "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [testOrgId, opsNodeId, "Warehouse Daily Dispatch Reconciliation", "Operations", 32, 32, "Information Flow", "none", ""],
  );

  const afterOpsRes = await query(
    "SELECT node_id as id, label, department FROM workflow_nodes WHERE organization_id = $1",
    [testOrgId],
  );
  assert(
    "5.1: Operations has 1 step, Marketing has 3 steps, Sales has 8 steps",
    afterOpsRes.rows.filter((r: any) => r.department === "Operations").length === 1 &&
      afterOpsRes.rows.filter((r: any) => r.department === "Marketing").length === 3 &&
      afterOpsRes.rows.filter((r: any) => r.department === "Sales").length === 8,
  );

  console.log("\n--- 6. DRAG / REPOSITIONING UPSERT SAFETY ---");
  // Repositioning a node in Marketing must not delete other nodes or departments
  await query(
    `INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (organization_id, node_id) DO UPDATE SET x = EXCLUDED.x, y = EXCLUDED.y`,
    [testOrgId, mktNodeId, "Brand Campaign Brief Review", "Marketing", 120, 140, "Information Flow", "none", ""],
  );

  const checkAfterSave = await query(
    "SELECT node_id as id, label, department, x, y FROM workflow_nodes WHERE organization_id = $1",
    [testOrgId],
  );
  assert(
    "6.1: Repositioning saved coordinates without deleting other departments",
    checkAfterSave.rows.filter((r: any) => r.department === "Sales").length === 8 &&
      checkAfterSave.rows.filter((r: any) => r.department === "Marketing").length === 3 &&
      checkAfterSave.rows.filter((r: any) => r.department === "Operations").length === 1,
  );
  const movedNode = checkAfterSave.rows.find((r: any) => r.label === "Brand Campaign Brief Review");
  assert("6.2: Position coordinates updated (x=120, y=140)", movedNode?.x === 120 && movedNode?.y === 140);

  console.log("\n--- 7. STEP DELETION ISOLATION ---");
  await query(
    "DELETE FROM workflow_nodes WHERE organization_id = $1 AND node_id = $2",
    [testOrgId, mktApprovalId],
  );

  const checkAfterDelete = await query(
    "SELECT node_id as id, label, department FROM workflow_nodes WHERE organization_id = $1",
    [testOrgId],
  );
  assert(
    "7.1: Only deleted node removed from Marketing (Marketing: 2 remaining)",
    checkAfterDelete.rows.filter((r: any) => r.department === "Marketing").length === 2,
  );
  assert(
    "7.2: Sales (8) and Operations (1) remained 100% untouched",
    checkAfterDelete.rows.filter((r: any) => r.department === "Sales").length === 8 &&
      checkAfterDelete.rows.filter((r: any) => r.department === "Operations").length === 1,
  );

  console.log("\n--- 8. PURITY & HOSPITALITY SEPARATION AUDIT ---");
  const allLabels = checkAfterDelete.rows.map((r: any) => r.label || "").join(" ");
  assert(
    "8.1: Zero Charles Tan references in workflow_nodes",
    !allLabels.toLowerCase().includes("charles") && !allLabels.toLowerCase().includes("tan"),
  );
  assert(
    "8.2: Zero hotel room/F&B yield data contaminated into Core Workflow Mapping",
    !allLabels.toLowerCase().includes("pms") && !allLabels.toLowerCase().includes("ota"),
  );

  // Clean up test data
  await query("DELETE FROM workflow_nodes WHERE organization_id = $1", [testOrgId]);
  await query("DELETE FROM user_organizations WHERE organization_id = $1", [testOrgId]);
  await query("DELETE FROM organizations WHERE id = $1", [testOrgId]);
  await query("DELETE FROM users WHERE id = $1", [testUserId]);

  console.log("\n==================================================");
  console.log(`WORKFLOW MAPPING TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runWorkflowMappingSuite().catch((err) => {
  console.error("Test suite execution failed:", err);
  process.exit(1);
});
