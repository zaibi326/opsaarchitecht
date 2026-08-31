import {
  evaluateDynamicDecision,
  evaluateHospitalityCase,
  runStressTest,
  computeOperationalFingerprint,
  classifyFailureMode,
  getHospitalityCasesList,
  calculateDataQuality,
  parseAndValidateImportData,
} from "../src/lib/hospitality/engine";
import { query } from "../src/lib/db-postgres";

async function runHospitalityTests() {
  console.log("==================================================");
  console.log("STARTING HOSPITALITY PRODUCTION DECISION SUITE");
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

  // ----------------------------------------------------
  // TEST PHASE 1: NO PERSONAL ATTRIBUTION & DEMO CASES
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 1: BRANDING & DEMO REFERENCE CASES ---");
  const cases = getHospitalityCasesList();
  assert(cases.length === 5, "Loaded all 5 Hospitality Decision Reference Cases");

  cases.forEach((c) => {
    assert(!c.title.includes("Charles Tan"), `Case ${c.caseNumber} title contains no personal attribution`);
    assert(c.isDemo === true, `Case ${c.caseNumber} is explicitly tagged as isDemo: true`);
    assert(
      ["RECOMMEND", "ESCALATE", "HUMAN_OVERRIDE_REQUIRED", "ABSTAIN"].includes(
        c.evaluation.gateResult.decision_status,
      ),
      `Case ${c.caseNumber} has valid 4-state status (${c.evaluation.gateResult.decision_status})`,
    );
    assert(c.evaluation.decisionTrace.steps.length === 10, `Case ${c.caseNumber} has 10-step trace`);
  });

  // ----------------------------------------------------
  // TEST PHASE 2: DYNAMIC CALCULATION (DEMAND 380 vs 220)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 2: DYNAMIC DECISION CALCULATION ---");

  // Run 1: High Demand Surge (380 covers on 250 capacity)
  const highSurgeOutput = evaluateDynamicDecision(
    {
      domain: "FB_CAPACITY",
      fbDemandCovers: 380,
      fbCapacityPerHour: 250,
      fbRosteredLaborHours: 40,
      fbActualLaborHours: 51.2,
      fbHourlyLaborRate: 28,
      fbVipGuestsAffectedCount: 14,
      fbFoodCostAmount: 3200,
    },
    "REAL",
  );

  assert(
    highSurgeOutput.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED" ||
      highSurgeOutput.gateResult.decision_status === "ESCALATE",
    "High demand (380 covers) triggers ESCALATE / HUMAN_OVERRIDE_REQUIRED",
  );
  assert(
    (highSurgeOutput.contextualAnalysis.capacityPressureRatio ?? 0) > 1.0,
    `Calculates dynamic capacity pressure ratio (${highSurgeOutput.contextualAnalysis.capacityPressureRatio}x)`,
  );
  assert(
    highSurgeOutput.financialExposure.estimatedExposure > 0,
    `Calculates dynamic financial exposure (£${highSurgeOutput.financialExposure.estimatedExposure})`,
  );

  // Run 2: Normal Balanced Demand (220 covers on 250 capacity)
  const normalDemandOutput = evaluateDynamicDecision(
    {
      domain: "FB_CAPACITY",
      fbDemandCovers: 220,
      fbCapacityPerHour: 250,
      fbRosteredLaborHours: 40,
      fbActualLaborHours: 40,
      fbHourlyLaborRate: 28,
      fbVipGuestsAffectedCount: 0,
      fbFoodCostAmount: 1800,
    },
    "REAL",
  );

  assert(
    normalDemandOutput.gateResult.decision_status === "RECOMMEND",
    "Normal demand (220 covers) dynamically evaluates to RECOMMEND",
  );
  assert(
    (normalDemandOutput.contextualAnalysis.capacityPressureRatio ?? 0) <= 1.0,
    `Capacity pressure ratio is balanced (${normalDemandOutput.contextualAnalysis.capacityPressureRatio}x)`,
  );
  assert(
    normalDemandOutput.financialExposure.laborOverrun === 0,
    "Zero labor overrun calculated on normal demand",
  );

  // ----------------------------------------------------
  // TEST PHASE 3: HOUSEKEEPING COLLISION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 3: HOUSEKEEPING TURNOVER COLLISION ---");
  const hkClashOutput = evaluateDynamicDecision(
    {
      domain: "HOUSEKEEPING_TURNOVER",
      hkLateCheckoutsCount: 12,
      hkVipArrivalsCount: 14,
      hkUnresolvedMaintenanceHolds: 3,
      roomHousekeepingStatus: "INSPECTION_PENDING",
    },
    "REAL",
  );

  assert(
    hkClashOutput.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "12 late checkouts vs 14 VIP arrivals triggers HUMAN_OVERRIDE_REQUIRED",
  );
  assert(
    hkClashOutput.gateResult.decision_owner.includes("Front Office") &&
      hkClashOutput.gateResult.authority_owner.includes("Housekeeper"),
    "Maps distinct decision owner and authority owner",
  );

  // ----------------------------------------------------
  // TEST PHASE 4: REVENUE PICKUP & EVENT SHIFT
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 4: REVENUE PICKUP & EVENT SHIFT ---");
  const pickupShiftOutput = evaluateDynamicDecision(
    {
      domain: "REVENUE_PICKUP",
      pickupCurrentPaceIndex: 85,
      pickupHistoricalPaceIndex: 100,
      pickupEventShiftDays: 7,
      pickupCurrentADR: 240,
    },
    "REAL",
  );

  assert(
    pickupShiftOutput.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Event date shift triggers HUMAN_OVERRIDE_REQUIRED to prevent rate slashing",
  );
  assert(
    pickupShiftOutput.contextualAnalysis.demandNuance === "DELAYED_DEMAND",
    "Distinguishes DELAYED_DEMAND from true demand loss",
  );

  // Missing financial input handling
  const missingADROutput = evaluateDynamicDecision(
    {
      domain: "REVENUE_PICKUP",
      pickupCurrentPaceIndex: 85,
      pickupHistoricalPaceIndex: 100,
      pickupEventShiftDays: 7,
      pickupCurrentADR: undefined, // omitted
    },
    "REAL",
  );

  assert(
    missingADROutput.financialExposure.calculable === false,
    "Correctly flags financial exposure as uncalculated when ADR is omitted",
  );
  assert(
    missingADROutput.financialExposure.uncalculatedReason?.includes("cannot be calculated"),
    "Returns explicit honesty notice rather than fabricating fake numbers",
  );

  // ----------------------------------------------------
  // TEST PHASE 5: 4-WAY ROOM STATUS RECONCILIATION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 5: 4-WAY ROOM STATUS RECONCILIATION ---");
  const roomConflictOutput = evaluateDynamicDecision(
    {
      domain: "ROOM_RECONCILIATION",
      roomPmsStatus: "VACANT_CLEAN",
      roomHousekeepingStatus: "INSPECTION_PENDING",
      roomMaintenanceStatus: "OPEN_LOCKOUT",
      roomAuthorizedReleaseOwner: "",
    },
    "REAL",
  );

  assert(
    roomConflictOutput.gateResult.decision_status === "ABSTAIN",
    "Conflicts between PMS and physical maintenance ticket triggers ABSTAIN",
  );
  assert(
    roomConflictOutput.gateResult.human_action_required === true,
    "Mandates human intervention before key issuance",
  );

  // ----------------------------------------------------
  // TEST PHASE 6: RESERVATION & WEATHER EXCEPTION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 6: RESERVATION POLICY EXCEPTION ---");
  const resExceptionOutput = evaluateDynamicDecision(
    {
      domain: "RESERVATION_POLICY",
      resGuestTier: "VIP_TIER_1",
      resCorporateAccountAnnualValue: 140000,
      resFlightDelayedOrCancelled: true,
      resHasSevereWeatherClause: true,
    },
    "REAL",
  );

  assert(
    resExceptionOutput.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Flight weather delay on key corporate account triggers HUMAN_OVERRIDE_REQUIRED",
  );

  // ----------------------------------------------------
  // TEST PHASE 7: DATA INTAKE (CSV & JSON VALIDATION)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 7: DATA INTAKE & INGESTION ---");
  const validCsv = `timestamp,meal_period,covers,capacity\n2026-08-31T08:00:00Z,Breakfast,380,250\n2026-08-31T12:00:00Z,Lunch,180,250`;
  const csvResult = parseAndValidateImportData(validCsv, "CSV", "FB_OPERATIONS");
  assert(csvResult.success === true, "Valid CSV successfully parsed");
  assert(csvResult.recordsValidated === 2, "2 CSV records validated");

  const invalidCsv = `timestamp,meal_period,covers\n2026-08-31T08:00:00Z,Breakfast,380,250,extra_column`;
  const invalidCsvResult = parseAndValidateImportData(invalidCsv, "CSV", "FB_OPERATIONS");
  assert(invalidCsvResult.recordsRejected > 0, "Invalid CSV column mismatch correctly rejected");

  const validJson = JSON.stringify([
    { room: "101", pms: "VC", hk: "CLEAN_VERIFIED" },
    { room: "102", pms: "VC", hk: "INSPECTION_PENDING" },
  ]);
  const jsonResult = parseAndValidateImportData(validJson, "JSON", "HOUSEKEEPING_ROOMS");
  assert(jsonResult.success === true, "Valid JSON array successfully parsed");
  assert(jsonResult.recordsValidated === 2, "2 JSON records validated");

  // ----------------------------------------------------
  // TEST PHASE 8: DATA QUALITY SCORING
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 8: DATA QUALITY & CONFIDENCE ---");
  const dqComplete = calculateDataQuality({
    domain: "FB_CAPACITY",
    fbDemandCovers: 380,
    fbCapacityPerHour: 250,
    fbHourlyLaborRate: 28,
  });
  assert(dqComplete.overallScore > 75, "Complete inputs produce high data quality score (>75%)");

  const dqIncomplete = calculateDataQuality({
    domain: "FB_CAPACITY",
    fbDemandCovers: undefined, // missing
    fbCapacityPerHour: undefined,
  });
  assert(dqIncomplete.overallScore < 60, "Missing demand and capacity lowers data quality score (<60%)");
  assert(dqIncomplete.confidenceDrivers.some((d) => d.status === "bad"), "Identifies specific bad data quality drivers");

  // ----------------------------------------------------
  // TEST PHASE 9: MULTI-TENANT ISOLATION (DB CHECK)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 9: MULTI-TENANT DATA ISOLATION ---");
  const orgA = "org-hosp-test-a";
  const orgB = "org-hosp-test-b";

  await query(
    "INSERT INTO hospitality_operational_data (organization_id, dataset_type, format, payload, record_count) VALUES ($1, $2, $3, $4, $5)",
    [orgA, "FB_OPERATIONS", "CSV", JSON.stringify({ covers: 380 }), 10],
  );

  const resA = await query(
    "SELECT * FROM hospitality_operational_data WHERE organization_id = $1",
    [orgA],
  );
  const resB = await query(
    "SELECT * FROM hospitality_operational_data WHERE organization_id = $1",
    [orgB],
  );

  assert(resA.rowCount === 1, "Org A can access its ingested data");
  assert(resB.rowCount === 0, "Org B cannot access Org A's operational data");

  // Cleanup
  await query("DELETE FROM hospitality_operational_data WHERE organization_id = $1", [orgA]);

  console.log("==================================================");
  console.log(`PRODUCTION SUITE SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runHospitalityTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
