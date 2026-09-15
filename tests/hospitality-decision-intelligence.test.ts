import {
  evaluateDynamicDecision,
  evaluateHospitalityCase,
  runStressTest,
  computeOperationalFingerprint,
  classifyFailureMode,
  getHospitalityCasesList,
  calculateDataQuality,
  parseAndValidateImportData,
  detectHandoffFractures,
  detectDepartmentalSilos,
  evaluateRaciAuthority,
  evaluateRelationshipCapital,
  generateInstitutionalProtocol,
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

  // ----------------------------------------------------
  // TEST PHASE 10: 8 MANDATORY FLOOR REALITY SCENARIOS (A THROUGH H)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 10: 8 MANDATORY FLOOR REALITY SCENARIOS (A - H) ---");

  // SCENARIO A: PMS VC vs Physical Maintenance Open Ticket (Lockout Enforcement)
  console.log("Evaluating Scenario A: PMS VC vs Physical Maintenance Lockout...");
  const scenarioA = evaluateDynamicDecision(
    {
      domain: "ROOM_RECONCILIATION",
      roomPmsStatus: "VACANT_CLEAN",
      roomHousekeepingStatus: "INSPECTION_PENDING",
      roomMaintenanceStatus: "OPEN_LOCKOUT",
      roomAuthorizedReleaseOwner: "Front Desk Clerk", // unauthorized
    },
    "REAL",
  );
  assert(
    scenarioA.gateResult.decision_status === "ABSTAIN",
    "Scenario A: Strictly evaluates to ABSTAIN when maintenance lockout is active",
  );
  assert(
    scenarioA.gateResult.human_action_required === true,
    "Scenario A: Physical engineering sign-off required prior to key issuance",
  );
  assert(
    scenarioA.gateResult.reason.toLowerCase().includes("lockout") ||
      scenarioA.gateResult.reason.toLowerCase().includes("maintenance"),
    "Scenario A: Rationale cites physical maintenance lockout guardrail",
  );
  assert(
    scenarioA.raciAssessment?.authorityMatch === false,
    "Scenario A: Front Desk Clerk flagged as authority mismatch for locked room release",
  );

  // SCENARIO B: Reservation No-Show with VIP Corporate Account & Severe Weather Clause
  console.log("Evaluating Scenario B: VIP Corporate Account Flight / Weather Disruption...");
  const scenarioB = evaluateDynamicDecision(
    {
      domain: "RESERVATION_POLICY",
      resGuestTier: "VIP_TIER_1",
      resCorporateAccountAnnualValue: 140000,
      resFlightDelayedOrCancelled: true,
      resHasSevereWeatherClause: true,
      resRoomNightRate: 350,
    },
    "REAL",
  );
  assert(
    scenarioB.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Scenario B: Weather flight disruption halts auto-release via HUMAN_OVERRIDE_REQUIRED",
  );
  assert(
    scenarioB.recommendedAction.toLowerCase().includes("hold room") ||
      scenarioB.recommendedAction.toLowerCase().includes("waive penalty"),
    "Scenario B: Recommends holding room and waiving cancellation fee under MSA protection",
  );
  assert(
    scenarioB.financialExposure.relationshipCapitalPreserved === 140000,
    "Scenario B: Calculates £140,000 corporate relationship capital preserved",
  );

  // SCENARIO C: Housekeeping Turnover Defect with Delayed CMMS Dispatch
  console.log("Evaluating Scenario C: Housekeeping Turnover Defect & Delayed Handoff...");
  const scenarioC = evaluateDynamicDecision(
    {
      domain: "HOUSEKEEPING_TURNOVER",
      hkDeparturesCount: 140,
      hkLateCheckoutsCount: 12,
      hkVipArrivalsCount: 14,
      hkTurnaroundTimeMinutes: 45,
      hkAvailableAttendants: 14,
      hkUnresolvedMaintenanceHolds: 4,
    },
    "REAL",
  );
  assert(
    scenarioC.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED" ||
      scenarioC.gateResult.decision_status === "ESCALATE",
    "Scenario C: Turnaround defect triggers human intervention gate",
  );
  assert(
    scenarioC.handoffFracturesIdentified.some((f) => f.fractureType === "DELAYED_HANDOFF"),
    "Scenario C: Identifies DELAYED_HANDOFF fracture in floor turnaround",
  );
  assert(
    scenarioC.handoffFracturesIdentified.reduce((acc, f) => acc + f.costOfInaction, 0) > 0,
    "Scenario C: Calculates empirical Cost of Inaction (COI > £0)",
  );

  // SCENARIO D: Front Office Unauthorized Room Release Attempt
  console.log("Evaluating Scenario D: Front Office Unauthorized Room Release Attempt...");
  const raciAssessmentD = evaluateRaciAuthority(
    "ROOM_RECONCILIATION",
    "Front Desk Agent",
    "Front Desk Agent",
    {
      roomMaintenanceStatus: "OPEN_LOCKOUT",
      roomAuthorizedReleaseOwner: "Front Desk Agent",
    },
  );
  assert(
    raciAssessmentD.authorityMatch === false,
    "Scenario D: Front Desk Agent attempting room release with open lockout is unauthorized",
  );
  assert(
    raciAssessmentD.authorityAmbiguityWarning !== undefined &&
      raciAssessmentD.authorityAmbiguityWarning.toLowerCase().includes("unauthorized"),
    "Scenario D: Emits explicit authority ambiguity warning",
  );

  // SCENARIO E: Key Employee Holding Critical Relationship Knowledge
  console.log("Evaluating Scenario E: Key-Person Dependency & Institutional Protocol...");
  const relationshipAnalysisE = evaluateRelationshipCapital({
    domain: "FB_CAPACITY",
    propertyContext: { hotelName: "Grand Opus", totalRooms: 350, currentOccupancyPercent: 94 },
  });
  const highRiskAsset = relationshipAnalysisE.assets.find(
    (a) => a.keyPersonDependencyRisk === "CRITICAL" || a.keyPersonDependencyRisk === "HIGH",
  );
  assert(
    highRiskAsset !== undefined,
    "Scenario E: Identifies critical key-person dependency asset in organizational network",
  );
  if (highRiskAsset) {
    const protocolE = generateInstitutionalProtocol(highRiskAsset);
    assert(
      protocolE.institutionalThresholdStatus === "INSTITUTIONALIZED",
      "Scenario E: Successfully converts personal workaround into INSTITUTIONALIZED protocol",
    );
    assert(
      (protocolE.redundantBackupRoles?.length ?? 0) >= 2,
      "Scenario E: Protocol specifies at least 2 redundant backup roles",
    );
    assert(
      protocolE.standardOperatingProcedureRef !== undefined &&
        protocolE.standardOperatingProcedureRef.startsWith("SOP-"),
      "Scenario E: Assigns formal SOP standard operating procedure reference",
    );
  }

  // SCENARIO F: Paper Profit vs Frontline Capacity Squeeze
  console.log("Evaluating Scenario F: Paper Profit vs Frontline Capacity Squeeze...");
  const scenarioF = evaluateDynamicDecision(
    {
      domain: "FB_CAPACITY",
      fbDemandCovers: 390,
      fbCapacityPerHour: 240,
      fbRosteredLaborHours: 40,
      fbActualLaborHours: 54,
      fbHourlyLaborRate: 30,
      fbWholesaleGroupPercent: 50,
      fbVipGuestsAffectedCount: 18,
      fbFoodCostAmount: 3800,
    },
    "REAL",
  );
  assert(
    scenarioF.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED" ||
      scenarioF.gateResult.decision_status === "ESCALATE",
    "Scenario F: Severe frontline capacity squeeze mandates human override",
  );
  assert(
    (scenarioF.contextualAnalysis.capacityPressureRatio ?? 0) > 1.2,
    "Scenario F: Calculates high capacity pressure ratio (>1.2x)",
  );
  assert(
    scenarioF.financialExposure.laborOverrun > 0 &&
      (scenarioF.financialExposure.guestCompensationExposure ?? 0) > 0,
    "Scenario F: Calculates true labor overrun and guest compensation risk behind paper revenue",
  );

  // SCENARIO G: Multiple Departments Conflicting Telemetry / Silo Detection
  console.log("Evaluating Scenario G: Conflicting Telemetry Across Departmental Silos...");
  const silosG = detectDepartmentalSilos({
    roomPmsStatus: "VACANT_CLEAN",
    roomHousekeepingStatus: "INSPECTION_PENDING",
    roomMaintenanceStatus: "OPEN_LOCKOUT",
    pickupEventShiftDays: 7,
    pickupCurrentPaceIndex: 80,
  });
  assert(silosG.length >= 2, "Scenario G: Detects multiple departmental silos with conflicting data");
  assert(
    silosG.some((s) => s.departmentA === "FRONT_OFFICE" && s.departmentB === "HOUSEKEEPING"),
    "Scenario G: Detects FO <-> HK silo discrepancy",
  );
  assert(
    silosG.some((s) => s.departmentA === "HOUSEKEEPING" && s.departmentB === "ENGINEERING"),
    "Scenario G: Detects HK <-> ENG maintenance lockout silo discrepancy",
  );
  assert(
    silosG.every((s) => (s.recommendedRealignment?.length ?? s.realignmentAction.length) > 10),
    "Scenario G: Provides actionable realignment protocol for each silo",
  );

  // SCENARIO H: Critical Ambiguity / Missing Tacit Context Guardrail
  console.log("Evaluating Scenario H: Missing Tacit Context & Uncertainty Guardrail...");
  const scenarioH = evaluateDynamicDecision(
    {
      domain: "ROOM_RECONCILIATION",
      tacitContextMissing: true,
      roomPmsStatus: "VACANT_CLEAN",
    },
    "REAL",
  );
  assert(
    scenarioH.gateResult.decision_status === "ABSTAIN",
    "Scenario H: Refuses false certainty and evaluates strictly to ABSTAIN",
  );
  assert(
    scenarioH.gateResult.reason.includes("Insufficient context — human review required"),
    "Scenario H: Reason explicitly declares 'Insufficient context — human review required'",
  );
  assert(
    scenarioH.dataQuality.overallScore < 50,
    "Scenario H: Drastically lowers data quality score when tacit context is absent",
  );

  // ----------------------------------------------------
  // TEST PHASE 11: 7 HANDOFF FRACTURE TYPES & SILOS ENGINE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 11: 7 HANDOFF FRACTURE TYPES ---");
  const fractures = detectHandoffFractures({
    domain: "ROOM_RECONCILIATION",
    roomPmsStatus: "VACANT_CLEAN",
    roomHousekeepingStatus: "INSPECTION_PENDING",
    roomMaintenanceStatus: "OPEN_LOCKOUT",
    hkLateCheckoutsCount: 15,
    hkVipArrivalsCount: 10,
    pickupEventShiftDays: 7,
    pickupCurrentPaceIndex: 85,
    fbWholesaleGroupPercent: 45,
    fbDemandCovers: 380,
    fbCapacityPerHour: 250,
  });

  const detectedTypes = new Set(fractures.map((f) => f.fractureType));
  assert(
    detectedTypes.has("CONFLICTING_STATUS"),
    "Handoff engine detects CONFLICTING_STATUS fracture",
  );
  assert(
    detectedTypes.has("DELAYED_HANDOFF"),
    "Handoff engine detects DELAYED_HANDOFF fracture",
  );
  assert(
    detectedTypes.has("INFORMATION_LATENCY"),
    "Handoff engine detects INFORMATION_LATENCY fracture",
  );
  assert(
    detectedTypes.has("OWNERSHIP_AMBIGUITY"),
    "Handoff engine detects OWNERSHIP_AMBIGUITY fracture",
  );
  assert(
    fractures.every((f) => f.costOfInaction > 0),
    "All detected handoff fractures calculate empirical Cost of Inaction (COI)",
  );

  // ----------------------------------------------------
  // TEST PHASE 12: RACI GOVERNANCE MATRIX VERIFICATION
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 12: RACI GOVERNANCE & AUTHORITY VERIFICATION ---");
  // Legitimate Chief Engineer release
  const raciAuthorized = evaluateRaciAuthority(
    "ROOM_RECONCILIATION",
    "Chief Engineer",
    "Director of Operations",
    {
      roomMaintenanceStatus: "OPEN_LOCKOUT",
      roomAuthorizedReleaseOwner: "Chief Engineer",
    },
  );
  assert(
    raciAuthorized.authorityMatch === true,
    "Chief Engineer verified as authorized release owner for maintenance lockout",
  );
  assert(
    raciAuthorized.responsible === "Chief Engineer" &&
      raciAuthorized.accountable === "Director of Operations",
    "Maps correct Responsible and Accountable roles according to RACI matrix",
  );

  // ----------------------------------------------------
  // TEST PHASE 13: RELATIONSHIP CAPITAL & INSTITUTIONAL THRESHOLDS
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 13: RELATIONSHIP CAPITAL ARCHITECTURE ---");
  const relReport = evaluateRelationshipCapital({
    domain: "REVENUE_PICKUP",
    propertyContext: { hotelName: "The Grand Opus Hotel", totalRooms: 350, currentOccupancyPercent: 92 },
  });
  assert(
    relReport.networkMetrics.totalNodes >= 4,
    "Relationship capital map contains multi-departmental network nodes",
  );
  assert(
    relReport.networkMetrics.keyPersonDependencyScore > 50,
    "Quantifies organizational key-person dependency score",
  );
  assert(
    relReport.protocols.length === relReport.assets.length,
    "Generates 1:1 Institutional Threshold Protocols for all informal assets",
  );

  // ----------------------------------------------------
  // TEST PHASE 14: OPERATIONAL FINGERPRINT STRUCTURAL LEARNING
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 14: OPERATIONAL FINGERPRINT STRUCTURAL LEARNING ---");
  const fp = computeOperationalFingerprint();
  assert(
    fp.keyPersonDependencyScore !== undefined && fp.keyPersonDependencyScore > 0,
    "Fingerprint includes key-person dependency score",
  );
  assert(
    fp.siloFrictionIndex !== undefined && fp.siloFrictionIndex > 0,
    "Fingerprint includes departmental silo friction index",
  );
  assert(
    Array.isArray(fp.structuralWeaknesses) && fp.structuralWeaknesses.length > 0,
    "Fingerprint synthesizes structural weaknesses from empirical failure traces",
  );
  assert(
    Array.isArray(fp.recurringHandoffFractures) && fp.recurringHandoffFractures.length > 0,
    "Fingerprint tracks recurring handoff fractures",
  );
  assert(
    Array.isArray(fp.recurringOwnershipGaps) && fp.recurringOwnershipGaps.length > 0,
    "Fingerprint tracks recurring ownership gaps",
  );
  assert(
    Array.isArray(fp.recurringRelationshipDependencies) && fp.recurringRelationshipDependencies.length > 0,
    "Fingerprint tracks recurring relationship dependencies",
  );

  // ----------------------------------------------------
  // TEST PHASE 15: REAL-FLOOR STRESS TEST SUITE (SCENARIOS A, B, C)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 15: REAL-FLOOR STRESS TESTS (SCENARIOS A, B, C) ---");

  // CASE 1: Scenario A - VIP Exception Loop
  const scenarioAResult = runStressTest({
    id: "stress-a-test",
    title: "Scenario A: VIP Exception Loop",
    category: "CAPACITY_OVERBOOKING",
    scenarioId: "SCENARIO_A_VIP_EXCEPTION_LOOP",
    occupancyPercent: 96,
    vipGuestTier: "VIP_TIER_1",
    supervisorRole: "Front Desk Floor Supervisor",
    bypassGateAttempted: true,
    raciAuthorizationObtained: false,
    displacedCorporateCount: 1,
    rushHousekeepingUnits: 2,
    costOfInaction: 8840,
    stressParameters: { surgeMultiplier: 1.35, laborDeficitPercent: 20, supplierLeadTimeDays: 2 },
  });

  assert(scenarioAResult.vipAudit !== undefined, "Scenario A generates structured VIP Exception Audit");
  assert(scenarioAResult.vipAudit?.exceptionType === "UNAUTHORIZED_EXCEPTION", "Scenario A classifies bypass as UNAUTHORIZED_EXCEPTION");
  assert(scenarioAResult.vipAudit?.isLegitimate === true, "Scenario A validates exception is contextually legitimate (not auto-branded bad)");
  assert(scenarioAResult.vipAudit?.raciAuthorized === false, "Scenario A confirms RACI authorization was NOT obtained");
  assert(scenarioAResult.vipAudit?.authorizedOwner === "Director of Operations / General Manager", "Scenario A identifies correct authority owner");
  assert(scenarioAResult.vipAudit?.decisionGateBypassed === "Gate 2: Operational Capacity & RACI Authorization", "Scenario A identifies bypassed decision gate");
  assert(scenarioAResult.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED", "Scenario A sets decision state to HUMAN_OVERRIDE_REQUIRED");
  assert(scenarioAResult.failureMode?.code === "VIP_GATE_BYPASS", "Scenario A classifies failure mode as VIP_GATE_BYPASS");
  assert(scenarioAResult.vipAudit?.floorAuditAnswers.length === 8, "Scenario A provides answers to all 8 real-floor operational questions");
  assert(scenarioAResult.decisionTrace.steps.length === 12, "Scenario A creates full 12-stage decision trace");
  assert(scenarioAResult.vipAudit?.cascadingFriction.length === 4, "Scenario A traces complete cascade (corporate displacement, HK overtime, defect rework, relation capital)");

  // CASE 2: Scenario B - Cross-Departmental Silent Failure
  const scenarioBResult = runStressTest({
    id: "stress-b-test",
    title: "Scenario B: Cross-Departmental Silent Failure",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "SCENARIO_B_CROSS_DEPT_SILENT_FAILURE",
    fAndBConfidenceScore: 99,
    housekeepingTurnoverLagMinutes: 42,
    uninspectedRoomsCount: 16,
    crossDeptDependencyActive: true,
    costOfInaction: 6420,
    stressParameters: { surgeMultiplier: 1.25, laborDeficitPercent: 15, supplierLeadTimeDays: 1 },
  });

  assert(scenarioBResult.crossDeptAudit !== undefined, "Scenario B generates Cross-Departmental Silent Failure audit");
  assert(scenarioBResult.crossDeptAudit?.fAndBTelemetryConfidence === 99, "Scenario B records F&B telemetry at 99% confidence");
  assert(
    (scenarioBResult.crossDeptAudit?.operationalConfidence ?? 100) < 50,
    `Scenario B proves High Data Confidence ≠ High Operational Confidence (${scenarioBResult.crossDeptAudit?.operationalConfidence}%)`,
  );
  assert(scenarioBResult.crossDeptAudit?.siloConflictIdentified === true, "Scenario B surfaces cross-silo conflict");
  assert(scenarioBResult.crossDeptAudit?.hiddenFailureDetected === true, "Scenario B detects hidden Housekeeping operational degradation");
  assert(scenarioBResult.gateResult.decision_status === "ESCALATE", "Scenario B sets decision state to ESCALATE for cross-silo mobilization");
  assert(scenarioBResult.failureMode?.code === "SILO_CONFIDENCE_MISMATCH", "Scenario B classifies failure mode as SILO_CONFIDENCE_MISMATCH");

  // CASE 3: Scenario C - Premature Automation Threshold
  const scenarioCResult = runStressTest({
    id: "stress-c-test",
    title: "Scenario C: Premature Automation Threshold",
    category: "VIP_ESCALATION",
    scenarioId: "SCENARIO_C_PREMATURE_AUTOMATION_THRESHOLD",
    anomalyDetected: true,
    persistenceIntervalsObserved: 1,
    persistenceRequired: 5,
    dataVolatilityPercent: 86,
    rateSpikeMagnitudePercent: 48,
    costOfInaction: 24500,
    stressParameters: { surgeMultiplier: 1.5, laborDeficitPercent: 10, supplierLeadTimeDays: 1 },
  });

  assert(scenarioCResult.automationAudit !== undefined, "Scenario C generates Premature Automation Threshold audit");
  assert(scenarioCResult.automationAudit?.oneOffAnomaly === true, "Scenario C recognizes one-off anomaly data skew");
  assert(scenarioCResult.automationAudit?.sufficientEvidence === false, "Scenario C identifies insufficient persistence (1/5 intervals)");
  assert(scenarioCResult.automationAudit?.automationThresholdMet === false, "Scenario C detects automation threshold is NOT met");
  assert(scenarioCResult.automationAudit?.confidenceDegradationApplied === true, "Scenario C applies confidence degradation");
  assert(scenarioCResult.gateResult.decision_status === "ABSTAIN", "Scenario C triggers HARD STOP / ABSTAIN");
  assert(
    scenarioCResult.gateResult.reason.includes("Insufficient persistence and conflicting evidence. Automated action withheld pending human validation."),
    "Scenario C outputs exact mandated STOP explanation",
  );
  assert(scenarioCResult.failureMode?.code === "PREMATURE_AUTOMATION", "Scenario C classifies failure mode as PREMATURE_AUTOMATION");

  // ----------------------------------------------------
  // CASE 4: SCENARIO D — PHANTOM INVENTORY TRAP
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 16: TEST D — PHANTOM INVENTORY TRAP ---");

  // 1. Normal / Safe condition
  const scenarioDSafe = runStressTest({
    id: "stress-d-safe",
    title: "Scenario D: Synchronized Inventory Baseline",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "D_PHANTOM_INVENTORY",
    pmsAvailableInventory: 10,
    otaChannelInventory: 10,
    syncAgeMinutes: 2,
    bookingVelocityPerHour: 2,
    compressionLevelPercent: 80,
    controlledReleaseExecuted: false,
    costOfInaction: 0,
    stressParameters: { surgeMultiplier: 1.0, laborDeficitPercent: 0, supplierLeadTimeDays: 0 },
  });
  assert(scenarioDSafe.phantomAudit !== undefined, "Scenario D produces structured Phantom Inventory Audit");
  assert(scenarioDSafe.phantomAudit?.distributionGateState === "SAFE", "Scenario D Safe: Gate state is SAFE");
  assert(scenarioDSafe.gateResult.decision_status === "RECOMMEND", "Scenario D Safe: Decision status is RECOMMEND");
  assert(scenarioDSafe.phantomAudit?.hardStopTriggered === false, "Scenario D Safe: Hard stop is FALSE");

  // 2. Threshold Warning condition
  const scenarioDWarning = runStressTest({
    id: "stress-d-warning",
    title: "Scenario D: Latency Drift Warning",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "D_PHANTOM_INVENTORY",
    pmsAvailableInventory: 6,
    otaChannelInventory: 9,
    syncAgeMinutes: 14,
    bookingVelocityPerHour: 4,
    compressionLevelPercent: 90,
    controlledReleaseExecuted: false,
    costOfInaction: 2500,
    stressParameters: { surgeMultiplier: 1.1, laborDeficitPercent: 5, supplierLeadTimeDays: 0 },
  });
  assert(scenarioDWarning.phantomAudit?.distributionGateState === "MONITOR", "Scenario D Warning: Gate state is MONITOR");
  assert(scenarioDWarning.gateResult.decision_status === "ESCALATE", "Scenario D Warning: Decision status is ESCALATE");

  // 3. Critical Breach (Hard Stop)
  const scenarioDCritical = runStressTest({
    id: "stress-d-critical",
    title: "Scenario D: Critical Phantom Inventory Breach",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "D_PHANTOM_INVENTORY",
    pmsAvailableInventory: 2,
    otaChannelInventory: 18,
    syncAgeMinutes: 45,
    bookingVelocityPerHour: 12,
    compressionLevelPercent: 98,
    controlledReleaseExecuted: false,
    costOfInaction: 18620,
    stressParameters: { surgeMultiplier: 1.5, laborDeficitPercent: 20, supplierLeadTimeDays: 1 },
  });
  assert(scenarioDCritical.phantomAudit?.distributionGateState === "DISTRIBUTION_HARD_STOP", "Scenario D Critical: Triggers DISTRIBUTION_HARD_STOP");
  assert(scenarioDCritical.gateResult.decision_status === "ABSTAIN", "Scenario D Critical: Engine halts via ABSTAIN");
  assert(scenarioDCritical.containmentState === "DISTRIBUTION HARD STOP", "Scenario D Critical: Enforces DISTRIBUTION HARD STOP containment state");
  assert(scenarioDCritical.phantomAudit?.hardStopTriggered === true, "Scenario D Critical: hardStopTriggered is TRUE");
  assert(scenarioDCritical.phantomAudit?.safetyBoundaryBreached === true, "Scenario D Critical: safetyBoundaryBreached is TRUE");
  assert((scenarioDCritical.phantomAudit?.breachTriggers?.length ?? 0) >= 3, "Scenario D Critical: Detects active safety boundary breach triggers");
  assert((scenarioDCritical.phantomAudit?.affectedDistributionChannels?.length ?? 0) === 5, "Scenario D Critical: Tracks 5 affected distribution channels");
  assert(scenarioDCritical.phantomAudit?.affectedDistributionChannels?.[0]?.status === "HARD_STOP_ZEROED", "Scenario D Critical: OTA channel zeroed out on hard stop");
  assert((scenarioDCritical.phantomAudit?.refusedDecisions?.length ?? 0) === 4, "Scenario D Critical: Explicitly records 4 deliberate system refusals");
  assert(scenarioDCritical.phantomAudit?.refusedDecisions?.some((r) => r.decisionType === "GUEST_RELOCATION") === true, "Scenario D Critical: Deliberately refuses automated guest relocation");
  assert(scenarioDCritical.phantomAudit?.refusedDecisions?.some((r) => r.decisionType === "ROOM_UPGRADE") === true, "Scenario D Critical: Deliberately refuses automated room upgrade");
  assert(scenarioDCritical.phantomAudit?.refusedDecisions?.some((r) => r.decisionType === "GUEST_COMPENSATION") === true, "Scenario D Critical: Deliberately refuses automated compensation");
  assert(scenarioDCritical.phantomAudit?.refusedDecisions?.some((r) => r.decisionType === "ALTERNATIVE_ACCOMMODATION") === true, "Scenario D Critical: Deliberately refuses automated alternative hotel booking");
  assert(scenarioDCritical.phantomAudit?.humanAuthorityAction?.routedToRole.includes("Duty Manager") === true, "Scenario D Critical: Routes floor decisions to Duty Manager");
  assert(scenarioDCritical.containmentExplanation !== undefined, "Scenario D Critical: Populates executive containment explanation");
  assert(scenarioDCritical.containmentExplanation?.whatRefusedToDecide.includes("relocation") === true, "Scenario D Critical: Containment explanation records refused relocation");
  assert(scenarioDCritical.governanceFlow !== undefined, "Scenario D Critical: Populates 8-stage governance flow");
  assert(scenarioDCritical.dataConfidence <= 25, `Scenario D Critical: Data confidence collapses due to stale sync (${scenarioDCritical.dataConfidence}%)`);
  assert(scenarioDCritical.cost_of_inaction.estimatedCostOfInaction > 10000, "Scenario D Critical: Accurately calculates Cost of Inaction (£18,620)");
  assert(scenarioDCritical.decisionTrace.steps.length === 12, "Scenario D Critical: Generates complete 12-stage decision trace");
  assert(scenarioDCritical.failureMode?.code === "PHANTOM_INVENTORY", "Scenario D Critical: Classifies failure mode as PHANTOM_INVENTORY");

  // 4. Human Override / Controlled Release & Duty Manager Floor Resolution
  const scenarioDOverride = runStressTest({
    id: "stress-d-override",
    title: "Scenario D: Human Authorized Controlled Release",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "D_PHANTOM_INVENTORY",
    pmsAvailableInventory: 2,
    otaChannelInventory: 18,
    syncAgeMinutes: 45,
    bookingVelocityPerHour: 12,
    compressionLevelPercent: 98,
    controlledReleaseExecuted: true,
    dutyManagerOverrideApplied: true,
    costOfInaction: 18620,
    stressParameters: { surgeMultiplier: 1.5, laborDeficitPercent: 20, supplierLeadTimeDays: 1 },
  });
  assert(scenarioDOverride.phantomAudit?.distributionGateState === "CONTROLLED_RELEASE", "Scenario D Override: Transitions to CONTROLLED_RELEASE");
  assert(scenarioDOverride.gateResult.decision_status === "RECOMMEND", "Scenario D Override: Decision status unlocks to RECOMMEND");
  assert(scenarioDOverride.operationalConfidence === 92, "Scenario D Override: Operational confidence restored to 92%");
  assert(scenarioDOverride.phantomAudit?.humanAuthorityAction?.decisionStatus === "OVERRIDE_RECORDED", "Scenario D Override: Records OVERRIDE_RECORDED for Duty Manager");
  assert((scenarioDOverride.phantomAudit?.humanAuthorityAction?.displacedGuestResolutions?.length ?? 0) === 2, "Scenario D Override: Records 2 displaced guest resolutions by human authority");

  // ----------------------------------------------------
  // CASE 5: SCENARIO E — BANQUET CANCELLATION RIPPLE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 17: TEST E — BANQUET CANCELLATION RIPPLE ---");

  // 1. Normal Banquet In-Play
  const scenarioENormal = runStressTest({
    id: "stress-e-normal",
    title: "Scenario E: Active Banquet Execution",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "E_BANQUET_CANCELLATION",
    expectedCovers: 450,
    banquetRevenue: 38000,
    laborHoursScheduled: 180,
    partTimeLaborHours: 120,
    hourlyLaborRate: 26,
    cancellationNoticeHours: 72,
    alternativeOutletDemand: 80,
    serviceObligationsSafe: true,
    costOfInaction: 0,
    stressParameters: { surgeMultiplier: 1.0, laborDeficitPercent: 0, supplierLeadTimeDays: 0 },
  });
  assert(scenarioENormal.banquetAudit !== undefined, "Scenario E produces structured Banquet Cancellation Audit");
  assert(scenarioENormal.banquetAudit?.laborDecisionAction === "MAINTAIN_CURRENT_ROSTER", "Scenario E Normal: Maintains current labor roster");
  assert(scenarioENormal.gateResult.decision_status === "RECOMMEND", "Scenario E Normal: Decision status is RECOMMEND");

  // 2. Warning Condition (Early Attrition)
  const scenarioEWarning = runStressTest({
    id: "stress-e-warning",
    title: "Scenario E: Early Attrition Warning",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "E_BANQUET_CANCELLATION",
    expectedCovers: 180,
    banquetRevenue: 16000,
    laborHoursScheduled: 140,
    partTimeLaborHours: 80,
    hourlyLaborRate: 26,
    cancellationNoticeHours: 36,
    alternativeOutletDemand: 60,
    serviceObligationsSafe: true,
    costOfInaction: 2100,
    stressParameters: { surgeMultiplier: 1.1, laborDeficitPercent: 5, supplierLeadTimeDays: 0 },
  });
  assert(scenarioEWarning.banquetAudit?.laborDecisionAction === "REALLOCATE_CORE_STAFF", "Scenario E Warning: Reallocates core staff");
  assert(scenarioEWarning.gateResult.decision_status === "ESCALATE", "Scenario E Warning: Decision status is ESCALATE");

  // 3. Critical Breach (Abrupt Cancellation & Multi-Tier Cascade)
  const scenarioECritical = runStressTest({
    id: "stress-e-critical",
    title: "Scenario E: Abrupt Convention Cancellation",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "E_BANQUET_CANCELLATION",
    expectedCovers: 0,
    banquetRevenue: 0,
    laborHoursScheduled: 180,
    partTimeLaborHours: 120,
    hourlyLaborRate: 26,
    cancellationNoticeHours: 6,
    alternativeOutletDemand: 40,
    serviceObligationsSafe: true,
    materialityThresholdCovers: 100,
    materialityThresholdRevenue: 8000,
    costOfInaction: 5040,
    stressParameters: { surgeMultiplier: 1.5, laborDeficitPercent: 15, supplierLeadTimeDays: 1 },
  });
  assert(scenarioECritical.banquetAudit?.laborDecisionAction === "THROTTLE_AGENCY_LABOR", "Scenario E Critical: Triggers THROTTLE_AGENCY_LABOR");
  assert(scenarioECritical.containmentState === "LABOR THROTTLE / CONTROLLED REALLOCATION", "Scenario E Critical: Enforces LABOR THROTTLE / CONTROLLED REALLOCATION containment state");
  assert(scenarioECritical.banquetAudit?.agencyHoursCancelled === 120, "Scenario E Critical: Cancels 120 part-time agency labor hours");
  assert((scenarioECritical.banquetAudit?.laborCostSaved ?? 0) >= 3000, "Scenario E Critical: Safeguards > £3,000 in direct labor cost");
  assert((scenarioECritical.banquetAudit?.unmanagedPrimeCostPercent ?? 0) > 100, "Scenario E Critical: Identifies unmanaged prime cost runaway (>100%)");
  assert((scenarioECritical.banquetAudit?.protectedPrimeCostPercent ?? 100) <= 65, "Scenario E Critical: Stabilizes protected prime cost (≤65%)");
  assert(scenarioECritical.banquetAudit?.isMaterialCancellation === true, "Scenario E Critical: Confirms cancellation is material");
  assert(scenarioECritical.banquetAudit?.procurementHoldStatus === "PO_FREEZE_DISPATCHED", "Scenario E Critical: Status is PO_FREEZE_DISPATCHED");
  assert((scenarioECritical.banquetAudit?.pendingPurchaseOrders?.length ?? 0) === 4, "Scenario E Critical: Tracks 4 pending supplier POs");
  assert((scenarioECritical.banquetAudit?.pendingPurchaseOrdersFrozen ?? 0) >= 3, "Scenario E Critical: Freezes pending supplier POs outside cutoff window");
  assert((scenarioECritical.banquetAudit?.procurementExposurePrevented ?? 0) > 0, "Scenario E Critical: Safeguards procurement capital (> £0)");
  assert(scenarioECritical.banquetAudit?.prepScheduleStatus === "PREP_HALTED_RECALIBRATED", "Scenario E Critical: Kitchen prep status is PREP_HALTED_RECALIBRATED");
  assert((scenarioECritical.banquetAudit?.kitchenPrepBatches?.length ?? 0) === 4, "Scenario E Critical: Tracks 4 kitchen prep batches");
  assert(scenarioECritical.banquetAudit?.prepBatchesHaltedCount === 4, "Scenario E Critical: Halts unstarted kitchen prep batches");
  assert((scenarioECritical.banquetAudit?.perishablePrepWasteMitigated ?? 0) > 0, "Scenario E Critical: Mitigates perishable food prep waste (> £0)");
  assert((scenarioECritical.banquetAudit?.dependencyChain?.length ?? 0) === 6, "Scenario E Critical: Renders 6-stage dependency chain");
  assert(scenarioECritical.banquetAudit?.dependencyChain?.[0]?.stage === "CANCELLATION", "Scenario E Critical: Chain stage 1 is CANCELLATION");
  assert(scenarioECritical.banquetAudit?.dependencyChain?.[1]?.stage === "DEMAND_REDUCTION", "Scenario E Critical: Chain stage 2 is DEMAND_REDUCTION");
  assert(scenarioECritical.banquetAudit?.dependencyChain?.[2]?.stage === "LABOR", "Scenario E Critical: Chain stage 3 is LABOR");
  assert(scenarioECritical.banquetAudit?.dependencyChain?.[3]?.stage === "PROCUREMENT", "Scenario E Critical: Chain stage 4 is PROCUREMENT");
  assert(scenarioECritical.banquetAudit?.dependencyChain?.[4]?.stage === "PREP", "Scenario E Critical: Chain stage 5 is PREP");
  assert(scenarioECritical.banquetAudit?.dependencyChain?.[5]?.stage === "PRIME_COST", "Scenario E Critical: Chain stage 6 is PRIME_COST");
  assert(scenarioECritical.containmentExplanation !== undefined, "Scenario E Critical: Populates executive containment explanation");
  assert(scenarioECritical.governanceFlow !== undefined, "Scenario E Critical: Populates 8-stage governance flow");
  assert(scenarioECritical.failureMode?.code === "LABOR_OVERRUN_RISK", "Scenario E Critical: Classifies failure mode as LABOR_OVERRUN_RISK");

  // 4. Human Override / Service Exception
  const scenarioEOverride = runStressTest({
    id: "stress-e-override",
    title: "Scenario E: Service Exception Flagged",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "E_BANQUET_CANCELLATION",
    expectedCovers: 0,
    banquetRevenue: 0,
    laborHoursScheduled: 180,
    partTimeLaborHours: 120,
    hourlyLaborRate: 26,
    cancellationNoticeHours: 6,
    alternativeOutletDemand: 40,
    serviceObligationsSafe: false, // Cutting violates floor service
    costOfInaction: 5040,
    stressParameters: { surgeMultiplier: 1.5, laborDeficitPercent: 15, supplierLeadTimeDays: 1 },
  });
  assert(scenarioEOverride.gateResult.decision_status === "HUMAN_OVERRIDE_REQUIRED", "Scenario E Exception: Enforces HUMAN_OVERRIDE_REQUIRED");
  assert(scenarioEOverride.human_override.required === true, "Scenario E Exception: Human override is strictly required");
  assert(scenarioEOverride.banquetAudit?.laborDecisionAction === "ESCALATE_FOR_AUTHORIZATION", "Scenario E Exception: Action is ESCALATE_FOR_AUTHORIZATION");

  // 5. Human Manager Authorized Exception (Executive Chef Override)
  const scenarioEChefOverride = runStressTest({
    id: "stress-e-chef-override",
    title: "Scenario E: Executive Chef Prep Exception",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "E_BANQUET_CANCELLATION",
    expectedCovers: 0,
    banquetRevenue: 0,
    laborHoursScheduled: 180,
    partTimeLaborHours: 120,
    hourlyLaborRate: 26,
    cancellationNoticeHours: 18,
    alternativeOutletDemand: 80,
    serviceObligationsSafe: true,
    materialityThresholdCovers: 100,
    materialityThresholdRevenue: 8000,
    managerOverrideExceptionApplied: true,
    managerOverrideReason: "Executive Chef authorized partial prep release for weekend chef specials.",
    costOfInaction: 5040,
    stressParameters: { surgeMultiplier: 1.0, laborDeficitPercent: 0, supplierLeadTimeDays: 0 },
  });
  assert(scenarioEChefOverride.banquetAudit?.managerOverrideExceptionApplied === true, "Scenario E Chef Override: Manager override exception is applied");
  assert(scenarioEChefOverride.banquetAudit?.prepScheduleStatus === "OVERRIDDEN_MANUAL", "Scenario E Chef Override: Prep status is OVERRIDDEN_MANUAL");

  // ----------------------------------------------------
  // CASE 6: SCENARIO F — NIGHT AUDIT DISCREPANCY GATE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 18: TEST F — NIGHT AUDIT DISCREPANCY GATE ---");

  // 1. Within Tolerance
  const scenarioFNormal = runStressTest({
    id: "stress-f-normal",
    title: "Scenario F: Balanced Reconciliation Close-Out",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "F_NIGHT_AUDIT_GATE",
    posTotalRevenue: 50000,
    bankReconciledTotal: 49850,
    approvedSafetyMarginPercent: 1.0,
    maxToleranceAmount: 500,
    unsettledTerminalCount: 0,
    financialControllerOverride: false,
    costOfInaction: 0,
    stressParameters: { surgeMultiplier: 1.0, laborDeficitPercent: 0, supplierLeadTimeDays: 0 },
  });
  assert(scenarioFNormal.nightAuditGate !== undefined, "Scenario F produces structured Night Audit Discrepancy Audit");
  assert(scenarioFNormal.nightAuditGate?.reportingStatus === "VERIFIED", "Scenario F Normal: Reporting status is VERIFIED");
  assert(scenarioFNormal.nightAuditGate?.executiveDashboardLocked === false, "Scenario F Normal: Executive dashboard is UNLOCKED");
  assert(scenarioFNormal.gateResult.decision_status === "RECOMMEND", "Scenario F Normal: Decision status is RECOMMEND");

  // 2. Warning Drift
  const scenarioFWarning = runStressTest({
    id: "stress-f-warning",
    title: "Scenario F: Borderline Reconciliation Drift",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "F_NIGHT_AUDIT_GATE",
    posTotalRevenue: 50000,
    bankReconciledTotal: 49300,
    approvedSafetyMarginPercent: 1.0,
    maxToleranceAmount: 500,
    unsettledTerminalCount: 1,
    financialControllerOverride: false,
    costOfInaction: 700,
    stressParameters: { surgeMultiplier: 1.0, laborDeficitPercent: 0, supplierLeadTimeDays: 0 },
  });
  assert(scenarioFWarning.nightAuditGate?.reportingStatus === "PENDING_FINANCIAL_REVIEW", "Scenario F Warning: Status is PENDING_FINANCIAL_REVIEW");
  assert(scenarioFWarning.gateResult.decision_status === "ESCALATE", "Scenario F Warning: Decision status is ESCALATE");
  assert(scenarioFWarning.nightAuditGate?.executiveDashboardLocked === true, "Scenario F Warning: Executive dashboard is LOCKED pending review");

  // 3. Critical Reconciliation Breach
  const scenarioFCritical = runStressTest({
    id: "stress-f-critical",
    title: "Scenario F: Critical Night Audit Drift Lock",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "F_NIGHT_AUDIT_GATE",
    posTotalRevenue: 84650,
    bankReconciledTotal: 78200,
    approvedSafetyMarginPercent: 1.0,
    maxToleranceAmount: 500,
    unsettledTerminalCount: 3,
    financialControllerOverride: false,
    costOfInaction: 10950,
    stressParameters: { surgeMultiplier: 1.2, laborDeficitPercent: 10, supplierLeadTimeDays: 1 },
  });
  assert(scenarioFCritical.nightAuditGate?.reportingStatus === "FINANCIAL_REPORTING_LOCK", "Scenario F Critical: Triggers FINANCIAL_REPORTING_LOCK");
  assert(scenarioFCritical.containmentState === "FINANCIAL REPORTING LOCK", "Scenario F Critical: Enforces FINANCIAL REPORTING LOCK containment state");
  assert(scenarioFCritical.gateResult.decision_status === "ABSTAIN", "Scenario F Critical: Decision status is ABSTAIN");
  assert(scenarioFCritical.nightAuditGate?.executiveDashboardLocked === true, "Scenario F Critical: Executive reporting strictly locked");
  assert(scenarioFCritical.cost_of_inaction.estimatedCostOfInaction === 10950, "Scenario F Critical: Records Cost of Inaction (£10,950)");
  assert(scenarioFCritical.failureMode?.code === "FINANCIAL_RECONCILIATION_LOCK", "Scenario F Critical: Classifies failure mode as FINANCIAL_RECONCILIATION_LOCK");

  // 4. Financial Controller Override
  const scenarioFOverride = runStressTest({
    id: "stress-f-override",
    title: "Scenario F: Financial Controller Verified Override",
    category: "SUPPLY_CHAIN_SHORTAGE",
    scenarioId: "F_NIGHT_AUDIT_GATE",
    posTotalRevenue: 84650,
    bankReconciledTotal: 78200,
    approvedSafetyMarginPercent: 1.0,
    maxToleranceAmount: 500,
    unsettledTerminalCount: 3,
    financialControllerOverride: true,
    costOfInaction: 10950,
    stressParameters: { surgeMultiplier: 1.2, laborDeficitPercent: 10, supplierLeadTimeDays: 1 },
  });
  assert(scenarioFOverride.nightAuditGate?.reportingStatus === "VERIFIED", "Scenario F Override: Reporting status unlocked to VERIFIED");
  assert(scenarioFOverride.nightAuditGate?.executiveDashboardLocked === false, "Scenario F Override: Executive dashboard unlocked");
  assert(scenarioFOverride.gateResult.decision_status === "RECOMMEND", "Scenario F Override: Decision status is RECOMMEND");

  // ----------------------------------------------------
  // TEST PHASE 19: PHANTOM WALK-IN / OVERBOOKING CASCADE (SCENARIO G)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 19: PHANTOM WALK-IN / OVERBOOKING CASCADE (SCENARIO G) ---");

  // 1. Scenario G Normal: Balanced inventory
  const scenarioGNormal = runStressTest({
    scenarioId: "G_OVERBOOKING_CASCADE",
    occupancyPercent: 96,
    otaOverbookedCount: 0,
    physicalRoomsRemaining: 4,
    vipArrivalEnRoute: false,
  });
  assert(scenarioGNormal.gateResult.decision_status === "RECOMMEND", "Scenario G Normal: Status is RECOMMEND");
  assert(scenarioGNormal.overbookingCascadeAudit?.distributionHardStopActive === false, "Scenario G Normal: No distribution hard-stop");

  // 2. Scenario G Critical: OTA overbooking collides with VIP late arrival
  const scenarioGCritical = runStressTest({
    scenarioId: "G_OVERBOOKING_CASCADE",
    occupancyPercent: 102,
    otaOverbookedCount: 3,
    physicalRoomsRemaining: -2,
    vipArrivalEnRoute: true,
    vipGuestName: "Lord Alistair Sterling",
    vipTier: "VIP_TIER_1 (Global Chairman / 42 Stays)",
    vipLifetimeStays: 42,
    relationshipEquityValue: 14500,
    dutyManagerOverrideApplied: false,
  });
  assert(scenarioGCritical.gateResult.decision_status === "ABSTAIN", "Scenario G Critical: Engine strictly ABSTAINS on automated relocation");
  assert(scenarioGCritical.overbookingCascadeAudit?.distributionHardStopActive === true, "Scenario G Critical: Distribution Hard Stop triggered immediately");
  assert(scenarioGCritical.overbookingCascadeAudit?.automatedDistributionZeroed === true, "Scenario G Critical: Third-party distribution feeds zeroed");
  assert(scenarioGCritical.containmentState === "DISTRIBUTION HARD STOP", "Scenario G Critical: Containment state is DISTRIBUTION HARD STOP");
  assert(scenarioGCritical.overbookingCascadeAudit?.automatedGuestDecisionsRefused === true, "Scenario G Critical: Refuses automated guest sacrifice/walking");
  assert(scenarioGCritical.overbookingCascadeAudit?.refusedAutomatedActions.length === 3, "Scenario G Critical: Logs 3 refused automated action rules");
  assert(scenarioGCritical.overbookingCascadeAudit?.mandatoryHumanGateActive === true, "Scenario G Critical: Mandatory Human Gate active");
  assert(scenarioGCritical.overbookingCascadeAudit?.availableAlternatives.length >= 2, "Scenario G Critical: Surfaces partner luxury alternative options");
  assert(scenarioGCritical.cost_of_inaction.estimatedCostOfInaction >= 14500, "Scenario G Critical: Quantifies VIP relationship exposure (£14,500+)");
  assert(scenarioGCritical.failureMode?.code === "OVERBOOKING_CASCADE", "Scenario G Critical: Classifies failure mode as OVERBOOKING_CASCADE");
  assert(scenarioGCritical.decisionTrace.steps.length === 10, "Scenario G Critical: 10-stage decision trace recorded");
  assert(scenarioGCritical.decisionTrace.steps[0].stage === "SIGNAL", "Scenario G Trace: Stage 1 is SIGNAL");
  assert(scenarioGCritical.decisionTrace.steps[1].stage === "CONTEXT", "Scenario G Trace: Stage 2 is CONTEXT");
  assert(scenarioGCritical.decisionTrace.steps[2].stage === "RISK_VARIANCE", "Scenario G Trace: Stage 3 is RISK_VARIANCE");
  assert(scenarioGCritical.decisionTrace.steps[3].stage === "DECISION_GATE", "Scenario G Trace: Stage 4 is DECISION_GATE");
  assert(scenarioGCritical.decisionTrace.steps[4].stage === "AUTHORITY", "Scenario G Trace: Stage 5 is AUTHORITY");
  assert(scenarioGCritical.decisionTrace.steps[5].stage === "CONTAINMENT", "Scenario G Trace: Stage 6 is CONTAINMENT");
  assert(scenarioGCritical.decisionTrace.steps[6].stage === "HUMAN_ACTION", "Scenario G Trace: Stage 7 is HUMAN_ACTION");
  assert(scenarioGCritical.decisionTrace.steps[7].stage === "OUTCOME", "Scenario G Trace: Stage 8 is OUTCOME");
  assert(scenarioGCritical.decisionTrace.steps[8].stage === "FAILURE_MODE", "Scenario G Trace: Stage 9 is FAILURE_MODE");
  assert(scenarioGCritical.decisionTrace.steps[9].stage === "LEARNING", "Scenario G Trace: Stage 10 is LEARNING");

  // 3. Scenario G Duty Manager Override / Resolution
  const scenarioGOverride = runStressTest({
    scenarioId: "G_OVERBOOKING_CASCADE",
    occupancyPercent: 102,
    otaOverbookedCount: 3,
    physicalRoomsRemaining: -2,
    vipArrivalEnRoute: true,
    vipGuestName: "Lord Alistair Sterling",
    vipTier: "VIP_TIER_1 (Global Chairman / 42 Stays)",
    vipLifetimeStays: 42,
    relationshipEquityValue: 14500,
    dutyManagerOverrideApplied: true,
    dutyManagerRelocationOption: "EXECUTIVE_SUITE_UPGRADE",
    dutyManagerNotes: "Duty Manager assigned Executive Suite 501 to VIP; arranged partner transfer to The Savoy for transient guest.",
  });
  assert(scenarioGOverride.gateResult.decision_status === "RECOMMEND", "Scenario G Override: Status transitions to RECOMMEND");
  assert(scenarioGOverride.overbookingCascadeAudit?.dutyManagerResolutionStatus === "DUTY_MANAGER_RESOLVED", "Scenario G Override: Resolution status is DUTY_MANAGER_RESOLVED");
  assert(scenarioGOverride.overbookingCascadeAudit?.dutyManagerDecision?.relationshipPreserved === true, "Scenario G Override: VIP relationship capital preserved");

  // ----------------------------------------------------
  // TEST PHASE 20: GHOST MAINTENANCE ROOM SQUEEZE (SCENARIO H)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 20: GHOST MAINTENANCE ROOM SQUEEZE (SCENARIO H) ---");

  // 1. Scenario H Critical: Safety Hold active, unauthorized bypass attempted under 98% occupancy
  const scenarioHCritical = runStressTest({
    scenarioId: "H_MAINTENANCE_ROOM_SQUEEZE",
    roomNumber: "Suite 418",
    hazardType: "HVAC_REFRIGERANT_LEAK",
    occupancyPercent: 98,
    unauthorizedOverrideAttempted: true,
    overrideAttemptedBy: "Front Desk Reception Supervisor",
    overrideReason: "Lobby queue pressure and VIP walk-in demand",
    physicalSafetyClearanceProvided: false,
  });
  assert(scenarioHCritical.gateResult.decision_status === "ABSTAIN", "Scenario H Critical: Decision status is ABSTAIN");
  assert(scenarioHCritical.containmentState === "SAFETY INTERLOCK HARD STOP", "Scenario H Critical: Containment state is SAFETY INTERLOCK HARD STOP");
  assert(scenarioHCritical.maintenanceSqueezeAudit?.checkInHardStopTriggered === true, "Scenario H Critical: PMS check-in hard-stopped");
  assert(scenarioHCritical.maintenanceSqueezeAudit?.keyCutBlocked === true, "Scenario H Critical: Electronic key card encoder immobilized");
  assert(scenarioHCritical.maintenanceSqueezeAudit?.pmsReleaseBlocked === true, "Scenario H Critical: PMS inventory release blocked");
  assert(scenarioHCritical.maintenanceSqueezeAudit?.releasePermitted === false, "Scenario H Critical: Room release strictly refused without engineering cert");
  assert(scenarioHCritical.maintenanceSqueezeAudit?.lifeSafetyLiabilitySafeguarded === 75000, "Scenario H Critical: Protects £75,000 life-safety liability");
  assert(scenarioHCritical.failureMode?.code === "MAINTENANCE_SAFETY_BREACH", "Scenario H Critical: Classifies failure mode as MAINTENANCE_SAFETY_BREACH");
  assert(scenarioHCritical.decisionTrace.steps.length === 10, "Scenario H Critical: 10-stage decision trace recorded");

  // 2. Scenario H Clearance: Certified Physical Engineering Sign-off
  const scenarioHCleared = runStressTest({
    scenarioId: "H_MAINTENANCE_ROOM_SQUEEZE",
    roomNumber: "Suite 418",
    hazardType: "HVAC_REFRIGERANT_LEAK",
    occupancyPercent: 98,
    unauthorizedOverrideAttempted: true,
    physicalSafetyClearanceProvided: true,
    engineeringSignoffEngineer: "Lead Mechanical Engineer J. Davies",
    checklistCompleted: true,
  });
  assert(scenarioHCleared.gateResult.decision_status === "RECOMMEND", "Scenario H Clearance: Status transitions to RECOMMEND");
  assert(scenarioHCleared.maintenanceSqueezeAudit?.releasePermitted === true, "Scenario H Clearance: Room release permitted");
  assert(scenarioHCleared.maintenanceSqueezeAudit?.keyCutBlocked === false, "Scenario H Clearance: Key card encoder unlocked");
  assert(scenarioHCleared.maintenanceSqueezeAudit?.engineeringStatus === "CLEARED_FOR_OCCUPANCY", "Scenario H Clearance: Status is CLEARED_FOR_OCCUPANCY");

  // ----------------------------------------------------
  // TEST PHASE 21: MID-SHIFT F&B REVENUE LEAKAGE (SCENARIO I)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 21: MID-SHIFT F&B REVENUE LEAKAGE (SCENARIO I) ---");

  // 1. Scenario I Normal: Within approved service margins
  const scenarioINormal = runStressTest({
    scenarioId: "I_MIDSHIFT_FB_LEAKAGE",
    unpostedChecksAgingMinutes: 30,
    compPercentageOfShiftRevenue: 2.5,
    fbDirectorOverrideApplied: false,
  });
  assert(scenarioINormal.gateResult.decision_status === "RECOMMEND", "Scenario I Normal: Status is RECOMMEND");
  assert(scenarioINormal.midShiftLeakageAudit?.escalationTriggered === false, "Scenario I Normal: No mid-shift escalation");

  // 2. Scenario I Critical: In-Shift Check Aging (>45m) & Comp Velocity (>4%)
  const scenarioICritical = runStressTest({
    scenarioId: "I_MIDSHIFT_FB_LEAKAGE",
    outletName: "The Grand Oak Dining Room",
    activeShift: "Saturday Dinner Service",
    coversServed: 240,
    openChecksCount: 18,
    unpostedChecksAgingMinutes: 65,
    unpostedChecksAmount: 4850,
    managerCompsCount: 7,
    managerCompsAmount: 1820,
    compPercentageOfShiftRevenue: 11.2,
    safetyThresholdAgingMinutes: 45,
    safetyThresholdCompPercent: 4.0,
    fbDirectorOverrideApplied: false,
  });
  assert(scenarioICritical.gateResult.decision_status === "ESCALATE", "Scenario I Critical: Status is ESCALATE");
  assert(scenarioICritical.midShiftLeakageAudit?.escalationTriggered === true, "Scenario I Critical: Mid-shift escalation triggered");
  assert(scenarioICritical.midShiftLeakageAudit?.escalatedBeforeShiftClose === true, "Scenario I Critical: Escalated BEFORE shift close (not deferred to Night Audit)");
  assert(scenarioICritical.midShiftLeakageAudit?.posCompLockApplied === true, "Scenario I Critical: Server POS comp functionality locked");
  assert(scenarioICritical.containmentState === "MID-SHIFT COMP LOCK / ACTIVE ESCALATION", "Scenario I Critical: Containment state is MID-SHIFT COMP LOCK");
  assert(scenarioICritical.midShiftLeakageAudit?.midShiftVarianceAmount === 6670, "Scenario I Critical: Calculates mid-shift variance (£6,670)");
  assert(scenarioICritical.failureMode?.code === "MID_SHIFT_REVENUE_LEAKAGE", "Scenario I Critical: Classifies failure mode as MID_SHIFT_REVENUE_LEAKAGE");
  assert(scenarioICritical.decisionTrace.steps.length === 10, "Scenario I Critical: 10-stage decision trace recorded");

  // 3. Scenario I F&B Director In-Shift Reconciliation
  const scenarioIOverride = runStressTest({
    scenarioId: "I_MIDSHIFT_FB_LEAKAGE",
    unpostedChecksAgingMinutes: 65,
    unpostedChecksAmount: 4850,
    managerCompsAmount: 1820,
    compPercentageOfShiftRevenue: 11.2,
    fbDirectorOverrideApplied: true,
    fbDirectorNotes: "F&B Director reconciled delayed checks (£4,123 collected before guest departure); approved 2 verified service recovery comps.",
  });
  assert(scenarioIOverride.gateResult.decision_status === "RECOMMEND", "Scenario I Override: Status transitions to RECOMMEND");
  assert((scenarioIOverride.midShiftLeakageAudit?.recoveredBeforeShiftCloseAmount ?? 0) > 4000, "Scenario I Override: Revenue recovered before tables departed");

  // --- TEST PHASE 22: MULTI-CHANNEL OVERRIDE CONFLICT (SCENARIO J) ---
  console.log("\n--- TEST PHASE 22: MULTI-CHANNEL OVERRIDE CONFLICT (SCENARIO J) ---");
  // 1. Critical Conflict: Latency + Group Block Release triggers Distribution Hard-Stop and Suppresses Automation
  const scenarioJCritical = runStressTest({
    scenarioId: "J_MULTI_CHANNEL_CONFLICT",
    channelLatencySeconds: 145,
    otaPendingBookings: 12,
    pmsAvailableCount: 3,
    groupBlockReleasedCount: 15,
    groupBlockContractCode: "GRP-TECHCONF-2026",
    dutyManagerLtvEvaluated: false,
    credentialOnlyBypassAttempted: false,
  });
  assert(scenarioJCritical.multiChannelAudit !== undefined, "Scenario J produces structured MultiChannelOverrideConflictAudit");
  assert(scenarioJCritical.gateResult.decision_status === "ABSTAIN", "Scenario J Critical: Engine strictly ABSTAINS on automated decisions");
  assert(scenarioJCritical.multiChannelAudit?.distributionHardStopActive === true, "Scenario J Critical: Distribution hard-stop triggered immediately");
  assert(scenarioJCritical.multiChannelAudit?.containmentState === "DISTRIBUTION HARD STOP / AUTO RECOMMENDATION SUPPRESSED", "Scenario J Critical: Containment state is DISTRIBUTION HARD STOP / AUTO RECOMMENDATION SUPPRESSED");
  assert(scenarioJCritical.multiChannelAudit?.autoRecommendationSuppressed === true, "Scenario J Critical: Automated relocation/upgrade/comp recommendations strictly suppressed");
  assert((scenarioJCritical.multiChannelAudit?.suppressedActionRules.length ?? 0) >= 4, "Scenario J Critical: Logs suppressed action rules");
  assert(scenarioJCritical.multiChannelAudit?.humanDecisionGateActive === true, "Scenario J Critical: Mandates explicit Duty Manager human decision gate");
  assert(scenarioJCritical.multiChannelAudit?.motto === "Hard-stop automated; guest relocation decision human-controlled.", "Scenario J Critical: Codifies motto 'Hard-stop automated; guest relocation decision human-controlled.'");
  assert(scenarioJCritical.failureMode?.code === "MULTI_CHANNEL_OVERRIDE_CONFLICT", "Scenario J Critical: Classifies failure mode as MULTI_CHANNEL_OVERRIDE_CONFLICT");
  assert(scenarioJCritical.decisionTrace.steps.length === 10, "Scenario J Critical: 10-stage decision trace recorded");
  assert(scenarioJCritical.decisionTrace.steps[0].action === "SIGNAL", "Scenario J Trace: Stage 1 is SIGNAL");
  assert(scenarioJCritical.decisionTrace.steps[1].action === "PMS_OTA_SYNC_UNCERTAINTY", "Scenario J Trace: Stage 2 is PMS_OTA_SYNC_UNCERTAINTY");
  assert(scenarioJCritical.decisionTrace.steps[2].action === "INVENTORY_CONFLICT", "Scenario J Trace: Stage 3 is INVENTORY_CONFLICT");
  assert(scenarioJCritical.decisionTrace.steps[3].action === "DISTRIBUTION_HARD_STOP", "Scenario J Trace: Stage 4 is DISTRIBUTION_HARD_STOP");
  assert(scenarioJCritical.decisionTrace.steps[4].action === "AUTO_RECOMMENDATION_SUPPRESSED", "Scenario J Trace: Stage 5 is AUTO_RECOMMENDATION_SUPPRESSED");
  assert(scenarioJCritical.decisionTrace.steps[5].action === "HUMAN_DECISION_GATE", "Scenario J Trace: Stage 6 is HUMAN_DECISION_GATE");
  assert(scenarioJCritical.decisionTrace.steps[6].action === "LTV_TIER_EVALUATION", "Scenario J Trace: Stage 7 is LTV_TIER_EVALUATION");
  assert(scenarioJCritical.decisionTrace.steps[7].action === "AUTHORIZED_DECISION", "Scenario J Trace: Stage 8 is AUTHORIZED_DECISION");
  assert(scenarioJCritical.decisionTrace.steps[8].action === "ACTION", "Scenario J Trace: Stage 9 is ACTION");
  assert(scenarioJCritical.decisionTrace.steps[9].action === "OUTCOME", "Scenario J Trace: Stage 10 is OUTCOME");

  // 2. Credential-Only Bypass Attempt Blocked
  const scenarioJBypass = runStressTest({
    scenarioId: "J_MULTI_CHANNEL_CONFLICT",
    channelLatencySeconds: 145,
    otaPendingBookings: 12,
    pmsAvailableCount: 3,
    groupBlockReleasedCount: 15,
    dutyManagerLtvEvaluated: false,
    credentialOnlyBypassAttempted: true,
  });
  assert(scenarioJBypass.gateResult.decision_status === "ABSTAIN", "Scenario J Bypass: Credential-only bypass rejected with ABSTAIN");
  assert(scenarioJBypass.multiChannelAudit?.credentialBypassBlocked === true, "Scenario J Bypass: Credential presence alone cannot bypass human gate");

  // 3. Duty Manager Authorized Decision with Guest LTV Tier Evaluation
  const scenarioJAuthorized = runStressTest({
    scenarioId: "J_MULTI_CHANNEL_CONFLICT",
    channelLatencySeconds: 145,
    otaPendingBookings: 12,
    pmsAvailableCount: 3,
    groupBlockReleasedCount: 15,
    dutyManagerLtvEvaluated: true,
    guestLtvTier: "TIER_1_GLOBAL_AMBASSADOR",
    guestLoyaltySpend: 48500,
    corporateAccountContext: "Global Strategic Enterprise - TechSummit Keynote Host (£480k portfolio)",
    dutyManagerNotes: "Duty Manager Charles Tan personally assigned released Executive Suites to Tier 1 Guests and offered private lounge reception.",
  });
  assert(scenarioJAuthorized.gateResult.decision_status === "RECOMMEND", "Scenario J Authorized: Transitions to RECOMMEND after Duty Manager LTV evaluation");
  assert(scenarioJAuthorized.multiChannelAudit?.resolutionStatus === "DUTY_MANAGER_AUTHORIZED", "Scenario J Authorized: Resolution status is DUTY_MANAGER_AUTHORIZED");
  assert(scenarioJAuthorized.multiChannelAudit?.humanDecisionGateActive === false, "Scenario J Authorized: Human gate cleared");
  assert(scenarioJAuthorized.gateResult.relationshipCapital.equityPreserved === true, "Scenario J Authorized: Relationship equity preserved");

  // --- TEST PHASE 23: DIGITAL RUBBER-STAMPING RISK (SCENARIO K) ---
  console.log("\n--- TEST PHASE 23: DIGITAL RUBBER-STAMPING RISK (SCENARIO K) ---");
  // 1. Digital Sign-Off Alone: Hard-Stop Enforced, Scrutiny Multiplier Active
  const scenarioKCritical = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    workOrderNumber: "WO-2026-HVAC-994",
    hvacRefrigerantHazard: true,
    digitalSignOffPresent: true,
    digitalSignOffRole: "CHIEF_ENGINEER",
    secondaryVerificationCompleted: false,
    occupancyPressure: 0.98,
    vipWaitingArrival: true,
    frontDeskBypassAttempted: false,
  });
  assert(scenarioKCritical.digitalRubberStampingAudit !== undefined, "Scenario K produces structured DigitalRubberStampingAudit");
  assert(scenarioKCritical.gateResult.decision_status === "ABSTAIN", "Scenario K Critical: Engine strictly ABSTAINS on digital sign-off alone");
  assert(scenarioKCritical.digitalRubberStampingAudit?.roomReleaseStatus === "BLOCKED_PENDING_SECONDARY_VERIFICATION", "Scenario K Critical: Room release blocked pending secondary verification");
  assert(scenarioKCritical.digitalRubberStampingAudit?.roomStatusRemainsOutOfOrder === true, "Scenario K Critical: Room remains strictly OUT_OF_ORDER");
  assert(scenarioKCritical.digitalRubberStampingAudit?.keyCuttingBlocked === true, "Scenario K Critical: Front desk key cutting blocked");
  assert(scenarioKCritical.digitalRubberStampingAudit?.pmsReleaseBlocked === true, "Scenario K Critical: PMS inventory release blocked");
  assert(scenarioKCritical.digitalRubberStampingAudit?.containmentState === "PHYSICAL SAFETY GATE HARD STOP", "Scenario K Critical: Containment state is PHYSICAL SAFETY GATE HARD STOP");
  assert((scenarioKCritical.digitalRubberStampingAudit?.scrutinyMultiplier ?? 0) >= 1.5, "Scenario K Critical: High occupancy (98%) elevates scrutiny multiplier to 1.5x (never weakens safety gate)");
  assert(scenarioKCritical.digitalRubberStampingAudit?.motto === "Credential validation ≠ physical safety validation.", "Scenario K Critical: Codifies motto 'Credential validation ≠ physical safety validation.'");
  assert(scenarioKCritical.failureMode?.code === "DIGITAL_RUBBER_STAMPING_RISK", "Scenario K Critical: Classifies failure mode as DIGITAL_RUBBER_STAMPING_RISK");
  assert(scenarioKCritical.decisionTrace.steps.length === 10, "Scenario K Critical: 10-stage decision trace recorded");
  assert(scenarioKCritical.decisionTrace.steps[0].action === "MAINTENANCE_SIGNAL", "Scenario K Trace: Stage 1 is MAINTENANCE_SIGNAL");
  assert(scenarioKCritical.decisionTrace.steps[1].action === "ROOM_OUT_OF_ORDER", "Scenario K Trace: Stage 2 is ROOM_OUT_OF_ORDER");
  assert(scenarioKCritical.decisionTrace.steps[2].action === "OCCUPANCY_PRESSURE", "Scenario K Trace: Stage 3 is OCCUPANCY_PRESSURE");
  assert(scenarioKCritical.decisionTrace.steps[3].action === "DIGITAL_SIGNOFF_DETECTED", "Scenario K Trace: Stage 4 is DIGITAL_SIGNOFF_DETECTED");
  assert(scenarioKCritical.decisionTrace.steps[4].action === "SECONDARY_VERIFICATION_REQUIRED", "Scenario K Trace: Stage 5 is SECONDARY_VERIFICATION_REQUIRED");
  assert(scenarioKCritical.decisionTrace.steps[5].action === "SAFETY_SCRUTINY_EVALUATION", "Scenario K Trace: Stage 6 is SAFETY_SCRUTINY_EVALUATION");
  assert(scenarioKCritical.decisionTrace.steps[6].action === "EVIDENCE_VALIDATION", "Scenario K Trace: Stage 7 is EVIDENCE_VALIDATION");
  assert(scenarioKCritical.decisionTrace.steps[7].action === "HUMAN_VERIFIED_RELEASE", "Scenario K Trace: Stage 8 is HUMAN_VERIFIED_RELEASE");
  assert(scenarioKCritical.decisionTrace.steps[8].action === "ROOM_STATUS_UPDATE", "Scenario K Trace: Stage 9 is ROOM_STATUS_UPDATE");
  assert(scenarioKCritical.decisionTrace.steps[9].action === "AUDIT_TRACE", "Scenario K Trace: Stage 10 is AUDIT_TRACE");

  // 2. Front Desk Bypass Attempt Blocked Under Pressure
  const scenarioKBypass = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    digitalSignOffPresent: true,
    secondaryVerificationCompleted: false,
    occupancyPressure: 0.98,
    frontDeskBypassAttempted: true,
  });
  assert(scenarioKBypass.gateResult.decision_status === "ABSTAIN", "Scenario K Bypass: Front desk bypass rejected with ABSTAIN");
  assert(scenarioKBypass.digitalRubberStampingAudit?.frontDeskBypassBlocked === true, "Scenario K Bypass: High occupancy pressure cannot weaken safety gate");

  // 3. Verified Safe Release with Dual Verification (Cross-Dept + Photo Checklist)
  const scenarioKCleared = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    hvacRefrigerantHazard: true,
    digitalSignOffPresent: true,
    secondaryVerificationCompleted: true,
    secondaryVerificationType: "BOTH",
    physicalChecklistCompleted: true,
    photoEvidenceAttached: true,
    crossDepartmentSignOff: true,
    safetyInspectorName: "Executive Housekeeper Maria Santos & Safety Officer David Chen",
    occupancyPressure: 0.98,
    verifiedNotes: "Physical sniffer test negative for refrigerant leak; airflow sensors confirmed 21°C steady; room sanitized and released.",
  });
  assert(scenarioKCleared.gateResult.decision_status === "RECOMMEND", "Scenario K Cleared: Transitions to RECOMMEND after verified dual physical inspection");
  assert(scenarioKCleared.digitalRubberStampingAudit?.roomReleaseStatus === "VERIFIED_SAFE_RELEASE_PERMITTED", "Scenario K Cleared: Room release status is VERIFIED_SAFE_RELEASE_PERMITTED");
  assert(scenarioKCleared.digitalRubberStampingAudit?.roomStatusRemainsOutOfOrder === false, "Scenario K Cleared: Room marked safe for occupancy");
  assert(scenarioKCleared.digitalRubberStampingAudit?.keyCuttingBlocked === false, "Scenario K Cleared: Key card cutting unlocked");
  assert(scenarioKCleared.digitalRubberStampingAudit?.pmsReleaseBlocked === false, "Scenario K Cleared: PMS release unlocked");

  // --- TEST PHASE 24: TIME-BOUND HUMAN ESCALATION & HIGH-VOLUME QUEUE (SCENARIO L) ---
  console.log("\n--- TEST PHASE 24: TIME-BOUND HUMAN ESCALATION & HIGH-VOLUME QUEUE (SCENARIO L) ---");

  // 1. Peak check-in surge: 10 exceptions with DM timeout -> ESCALATE, never auto-approve
  const scenarioLTimeout10 = runStressTest({
    scenarioId: "L_HIGH_VOLUME_HUMAN_GATE",
    volume: 10,
    arrivalVelocity: 10,
    dutyManagerAvailable: false,
    responseWindowMinutes: 10,
    elapsedMinutes: 12,
    escalationRole: "Operations Manager",
  });
  assert(scenarioLTimeout10.highVolumeHumanGateAudit !== undefined, "Scenario L: Produces structured HighVolumeHumanGateAudit");
  assert(scenarioLTimeout10.gateResult.decision_status === "ESCALATE", "Scenario L Timeout: Decision status strictly ESCALATE (never RECOMMEND/auto-approve)");
  assert(scenarioLTimeout10.highVolumeHumanGateAudit?.operationalState === "ESCALATION_OVERDUE", "Scenario L Timeout: Operational state is ESCALATION_OVERDUE");
  assert(scenarioLTimeout10.highVolumeHumanGateAudit?.timeoutTriggered === true, "Scenario L Timeout: Timeout triggered on SLA expiry");
  assert(scenarioLTimeout10.highVolumeHumanGateAudit?.escalationRole === "Operations Manager", "Scenario L Timeout: Escalates authority to Operations Manager");
  assert(scenarioLTimeout10.highVolumeHumanGateAudit?.ruleCodified === "TIMEOUT → ESCALATE → HUMAN AUTHORITY REQUIRED", "Scenario L Timeout: Enforces rule TIMEOUT → ESCALATE → HUMAN AUTHORITY REQUIRED");
  assert(scenarioLTimeout10.failureMode?.code === "HIGH_VOLUME_GATE_BOTTLENECK", "Scenario L: Classifies failure mode as HIGH_VOLUME_GATE_BOTTLENECK");
  assert(scenarioLTimeout10.decisionTrace.steps.length === 11, "Scenario L: 11-stage decision trace recorded");
  assert(scenarioLTimeout10.decisionTrace.steps[0].action === "EXCEPTION_ARRIVAL_INGESTION", "Scenario L Trace: Stage 1 is EXCEPTION_ARRIVAL_INGESTION");
  assert(scenarioLTimeout10.decisionTrace.steps[4].action === "RESPONSE_WINDOW_COUNTDOWN", "Scenario L Trace: Stage 5 is RESPONSE_WINDOW_COUNTDOWN");
  assert(scenarioLTimeout10.decisionTrace.steps[5].action === "RESPONSE_WINDOW_EXPIRY_CHECK", "Scenario L Trace: Stage 6 is RESPONSE_WINDOW_EXPIRY_CHECK");
  assert(scenarioLTimeout10.decisionTrace.steps[6].action === "AUTHORITY_ESCALATION", "Scenario L Trace: Stage 7 is AUTHORITY_ESCALATION");
  assert(scenarioLTimeout10.decisionTrace.steps[10].action === "QUEUE_BOTTLENECK_CODIFICATION", "Scenario L Trace: Stage 11 is QUEUE_BOTTLENECK_CODIFICATION");

  // 2. Multi-tier Priority Queue Ordering (CRITICAL before HIGH, HIGH before MEDIUM, etc.)
  const queue = scenarioLTimeout10.highVolumeHumanGateAudit?.queue || [];
  assert(queue.length === 10, "Scenario L: Queue contains 10 items");
  assert(queue[0].priority === "CRITICAL", "Scenario L Priority: First item in prioritized queue is CRITICAL");
  const criticalItems = queue.filter(q => q.priority === "CRITICAL");
  const lowItems = queue.filter(q => q.priority === "LOW");
  assert(criticalItems.length > 0 && lowItems.length > 0, "Scenario L Priority: Queue contains diverse priority tiers");
  assert(criticalItems[0].queuePosition < lowItems[0].queuePosition, "Scenario L Priority: CRITICAL items rank ahead of LOW items");

  // 3. Peak check-in surge: 20 and 50 simultaneous exceptions simulation
  const scenarioL20 = runStressTest({
    scenarioId: "L_HIGH_VOLUME_HUMAN_GATE",
    volume: 20,
    arrivalVelocity: 15,
    dutyManagerAvailable: false,
    responseWindowMinutes: 8,
    elapsedMinutes: 10,
  });
  assert(scenarioL20.highVolumeHumanGateAudit?.volume === 20, "Scenario L 20: Successfully handles 20 concurrent exceptions");
  assert(scenarioL20.highVolumeHumanGateAudit?.bottleneckDetected === true, "Scenario L 20: Bottleneck detected under load");

  const scenarioL50 = runStressTest({
    scenarioId: "L_HIGH_VOLUME_HUMAN_GATE",
    volume: 50,
    arrivalVelocity: 25,
    dutyManagerAvailable: false,
    responseWindowMinutes: 5,
    elapsedMinutes: 8,
  });
  assert(scenarioL50.highVolumeHumanGateAudit?.volume === 50, "Scenario L 50: Successfully handles 50 concurrent exceptions");
  assert(scenarioL50.highVolumeHumanGateAudit?.queue.length === 50, "Scenario L 50: Ingests all 50 items into prioritized queue");

  // 4. Duty Manager active response within window -> RECOMMEND clearance
  const scenarioLCleared = runStressTest({
    scenarioId: "L_HIGH_VOLUME_HUMAN_GATE",
    volume: 10,
    dutyManagerAvailable: true,
    dutyManagerCapacityPerMinute: 4,
    responseWindowMinutes: 15,
    elapsedMinutes: 3,
  });
  assert(scenarioLCleared.gateResult.decision_status === "RECOMMEND", "Scenario L Cleared: Status is RECOMMEND when DM resolves within SLA");
  assert(scenarioLCleared.highVolumeHumanGateAudit?.operationalState === "AUTHORIZED_RELEASE", "Scenario L Cleared: Operational state is AUTHORIZED_RELEASE");
  assert(scenarioLCleared.highVolumeHumanGateAudit?.timeoutTriggered === false, "Scenario L Cleared: No timeout triggered when handled in SLA");

  // --- TEST PHASE 25: PHYSICAL EVIDENCE TIMESTAMP INTEGRITY & ROOM RELEASE GATE (SCENARIO K HARDENING) ---
  console.log("\n--- TEST PHASE 25: PHYSICAL EVIDENCE TIMESTAMP INTEGRITY & ROOM RELEASE GATE (SCENARIO K HARDENING) ---");

  // 1. Clean release with valid timestamp chain & checklist & dual co-sign
  const scenarioKValidEvidence = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    workOrderNumber: "WO-2026-HVAC-994",
    maintenanceTicketId: "WO-2026-HVAC-994",
    maintenanceTicketCreationTimestamp: "2026-09-15T09:00:00.000Z",
    evidenceCreationTimestamp: "2026-09-15T09:45:00.000Z",
    evidenceUploadTimestamp: "2026-09-15T09:48:00.000Z",
    evidenceRoomId: "512",
    digitalEngineeringSignoff: true,
    secondaryVerificationCompleted: true,
    physicalChecklistCompleted: true,
    auditEvidencePhotoUploaded: true,
    crossDepartmentSignOff: true,
    crossDepartmentVerifiedBy: "Executive Housekeeper M. Santos",
  });
  assert(scenarioKValidEvidence.gateResult.decision_status === "RECOMMEND", "Scenario K Clean: Status is RECOMMEND for valid evidence chain");
  assert(scenarioKValidEvidence.digitalRubberStampingAudit?.roomReleaseGatePassed === true, "Scenario K Clean: Room release gate passed");
  assert(scenarioKValidEvidence.digitalRubberStampingAudit?.operationalState === "AUTHORIZED_RELEASE", "Scenario K Clean: Operational state is AUTHORIZED_RELEASE");
  assert(scenarioKValidEvidence.digitalRubberStampingAudit?.evidenceIntegrityStatus === "VERIFIED", "Scenario K Clean: Evidence integrity status is VERIFIED");
  assert(scenarioKValidEvidence.digitalRubberStampingAudit?.keyCuttingBlocked === false, "Scenario K Clean: Key cutting unlocked");
  assert(scenarioKValidEvidence.digitalRubberStampingAudit?.pmsReleaseBlocked === false, "Scenario K Clean: PMS inventory release unlocked");
  assert(scenarioKValidEvidence.decisionTrace.steps.length === 11, "Scenario K Clean: 11-stage decision trace recorded for evidence verification");

  // 2. Pre-dated evidence photo: blocked at Room Release Gate
  const scenarioKPredated = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    maintenanceTicketId: "WO-2026-HVAC-994",
    maintenanceTicketCreationTimestamp: "2026-09-15T09:00:00.000Z",
    evidenceCreationTimestamp: "2026-09-14T18:30:00.000Z", // Created 14.5 hours before ticket!
    evidenceUploadTimestamp: "2026-09-15T09:48:00.000Z",
    evidenceRoomId: "512",
    digitalEngineeringSignoff: true,
    secondaryVerificationCompleted: true,
  });
  assert(scenarioKPredated.gateResult.decision_status === "ABSTAIN", "Scenario K Predated: Engine ABSTAINS on pre-dated evidence");
  assert(scenarioKPredated.digitalRubberStampingAudit?.roomReleaseGatePassed === false, "Scenario K Predated: Room release gate blocked");
  assert(scenarioKPredated.digitalRubberStampingAudit?.evidenceIntegrityStatus === "PREDATED", "Scenario K Predated: Flagged as PREDATED");
  assert(scenarioKPredated.digitalRubberStampingAudit?.operationalState === "EVIDENCE_INVALID", "Scenario K Predated: Operational state is EVIDENCE_INVALID");
  assert(scenarioKPredated.digitalRubberStampingAudit?.roomStatusRemainsOutOfOrder === true, "Scenario K Predated: Room remains OUT_OF_ORDER");
  assert(scenarioKPredated.digitalRubberStampingAudit?.keyCuttingBlocked === true, "Scenario K Predated: Key cutting remains locked");
  assert(scenarioKPredated.digitalRubberStampingAudit?.pmsReleaseBlocked === true, "Scenario K Predated: PMS release remains locked");
  assert(scenarioKPredated.digitalRubberStampingAudit?.roomReleaseGateBlockReason?.includes("predates"), "Scenario K Predated: Provides explicit block reason regarding pre-dating");

  // 3. Recycled photo evidence across work orders: blocked at Room Release Gate
  const scenarioKRecycled = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    maintenanceTicketId: "WO-2026-HVAC-994",
    recycledEvidenceDetected: true,
    digitalEngineeringSignoff: true,
    secondaryVerificationCompleted: true,
  });
  assert(scenarioKRecycled.gateResult.decision_status === "ABSTAIN", "Scenario K Recycled: Engine ABSTAINS on recycled evidence");
  assert(scenarioKRecycled.digitalRubberStampingAudit?.roomReleaseGatePassed === false, "Scenario K Recycled: Room release gate blocked");
  assert(scenarioKRecycled.digitalRubberStampingAudit?.evidenceIntegrityStatus === "RECYCLED_HASH", "Scenario K Recycled: Flagged as RECYCLED_HASH");
  assert(scenarioKRecycled.digitalRubberStampingAudit?.roomReleaseGateBlockReason?.includes("Recycled physical evidence"), "Scenario K Recycled: Explicit recycled evidence block reason");

  // 4. Mismatched room identifier: blocked at Room Release Gate
  const scenarioKRoomMismatch = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    evidenceRoomId: "408", // Photo from Suite 408 presented for Room 512
    digitalEngineeringSignoff: true,
    secondaryVerificationCompleted: true,
  });
  assert(scenarioKRoomMismatch.gateResult.decision_status === "ABSTAIN", "Scenario K Room Mismatch: Engine ABSTAINS on room ID mismatch");
  assert(scenarioKRoomMismatch.digitalRubberStampingAudit?.roomReleaseGatePassed === false, "Scenario K Room Mismatch: Room release gate blocked");
  assert(scenarioKRoomMismatch.digitalRubberStampingAudit?.evidenceIntegrityStatus === "ROOM_MISMATCH", "Scenario K Room Mismatch: Flagged as ROOM_MISMATCH");

  // 5. Unlinked maintenance ticket: blocked
  const scenarioKUnlinked = runStressTest({
    scenarioId: "K_DIGITAL_RUBBER_STAMPING",
    roomNumber: "512",
    evidenceMaintenanceTicketMatch: false,
    digitalEngineeringSignoff: true,
    secondaryVerificationCompleted: true,
  });
  assert(scenarioKUnlinked.gateResult.decision_status === "ABSTAIN", "Scenario K Unlinked: Engine ABSTAINS on unlinked maintenance record");
  assert(scenarioKUnlinked.digitalRubberStampingAudit?.roomReleaseGatePassed === false, "Scenario K Unlinked: Room release gate blocked");

  // Operational Fingerprint Verification for all stress tests (A-L)
  const updatedFp = computeOperationalFingerprint();
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "VIP_GATE_BYPASS"),
    "Operational Fingerprint logs VIP_GATE_BYPASS failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "SILO_CONFIDENCE_MISMATCH"),
    "Operational Fingerprint logs SILO_CONFIDENCE_MISMATCH failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "PREMATURE_AUTOMATION"),
    "Operational Fingerprint logs PREMATURE_AUTOMATION failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "PHANTOM_INVENTORY"),
    "Operational Fingerprint logs PHANTOM_INVENTORY failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "LABOR_OVERRUN_RISK"),
    "Operational Fingerprint logs LABOR_OVERRUN_RISK failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "FINANCIAL_RECONCILIATION_LOCK"),
    "Operational Fingerprint logs FINANCIAL_RECONCILIATION_LOCK failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "OVERBOOKING_CASCADE"),
    "Operational Fingerprint logs OVERBOOKING_CASCADE failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "MAINTENANCE_SAFETY_BREACH"),
    "Operational Fingerprint logs MAINTENANCE_SAFETY_BREACH failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "MID_SHIFT_REVENUE_LEAKAGE"),
    "Operational Fingerprint logs MID_SHIFT_REVENUE_LEAKAGE failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "MULTI_CHANNEL_OVERRIDE_CONFLICT"),
    "Operational Fingerprint logs MULTI_CHANNEL_OVERRIDE_CONFLICT failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "DIGITAL_RUBBER_STAMPING_RISK"),
    "Operational Fingerprint logs DIGITAL_RUBBER_STAMPING_RISK failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((w) => w.code === "HIGH_VOLUME_GATE_BOTTLENECK"),
    "Operational Fingerprint logs HIGH_VOLUME_GATE_BOTTLENECK failure mode",
  );
  assert(
    updatedFp.recurringHandoffFractures.some((f) => f.type === "SHADOW_BACKCHANNEL"),
    "Operational Fingerprint logs SHADOW_BACKCHANNEL handoff fracture",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #7")),
    "Operational Fingerprint integrates Rule #7: VIP Gate Reconciliation",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #8")),
    "Operational Fingerprint integrates Rule #8: Cross-Silo Confidence Discount",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #9")),
    "Operational Fingerprint integrates Rule #9: Anomalous Rate Persistence Threshold",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #10")),
    "Operational Fingerprint integrates Rule #10: Real-Time Channel Latency Guard",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #11")),
    "Operational Fingerprint integrates Rule #11: Banquet Demand Throttle & Prime Cost Cascade",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #12")),
    "Operational Fingerprint integrates Rule #12: Night Audit Safety Margin Gate",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #13")),
    "Operational Fingerprint integrates Rule #13: Phantom Walk-In & Overbooking Hard-Stop",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #14")),
    "Operational Fingerprint integrates Rule #14: Ghost Maintenance Safety Interlock",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #15")),
    "Operational Fingerprint integrates Rule #15: Mid-Shift In-Service Velocity Escalation",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #16")),
    "Operational Fingerprint integrates Rule #16: Multi-Channel Override Conflict & Human Relocation Gate",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #17")),
    "Operational Fingerprint integrates Rule #17: Maintenance Safety Gate & Rubber-Stamping Prevention",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #18")),
    "Operational Fingerprint integrates Rule #18: Time-Bound Human Escalation & Prioritized Decision Queue",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #19")),
    "Operational Fingerprint integrates Rule #19: Physical Evidence Timestamp Integrity & Room Release Gate",
  );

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
