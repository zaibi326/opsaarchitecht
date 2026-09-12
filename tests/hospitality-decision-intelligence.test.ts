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

  // Operational Fingerprint Verification for all 3 stress tests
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
