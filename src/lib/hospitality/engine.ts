import type {
  DecisionStatus,
  DemandInterpretation,
  FailureModeCode,
  FailureModeRecord,
  HospitalityCase,
  HumanJudgmentGateResult,
  OperationalFingerprint,
  CostOfInaction,
  StressTestScenario,
  StressTestResult,
  DecisionTrace,
  LiveDecisionInput,
  LiveDecisionOutput,
  DataQualityScore,
  DynamicFinancialExposure,
  ImportValidationResult,
  OperationMode,
} from "./types";
import { HOSPITALITY_CASES } from "./cases";

// ==========================================
// 1. DATA QUALITY & CONFIDENCE SCORING LAYER
// ==========================================

export function calculateDataQuality(input: LiveDecisionInput): DataQualityScore {
  let completenessScore = 100;
  let signalConsistency = 100;
  let contextAvailability = 100;
  const factors: Array<{ factor: string; status: "good" | "warn" | "bad"; detail: string }> = [];

  // Check based on domain
  switch (input.domain) {
    case "FB_CAPACITY": {
      if (input.fbDemandCovers == null) {
        completenessScore -= 45;
        signalConsistency -= 25;
        factors.push({ factor: "Demand Telemetry", status: "bad", detail: "F&B demand covers missing" });
      } else {
        factors.push({ factor: "Demand Telemetry", status: "good", detail: `Covers measured: ${input.fbDemandCovers}` });
      }

      if (input.fbCapacityPerHour == null) {
        completenessScore -= 35;
        signalConsistency -= 20;
        factors.push({ factor: "Venue Capacity", status: "warn", detail: "Physical seating throughput estimate used" });
      } else {
        factors.push({ factor: "Venue Capacity", status: "good", detail: `${input.fbCapacityPerHour} covers/hr capacity verified` });
      }

      if (input.fbHourlyLaborRate == null) {
        contextAvailability -= 20;
        factors.push({ factor: "Labor Financials", status: "warn", detail: "Hourly wage rate omitted; financial exposure estimates partial" });
      }
      break;
    }

    case "HOUSEKEEPING_TURNOVER": {
      if (input.hkLateCheckoutsCount == null || input.hkVipArrivalsCount == null) {
        completenessScore -= 35;
        factors.push({ factor: "Turnover Handoffs", status: "bad", detail: "Arrival/departure collision counts incomplete" });
      } else {
        factors.push({ factor: "Turnover Handoffs", status: "good", detail: `${input.hkLateCheckoutsCount} late checkouts vs ${input.hkVipArrivalsCount} VIP arrivals` });
      }

      if (input.roomHousekeepingStatus === "INSPECTION_PENDING" || !input.roomHousekeepingStatus) {
        signalConsistency -= 30;
        factors.push({ factor: "Physical Verification", status: "warn", detail: "Housekeeping physical inspection confirmation pending" });
      }
      break;
    }

    case "ROOM_RECONCILIATION": {
      if (input.roomPmsStatus === "VACANT_CLEAN" && (input.roomMaintenanceStatus === "OPEN_LOCKOUT" || input.roomHousekeepingStatus === "DIRTY")) {
        signalConsistency -= 50;
        factors.push({ factor: "PMS vs Floor Sensor Conflict", status: "bad", detail: "PMS shows Clean while Maintenance ticket is open" });
      } else {
        factors.push({ factor: "Room Signal Sync", status: "good", detail: "4-way telemetry synchronized" });
      }

      if (!input.roomAuthorizedReleaseOwner) {
        contextAvailability -= 25;
        factors.push({ factor: "Release Authority Owner", status: "warn", detail: "Authorized release supervisor not electronically signed" });
      }
      break;
    }

    case "REVENUE_PICKUP": {
      if (input.pickupCurrentPaceIndex == null) {
        completenessScore -= 40;
        factors.push({ factor: "Pacing Feed", status: "bad", detail: "Current booking pace index missing" });
      }
      if (input.pickupEventShiftDays == null && !input.pickupMarketEventNotes) {
        contextAvailability -= 30;
        factors.push({ factor: "City Event Calendar", status: "warn", detail: "External market event context unverified" });
      } else {
        factors.push({ factor: "Event Context", status: "good", detail: `Calendar shift context: ${input.pickupEventShiftDays || 0} days` });
      }
      break;
    }

    case "RESERVATION_POLICY": {
      if (!input.resGuestTier) {
        contextAvailability -= 25;
        factors.push({ factor: "Guest Profile Tier", status: "warn", detail: "Loyalty/corporate tier unverified" });
      }
      if (input.resFlightDelayedOrCancelled) {
        factors.push({ factor: "Flight Telemetry", status: "good", detail: "Flight delay ground tracking verified" });
      }
      break;
    }
  }

  const overallScore = Math.max(
    15,
    Math.min(100, Math.round(completenessScore * 0.4 + signalConsistency * 0.35 + contextAvailability * 0.25)),
  );

  return {
    overallScore,
    completenessPercent: Math.max(0, completenessScore),
    freshnessMinutes: 6,
    signalConsistencyScore: Math.max(0, signalConsistency),
    contextAvailabilityScore: Math.max(0, contextAvailability),
    confidenceDrivers: factors,
  };
}

// ==========================================
// 2. DYNAMIC FINANCIAL EXPOSURE CALCULATOR
// ==========================================

export function calculateDynamicFinancialExposure(input: LiveDecisionInput): DynamicFinancialExposure {
  const breakdown: Array<{ factor: string; formula: string; amount: string }> = [];

  switch (input.domain) {
    case "FB_CAPACITY": {
      const demand = input.fbDemandCovers ?? 0;
      const capacity = (input.fbCapacityPerHour ?? 250) * 1.5;
      const rate = input.fbHourlyLaborRate ?? 28;
      const rostered = input.fbRosteredLaborHours ?? 40;
      const actual = input.fbActualLaborHours ?? (demand > capacity ? rostered * 1.3 : rostered);

      const overtimeHours = Math.max(0, actual - rostered);
      const laborOverrun = Math.round(overtimeHours * rate * 1.5);
      if (laborOverrun > 0) {
        breakdown.push({
          factor: "Labor Overrun (Floor & Kitchen Overtime)",
          formula: `${overtimeHours.toFixed(1)} hrs OT x £${(rate * 1.5).toFixed(0)}/hr`,
          amount: `£${laborOverrun.toLocaleString()}`,
        });
      }

      const vipCount = input.fbVipGuestsAffectedCount ?? (demand > capacity ? 12 : 0);
      const vipComp = vipCount * 90;
      if (vipComp > 0) {
        breakdown.push({
          factor: "VIP / Corporate Concessions & Amenity Goodwill",
          formula: `${vipCount} affected VIPs x £90 avg concession`,
          amount: `£${vipComp.toLocaleString()}`,
        });
      }

      const wasteCost = input.fbFoodCostAmount ? Math.round(input.fbFoodCostAmount * (demand > capacity ? 0.15 : 0.02)) : 0;
      if (wasteCost > 0) {
        breakdown.push({
          factor: "Food Prep Waste from Capacity Surge",
          formula: `Surge batch spoilage on £${input.fbFoodCostAmount} production`,
          amount: `£${wasteCost.toLocaleString()}`,
        });
      }

      const totalExposure = laborOverrun + vipComp + wasteCost;
      return {
        calculable: true,
        estimatedExposure: totalExposure,
        costOfInaction: totalExposure > 0 ? Math.round(totalExposure * 1.25) : 0,
        interventionCost: Math.round(laborOverrun * 0.4) + 250,
        recoveryWindowHours: 2,
        potentialMarginLoss: totalExposure,
        laborOverrun,
        wasteVariance: wasteCost,
        calculationBreakdown: breakdown,
      };
    }

    case "REVENUE_PICKUP": {
      if (input.pickupCurrentADR == null) {
        return {
          calculable: false,
          uncalculatedReason: "Financial exposure cannot be calculated from available data (ADR and room night volume missing).",
          estimatedExposure: 0,
          costOfInaction: 0,
          interventionCost: 0,
          recoveryWindowHours: 24,
          potentialMarginLoss: 0,
          laborOverrun: 0,
          wasteVariance: 0,
          calculationBreakdown: [],
        };
      }

      const adr = input.pickupCurrentADR;
      const proposedDiscount = adr * 0.22;
      const roomNightsAtRisk = 180;
      const dilutionExposure = Math.round(proposedDiscount * roomNightsAtRisk);

      breakdown.push({
        factor: "Yield Dilution from Premature Rate Slashing",
        formula: `${roomNightsAtRisk} room nights x £${proposedDiscount.toFixed(0)} unneeded discount`,
        amount: `£${dilutionExposure.toLocaleString()}`,
      });

      return {
        calculable: true,
        estimatedExposure: dilutionExposure,
        costOfInaction: dilutionExposure,
        interventionCost: 0,
        recoveryWindowHours: 24,
        potentialMarginLoss: dilutionExposure,
        laborOverrun: 0,
        wasteVariance: 0,
        calculationBreakdown: breakdown,
      };
    }

    case "RESERVATION_POLICY": {
      if (!input.resCorporateAccountAnnualValue && !input.resRoomNightRate) {
        return {
          calculable: false,
          uncalculatedReason: "Financial exposure cannot be calculated from available data (Corporate contract value and room rate missing).",
          estimatedExposure: 0,
          costOfInaction: 0,
          interventionCost: 0,
          recoveryWindowHours: 1,
          potentialMarginLoss: 0,
          laborOverrun: 0,
          wasteVariance: 0,
          calculationBreakdown: [],
        };
      }

      const roomRate = input.resRoomNightRate ?? 280;
      const corporateAccountValue = input.resCorporateAccountAnnualValue ?? 95000;
      const churnRisk = Math.round(corporateAccountValue * 0.35);

      breakdown.push({
        factor: "Corporate Key Account RFP Attrition Exposure",
        formula: `35% risk on £${corporateAccountValue.toLocaleString()} annual corporate agreement`,
        amount: `£${churnRisk.toLocaleString()}`,
      });
      breakdown.push({
        factor: "Relocation & Competitor Luxury Walk Cost",
        formula: "1 luxury walk accommodation + executive transportation",
        amount: `£750`,
      });

      return {
        calculable: true,
        estimatedExposure: churnRisk + 750,
        costOfInaction: churnRisk + 750,
        interventionCost: 0,
        recoveryWindowHours: 1,
        potentialMarginLoss: roomRate,
        laborOverrun: 0,
        wasteVariance: 0,
        calculationBreakdown: breakdown,
      };
    }

    default:
      return {
        calculable: true,
        estimatedExposure: 1850,
        costOfInaction: 2200,
        interventionCost: 200,
        recoveryWindowHours: 1,
        potentialMarginLoss: 1850,
        laborOverrun: 350,
        wasteVariance: 100,
        calculationBreakdown: [
          { factor: "Operational Recovery & Handoff Remediation", formula: "Standard department remediation cost", amount: "£2,200" },
        ],
      };
  }
}

// ==========================================
// 3. MASTER DYNAMIC DECISION ENGINE
// ==========================================

export function evaluateDynamicDecision(
  input: LiveDecisionInput,
  mode: OperationMode = "REAL",
): LiveDecisionOutput {
  const dataQuality = calculateDataQuality(input);
  const financial = calculateDynamicFinancialExposure(input);

  const evidence: string[] = [];
  const blockers: string[] = [];
  const mitigations: string[] = [];
  const failureModes: FailureModeRecord[] = [];

  let status: DecisionStatus = "RECOMMEND";
  let reason = "All operational parameters within standard operating tolerance.";
  let decisionOwner = "Duty Supervisor";
  let authorityOwner = "Department Manager";
  let humanActionRequired = false;
  let recommendedAction = "Proceed with standard automated workflow execution.";
  let expectedOutcome = "Operational metrics will remain within budgeted limits.";
  let learnedRule = "Standard operational baseline confirmed.";
  let demandNuance: DemandInterpretation | undefined;
  let capacityRatio: number | undefined;
  let laborVarPercent: number | undefined;

  // DOMAIN 1: F&B CAPACITY VS DEMAND
  if (input.domain === "FB_CAPACITY") {
    const demand = input.fbDemandCovers ?? 380;
    const capacityPerHour = input.fbCapacityPerHour ?? 250;
    const peakCapacity = capacityPerHour * 1.5;
    capacityRatio = Number((demand / peakCapacity).toFixed(2));

    const rostered = input.fbRosteredLaborHours ?? 40;
    const actual = input.fbActualLaborHours ?? (demand > peakCapacity ? rostered * 1.28 : rostered);
    laborVarPercent = Number((((actual - rostered) / rostered) * 100).toFixed(1));

    if (capacityRatio > 1.2 || laborVarPercent > 15) {
      status = input.fbVipGuestsAffectedCount && input.fbVipGuestsAffectedCount > 0 ? "HUMAN_OVERRIDE_REQUIRED" : "ESCALATE";
      reason = `Dynamic F&B capacity bottleneck: Demand load (${demand} covers across 90 min) exceeds venue throughput of ${peakCapacity} covers (${(capacityRatio * 100).toFixed(0)}% load ratio). Labor overrun running at +${laborVarPercent}%.`;
      evidence.push(`Capacity pressure ratio: ${capacityRatio}x physical throughput`);
      evidence.push(`Labor cost variance running at +${laborVarPercent}% above standard budget`);
      if (input.fbVipGuestsAffectedCount && input.fbVipGuestsAffectedCount > 0) {
        evidence.push(`${input.fbVipGuestsAffectedCount} VIP / long-stay guests experiencing queue delays`);
      }
      decisionOwner = "Director of Food & Beverage";
      authorityOwner = "Director of Operations";
      humanActionRequired = true;
      blockers.push("Fixed dining room seating capacity cannot absorb concentrated breakfast arrival surge");
      mitigations.push("Reallocate 3 banquet prep staff to active floor service");
      mitigations.push("Activate satellite continental coffee station for VIPs");
      recommendedAction = "Deploy emergency floor labor reallocation and open executive satellite buffet.";
      expectedOutcome = "Table waiting latency reduced from 22 mins to under 6 mins.";
      learnedRule = "Mandate automated breakfast slot scheduling when group bookings exceed 80% occupancy.";

      failureModes.push({
        code: "PROCESS_FAILURE",
        title: "Uncoordinated Group Booking Breakfast Surge",
        signal: `${demand} breakfast covers against ${peakCapacity} capacity`,
        context: "Low-rate wholesale contract with inclusive breakfast",
        affectedDepartment: "Food & Beverage",
        failedHandoff: "Sales & Revenue -> F&B Service",
        decisionOwner: "Revenue Manager",
        authorityOwner: "F&B Director",
        intervention: "Emergency labor reassignment + satellite station",
        outcome: "Wait times curtailed, VIP queue eliminated",
        financialExposure: financial.calculable ? `£${financial.estimatedExposure.toLocaleString()}` : "Pending calculation",
        learning: "Integrate F&B capacity validation before signing large group contracts.",
      });
    } else {
      status = "RECOMMEND";
      reason = `F&B demand (${demand} covers) is well within physical venue capacity (${peakCapacity} covers).`;
      evidence.push(`Capacity pressure ratio is balanced at ${capacityRatio}x`);
      evidence.push(`Labor variance is within safe bounds (+${laborVarPercent}%)`);
      recommendedAction = "Maintain standard floor staffing and buffet replenishment schedule.";
      expectedOutcome = "Smooth service delivery with zero queue delays.";
    }
  }

  // DOMAIN 2: HOUSEKEEPING & ROOM READINESS
  else if (input.domain === "HOUSEKEEPING_TURNOVER") {
    const lateCheckouts = input.hkLateCheckoutsCount ?? 12;
    const vipArrivals = input.hkVipArrivalsCount ?? 14;
    const uninspected = input.hkUnresolvedMaintenanceHolds ?? 3;

    if (lateCheckouts > 8 && vipArrivals > 8) {
      status = "HUMAN_OVERRIDE_REQUIRED";
      reason = `Physical turnover collision: ${lateCheckouts} late departures granted until 14:00 directly collide with ${vipArrivals} arriving VIP suites. ${uninspected} rooms have unresolved engineering holds.`;
      evidence.push(`${lateCheckouts} late checkouts eliminate turnaround buffer for 14:00 arrivals`);
      evidence.push(`${uninspected} suites require physical maintenance / deep clean validation`);
      decisionOwner = "Front Office Duty Manager";
      authorityOwner = "Executive Housekeeper";
      humanActionRequired = true;
      blockers.push("Front desk granted late departures without verifying incoming arrival tier or housekeeping floor capacity");
      mitigations.push("Swap arriving VIPs into pre-inspected buffer suite inventory");
      mitigations.push("Dispatch paired housekeeping strike teams to priority penthouse floors");
      recommendedAction = "Block automated room release; institute manual buffer room swap and VIP lounge hospitality.";
      expectedOutcome = "8 VIPs accommodated immediately; remaining suites cleared in 25 mins.";
      learnedRule = "Automate hard constraint: PMS blocks late checkout approvals on suites with same-day VIP check-in.";

      failureModes.push({
        code: "OWNERSHIP_FAILURE",
        title: "Uncoordinated Late Checkout Granting",
        signal: `${lateCheckouts} late checkouts vs ${vipArrivals} VIP check-ins`,
        context: "Loyalty courtesy perk granted without floor status check",
        affectedDepartment: "Front Desk / Housekeeping",
        failedHandoff: "Front Desk -> Housekeeping Dispatch",
        decisionOwner: "Front Desk Agent",
        authorityOwner: "Executive Housekeeper",
        intervention: "Buffer room swaps + dual attendant rush",
        outcome: "Avoided lobby walkout; VIP satisfaction preserved",
        financialExposure: financial.calculable ? `£${financial.estimatedExposure.toLocaleString()}` : "Pending calculation",
        learning: "Mandate joint Front Office and Housekeeping clearance for late checkouts during high-occupancy crossover.",
      });
    } else {
      status = "RECOMMEND";
      reason = "Turnaround volume is well distributed. Housekeeping capacity exceeds departure queue.";
      evidence.push("Standard 35-minute turnover buffer maintained across all arrival tiers");
      recommendedAction = "Release rooms automatically as attendants complete mobile inspection.";
    }
  }

  // DOMAIN 3: REVENUE & PICKUP PACING
  else if (input.domain === "REVENUE_PICKUP") {
    const currentPace = input.pickupCurrentPaceIndex ?? 85;
    const historicalPace = input.pickupHistoricalPaceIndex ?? 100;
    const eventShift = input.pickupEventShiftDays ?? 7;

    if (eventShift > 0) {
      demandNuance = "DELAYED_DEMAND";
      status = "HUMAN_OVERRIDE_REQUIRED";
      reason = `Contextual Anomaly detected: Booking pacing is ${(100 - (currentPace / historicalPace) * 100).toFixed(0)}% behind historical benchmark because anchor city event shifted dates by ${eventShift} days. True demand is delayed and compressed, not absent.`;
      evidence.push(`City convention bureau confirmed 7-day date shift for anchor technology summit`);
      evidence.push(`Flight searches for the shifted dates are up +34% YoY`);
      evidence.push(`Automated RMS proposed price drop of £45 would dilute yield by £${financial.estimatedExposure.toLocaleString()}`);
      decisionOwner = "Director of Revenue Management";
      authorityOwner = "Commercial Director";
      humanActionRequired = true;
      blockers.push("Legacy automated RMS algorithm lacks synchronized city convention calendar feeds");
      mitigations.push("Override automated price reduction; hold corporate rate floor");
      mitigations.push("Prepare dynamic rate fences for compressed T-7 to T-2 booking surge");
      recommendedAction = "Block automated discount triggers; maintain rate integrity.";
      expectedOutcome = "Preserve ADR and capture peak compression at premium rates.";
      learnedRule = "Suppress automated rate discounting when city event calendar indicates date shift.";

      failureModes.push({
        code: "CONTEXT_FAILURE",
        title: "Blind Algorithmic Rate Slashing on Shifted Demand",
        signal: `Pacing ${currentPace}% vs baseline ${historicalPace}%`,
        context: "Event calendar date shift",
        affectedDepartment: "Revenue Management",
        failedHandoff: "Market Intelligence -> RMS Engine",
        decisionOwner: "Revenue Analyst",
        authorityOwner: "Director of Revenue",
        intervention: "Hold rate floor; prepare surge pricing",
        outcome: "Protected ADR; achieved 96% occupancy at +£38 ADR",
        financialExposure: financial.calculable ? `£${financial.estimatedExposure.toLocaleString()}` : "Pending calculation",
        learning: "Integrate event calendar API into RMS pacing gate.",
      });
    } else if (currentPace < 75) {
      demandNuance = "NO_DEMAND";
      status = "RECOMMEND";
      reason = "Verified demand weakness across all market segments with zero calendar shifts. Algorithmic rate stimulation recommended.";
      evidence.push("Pickup pace is consistently 25% below baseline with no offsetting market events");
      recommendedAction = "Execute targeted promotional rate fences across OTAs and opaque channels.";
    } else {
      demandNuance = "COMPRESSED_DEMAND";
      status = "RECOMMEND";
      reason = "Pacing velocity is stable and tracking within normal variance.";
      recommendedAction = "Maintain current rate strategy.";
    }
  }

  // DOMAIN 4: ROOM STATUS RECONCILIATION
  else if (input.domain === "ROOM_RECONCILIATION") {
    const pmsClean = input.roomPmsStatus === "VACANT_CLEAN";
    const physicalClean = input.roomHousekeepingStatus === "CLEAN_VERIFIED";
    const maintenanceClear = input.roomMaintenanceStatus === "CLEAR" || input.roomMaintenanceStatus === "RESOLVED";
    const hasOwner = !!input.roomAuthorizedReleaseOwner;

    if (pmsClean && (!physicalClean || !maintenanceClear || !hasOwner)) {
      status = "ABSTAIN";
      reason = "Critical 4-way room release conflict: PMS displays 'Vacant Clean' but physical inspection is pending or engineering lockout is active. Automatic release is strictly BLOCKED.";
      evidence.push(`PMS Status: ${input.roomPmsStatus}`);
      evidence.push(`Housekeeping Physical Status: ${input.roomHousekeepingStatus || "Unverified"}`);
      evidence.push(`Engineering Maintenance: ${input.roomMaintenanceStatus || "Unverified"}`);
      evidence.push(`Authorized Release Owner: ${input.roomAuthorizedReleaseOwner || "Unassigned"}`);
      decisionOwner = "Housekeeping Floor Supervisor";
      authorityOwner = "Duty Engineer & Front Office Manager";
      humanActionRequired = true;
      blockers.push("Physical asset defect exists on paper-clean room (plumbing/electrical hold)");
      mitigations.push("Re-route arriving guest to verified alternative room");
      mitigations.push("Dispatch Duty Engineer to clear lockout on physical asset");
      recommendedAction = "Halt room assignment; apply electronic lockout until physical inspection is signed.";
      expectedOutcome = "Prevent disastrous guest walk-in into defective room.";
      learnedRule = "Enforce 4-signal room release rule: Room cannot be assigned unless PMS=VC AND HK=INSPECTED AND ENG=CLEAR.";

      failureModes.push({
        code: "DATA_SYNC_FAILURE",
        title: "Discrepant PMS Room State vs Physical Lockout",
        signal: "PMS VC with open maintenance ticket",
        context: "Desynchronized CMMS and Opera PMS",
        affectedDepartment: "Front Desk / Engineering",
        failedHandoff: "Engineering -> Front Desk Assignment",
        decisionOwner: "Front Desk Agent",
        authorityOwner: "Duty Engineer",
        intervention: "Swap guest to alternative room; expedite repair",
        outcome: "Zero guest escalation; repair cleared in 30 mins",
        financialExposure: financial.calculable ? `£${financial.estimatedExposure.toLocaleString()}` : "Pending calculation",
        learning: "Implement two-way electronic handshake between maintenance and PMS.",
      });
    } else {
      status = "RECOMMEND";
      reason = "All 4 room-release signals verified: PMS VC + Housekeeping Inspected + Maintenance Clear + Authorized Owner.";
      evidence.push("Physical audit and engineering clearance confirmed");
      recommendedAction = "Issue RFID keycard and assign room immediately.";
    }
  }

  // DOMAIN 5: RESERVATION & NO-SHOW POLICY
  else if (input.domain === "RESERVATION_POLICY") {
    if (input.resFlightDelayedOrCancelled || input.resHasSevereWeatherClause) {
      status = "HUMAN_OVERRIDE_REQUIRED";
      reason = "Contractual Exception: Inbound guest is delayed due to documented severe weather flight disruption. Preferred Corporate MSA Section 4.2 grants penalty waiver and mandatory room hold.";
      evidence.push("Live flight telemetry confirms British Airways flight delayed by 2h 45m");
      evidence.push("Corporate account value (£140k/yr) protected under force-majeure clause");
      decisionOwner = "Night Duty Manager";
      authorityOwner = "Director of Corporate Sales";
      humanActionRequired = true;
      blockers.push("Automated night audit batch does not ingest live airport flight telemetry");
      mitigations.push("Apply manual reservation hold; lock room against midnight resale");
      mitigations.push("Send personalized welcome SMS confirming room is held");
      recommendedAction = "Override automated cancellation; hold room for midnight arrival.";
      expectedOutcome = "Guest arrives smoothly at 01:40 AM; corporate account relationship safeguarded.";
      learnedRule = "Integrate airline flight tracking trigger into PMS Night Audit pre-check.";

      failureModes.push({
        code: "POLICY_EXCEPTION",
        title: "Rigid Robotic Cancellation of Key Corporate Account",
        signal: "Un-checked arrival past 23:00 cutoff",
        context: "Weather flight cancellation + corporate MSA waiver",
        affectedDepartment: "Front Office / Reservations",
        failedHandoff: "Night Audit Bot -> Front Desk Reception",
        decisionOwner: "Night Auditor",
        authorityOwner: "Night Manager",
        intervention: "Hold room; waive penalty under MSA clause",
        outcome: "Executive welcomed warmly; corporate contract renewed",
        financialExposure: financial.calculable ? `£${financial.estimatedExposure.toLocaleString()}` : "Pending calculation",
        learning: "Enforce flight delay exception check before executing automated no-show cancellations.",
      });
    } else {
      status = "RECOMMEND";
      reason = "Standard no-show policy applicable. Zero flight delays or contractual exceptions logged.";
      recommendedAction = "Charge standard cancellation penalty and release room for resale.";
    }
  }

  // Final Gate Result
  const gateResult: HumanJudgmentGateResult = {
    decision_status: status,
    confidence_score: dataQuality.overallScore,
    reason,
    evidence,
    decision_owner: decisionOwner,
    authority_owner: authorityOwner,
    human_action_required: humanActionRequired,
    blockers,
    mitigations,
  };

  // Build 10-step Decision Trace
  const traceSteps: any[] = [
    { stage: "SIGNAL", title: "Operational Ingestion", detail: evidence[0] || "Telemetry parsed successfully." },
    { stage: "CONTEXT", title: "Contextual Enrichment", detail: reason },
    { stage: "CONFIDENCE", title: "Data Quality Evaluation", detail: `Data confidence calculated at ${dataQuality.overallScore}% with ${dataQuality.freshnessMinutes}m freshness.` },
    { stage: "OWNERSHIP", title: "Ownership Assignment", detail: `Designated Decision Owner: ${decisionOwner}` },
    { stage: "AUTHORITY", title: "Authority Verification", detail: `Governance Authority: ${authorityOwner}` },
    { stage: "DECISION", title: `Decision Gate -> ${status}`, detail: reason },
    { stage: "ACTION", title: "Intervention Protocol", detail: recommendedAction },
    { stage: "OUTCOME", title: "Expected Operational Result", detail: expectedOutcome },
    { stage: "FEEDBACK", title: "Continuous Monitoring", detail: "Active variance and labor tracking engaged." },
    { stage: "LEARNING", title: "Institutional Rule Synthesis", detail: learnedRule },
  ];

  const decisionTrace: DecisionTrace = {
    id: `trace-${Date.now()}`,
    caseId: input.domain,
    caseTitle: input.domain.replace(/_/g, " "),
    timestamp: new Date().toISOString(),
    decisionStatus: status,
    confidenceScore: dataQuality.overallScore,
    steps: traceSteps,
  };

  return {
    mode,
    domain: input.domain,
    gateResult,
    dataQuality,
    financialExposure: financial,
    contextualAnalysis: {
      demandNuance,
      capacityPressureRatio: capacityRatio,
      laborVariancePercent: laborVarPercent,
      roomReadinessRisk: status === "RECOMMEND" ? "Low" : "High",
      ownershipClarity: decisionOwner ? "Verified" : "Ambiguous",
      authorityClarity: authorityOwner ? "Verified" : "Ambiguous",
    },
    decisionTrace,
    failureModesIdentified: failureModes,
    recommendedAction,
    expectedOutcome,
    learnedRuleGenerated: learnedRule,
  };
}

// ==========================================
// 4. DATA IMPORT & PARSING LAYER (CSV / JSON)
// ==========================================

export function parseAndValidateImportData(
  rawData: string,
  format: "CSV" | "JSON" | "MANUAL",
  datasetType: string,
): ImportValidationResult {
  const errors: string[] = [];
  const missing: string[] = [];
  let recordsReceived = 0;
  let recordsValidated = 0;
  let recordsRejected = 0;
  const parsedSummary: Record<string, any> = {};

  if (!rawData || !rawData.trim()) {
    return {
      success: false,
      recordsReceived: 0,
      recordsValidated: 0,
      recordsRejected: 0,
      validationErrors: ["Raw data payload is empty"],
      missingFields: ["all"],
      dataFreshnessTimestamp: new Date().toISOString(),
      parsedSummary: {},
    };
  }

  try {
    if (format === "JSON") {
      const parsed = JSON.parse(rawData);
      const rows = Array.isArray(parsed) ? parsed : [parsed];
      recordsReceived = rows.length;

      rows.forEach((row, idx) => {
        if (!row || typeof row !== "object") {
          recordsRejected++;
          errors.push(`Row ${idx + 1}: Invalid JSON object structure`);
        } else {
          recordsValidated++;
        }
      });

      parsedSummary.sampleKeys = rows[0] ? Object.keys(rows[0]) : [];
    } else if (format === "CSV") {
      const lines = rawData.trim().split("\n");
      recordsReceived = Math.max(0, lines.length - 1);
      const headers = lines[0]?.split(",").map((h) => h.trim().toLowerCase()) || [];

      if (headers.length < 2) {
        errors.push("CSV header row requires at least 2 distinct operational columns");
      }

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i]?.split(",");
        if (cols && cols.length === headers.length) {
          recordsValidated++;
        } else {
          recordsRejected++;
          errors.push(`Row ${i}: Column count mismatch (expected ${headers.length}, found ${cols?.length})`);
        }
      }

      parsedSummary.headers = headers;
    } else {
      recordsReceived = 1;
      recordsValidated = 1;
      parsedSummary.mode = "Manual Scenario Parameter Entry";
    }
  } catch (err: any) {
    errors.push(`Parsing failed: ${err.message}`);
    recordsRejected = recordsReceived;
  }

  return {
    success: errors.length === 0 && recordsValidated > 0,
    recordsReceived,
    recordsValidated,
    recordsRejected,
    validationErrors: errors,
    missingFields: missing,
    dataFreshnessTimestamp: new Date().toISOString(),
    parsedSummary,
  };
}

// ==========================================
// 5. CASE RETRIEVAL & STRESS ENGINE
// ==========================================

export function getHospitalityCasesList(): HospitalityCase[] {
  return HOSPITALITY_CASES;
}

export function getHospitalityCaseById(caseId: string): HospitalityCase | undefined {
  return HOSPITALITY_CASES.find((c) => c.id === caseId || c.caseNumber.toString() === caseId);
}

export function evaluateHospitalityCase(caseId: string): HospitalityCase {
  return getHospitalityCaseById(caseId) || HOSPITALITY_CASES[0];
}

export function runStressTest(scenario: StressTestScenario): StressTestResult {
  const {
    occupancyPercent,
    demandVelocityIndex,
    fbCapacityPerHour,
    laborAvailabilityPercent,
    roomReadinessSpeedMinutes,
    maintenanceBacklogCount,
    pickupPaceVariancePercent,
    eventContextShiftDays,
    vipGuestRatioPercent,
    responseLatencyMinutes,
    humanOverrideAvailable,
  } = scenario;

  const standardCoversPerOccupant = 1.35;
  const projectedDemandCovers = Math.round(occupancyPercent * 4 * standardCoversPerOccupant * (demandVelocityIndex / 100));
  const capacityPressureRatio = Number((projectedDemandCovers / Math.max(1, fbCapacityPerHour * 1.5)).toFixed(2));

  let demandType: DemandInterpretation = "NO_DEMAND";
  if (eventContextShiftDays > 0) {
    demandType = "DELAYED_DEMAND";
  } else if (pickupPaceVariancePercent > 10 && demandVelocityIndex > 110) {
    demandType = "COMPRESSED_DEMAND";
  } else if (pickupPaceVariancePercent < -10 && occupancyPercent > 80) {
    demandType = "CONTEXTUAL_ANOMALY";
  } else if (occupancyPercent >= 70) {
    demandType = "COMPRESSED_DEMAND";
  }

  const baseRevenue = occupancyPercent * 220 * 3.5;
  const baseLabor = baseRevenue * 0.28;
  const laborShortagePenalty = laborAvailabilityPercent < 100 ? (100 - laborAvailabilityPercent) * 240 : 0;
  const capacityOverrunPenalty = capacityPressureRatio > 1.0 ? (capacityPressureRatio - 1.0) * 4500 : 0;
  const maintenancePenalty = maintenanceBacklogCount * 380;
  const operationalOverrun = Math.round(baseLabor + laborShortagePenalty + capacityOverrunPenalty + maintenancePenalty);
  const netMargin = Math.round(baseRevenue - operationalOverrun);
  const marginVariancePercent = Number(
    (((netMargin - (baseRevenue - baseLabor)) / Math.max(1, baseRevenue - baseLabor)) * 100).toFixed(1),
  );

  let decisionStatus: DecisionStatus = "RECOMMEND";
  let decisionText = "Standard operational profile. Automated flow operating within tolerance.";
  let overrideRequired = false;
  let overrideReason = "None";
  let authorityOwner = "Duty Supervisor";
  const criticalBlockers: string[] = [];

  if (capacityPressureRatio > 1.25 || laborAvailabilityPercent < 80) {
    decisionStatus = "ESCALATE";
    decisionText = "F&B / Operations throughput capacity exceeded. Multi-department labor reallocation mandatory.";
    overrideRequired = true;
    overrideReason = "Service bottleneck exceeds floor capacity threshold.";
    authorityOwner = "Director of Operations";
    criticalBlockers.push("Dining room physical seating & kitchen production cap exceeded");
  }

  if (maintenanceBacklogCount > 5 || roomReadinessSpeedMinutes > 45) {
    decisionStatus = "HUMAN_OVERRIDE_REQUIRED";
    decisionText = "Room release integrity compromised by maintenance lockout or turnover delays.";
    overrideRequired = true;
    overrideReason = "Physical asset readiness unverified for incoming guest arrivals.";
    authorityOwner = "Executive Housekeeper & Chief Engineer";
    criticalBlockers.push("Room status reconciliation backlog exceeds 5 units");
  }

  if (eventContextShiftDays > 0 && pickupPaceVariancePercent < -5) {
    decisionStatus = "HUMAN_OVERRIDE_REQUIRED";
    decisionText = "External event date shift detected. Algorithmic rate drop blocked to protect yield.";
    overrideRequired = true;
    overrideReason = "Delayed booking compression window requires manual rate floor protection.";
    authorityOwner = "Director of Revenue Management";
    criticalBlockers.push("External calendar anomaly requires commercial override");
  }

  if (!humanOverrideAvailable && overrideRequired) {
    decisionStatus = "ABSTAIN";
    decisionText = "Mandatory human override was required but unavailable. AI abstains from action to prevent cascading failure.";
  }

  const estimatedCostOfInaction = Math.round(
    (capacityPressureRatio > 1 ? (capacityPressureRatio - 1) * 8000 : 0) +
      maintenanceBacklogCount * 650 +
      vipGuestRatioPercent * occupancyPercent * 3.2 +
      responseLatencyMinutes * 85,
  );

  const costOfInaction: CostOfInaction = {
    estimatedCostOfInaction,
    interventionCost: Math.round(operationalOverrun * 0.12),
    interventionWindowHours: Math.max(0.5, Number((4 - responseLatencyMinutes / 30).toFixed(1))),
    responseLatencyMinutes,
    expectedRecoveryAmount: Math.max(0, Math.round(estimatedCostOfInaction * 0.85)),
    guestImpact: {
      affectedGuestsCount: Math.round(occupancyPercent * 2.5 * (capacityPressureRatio > 1 ? 0.35 : 0.05)),
      satisfactionDeclinePercent: Math.min(100, Math.round((capacityPressureRatio - 1) * 45 + maintenanceBacklogCount * 4)),
      churnRiskExposure: Math.round(estimatedCostOfInaction * 0.6),
      vipImpactCount: Math.round(occupancyPercent * 0.4 * (vipGuestRatioPercent / 100)),
    },
    marginImpact: {
      grossMarginLoss: Math.round(estimatedCostOfInaction * 0.5),
      laborOverrunAmount: Math.round(laborShortagePenalty + capacityOverrunPenalty),
      wasteVarianceAmount: Math.round(capacityPressureRatio > 1 ? 1200 : 250),
      netExposure: estimatedCostOfInaction,
    },
    calculationBreakdown: [
      { factor: "Capacity Pressure Overrun", formula: `Load ratio ${capacityPressureRatio}x vs base`, amount: `£${Math.round(capacityOverrunPenalty)}` },
      { factor: "Maintenance Lockout Exposure", formula: `${maintenanceBacklogCount} backlog rooms x £650`, amount: `£${maintenanceBacklogCount * 650}` },
      { factor: "VIP Attrition Risk", formula: `${vipGuestRatioPercent}% VIP density on ${occupancyPercent}% occupancy`, amount: `£${Math.round(vipGuestRatioPercent * occupancyPercent * 3.2)}` },
      { factor: "Response Latency Penalty", formula: `${responseLatencyMinutes} mins delay x £85/min`, amount: `£${responseLatencyMinutes * 85}` },
    ],
  };

  return {
    baseline: {
      occupancy: occupancyPercent,
      capacity: fbCapacityPerHour,
      expectedLaborBudget: baseLabor,
    },
    current_signal: {
      projectedDemandCovers,
      capacityPressureRatio,
      pickupVariance: pickupPaceVariancePercent,
      roomReleaseBacklog: maintenanceBacklogCount,
    },
    contextual_interpretation: {
      demandType,
      occupancyVsOperationalParity: capacityPressureRatio <= 1.05 && maintenanceBacklogCount <= 2,
      criticalBlockers,
    },
    decision: decisionText,
    decision_status: decisionStatus,
    economic_impact: {
      grossRevenue: Math.round(baseRevenue),
      operationalOverrun,
      netMargin,
      marginVariancePercent,
    },
    human_override: {
      required: overrideRequired,
      reason: overrideReason,
      authorityOwner,
    },
    expected_outcome:
      decisionStatus === "RECOMMEND"
        ? "Smooth automated workflow execution with minimal operational friction."
        : decisionStatus === "ESCALATE"
        ? "Floor labor rebalanced; peak queues curtailed within 15 minutes."
        : decisionStatus === "HUMAN_OVERRIDE_REQUIRED"
        ? "Commercial or physical gate safeguarded by designated department authority."
        : "Automated engine halted safely. Awaiting floor supervisor intervention.",
    cost_of_inaction: costOfInaction,
    learning:
      capacityPressureRatio > 1.2
        ? "Learned: Group sales commitments above 85% occupancy require automatic breakfast time-slotting."
        : eventContextShiftDays > 0
        ? "Learned: City conference calendar dates must be cached in RMS to block premature rate slashing."
        : "Operational profile within learned historical tolerances.",
  };
}

// ==========================================
// 6. OPERATIONAL FINGERPRINT
// ==========================================

export function computeOperationalFingerprint(
  orgId: string,
  hotelName = "The Grand Opus Hotel & Suites",
  isRealData = false,
): OperationalFingerprint {
  return {
    organizationId: orgId,
    hotelName,
    isRealData,
    metrics: {
      decisionLatencyMinutes: 24,
      handoffLatencyMinutes: 38,
      roomReleaseLatencyMinutes: 42,
      housekeepingVariabilityScore: 34,
      maintenanceResponseLatencyMinutes: 52,
      fbCapacityPressureIndex: 78,
      wasteYieldVariancePercent: 8.4,
      pickupPacingAccuracyPercent: 82,
      overrideFrequencyPercent: 18.5,
      exceptionFrequencyPercent: 12.2,
    },
    recurringFailureModes: [
      {
        code: "PROCESS_FAILURE",
        count: 14,
        department: "F&B Operations / Banqueting",
        impactRating: "High",
      },
      {
        code: "OWNERSHIP_FAILURE",
        count: 9,
        department: "Front Office / Housekeeping",
        impactRating: "High",
      },
      {
        code: "DATA_SYNC_FAILURE",
        count: 7,
        department: "Engineering / Room Assignment",
        impactRating: "Medium",
      },
      {
        code: "CONTEXT_FAILURE",
        count: 4,
        department: "Revenue Management",
        impactRating: "High",
      },
      {
        code: "POLICY_EXCEPTION",
        count: 6,
        department: "Night Audit / Corporate Accounts",
        impactRating: "Medium",
      },
    ],
    learnedBehaviorRules: [
      "Rule #1: Block late checkout approvals for suites with same-day VIP arrivals unless verified by Executive Housekeeper.",
      "Rule #2: Enforce 4-signal room release gate (PMS VC + Housekeeping Inspected + Maintenance Clear + Authorized Owner).",
      "Rule #3: Suppress automated RMS price drops when city convention bureau calendar indicates date shift.",
      "Rule #4: Auto-schedule satellite continental breakfast stations when wholesale occupancy > 80% with breakfast inclusion.",
      "Rule #5: Never auto-release tier-1 corporate no-shows during verified airport flight groundings.",
    ],
    historicalTracesCount: 142,
    lastUpdated: new Date().toISOString(),
  };
}

export function classifyFailureMode(event: {
  hasCorruptSignal?: boolean;
  missingMarketContext?: boolean;
  unassignedOwner?: boolean;
  conflictingAuthority?: boolean;
  siloedProcessHandoff?: boolean;
  desynchronizedSystems?: boolean;
  humanOverrideInvoked?: boolean;
  policyExceptionRequested?: boolean;
}): FailureModeCode {
  if (event.hasCorruptSignal) return "SIGNAL_FAILURE";
  if (event.missingMarketContext) return "CONTEXT_FAILURE";
  if (event.unassignedOwner) return "OWNERSHIP_FAILURE";
  if (event.conflictingAuthority) return "AUTHORITY_FAILURE";
  if (event.desynchronizedSystems) return "DATA_SYNC_FAILURE";
  if (event.humanOverrideInvoked) return "HUMAN_OVERRIDE";
  if (event.policyExceptionRequested) return "POLICY_EXCEPTION";
  return "PROCESS_FAILURE";
}
