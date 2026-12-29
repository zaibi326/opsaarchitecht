import { computeMetrics, type RoleKey } from "../src/lib/scoring";
import { query, runBatched } from "../src/lib/db-postgres";
import { createSession } from "../src/lib/auth-helpers";

async function runTests() {
  console.log("==================================================");
  console.log("STARTING EXECUTIVE PERSPECTIVES & RESET DATA SUITE");
  console.log("==================================================\n");

  let testCount = 0;
  let passCount = 0;

  function assert(condition: boolean, message: string) {
    testCount++;
    if (condition) {
      passCount++;
      console.log(`✓ [PASS] ${message}`);
    } else {
      console.error(`✗ [FAIL] ${message}`);
      process.exitCode = 1;
    }
  }

  // Sample Mock DB State matching typical enterprise org
  const mockDbState = {
    company: {
      name: "Northwind Global Holdings",
      headcount: 240,
      departments: 8,
      analyst: "Lead SaaS Architect",
      assessedOn: "8 August 2026",
    },
    diagnostics: [
      { id: "departments", status: "complete", captured: ["Sales", "Operations", "Finance"] },
      { id: "roles", status: "complete", captured: ["COO", "Finance Director", "Sales VP"] },
      { id: "decision-flow", status: "complete", captured: ["Pricing board", "Spend approval"] },
      { id: "approval-chains", status: "open", captured: [] },
      { id: "kpis", status: "open", captured: [] },
      { id: "pain-points", status: "open", captured: [] },
      { id: "software", status: "open", captured: [] },
      { id: "meetings", status: "open", captured: [] },
      { id: "manual-tasks", status: "open", captured: [] },
      { id: "duplicate-work", status: "open", captured: [] },
      { id: "channels", status: "open", captured: [] },
    ],
    workflow_nodes: [
      { id: "n1", label: "Lead captured", layer: "Information Flow", x: 32, y: 32, flag: "none" },
      { id: "n2", label: "Discount calculation", layer: "Decision Node", x: 180, y: 32, flag: "duplicate" },
      { id: "n3", label: "ERP Re-keying", layer: "Manual Hand-off", x: 320, y: 32, flag: "delay" },
    ],
    workflow_edges: [{ id: "e1", source: "n1", target: "n2" }],
    ownership: [
      { step: "Lead qualification", processOwner: "Sales Mgr", decisionOwner: "Sales VP", issue: "none" },
      { step: "Quote preparation", processOwner: "—", decisionOwner: "—", issue: "no-owner" },
      { step: "Pricing approval", processOwner: "Finance", decisionOwner: "Operations", issue: "conflicting-roles" },
    ],
    custom_bottlenecks: [
      {
        id: "b1",
        title: "Duplicate Finance Sign-offs",
        category: "Manual Data Entry",
        impact: "Adds 3.5 days to turnaround",
        priority: "Critical",
        rootCause: "No delegated limit",
        recommendation: "Establish $25k threshold",
        resolved: false,
      },
    ],
    remediation_completed: ["Establish SLAs for customer discount signoffs"],
    organizations: [{ id: "org-1" }],
  };

  console.log("--- TEST PHASE 1: ROLE-AWARE DYNAMIC VIEW TRANSFORMATIONS ---");

  const ceoView = computeMetrics(mockDbState, "CEO");
  assert(ceoView.roleFilteredView.activeRole === "CEO", "CEO perspective activeRole verified");
  assert(ceoView.roleFilteredView.bannerHeadline.includes("Strategic"), "CEO view headline prioritizes Strategic Risk & Governance");
  assert(ceoView.roleFilteredView.pillarFocus === "Operational Health & Governance", "CEO pillar focus correctly identified");
  assert(ceoView.roleFilteredView.prioritizedRisks.length > 0, "CEO prioritized risks generated");

  const cooView = computeMetrics(mockDbState, "COO");
  assert(cooView.roleFilteredView.activeRole === "COO", "COO perspective activeRole verified");
  assert(cooView.roleFilteredView.bannerHeadline.includes("Operational Execution"), "COO view headline prioritizes Operational Execution");
  assert(cooView.roleFilteredView.pillarFocus === "Workflow & Ownership Health", "COO pillar focus correctly identified");

  const opsMgrView = computeMetrics(mockDbState, "Operations Manager");
  assert(opsMgrView.roleFilteredView.activeRole === "Operations Manager", "Operations Manager perspective activeRole verified");
  assert(opsMgrView.roleFilteredView.bannerHeadline.includes("Daily Process Execution"), "Operations Manager headline prioritizes Process Execution");

  const deptMgrView = computeMetrics(mockDbState, "Department Manager");
  assert(deptMgrView.roleFilteredView.activeRole === "Department Manager", "Department Manager perspective activeRole verified");
  assert(deptMgrView.roleFilteredView.bannerHeadline.includes("Department RACI Ownership"), "Department Manager headline prioritizes Department RACI");

  const adminView = computeMetrics(mockDbState, "Admin");
  assert(adminView.roleFilteredView.activeRole === "Admin", "Admin perspective activeRole verified");
  assert(adminView.roleFilteredView.bannerHeadline.includes("Platform Administration"), "Admin headline prioritizes Platform Administration");

  console.log("\n--- TEST PHASE 2: DATABASE RESET & AUTH PRESERVATION ---");

  const testOrgId = `org-test-reset-${Date.now()}`;
  const testUserId = `u-test-reset-${Date.now()}`;

  // Insert dummy user and session
  await query("INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, 'User')", [
    testUserId,
    `user_${Date.now()}@acme.com`,
    "$2b$10$dummyhash",
  ]);

  await query("INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, 'Acme Reset Corp', 150, 5, 'Desk', 'Today')", [
    testOrgId,
  ]);

  await query("INSERT INTO user_organizations (user_id, organization_id) VALUES ($1, $2)", [
    testUserId,
    testOrgId,
  ]);

  const token = await createSession(testUserId);
  assert(Boolean(token), "Test user session created successfully prior to reset");

  // Insert custom organization records
  await query("INSERT INTO remediation_completed (organization_id, item_name) VALUES ($1, 'Custom Task 1')", [testOrgId]);
  await query("INSERT INTO bottlenecks (organization_id, bottleneck_id, title, category, impact, priority, root_cause, recommendation, resolved) VALUES ($1, 'b-test', 'Test Issue', 'Workflow', 'Impact', 'Critical', 'Cause', 'Fix', FALSE)", [testOrgId]);

  // Execute tenant reset simulation
  await runBatched(async () => {
    await query("DELETE FROM diagnostics WHERE organization_id = $1", [testOrgId]);
    await query("DELETE FROM workflow_nodes WHERE organization_id = $1", [testOrgId]);
    await query("DELETE FROM workflow_edges WHERE organization_id = $1", [testOrgId]);
    await query("DELETE FROM ownership WHERE organization_id = $1", [testOrgId]);
    await query("DELETE FROM bottlenecks WHERE organization_id = $1", [testOrgId]);
    await query("DELETE FROM remediation_completed WHERE organization_id = $1", [testOrgId]);
    await query(
      "UPDATE organizations SET headcount = 120, departments = 6, analyst = 'Analyst Desk' WHERE id = $1",
      [testOrgId],
    );
  });

  const checkRem = await query("SELECT * FROM remediation_completed WHERE organization_id = $1", [testOrgId]);
  assert((checkRem.rowCount ?? 0) === 0, "Reset purged custom remediation items");

  const checkBot = await query("SELECT * FROM bottlenecks WHERE organization_id = $1", [testOrgId]);
  assert((checkBot.rowCount ?? 0) === 0, "Reset purged custom bottlenecks");

  const checkUser = await query("SELECT * FROM users WHERE id = $1", [testUserId]);
  assert((checkUser.rowCount ?? 0) === 1, "User authentication account preserved after reset");

  const checkSess = await query("SELECT * FROM sessions WHERE id = $1", [token]);
  assert((checkSess.rowCount ?? 0) === 1, "Active user session preserved after reset");

  console.log("\n--- TEST PHASE 3: ACTION ITEM CHECKBOX PERSISTENCE ---");

  const toggleItem = "Eliminate duplicate ERP data entry between Sales and Operations";
  await query("INSERT INTO remediation_completed (organization_id, item_name) VALUES ($1, $2)", [testOrgId, toggleItem]);

  const verifyChecked = await query("SELECT * FROM remediation_completed WHERE organization_id = $1 AND item_name = $2", [testOrgId, toggleItem]);
  assert((verifyChecked.rowCount ?? 0) === 1, "Action item checkbox status persisted to database");

  await query("DELETE FROM remediation_completed WHERE organization_id = $1 AND item_name = $2", [testOrgId, toggleItem]);
  const verifyUnchecked = await query("SELECT * FROM remediation_completed WHERE organization_id = $1 AND item_name = $2", [testOrgId, toggleItem]);
  assert((verifyUnchecked.rowCount ?? 0) === 0, "Action item unchecking persisted to database");

  console.log("==================================================");
  console.log(`TEST SUMMARY: ${passCount} PASSED | ${testCount - passCount} FAILED`);
  console.log("==================================================");

  if (testCount - passCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
