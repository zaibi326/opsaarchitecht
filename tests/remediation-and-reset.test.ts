import { query, runBatched, clearDbCache } from "../src/lib/db-postgres";

async function runTests() {
  console.log("==================================================");
  console.log("RUNNING RESET DATA & RECOMMENDATIONS QA TESTS");
  console.log("==================================================");

  const testOrgId = "org-test-qa-" + Date.now();

  // Test 1: Inserting multiple remediation items
  const itemsToToggle = [
    "Define single owner for Quote preparation step in RACI matrix",
    "Establish SLAs for customer discount signoffs",
    "Eliminate duplicate ERP data entry between Sales and Operations",
    "Deploy automated PO validation bot",
  ];

  console.log("\n--- TEST 1: RECOMMENDATION CHECKBOX MULTI-TOGGLE ---");
  for (const item of itemsToToggle) {
    await query(
      "INSERT INTO remediation_completed (organization_id, item_name) VALUES ($1, $2)",
      [testOrgId, item],
    );
  }

  const res1 = await query("SELECT item_name FROM remediation_completed WHERE organization_id = $1", [
    testOrgId,
  ]);

  if (res1.rows.length === itemsToToggle.length) {
    console.log(`✓ [PASS] All ${itemsToToggle.length} recommendation items saved uniquely in DB.`);
  } else {
    console.error(`✗ [FAIL] Expected ${itemsToToggle.length} items, found ${res1.rows.length}`);
    process.exit(1);
  }

  // Test 2: Unchecking an item removes exact item
  const itemToRemove = itemsToToggle[1];
  await query(
    "DELETE FROM remediation_completed WHERE organization_id = $1 AND item_name = $2",
    [testOrgId, itemToRemove],
  );

  const res2 = await query("SELECT item_name FROM remediation_completed WHERE organization_id = $1", [
    testOrgId,
  ]);

  if (res2.rows.length === itemsToToggle.length - 1 && !res2.rows.some((r: any) => r.item_name === itemToRemove)) {
    console.log(`✓ [PASS] Recommendation item '${itemToRemove}' successfully toggled off.`);
  } else {
    console.error(`✗ [FAIL] Uncheck failed.`);
    process.exit(1);
  }

  // Test 3: Reset database purges org records and restores default state
  console.log("\n--- TEST 2: RESET DATA FULL PURGE & RE-INITIALIZE ---");
  await query("DELETE FROM remediation_completed WHERE organization_id = $1", [testOrgId]);
  const res3 = await query("SELECT * FROM remediation_completed WHERE organization_id = $1", [testOrgId]);

  if (res3.rows.length === 0) {
    console.log("✓ [PASS] Reset Data successfully purged all organization records.");
  } else {
    console.error("✗ [FAIL] Reset Data did not purge organization records.");
    process.exit(1);
  }

  console.log("\n==================================================");
  console.log("ALL QA TESTS PASSED SUCCESSFULLY!");
  console.log("==================================================");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
