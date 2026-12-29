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
  ingestOperationalSignals,
  evaluateOverrideLatency,
  detectConflictDeadlocks,
  DEFAULT_ALERT_FATIGUE_CONFIG,
  DEFAULT_OVERRIDE_LATENCY_CONFIG,
  DEFAULT_ARBITRATION_MATRIX_CONFIG,
} from "../src/lib/hospitality/engine";
import type {
  OperationalSignal,
  PendingDecisionTracking,
  ActiveOperationalDecision,
  SafeFallbackPolicy,
  RollingWindowAccumulation,
  ArbitrationMatrixResult,
  TradeOffOption,
} from "../src/lib/hospitality/types";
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
  assert(cases.length >= 5, "Loaded all Hospitality Decision Reference Cases");

  cases.forEach((c) => {
    assert(!c.title.includes("Charles Tan"), `Case ${c.caseNumber} title contains no personal attribution`);
    assert(c.isDemo === true, `Case ${c.caseNumber} is explicitly tagged as isDemo: true`);
    assert(
      ["RECOMMEND", "ESCALATE", "HUMAN_OVERRIDE_REQUIRED", "ABSTAIN"].includes(
        c.evaluation.gateResult.decision_status,
      ),
      `Case ${c.caseNumber} has valid 4-state status (${c.evaluation.gateResult.decision_status})`,
    );
    assert(c.evaluation.decisionTrace.steps.length >= 10, `Case ${c.caseNumber} has valid trace steps (>= 10)`);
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
    `Calculates dynamic financial exposure ($${highSurgeOutput.financialExposure.estimatedExposure})`,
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
    "Scenario B: Calculates $140,000 corporate relationship capital preserved",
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
    "Scenario C: Calculates empirical Cost of Inaction (COI > $0)",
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
  assert(scenarioDCritical.cost_of_inaction.estimatedCostOfInaction > 10000, "Scenario D Critical: Accurately calculates Cost of Inaction ($18,620)");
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
  assert((scenarioECritical.banquetAudit?.laborCostSaved ?? 0) >= 3000, "Scenario E Critical: Safeguards > $3,000 in direct labor cost");
  assert((scenarioECritical.banquetAudit?.unmanagedPrimeCostPercent ?? 0) > 100, "Scenario E Critical: Identifies unmanaged prime cost runaway (>100%)");
  assert((scenarioECritical.banquetAudit?.protectedPrimeCostPercent ?? 100) <= 65, "Scenario E Critical: Stabilizes protected prime cost (≤65%)");
  assert(scenarioECritical.banquetAudit?.isMaterialCancellation === true, "Scenario E Critical: Confirms cancellation is material");
  assert(scenarioECritical.banquetAudit?.procurementHoldStatus === "PO_FREEZE_DISPATCHED", "Scenario E Critical: Status is PO_FREEZE_DISPATCHED");
  assert((scenarioECritical.banquetAudit?.pendingPurchaseOrders?.length ?? 0) === 4, "Scenario E Critical: Tracks 4 pending supplier POs");
  assert((scenarioECritical.banquetAudit?.pendingPurchaseOrdersFrozen ?? 0) >= 3, "Scenario E Critical: Freezes pending supplier POs outside cutoff window");
  assert((scenarioECritical.banquetAudit?.procurementExposurePrevented ?? 0) > 0, "Scenario E Critical: Safeguards procurement capital (> $0)");
  assert(scenarioECritical.banquetAudit?.prepScheduleStatus === "PREP_HALTED_RECALIBRATED", "Scenario E Critical: Kitchen prep status is PREP_HALTED_RECALIBRATED");
  assert((scenarioECritical.banquetAudit?.kitchenPrepBatches?.length ?? 0) === 4, "Scenario E Critical: Tracks 4 kitchen prep batches");
  assert(scenarioECritical.banquetAudit?.prepBatchesHaltedCount === 4, "Scenario E Critical: Halts unstarted kitchen prep batches");
  assert((scenarioECritical.banquetAudit?.perishablePrepWasteMitigated ?? 0) > 0, "Scenario E Critical: Mitigates perishable food prep waste (> $0)");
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
  assert(scenarioFCritical.cost_of_inaction.estimatedCostOfInaction === 10950, "Scenario F Critical: Records Cost of Inaction ($10,950)");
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
  assert(scenarioGCritical.cost_of_inaction.estimatedCostOfInaction >= 14500, "Scenario G Critical: Quantifies VIP relationship exposure ($14,500+)");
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
  assert(scenarioHCritical.maintenanceSqueezeAudit?.lifeSafetyLiabilitySafeguarded === 75000, "Scenario H Critical: Protects $75,000 life-safety liability");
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
  assert(scenarioICritical.midShiftLeakageAudit?.midShiftVarianceAmount === 6670, "Scenario I Critical: Calculates mid-shift variance ($6,670)");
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
    fbDirectorNotes: "F&B Director reconciled delayed checks ($4,123 collected before guest departure); approved 2 verified service recovery comps.",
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
    corporateAccountContext: "Global Strategic Enterprise - TechSummit Keynote Host ($480k portfolio)",
    dutyManagerNotes: "Duty Manager Marcus Vance personally assigned released Executive Suites to Tier 1 Guests and offered private lounge reception.",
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

  // ----------------------------------------------------
  // TEST PHASE 26: ALERT FATIGUE GOVERNANCE & COMPOUNDING VARIANCE (SCENARIO M)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 26: ALERT FATIGUE GOVERNANCE & COMPOUNDING VARIANCE (SCENARIO M) ---");

  // 1. Isolated Signal Behavior
  const isolatedSig: OperationalSignal = {
    id: "sig-iso-1",
    propertyId: "grand-opus-london",
    department: "Food & Beverage",
    operationalZone: "Grand Oak Dining Room",
    process: "Breakfast Buffet Service",
    category: "LABOR_VARIANCE",
    timestamp: new Date().toISOString(),
    severity: "LOW",
    varianceValue: 1.2,
    varianceUnit: "hours overrun",
    thresholdValue: 0.5,
    ownership: {
      decisionOwner: "F&B Floor Supervisor",
      responsibleRole: "Head Waiter",
      accountableRole: "Director of Food & Beverage",
    },
    affectedResourceOrEntity: "OUTLET:Grand Oak Dining Room",
  };

  const isoAudit = ingestOperationalSignals([isolatedSig]);
  assert(isoAudit.clusters.length === 1, "Scenario M Isolated: Produces exactly 1 cluster");
  assert(isoAudit.clusters[0].state === "MONITOR", "Scenario M Isolated: State evaluates to MONITOR");
  assert(isoAudit.clusters[0].governanceDecision === "RECOMMEND", "Scenario M Isolated: Governance decision is RECOMMEND");
  assert(isoAudit.isolatedSignalsMonitoredCount === 1, "Scenario M Isolated: Accurately counts isolated signal");
  assert(!isoAudit.clusters[0].isCompounding, "Scenario M Isolated: Not flagged as compounding");
  assert(isoAudit.alertVolumeReductionPercent === 0, "Scenario M Isolated: Preserved in ledger without silent suppression");

  // 2. Repeated Signals within persistence window
  const repeatedSigs: OperationalSignal[] = [
    { ...isolatedSig, id: "sig-rep-1", varianceValue: 1.2, timestamp: new Date(Date.now() - 45 * 60000).toISOString() },
    { ...isolatedSig, id: "sig-rep-2", varianceValue: 1.8, timestamp: new Date(Date.now() - 25 * 60000).toISOString() },
    { ...isolatedSig, id: "sig-rep-3", varianceValue: 2.5, timestamp: new Date().toISOString() },
  ];
  const repAudit = ingestOperationalSignals(repeatedSigs);
  assert(repAudit.clusters.length === 1, "Scenario M Repeated: Aggregated into single cluster");
  assert(repAudit.clusters[0].signalCount === 3, "Scenario M Repeated: Cluster records 3 signals");
  assert(
    repAudit.clusters[0].state === "PERSISTENT" || repAudit.clusters[0].state === "ESCALATE",
    "Scenario M Repeated: Evaluates to PERSISTENT or ESCALATE due to recurrence and upward variance",
  );
  assert(
    repAudit.clusters[0].governanceDecision === "ESCALATE",
    "Scenario M Repeated: Upward variance triggers supervisor escalation",
  );
  assert(repAudit.alertVolumeReductionPercent === 67, "Scenario M Repeated: 67% alert noise reduction achieved");

  // 3. Cross-Category Variance Compounding
  const compoundingSigs: OperationalSignal[] = [
    { ...isolatedSig, id: "sig-cmp-1", category: "LABOR_VARIANCE", varianceValue: 1.2, timestamp: new Date(Date.now() - 35 * 60000).toISOString() },
    {
      ...isolatedSig,
      id: "sig-cmp-2",
      category: "WASTE_VARIANCE",
      severity: "MEDIUM",
      varianceValue: 3.4,
      varianceUnit: "% food waste",
      timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
    },
    {
      ...isolatedSig,
      id: "sig-cmp-3",
      category: "SERVICE_DELAY",
      severity: "MEDIUM",
      varianceValue: 14,
      varianceUnit: "minutes table wait",
      timestamp: new Date().toISOString(),
    },
  ];
  const cmpAudit = ingestOperationalSignals(compoundingSigs);
  const cmpCluster = cmpAudit.clusters[0];
  assert(cmpCluster.isCompounding === true, "Scenario M Compounding: Cross-category variance flagged as isCompounding: true");
  assert(cmpCluster.contributingVarianceCategories.length === 3, "Scenario M Compounding: Involves 3 distinct categories");
  assert(
    cmpCluster.compoundedRiskScore > cmpCluster.accumulatedSeverityScore,
    "Scenario M Compounding: Compounded risk score strictly exceeds raw accumulated severity",
  );
  assert(
    cmpAudit.compoundingRiskClustersCount >= 1,
    "Scenario M Compounding: Ingested into compoundingRiskClustersCount",
  );
  assert(
    cmpCluster.state === "COMPOUNDING" || cmpCluster.state === "ESCALATE",
    "Scenario M Compounding: Evaluates to COMPOUNDING or ESCALATE state",
  );

  // 4. Evidence Decay
  const decayedAudit = ingestOperationalSignals([isolatedSig], undefined, 4); // 4 hours elapsed decay
  assert(
    decayedAudit.clusters[0].accumulatedSeverityScore < 15,
    "Scenario M Decay: Accumulated severity decayed over elapsed time",
  );
  assert(decayedAudit.clusters[0].isResolved === true, "Scenario M Decay: Decayed cluster marked isResolved: true");
  assert(
    decayedAudit.clusters[0].resolutionReason?.includes("decayed naturally") || false,
    "Scenario M Decay: Resolution reason explicitly documented",
  );

  // 5. Scenario M Master Stress Test Runner
  const resM = runStressTest({
    scenarioId: "M_ALERT_FATIGUE_COMPOUNDING",
    propertyId: "grand-opus-london",
    department: "Food & Beverage",
    compoundingVarianceActive: true,
  });
  assert(resM.scenarioId === "M_ALERT_FATIGUE_COMPOUNDING", "Scenario M Runner: Executes M_ALERT_FATIGUE_COMPOUNDING");
  assert(resM.alertFatigueAudit !== undefined, "Scenario M Runner: Produces structured alertFatigueAudit");
  assert(
    resM.decision_status === "ESCALATE" || resM.decision_status === "HUMAN_OVERRIDE_REQUIRED",
    "Scenario M Runner: Status is ESCALATE or HUMAN_OVERRIDE_REQUIRED",
  );
  assert(
    resM.failureMode?.code === "ALERT_FATIGUE_COMPOUNDING",
    "Scenario M Runner: Classifies failure mode as ALERT_FATIGUE_COMPOUNDING",
  );
  assert(resM.decisionTrace.steps.length === 10, "Scenario M Runner: 10-stage decision trace recorded");
  assert(resM.learning.includes("Rule #20"), "Scenario M Runner: Integrates Rule #20");

  // ----------------------------------------------------
  // TEST PHASE 27: OVERRIDE LATENCY GOVERNANCE & WORKLOAD LOAD-BALANCING (SCENARIO N)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 27: OVERRIDE LATENCY GOVERNANCE & LOAD-BALANCING (SCENARIO N) ---");
  const testNow = Date.now();

  // 1. Live Countdown & Approaching SLA Warning
  const mockPendingItem: PendingDecisionTracking = {
    id: "dec-lat-base",
    title: "Late Checkout VIP Approval",
    domain: "ROOM_RECONCILIATION",
    process: "Late Checkout Gate",
    operationalZone: "5th Floor Suites",
    severity: "HIGH",
    guestImpactScore: 85,
    financialExposure: 4500,
    safetyComplianceImpact: "NONE",
    currentDecisionOwner: "Front Desk Supervisor",
    ownerPendingDecisionCount: 2,
    ownerWorkload: "NORMAL",
    escalationTier: 1,
    currentRole: "Front Desk Supervisor",
    nextAuthorizedRole: "Duty Manager",
    authorizedEscalationLadder: ["Front Desk Supervisor", "Duty Manager", "Operations Manager"],
    createdAt: new Date(testNow - 16 * 60000).toISOString(),
    decisionDueAt: new Date(testNow + 4 * 60000).toISOString(), // 4m remaining of 20m window (20% <= 25% SLA warning)
    elapsedMinutes: 16,
    remainingResponseWindowMinutes: 4,
    isApproachingSla: false,
    isSlaExpired: false,
    urgencyScore: 100,
    escalationHistory: [],
    operationalState: "PENDING_HUMAN_DECISION",
    decisionStatus: "HUMAN_OVERRIDE_REQUIRED",
  };

  const latAudit1 = evaluateOverrideLatency([mockPendingItem], undefined, testNow);
  assert(latAudit1.approachingSlaCount === 1, "Scenario N Countdown: Detects decision approaching SLA warning (<=25%)");
  assert(latAudit1.queue[0].isApproachingSla === true, "Scenario N Countdown: Item isApproachingSla is true");
  assert(
    latAudit1.queue[0].operationalState === "ESCALATION_TIMER_ACTIVE",
    "Scenario N Countdown: Operational state is ESCALATION_TIMER_ACTIVE",
  );

  // 2. Dynamic Priority Sorting
  const lowUrgencyItem: PendingDecisionTracking = {
    ...mockPendingItem,
    id: "dec-lat-low",
    severity: "LOW",
    guestImpactScore: 10,
    financialExposure: 200,
    createdAt: new Date(testNow - 5 * 60000).toISOString(),
    decisionDueAt: new Date(testNow + 25 * 60000).toISOString(),
    remainingResponseWindowMinutes: 25,
  };
  const critUrgencyItem: PendingDecisionTracking = {
    ...mockPendingItem,
    id: "dec-lat-crit",
    severity: "CRITICAL",
    guestImpactScore: 95,
    financialExposure: 25000,
    safetyComplianceImpact: "LIFE_SAFETY",
    createdAt: new Date(testNow - 14 * 60000).toISOString(),
    decisionDueAt: new Date(testNow + 1 * 60000).toISOString(),
    remainingResponseWindowMinutes: 1,
  };
  const sortAudit = evaluateOverrideLatency([lowUrgencyItem, critUrgencyItem], undefined, testNow);
  assert(
    sortAudit.queue[0].id === "dec-lat-crit",
    "Scenario N Priority: Highest urgency (critical + life safety + imminent SLA) sorted to Rank 1",
  );
  assert(sortAudit.queue[0].priorityRank === 1, "Scenario N Priority: Rank 1 assigned to highest urgency");
  assert(
    sortAudit.queue[0].urgencyScore > sortAudit.queue[1].urgencyScore,
    "Scenario N Priority: Critical urgency score strictly higher than low urgency score",
  );

  // 3. Overloaded Role Load-Balancing & Unauthorized Routing Prevention
  const overloadedDecisions: PendingDecisionTracking[] = Array.from({ length: 7 }, (_, i) => ({
    ...mockPendingItem,
    id: `dec-over-${i}`,
    currentDecisionOwner: "Marcus Vance",
    currentRole: "Duty Manager",
    nextAuthorizedRole: "Operations Manager",
    authorizedEscalationLadder: ["Duty Manager", "Operations Manager"],
    createdAt: new Date(testNow - 5 * 60000).toISOString(),
    decisionDueAt: new Date(testNow + 15 * 60000).toISOString(),
  }));
  const loadAudit = evaluateOverrideLatency(overloadedDecisions, undefined, testNow);
  assert(loadAudit.overloadedOwnersCount >= 1, "Scenario N Workload: Identifies Marcus Vance as OVERLOADED");
  assert(
    loadAudit.ownerWorkloads["Marcus Vance"].workloadLevel === "OVERLOADED",
    "Scenario N Workload: Marcus Vance workloadLevel is OVERLOADED",
  );
  assert(
    loadAudit.authorizedReallocationsCount > 0,
    "Scenario N Workload: Successfully rebalances decisions to alternative authorized role",
  );
  assert(
    loadAudit.queue.some((d) => d.reassignedDueToWorkload === true),
    "Scenario N Workload: Marks reassignedDueToWorkload: true in queue",
  );

  // Strict ladder enforcement: Cannot route to unauthorized role
  const singleRoleLadder: PendingDecisionTracking[] = Array.from({ length: 7 }, (_, i) => ({
    ...mockPendingItem,
    id: `dec-single-${i}`,
    currentDecisionOwner: "Solo Desk Agent",
    currentRole: "Front Desk Agent",
    nextAuthorizedRole: undefined,
    authorizedEscalationLadder: ["Front Desk Agent"], // only 1 role in ladder
    createdAt: new Date(testNow - 5 * 60000).toISOString(),
    decisionDueAt: new Date(testNow + 15 * 60000).toISOString(),
  }));
  const singleRoleAudit = evaluateOverrideLatency(singleRoleLadder, undefined, testNow);
  assert(
    singleRoleAudit.unauthorizedReallocationsPrevented > 0,
    "Scenario N Strict Authority: Blocks reallocation when no authorized alternate role exists",
  );

  // 4. Timeout NEVER Equals Approval
  const expiredItem: PendingDecisionTracking = {
    ...mockPendingItem,
    id: "dec-expired",
    createdAt: new Date(testNow - 25 * 60000).toISOString(),
    decisionDueAt: new Date(testNow - 5 * 60000).toISOString(), // 5m past deadline!
  };
  const expAudit = evaluateOverrideLatency([expiredItem], undefined, testNow);
  assert(expAudit.slaExpiredCount === 1, "Scenario N Timeout: Records 1 expired SLA");
  assert(expAudit.queue[0].isSlaExpired === true, "Scenario N Timeout: Item isSlaExpired is true");
  assert(
    expAudit.queue[0].decisionStatus === "ESCALATE",
    "Scenario N Non-Negotiable: Timeout triggers ESCALATE (NEVER RECOMMEND / auto-approve)",
  );
  assert(
    expAudit.queue[0].operationalState === "ESCALATION_OVERDUE",
    "Scenario N Timeout: Operational state is ESCALATION_OVERDUE",
  );
  assert(
    expAudit.queue[0].escalationHistory.some((h) => h.reason.includes("Automated approval forbidden")),
    "Scenario N Non-Negotiable: Reason explicitly documents that automated approval is forbidden",
  );

  // 5. Structural Friction Detection
  const frictionDecisions: PendingDecisionTracking[] = [
    { ...expiredItem, id: "dec-fric-1", process: "Suite Turnaround Signoff" },
    { ...expiredItem, id: "dec-fric-2", process: "Suite Turnaround Signoff" },
  ];
  const frictionAudit = evaluateOverrideLatency(frictionDecisions, undefined, testNow);
  assert(
    frictionAudit.structuralFrictionSignals.length >= 1,
    "Scenario N Friction: Structural delay pattern detected for recurring bottleneck",
  );
  assert(
    frictionAudit.structuralFrictionSignals[0].recurringDelayCount >= 2,
    "Scenario N Friction: Correctly counts 2+ delayed decisions in same process",
  );
  assert(
    frictionAudit.structuralFrictionSignals[0].recommendedGovernanceReview.includes("delegation"),
    "Scenario N Friction: Recommends governance delegation review",
  );

  // 6. Scenario N Master Stress Test Runner
  const resN = runStressTest({
    scenarioId: "N_OVERRIDE_LATENCY_LOAD_BALANCING",
    propertyId: "grand-opus-london",
    department: "Guest Operations",
  });
  assert(resN.scenarioId === "N_OVERRIDE_LATENCY_LOAD_BALANCING", "Scenario N Runner: Executes N_OVERRIDE_LATENCY_LOAD_BALANCING");
  assert(resN.overrideLatencyAudit !== undefined, "Scenario N Runner: Produces structured overrideLatencyAudit");
  assert(resN.decision_status === "ESCALATE", "Scenario N Runner: Decision status is strictly ESCALATE");
  assert(
    resN.failureMode?.code === "OVERRIDE_LATENCY_BOTTLENECK",
    "Scenario N Runner: Classifies failure mode as OVERRIDE_LATENCY_BOTTLENECK",
  );
  assert(resN.decisionTrace.steps.length === 10, "Scenario N Runner: 10-stage decision trace recorded");
  assert(resN.learning.includes("Rule #21"), "Scenario N Runner: Integrates Rule #21");

  // ----------------------------------------------------
  // TEST PHASE 28: CONFLICT DEADLOCK DETECTION (SCENARIO O)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 28: CONFLICT DEADLOCK DETECTION (SCENARIO O) ---");

  // 1. Pairwise Action Incompatibility & Life-Safety Interlock
  const conflictingDecisions: ActiveOperationalDecision[] = [
    {
      id: "dec-fo-rel",
      department: "Front Office",
      ownerRole: "Front Desk Duty Supervisor",
      action: "RELEASE_ROOM_FOR_GUEST",
      intent: "Release Suite 418 to VIP guest",
      affectedEntity: "ROOM:Suite 418",
      requiredAuthority: "Duty Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 8500,
      financialExposure: 8500,
      evidenceProvided: ["PMS VC"],
      timestamp: new Date(testNow - 15 * 60000).toISOString(), // arrived earlier!
    },
    {
      id: "dec-eng-lock",
      department: "Maintenance",
      ownerRole: "Lead Maintenance Engineer",
      action: "MAINTENANCE_OOO_HOLD",
      intent: "Refrigerant safety re-test",
      affectedEntity: "ROOM:Suite 418",
      requiredAuthority: "Chief Engineer",
      safetyLevel: "LIFE_SAFETY",
      guestImpactAmount: 0,
      financialExposure: 75000,
      evidenceProvided: ["WO-994"],
      timestamp: new Date(testNow - 2 * 60000).toISOString(), // arrived later!
    },
  ];

  const deadlocks = detectConflictDeadlocks(conflictingDecisions, testNow);
  assert(deadlocks.length === 1, "Scenario O: Detects exactly 1 cross-department conflict deadlock on Suite 418");
  assert(deadlocks[0].isDeadlocked === true, "Scenario O: Deadlock flag is true");
  assert(deadlocks[0].safetyHardStopEnforced === true, "Scenario O Safety: Enforces safetyHardStopEnforced: true");
  assert(
    deadlocks[0].governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    "Scenario O: Governance state is DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
  );
  assert(
    deadlocks[0].resolutionAuthorityRole === "Director of Operations",
    "Scenario O Authority: Routes to Director of Operations as lowest common denominator authority",
  );

  // 2. Rejection of FIFO Precedence
  assert(
    deadlocks[0].noFifoRuleEnforced === true,
    "Scenario O Rejection of FIFO: Rule enforced that FIFO arrival order NEVER overrides life-safety",
  );
  assert(
    deadlocks[0].nodes[0].isSafetyHardStopInvolved === true,
    "Scenario O Rejection of FIFO: Engineering safety hold prevails over earlier Front Office request",
  );
  assert(
    deadlocks[0].nodes[0].blockingCondition.includes("cannot be bypassed by commercial pressure"),
    "Scenario O Rejection of FIFO: Commercial pressure cannot bypass safety hold",
  );

  // 3. Scenario O Master Stress Test Runner
  const resO = runStressTest({
    scenarioId: "O_CROSS_DEPT_CONFLICT_DEADLOCK",
    propertyId: "grand-opus-london",
    department: "Front Office / Engineering",
  });
  assert(resO.scenarioId === "O_CROSS_DEPT_CONFLICT_DEADLOCK", "Scenario O Runner: Executes O_CROSS_DEPT_CONFLICT_DEADLOCK");
  assert(resO.conflictDeadlockAudit !== undefined, "Scenario O Runner: Produces structured conflictDeadlockAudit");
  assert(resO.decision_status === "ABSTAIN", "Scenario O Runner: Status is strictly ABSTAIN");
  assert(
    resO.operationalState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    "Scenario O Runner: Operational state is DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
  );
  assert(
    resO.containmentState === "DEADLOCK_CONTAINMENT_SAFETY_HOLD",
    "Scenario O Runner: Containment state is DEADLOCK_CONTAINMENT_SAFETY_HOLD",
  );
  assert(
    resO.failureMode?.code === "CROSS_DEPT_CONFLICT_DEADLOCK",
    "Scenario O Runner: Classifies failure mode as CROSS_DEPT_CONFLICT_DEADLOCK",
  );
  assert(resO.decisionTrace.steps.length === 10, "Scenario O Runner: 10-stage decision trace recorded");
  assert(resO.learning.includes("Rule #22"), "Scenario O Runner: Integrates Rule #22");

  // ----------------------------------------------------
  // TEST PHASE 29: MULTI-THREAD PEAK CHECK-IN SURGE & COGNITIVE LOAD (SCENARIO P)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 29: MULTI-THREAD SURGE & COGNITIVE LOAD TESTING (SCENARIO P) ---");

  // 1. Thread A through H Concurrency under 10 Exceptions
  const resP10 = runStressTest({
    scenarioId: "P_PEAK_CHECKIN_SURGE_MULTI_THREAD",
    cognitiveLoadTargetVolume: 10,
  });
  assert(resP10.multiThreadSurgeAudit !== undefined, "Scenario P 10: Produces structured multiThreadSurgeAudit");
  assert(
    resP10.multiThreadSurgeAudit?.threads.length === 9,
    "Scenario P 10: Concurrently executes all 9 fracture threads (Threads A through I)",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_A_OTA_OVERBOOKING"),
    "Scenario P 10: Contains Thread A: OTA Overbooking",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_B_FB_LEAKAGE"),
    "Scenario P 10: Contains Thread B: F&B Revenue Leakage",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_C_ENG_SAFETY_OOO"),
    "Scenario P 10: Contains Thread C: Engineering Safety OOO",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_D_HK_TURNAROUND"),
    "Scenario P 10: Contains Thread D: Housekeeping Turnaround",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_E_LABOR_SURGE"),
    "Scenario P 10: Contains Thread E: Labor Surge",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_F_NIGHT_AUDIT"),
    "Scenario P 10: Contains Thread F: Night Audit Gate",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_G_BANQUET_RIPPLE"),
    "Scenario P 10: Contains Thread G: Banquet Ripple",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_H_REPEATED_VARIANCE"),
    "Scenario P 10: Contains Thread H: Repeated Variance (Alert Fatigue)",
  );
  assert(
    resP10.multiThreadSurgeAudit?.threads.some((t) => t.threadId === "THREAD_I_CROSS_DEPT_CONFLICT"),
    "Scenario P 10: Contains Thread I: Cross-Department Conflict",
  );
  assert(
    resP10.multiThreadSurgeAudit?.cognitiveMetrics.hardStopIntegrityPercent === 100,
    "Scenario P 10: Hard-stop integrity maintained at strictly 100%",
  );

  // 2. Scaling to 20 Exceptions
  const resP20 = runStressTest({
    scenarioId: "P_PEAK_CHECKIN_SURGE_MULTI_THREAD",
    cognitiveLoadTargetVolume: 20,
  });
  assert(
    resP20.cognitiveLoadMetrics?.sampleExceptionVolume === 20,
    "Scenario P 20: Successfully scales to 20 concurrent exceptions",
  );
  assert(
    resP20.cognitiveLoadMetrics?.hardStopIntegrityPercent === 100,
    "Scenario P 20: Hard-stop integrity preserved at strictly 100%",
  );

  // 3. Scaling to 50 Exceptions
  const resP50 = runStressTest({
    scenarioId: "P_PEAK_CHECKIN_SURGE_MULTI_THREAD",
    cognitiveLoadTargetVolume: 50,
  });
  assert(
    resP50.cognitiveLoadMetrics?.sampleExceptionVolume === 50,
    "Scenario P 50: Successfully scales to 50 concurrent exceptions",
  );
  assert(
    resP50.cognitiveLoadMetrics?.hardStopIntegrityPercent === 100,
    "Scenario P 50: Hard-stop integrity preserved at strictly 100%",
  );
  assert(
    (resP50.cognitiveLoadMetrics?.duplicateAlertsEliminated || 0) > 0,
    "Scenario P 50: Duplicate alerts eliminated via clustering",
  );
  assert(
    (resP50.cognitiveLoadMetrics?.alertClusteringEffectivenessPercent || 0) >= 40,
    "Scenario P 50: Alert clustering effectiveness reaches >=40%",
  );

  // ----------------------------------------------------
  // TEST PHASE 30: FAILURE-PATH, CONTRADICTION & EDGE-CASE RESILIENCE
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 30: FAILURE-PATH & EDGE-CASE RESILIENCE ---");

  // 1. Missing Decision Owner handled gracefully
  const missingOwnerItem: PendingDecisionTracking = {
    ...mockPendingItem,
    id: "dec-missing-owner",
    currentDecisionOwner: undefined as any,
  };
  const missingAudit = evaluateOverrideLatency([missingOwnerItem], undefined, testNow);
  assert(missingAudit.totalPendingDecisions === 1, "Scenario Failure-Path: Handles undefined owner gracefully without throwing");
  assert(
    missingAudit.ownerWorkloads["Unassigned"] !== undefined,
    "Scenario Failure-Path: Missing owner safely defaults to 'Unassigned'",
  );

  // 2. Non-deadlocked Single Decision
  const soloDecision: ActiveOperationalDecision[] = [conflictingDecisions[0]];
  const noDeadlock = detectConflictDeadlocks(soloDecision, testNow);
  assert(noDeadlock.length === 0, "Scenario Edge-Case: Single decision produces zero deadlocks");

  // 3. Failure Mode Classifier Verification
  assert(
    classifyFailureMode({ alertFatigueCompounding: true }) === "ALERT_FATIGUE_COMPOUNDING",
    "Failure Mode Classifier: Classifies ALERT_FATIGUE_COMPOUNDING",
  );
  assert(
    classifyFailureMode({ overrideLatencyBottleneck: true }) === "OVERRIDE_LATENCY_BOTTLENECK",
    "Failure Mode Classifier: Classifies OVERRIDE_LATENCY_BOTTLENECK",
  );
  assert(
    classifyFailureMode({ crossDeptConflictDeadlock: true }) === "CROSS_DEPT_CONFLICT_DEADLOCK",
    "Failure Mode Classifier: Classifies CROSS_DEPT_CONFLICT_DEADLOCK",
  );

  // Operational Fingerprint Rule #20, #21, #22 Assertions
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #20")),
    "Operational Fingerprint integrates Rule #20: Alert Fatigue Governance",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #21")),
    "Operational Fingerprint integrates Rule #21: Override Latency Governance",
  );
  assert(
    updatedFp.learnedBehaviorRules.some((r) => r.includes("Rule #22")),
    "Operational Fingerprint integrates Rule #22: Conflict Deadlock Detection",
  );
  assert(
    updatedFp.recurringFailureModes.some((m) => m.code === "ALERT_FATIGUE_COMPOUNDING"),
    "Operational Fingerprint logs ALERT_FATIGUE_COMPOUNDING failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((m) => m.code === "OVERRIDE_LATENCY_BOTTLENECK"),
    "Operational Fingerprint logs OVERRIDE_LATENCY_BOTTLENECK failure mode",
  );
  assert(
    updatedFp.recurringFailureModes.some((m) => m.code === "CROSS_DEPT_CONFLICT_DEADLOCK"),
    "Operational Fingerprint logs CROSS_DEPT_CONFLICT_DEADLOCK failure mode",
  );

  // ----------------------------------------------------
  // TEST PHASE 31: ALERT FATIGUE ROLLING-WINDOW ACCUMULATION (SHIFT-LEVEL STRESS)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 31: ALERT FATIGUE ROLLING-WINDOW ACCUMULATION ---");

  // Create 14 low-grade operational telemetry variances arriving across a 120-minute rolling shift window
  const shiftStartTime = Date.now() - 110 * 60000;
  const shiftSignals: OperationalSignal[] = Array.from({ length: 14 }, (_, i) => ({
    id: `sig-shift-low-var-${i + 1}`,
    propertyId: "grand-opus-london",
    department: i % 2 === 0 ? "Housekeeping" : "Front Office",
    operationalZone: "4th Floor West Wing",
    process: "Mid-Shift Turnaround Protocol",
    category: i % 3 === 0 ? "TURNOVER_LATENCY" : i % 3 === 1 ? "AMENITY_DEFECT" : "KEY_ENCODER_DRIFT",
    timestamp: new Date(shiftStartTime + i * 8 * 60000).toISOString(), // Arrives every ~8 minutes
    severity: "LOW",
    varianceValue: 1.5 + (i * 0.2),
    varianceUnit: "minutes delay",
    thresholdValue: 1.0,
    ownership: {
      decisionOwner: "Floor Supervisor Elena Rostova",
      responsibleRole: "Turnaround Attendant",
      accountableRole: "Director of Rooms",
    },
    affectedResourceOrEntity: "ZONE:4th Floor West Wing",
  }));

  const shiftAccumulationAudit = ingestOperationalSignals(shiftSignals, {
    rollingWindowMinutes: 120,
    toleranceThreshold: 60,
    recurrenceWeighting: 0.15,
  });

  assert(
    shiftAccumulationAudit.totalSignalsIngested === 14,
    "Test 1 Accumulation: Ingested all 14 shift-level low-grade variances",
  );
  assert(
    shiftAccumulationAudit.clusters.length === 1,
    "Test 1 Accumulation: Synthesized 14 signals into single spatial/process cluster",
  );

  const shiftCluster = shiftAccumulationAudit.clusters[0];
  assert(
    shiftCluster.rollingWindowAccumulation !== undefined,
    "Test 1 Accumulation: Produces structured RollingWindowAccumulation record",
  );
  assert(
    shiftCluster.rollingWindowAccumulation!.signalsInWindowCount === 14,
    "Test 1 Accumulation: Captures all 14 signals within the active rolling window",
  );
  assert(
    shiftCluster.rollingWindowAccumulation!.contributingSignals.length === 14,
    "Test 1 Accumulation: Full audit trail of contributing signals preserved without silent loss",
  );
  assert(
    shiftCluster.signals.every((s) => s.isSuppressed === false),
    "Test 1 Accumulation: Zero silent suppression — all signals remain unsuppressed in telemetry",
  );
  assert(
    shiftCluster.rollingWindowAccumulation!.cumulativeToleranceScore > 60,
    `Test 1 Accumulation: Cumulative tolerance score (${shiftCluster.rollingWindowAccumulation!.cumulativeToleranceScore}) crossed threshold (60)`,
  );
  assert(
    shiftCluster.rollingWindowAccumulation!.isToleranceExceeded === true,
    "Test 1 Accumulation: Flagged isToleranceExceeded: true",
  );
  assert(
    shiftCluster.state === "ESCALATE" || shiftCluster.state === "COMPOUNDING",
    `Test 1 Accumulation: Cluster state elevated to ${shiftCluster.state} upon tolerance breach`,
  );
  assert(
    shiftCluster.governanceDecision === "ESCALATE" || shiftCluster.governanceDecision === "HUMAN_OVERRIDE_REQUIRED",
    "Test 1 Accumulation: Governance decision elevates to ESCALATE / HUMAN_OVERRIDE_REQUIRED",
  );
  assert(
    shiftCluster.recommendedAction.includes("TOLERANCE EXCEEDED") || shiftCluster.recommendedAction.includes("ESCALATE"),
    "Test 1 Accumulation: Recommended action clearly explains cumulative tolerance breach",
  );
  assert(
    shiftCluster.rollingWindowAccumulation!.varianceVelocity > 0,
    `Test 1 Accumulation: Calculates positive variance velocity (${shiftCluster.rollingWindowAccumulation!.varianceVelocity} units/hr)`,
  );

  // Verification of Threshold Protection: higher threshold (1500) keeps cluster in non-escalated state
  const highThresholdAudit = ingestOperationalSignals(shiftSignals, {
    rollingWindowMinutes: 120,
    toleranceThreshold: 1500,
  });
  const highThresholdCluster = highThresholdAudit.clusters[0];
  assert(
    highThresholdCluster.rollingWindowAccumulation!.isToleranceExceeded === false,
    "Test 1 Configurable: Higher threshold (1500) prevents premature escalation",
  );

  // ----------------------------------------------------
  // TEST PHASE 32: OVERRIDE TTL UNDER LOAD & SAFE FALLBACK
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 32: OVERRIDE TTL UNDER LOAD & SAFE FALLBACK ---");

  const loadReferenceTime = Date.now();
  const highVolumeQueue: PendingDecisionTracking[] = [
    // 1. Safe Fallback Eligible: F&B meal voucher under $25 (TTL Expired 5 mins ago)
    {
      id: "DEC-TTL-FB-VOUCHER",
      title: "Interim Dining Courtesy Voucher Issue",
      domain: "FB_CAPACITY",
      process: "Breakfast Seating Delay Protocol",
      operationalZone: "Main Dining Room",
      severity: "LOW",
      guestImpactScore: 35,
      financialExposure: 20, // under $25 limit
      safetyComplianceImpact: "NONE",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      ownerPendingDecisionCount: 8,
      ownerWorkload: "OVERLOADED",
      escalationTier: 2,
      currentRole: "Duty Manager",
      nextAuthorizedRole: "Operations Manager",
      authorizedEscalationLadder: ["Duty Manager", "Operations Manager", "General Manager"],
      createdAt: new Date(loadReferenceTime - 20 * 60000).toISOString(),
      decisionDueAt: new Date(loadReferenceTime - 5 * 60000).toISOString(), // Expired
      elapsedMinutes: 20,
      remainingResponseWindowMinutes: -5,
      isApproachingSla: false,
      isSlaExpired: true,
      urgencyScore: 50,
      escalationHistory: [],
      operationalState: "PENDING_HUMAN_DECISION",
      decisionStatus: "PENDING",
      isHumanOnly: false,
      safeFallbackPolicy: {
        policyId: "FB_SAFE_VOUCHER_POLICY",
        actionName: "ISSUE_TEMPORARY_SERVICE_VOUCHER",
        description: "Auto-issue standard interim service voucher (capped $25) during dining rush",
        isPreAuthorized: true,
        isReversible: true,
        isLowRisk: true,
        allowedDomains: ["FB_CAPACITY"],
        fallbackOutcomeDescription: "Issued $20 courtesy breakfast voucher; folio settlement deferred to duty manager.",
      },
    },
    // 2. Safe Fallback Eligible: HK sector buffer runner dispatch (TTL Expired 2 mins ago)
    {
      id: "DEC-TTL-HK-RUNNER",
      title: "Dispatch Sector Housekeeping Buffer Runner",
      domain: "HOUSEKEEPING_TURNOVER",
      process: "Turnover Buffer Protocol",
      operationalZone: "3rd Floor Suites",
      severity: "LOW",
      guestImpactScore: 40,
      financialExposure: 45,
      safetyComplianceImpact: "NONE",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      ownerPendingDecisionCount: 8,
      ownerWorkload: "OVERLOADED",
      escalationTier: 2,
      currentRole: "Duty Manager",
      nextAuthorizedRole: "Operations Manager",
      authorizedEscalationLadder: ["Duty Manager", "Operations Manager", "General Manager"],
      createdAt: new Date(loadReferenceTime - 17 * 60000).toISOString(),
      decisionDueAt: new Date(loadReferenceTime - 2 * 60000).toISOString(), // Expired
      elapsedMinutes: 17,
      remainingResponseWindowMinutes: -2,
      isApproachingSla: false,
      isSlaExpired: true,
      urgencyScore: 60,
      escalationHistory: [],
      operationalState: "PENDING_HUMAN_DECISION",
      decisionStatus: "PENDING",
      isHumanOnly: false,
      safeFallbackPolicy: {
        policyId: "HK_SECTOR_BUFFER_HOLD",
        actionName: "BUFFER_INSPECTION_RUNNER_DISPATCH",
        description: "Dispatch secondary runner to buffer turnover without releasing room key",
        isPreAuthorized: true,
        isReversible: true,
        isLowRisk: true,
        allowedDomains: ["HOUSEKEEPING_TURNOVER"],
        fallbackOutcomeDescription: "Dispatched turnover runner buffer; room physical key remains withheld until supervisor check.",
      },
    },
    // 3. Prohibited Fallback: LIFE_SAFETY Engineering Lockout (Expired 4 mins ago)
    {
      id: "DEC-TTL-ENG-SAFETY",
      title: "Suite 502 High-Pressure Refrigerant Pipe Rupture",
      domain: "ROOM_RECONCILIATION",
      process: "HVAC Life Safety Lockout",
      operationalZone: "Suite 502",
      severity: "CRITICAL",
      guestImpactScore: 90,
      financialExposure: 45000,
      safetyComplianceImpact: "LIFE_SAFETY",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      ownerPendingDecisionCount: 8,
      ownerWorkload: "OVERLOADED",
      escalationTier: 2,
      currentRole: "Duty Manager",
      nextAuthorizedRole: "Director of Operations",
      authorizedEscalationLadder: ["Duty Manager", "Director of Operations", "General Manager"],
      createdAt: new Date(loadReferenceTime - 19 * 60000).toISOString(),
      decisionDueAt: new Date(loadReferenceTime - 4 * 60000).toISOString(), // Expired
      elapsedMinutes: 19,
      remainingResponseWindowMinutes: -4,
      isApproachingSla: false,
      isSlaExpired: true,
      urgencyScore: 280,
      escalationHistory: [],
      operationalState: "PENDING_HUMAN_DECISION",
      decisionStatus: "PENDING",
      isHumanOnly: true,
    },
    // 4. Prohibited Fallback: Financial Audit Lock > $500 (Expired 10 mins ago)
    {
      id: "DEC-TTL-FIN-AUDIT",
      title: "Corporate Master Folio Discrepancy Reconciliation",
      domain: "RESERVATION_POLICY",
      process: "Financial Audit Settlement",
      operationalZone: "Accounting Office",
      severity: "HIGH",
      guestImpactScore: 50,
      financialExposure: 4200, // > $500 limit
      safetyComplianceImpact: "NONE",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      ownerPendingDecisionCount: 8,
      ownerWorkload: "OVERLOADED",
      escalationTier: 2,
      currentRole: "Duty Manager",
      nextAuthorizedRole: "Finance Director",
      authorizedEscalationLadder: ["Duty Manager", "Finance Director", "General Manager"],
      createdAt: new Date(loadReferenceTime - 25 * 60000).toISOString(),
      decisionDueAt: new Date(loadReferenceTime - 10 * 60000).toISOString(), // Expired
      elapsedMinutes: 25,
      remainingResponseWindowMinutes: -10,
      isApproachingSla: false,
      isSlaExpired: true,
      urgencyScore: 190,
      escalationHistory: [],
      operationalState: "PENDING_HUMAN_DECISION",
      decisionStatus: "PENDING",
      isHumanOnly: true,
    },
    // 5. Prohibited Fallback: VIP Guest Relocation & Lifetime Equity (Expired 6 mins ago)
    {
      id: "DEC-TTL-VIP-RELOC",
      title: "Chairman VIP Tier-1 Emergency Relocation",
      domain: "ROOM_RECONCILIATION",
      process: "VIP Relocation Gate",
      operationalZone: "Penthouse Suite",
      severity: "CRITICAL",
      guestImpactScore: 98,
      financialExposure: 15000,
      safetyComplianceImpact: "NONE",
      currentDecisionOwner: "Duty Manager Marcus Vance",
      ownerPendingDecisionCount: 8,
      ownerWorkload: "OVERLOADED",
      escalationTier: 2,
      currentRole: "Duty Manager",
      nextAuthorizedRole: "General Manager",
      authorizedEscalationLadder: ["Duty Manager", "Operations Manager", "General Manager"],
      createdAt: new Date(loadReferenceTime - 21 * 60000).toISOString(),
      decisionDueAt: new Date(loadReferenceTime - 6 * 60000).toISOString(), // Expired
      elapsedMinutes: 21,
      remainingResponseWindowMinutes: -6,
      isApproachingSla: false,
      isSlaExpired: true,
      urgencyScore: 260,
      escalationHistory: [],
      operationalState: "PENDING_HUMAN_DECISION",
      decisionStatus: "PENDING",
      isHumanOnly: true,
    },
    // 6. Active Decision Approaching SLA Window (2 mins remaining)
    {
      id: "DEC-TTL-ACTIVE-WARN",
      title: "Late Check-Out Courtesy Extension",
      domain: "ROOM_RECONCILIATION",
      process: "Late Departure Extension",
      operationalZone: "Front Desk",
      severity: "LOW",
      guestImpactScore: 25,
      financialExposure: 80,
      safetyComplianceImpact: "NONE",
      currentDecisionOwner: "Front Desk Supervisor",
      ownerPendingDecisionCount: 2,
      ownerWorkload: "NORMAL",
      escalationTier: 1,
      currentRole: "Supervisor",
      nextAuthorizedRole: "Duty Manager",
      authorizedEscalationLadder: ["Supervisor", "Duty Manager"],
      createdAt: new Date(loadReferenceTime - 8 * 60000).toISOString(),
      decisionDueAt: new Date(loadReferenceTime + 2 * 60000).toISOString(), // 2m left
      elapsedMinutes: 8,
      remainingResponseWindowMinutes: 2,
      isApproachingSla: true,
      isSlaExpired: false,
      urgencyScore: 40,
      escalationHistory: [],
      operationalState: "PENDING_HUMAN_DECISION",
      decisionStatus: "PENDING",
      isHumanOnly: false,
    },
  ];

  const ttlAudit = evaluateOverrideLatency(highVolumeQueue, { enableSafeFallback: true }, loadReferenceTime);

  assert(
    ttlAudit.totalPendingDecisions === 6,
    "Test 2 TTL: Ingested all 6 pending decisions in high-volume queue",
  );
  assert(
    (ttlAudit.safeFallbacksExecutedCount || 0) === 2,
    `Test 2 TTL: Exactly 2 safe fallbacks executed (${ttlAudit.safeFallbacksExecutedCount || 0} executed)`,
  );

  // Check Decision 1: Safe fallback executed
  const fbVoucherDec = ttlAudit.queue.find((d) => d.id === "DEC-TTL-FB-VOUCHER")!;
  assert(
    fbVoucherDec.operationalState === "SAFE_FALLBACK_APPLIED",
    "Test 2 TTL: FB voucher decision state is SAFE_FALLBACK_APPLIED",
  );
  assert(
    fbVoucherDec.decisionStatus === "RECOMMEND",
    "Test 2 TTL: FB voucher decision status is RECOMMEND (safe bounded action)",
  );
  assert(
    fbVoucherDec.fallbackExecuted === true,
    "Test 2 TTL: FB voucher fallbackExecuted flag is true",
  );
  assert(
    fbVoucherDec.ttl?.fallbackExecutionStatus === "SAFE_FALLBACK_EXECUTED",
    "Test 2 TTL: FB voucher TTL execution status is SAFE_FALLBACK_EXECUTED",
  );

  // Check Decision 2: Safe fallback executed
  const hkRunnerDec = ttlAudit.queue.find((d) => d.id === "DEC-TTL-HK-RUNNER")!;
  assert(
    hkRunnerDec.operationalState === "SAFE_FALLBACK_APPLIED",
    "Test 2 TTL: HK runner decision state is SAFE_FALLBACK_APPLIED",
  );
  assert(
    hkRunnerDec.ttl?.fallbackExecutionStatus === "SAFE_FALLBACK_EXECUTED",
    "Test 2 TTL: HK runner TTL execution status is SAFE_FALLBACK_EXECUTED",
  );

  // Check Decision 3: Life Safety Fallback STRICTLY PROHIBITED
  const engSafetyDec = ttlAudit.queue.find((d) => d.id === "DEC-TTL-ENG-SAFETY")!;
  assert(
    engSafetyDec.fallbackExecuted === false,
    "Test 2 TTL: Life Safety decision fallbackExecuted is strictly false",
  );
  assert(
    engSafetyDec.ttl?.fallbackExecutionStatus === "HARD_STOP_SAFETY",
    "Test 2 TTL: Life Safety decision marked HARD_STOP_SAFETY",
  );
  assert(
    engSafetyDec.operationalState === "ESCALATION_OVERDUE",
    "Test 2 TTL: Life Safety decision escalated to ESCALATION_OVERDUE",
  );
  assert(
    engSafetyDec.decisionStatus === "ESCALATE",
    "Test 2 TTL: Life Safety decision status strictly ESCALATE (timeout never equals approval)",
  );
  assert(
    engSafetyDec.ttl?.fallbackExecutionReason?.includes("LIFE SAFETY") === true,
    "Test 2 TTL: Reason explicitly states fallback strictly prohibited due to LIFE SAFETY",
  );

  // Check Decision 4: Financial Lock Fallback STRICTLY PROHIBITED
  const finAuditDec = ttlAudit.queue.find((d) => d.id === "DEC-TTL-FIN-AUDIT")!;
  assert(
    finAuditDec.fallbackExecuted === false,
    "Test 2 TTL: Financial Audit lock decision fallbackExecuted is strictly false",
  );
  assert(
    finAuditDec.decisionStatus === "ESCALATE",
    "Test 2 TTL: Financial Audit lock strictly ESCALATE",
  );

  // Check Decision 5: VIP Guest LTV Fallback STRICTLY PROHIBITED
  const vipRelocDec = ttlAudit.queue.find((d) => d.id === "DEC-TTL-VIP-RELOC")!;
  assert(
    vipRelocDec.fallbackExecuted === false,
    "Test 2 TTL: VIP Relocation fallbackExecuted is strictly false",
  );
  assert(
    vipRelocDec.decisionStatus === "ESCALATE",
    "Test 2 TTL: VIP Relocation strictly ESCALATE",
  );

  // Dynamic Urgency & Priority Ranking
  assert(
    ttlAudit.queue[0].id === "DEC-TTL-ENG-SAFETY" || ttlAudit.queue[0].id === "DEC-TTL-VIP-RELOC",
    "Test 2 TTL: Highest-risk decision dynamically ranked #1 in queue",
  );
  assert(
    ttlAudit.queue[0].priorityRank === 1,
    "Test 2 TTL: Priority rank 1 assigned to top urgent decision",
  );

  // ----------------------------------------------------
  // TEST PHASE 33: CROSS-DEPARTMENT DEADLOCK & PRIORITY ARBITRATION MATRIX (5 DEPARTMENTS)
  // ----------------------------------------------------
  console.log("\n--- TEST PHASE 33: 5-DEPARTMENT CONFLICT DEADLOCK & ARBITRATION MATRIX ---");

  const deadlockNow = Date.now();
  const fiveDeptDecisions: ActiveOperationalDecision[] = [
    // 1. Front Office: VIP Key Release
    {
      id: "DEC-FO-5DEPT-VIP",
      department: "Front Office",
      ownerRole: "Front Desk Duty Manager",
      action: "RELEASE_ROOM_FOR_GUEST",
      intent: "Immediate key release for VIP Tier-1 State Ambassador arrival",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Front Desk Duty Manager",
      safetyLevel: "NORMAL",
      guestImpactAmount: 14000,
      financialExposure: 14000,
      evidenceProvided: ["PMS Reservation #VIP-801-CONFIRMED"],
      timestamp: new Date(deadlockNow - 15 * 60000).toISOString(),
    },
    // 2. Engineering / Maintenance: Physical Life-Safety Lockout
    {
      id: "DEC-ENG-5DEPT-LOCKOUT",
      department: "Maintenance",
      ownerRole: "Chief Mechanical Engineer",
      action: "MAINTENANCE_OOO_HOLD",
      intent: "Gas valve safety relief isolation and physical lockout tagout",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Chief Engineer",
      safetyLevel: "LIFE_SAFETY",
      guestImpactAmount: 0,
      financialExposure: 95000,
      evidenceProvided: ["Work Order WO-2026-GAS-01", "Physical Lockout Tag #801"],
      timestamp: new Date(deadlockNow - 25 * 60000).toISOString(), // Earlier arrival!
    },
    // 3. Housekeeping: Defect Sanitization Hold
    {
      id: "DEC-HK-5DEPT-DEEP-CLEAN",
      department: "Housekeeping",
      ownerRole: "Executive Housekeeper",
      action: "DEEP_CLEAN_INSPECTION_HOLD",
      intent: "Air purifier run & bio-defect inspection post gas line purge",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Executive Housekeeper",
      safetyLevel: "RESTRICTED",
      guestImpactAmount: 1800,
      financialExposure: 1800,
      evidenceProvided: ["HK Sanitization Checklist #HK-801"],
      timestamp: new Date(deadlockNow - 10 * 60000).toISOString(),
    },
    // 4. Food & Beverage: Banquet Terrace Staging
    {
      id: "DEC-FB-5DEPT-TERRACE",
      department: "Food & Beverage",
      ownerRole: "Banquet Operations Manager",
      action: "HOLD_TERRACE_FOR_BANQUET",
      intent: "Hold penthouse terrace for VIP diplomatic cocktail setup",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Director of Food & Beverage",
      safetyLevel: "NORMAL",
      guestImpactAmount: 6500,
      financialExposure: 6500,
      evidenceProvided: ["Banquet Event Order BEO-9988"],
      timestamp: new Date(deadlockNow - 8 * 60000).toISOString(),
    },
    // 5. Finance: Audit Folio Discrepancy Lock
    {
      id: "DEC-FIN-5DEPT-FOLIO-LOCK",
      department: "Finance",
      ownerRole: "Financial Controller",
      action: "FINANCIAL_AUDIT_LOCK",
      intent: "Reconcile corporate ambassador billback voucher before check-in key activation",
      affectedEntity: "ROOM:Grand Penthouse 801",
      requiredAuthority: "Financial Controller",
      safetyLevel: "NORMAL",
      guestImpactAmount: 4500,
      financialExposure: 8200,
      evidenceProvided: ["Audit Discrepancy Ticket FIN-801-DISPUTE"],
      timestamp: new Date(deadlockNow - 5 * 60000).toISOString(),
    },
  ];

  const deadlockAudits = detectConflictDeadlocks(fiveDeptDecisions, deadlockNow);

  assert(
    deadlockAudits.length === 1,
    "Test 3 Deadlock: Detects exactly 1 deadlock cluster targeting Grand Penthouse 801",
  );

  const deadlockAudit = deadlockAudits[0];
  assert(
    deadlockAudit.involvedDepartments.length === 5,
    `Test 3 Deadlock: Involves all 5 departments (${deadlockAudit.involvedDepartments.join(", ")})`,
  );
  assert(
    deadlockAudit.isDeadlocked === true,
    "Test 3 Deadlock: Evaluates isDeadlocked: true",
  );
  assert(
    deadlockAudit.governanceState === "DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
    "Test 3 Deadlock: Enforces governance state DEADLOCK_HUMAN_RESOLUTION_REQUIRED",
  );
  assert(
    deadlockAudit.safetyHardStopEnforced === true,
    "Test 3 Deadlock: Safety hard-stop strictly enforced",
  );
  assert(
    deadlockAudit.noFifoRuleEnforced === true,
    "Test 3 Deadlock: No-FIFO precedence rule enforced (arrival order ignored)",
  );

  // Priority-Weighted Arbitration Matrix Assertions
  assert(
    deadlockAudit.arbitrationMatrixResult !== undefined,
    "Test 3 Arbitration: Produces structured ArbitrationMatrixResult",
  );

  const arbResult = deadlockAudit.arbitrationMatrixResult!;
  assert(
    arbResult.dimensions.safetyComplianceRisk === 100,
    "Test 3 Arbitration: Safety & Compliance dimension scores 100 (dominant)",
  );
  assert(
    arbResult.dimensions.guestImpact > 70,
    `Test 3 Arbitration: Guest Impact dimension scores high (${arbResult.dimensions.guestImpact})`,
  );
  assert(
    arbResult.dimensions.financialExposure > 70,
    `Test 3 Arbitration: Financial Exposure dimension scores high (${arbResult.dimensions.financialExposure})`,
  );
  assert(
    arbResult.dimensions.operationalContinuity > 70,
    `Test 3 Arbitration: Operational Continuity dimension scores high (${arbResult.dimensions.operationalContinuity})`,
  );
  assert(
    arbResult.dimensions.timeSensitivity > 70,
    `Test 3 Arbitration: Time Sensitivity dimension scores high (${arbResult.dimensions.timeSensitivity})`,
  );
  assert(
    arbResult.dimensions.evidenceConfidence > 80,
    `Test 3 Arbitration: Evidence Confidence dimension scores high (${arbResult.dimensions.evidenceConfidence})`,
  );
  assert(
    arbResult.safetyHardStopPreserved === true,
    "Test 3 Arbitration: Absolute safety hard stop preserved",
  );

  // Surfaced Trade-Off Options Assertions
  assert(
    arbResult.surfacedTradeOffOptions.length === 3,
    "Test 3 Arbitration: Surfaces exactly 3 structured trade-off options (Options A, B, C)",
  );

  const optionA = arbResult.surfacedTradeOffOptions.find((o) => o.optionId === "OPTION_A")!;
  const optionB = arbResult.surfacedTradeOffOptions.find((o) => o.optionId === "OPTION_B")!;
  const optionC = arbResult.surfacedTradeOffOptions.find((o) => o.optionId === "OPTION_C")!;

  assert(
    optionA.recommended === true,
    "Test 3 Arbitration: Option A (Safety Dominant) is recommended due to life-safety hold",
  );
  assert(
    optionB.recommended === false,
    "Test 3 Arbitration: Option B is NOT recommended when life-safety lockout is active",
  );
  assert(
    arbResult.recommendedTradeOffId === "OPTION_A",
    "Test 3 Arbitration: Recommended trade-off ID is strictly OPTION_A",
  );
  assert(
    arbResult.arbitrationExplanation.includes("CRITICAL SAFETY DOMINANCE") || arbResult.arbitrationExplanation.includes("Option A"),
    "Test 3 Arbitration: Explanation justifies Option A with critical safety dominance",
  );
  assert(
    optionA.compliesWithSafetyHardStop === true && optionB.compliesWithSafetyHardStop === true,
    "Test 3 Arbitration: All trade-off options strictly comply with safety hard-stops",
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
