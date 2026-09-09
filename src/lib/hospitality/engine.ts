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
  HandoffFractureRecord,
  HandoffFractureType,
  DepartmentName,
  DepartmentalSiloReport,
  RaciRoleAssignment,
  RelationshipCapitalAsset,
  InstitutionalThresholdProtocol,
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

  if (input.tacitContextMissing) {
    contextAvailability = 15;
    signalConsistency = Math.min(signalConsistency, 30);
    completenessScore = Math.min(completenessScore, 40);
    factors.push({
      factor: "Tacit Context Availability",
      status: "bad",
      detail: "Critical operational or guest context is unverified or missing",
    });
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
        guestCompensationExposure: vipComp,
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
        relationshipCapitalPreserved: corporateAccountValue,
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
// 2.5 FLOOR OPERATIONAL HANDOFF & SILO ENGINES
// ==========================================

export function detectHandoffFractures(input: LiveDecisionInput): HandoffFractureRecord[] {
  const fractures: HandoffFractureRecord[] = [];

  // 1. Front Office ↔ Housekeeping: Late checkouts vs VIP arrivals collision
  if (
    (input.hkLateCheckoutsCount && input.hkVipArrivalsCount && input.hkLateCheckoutsCount >= 8 && input.hkVipArrivalsCount >= 8) ||
    (input.domain === "HOUSEKEEPING_TURNOVER" && (input.hkLateCheckoutsCount ?? 0) > 8)
  ) {
    const lco = input.hkLateCheckoutsCount ?? 12;
    const arrivals = input.hkVipArrivalsCount ?? 14;
    fractures.push({
      id: `frac-fo-hk-${Date.now()}-1`,
      sourceDepartment: "Front Office",
      destinationDepartment: "Housekeeping",
      fractureType: "CONFLICTING_STATUS",
      title: "Late Checkout Accommodation vs Arriving VIP Turnover Collision",
      operationalConsequence: `${lco} courtesy late checkouts granted until 14:00 directly collide with ${arrivals} VIP arrivals, eliminating physical room turnaround pacing.`,
      estimatedLatencyMinutes: 45,
      costOfInaction: Math.round(arrivals * 650 + 1200),
      rootCause: "Front Desk granted loyalty late departures without verifying physical housekeeping floor schedule or suite-level turnaround queues.",
      remediationProtocol: "Hard-gate PMS: require joint Housekeeping floor supervisor concurrence before granting late checkouts on suites with same-day VIP check-in.",
      severity: "CRITICAL",
      timestamp: new Date().toISOString(),
    });
  }

  // 2. Housekeeping ↔ Maintenance: Defect reported by Housekeeping with delayed Engineering dispatch
  if (
    (input.handoffLatencyMinutes && input.handoffLatencyMinutes > 20) ||
    (input.roomHousekeepingStatus === "DEEP_CLEAN_REQUIRED" && input.roomMaintenanceStatus === "OPEN_LOCKOUT") ||
    (input.roomMaintenanceStatus === "OPEN_LOCKOUT" && input.roomHousekeepingStatus === "INSPECTION_PENDING") ||
    (input.hkUnresolvedMaintenanceHolds && input.hkUnresolvedMaintenanceHolds >= 3) ||
    input.roomPhysicalReality === "DEFECT_FOUND"
  ) {
    const latency = input.handoffLatencyMinutes || 48;
    fractures.push({
      id: `frac-hk-eng-${Date.now()}-2`,
      sourceDepartment: "Housekeeping",
      destinationDepartment: "Maintenance",
      fractureType: "DELAYED_HANDOFF",
      title: "Housekeeping Defect Escalation Latency to Engineering",
      operationalConsequence: `Defect notification or ticket resolution delayed by ${latency} minutes. Unresolved engineering hold blocks floor turnover and creates guest wait backlog.`,
      estimatedLatencyMinutes: latency,
      costOfInaction: Math.round(latency * 45 + 950),
      rootCause: "Lack of direct bidirectional API handshake between Housekeeping mobile inspection app and Engineering CMMS; relies on manual verbal relay.",
      remediationProtocol: "Trigger automatic high-priority work order in CMMS instantly upon housekeeping room attendant logging physical defect.",
      severity: "HIGH",
      timestamp: new Date().toISOString(),
    });
  }

  // 3. Maintenance ↔ Front Office: Room status reconciliation failure (PMS VC vs Open Engineering ticket)
  if (
    input.roomPmsStatus === "VACANT_CLEAN" &&
    (input.roomMaintenanceStatus === "OPEN_LOCKOUT" ||
      input.roomHousekeepingStatus !== "CLEAN_VERIFIED" ||
      input.roomPhysicalReality === "DEFECT_FOUND" ||
      input.roomPhysicalReality === "INSPECTION_INCOMPLETE")
  ) {
    fractures.push({
      id: `frac-eng-fo-${Date.now()}-3`,
      sourceDepartment: "Maintenance",
      destinationDepartment: "Front Office",
      fractureType: "CONFLICTING_STATUS",
      title: "PMS Vacant Clean State Contradicts Active Engineering Defect / Pending Inspection",
      operationalConsequence: "Front Desk automated or manual assignment risks walking an arriving guest into a defective, wet, or uninspected room.",
      estimatedLatencyMinutes: 30,
      costOfInaction: 3200,
      rootCause: "PMS treats housekeeping attendant 'done' button as complete clearance, failing to verify Floor Supervisor audit or open CMMS lockout tickets.",
      remediationProtocol: "Enforce 4-signal release gate: Room cannot be assigned unless PMS=VC AND HK=INSPECTED AND ENG=CLEAR AND Authorized Signoff verified.",
      severity: "CRITICAL",
      timestamp: new Date().toISOString(),
    });
  }

  // 4. Sales/Revenue ↔ F&B Operations: Wholesale group breakfast volume handoff
  if (
    input.fbDemandCovers &&
    input.fbCapacityPerHour &&
    input.fbDemandCovers > input.fbCapacityPerHour * 1.2
  ) {
    fractures.push({
      id: `frac-rev-fb-${Date.now()}-4`,
      sourceDepartment: "Revenue Management",
      destinationDepartment: "Food & Beverage",
      fractureType: "MISSING_HANDOFF",
      title: "Contracted Group Breakfast Volume Exceeds Physical Dining Room Throughput",
      operationalConsequence: "Peak breakfast seating load factor exceeds 120% capacity; table queue latency exceeds 20 minutes with severe labor overtime.",
      estimatedLatencyMinutes: 60,
      costOfInaction: 14200,
      rootCause: "Commercial contract signed by Group Sales without algorithmic verification of dining room seating velocity or peak production throughput.",
      remediationProtocol: "Require automated F&B service load validation before booking group blocks exceeding 80% capacity with inclusive breakfast.",
      severity: "HIGH",
      timestamp: new Date().toISOString(),
    });
  }

  // 5. Front Office ↔ Reservations: Night Audit automatic release vs Corporate MSA protection / Event shift
  if (
    input.resFlightDelayedOrCancelled ||
    (input.pickupEventShiftDays && input.pickupEventShiftDays > 0) ||
    (input.domain === "RESERVATION_POLICY" &&
      input.resCancellationCutoffTimePassed &&
      input.resCorporateAccountAnnualValue &&
      input.resCorporateAccountAnnualValue > 50000)
  ) {
    fractures.push({
      id: `frac-res-fo-${Date.now()}-5`,
      sourceDepartment: "Reservations",
      destinationDepartment: "Front Office",
      fractureType: "INFORMATION_LATENCY",
      title: "Night Audit Batch Automated Release vs Inbound Flight Grounding",
      operationalConsequence: "Batch script scheduled to auto-cancel reservation and release room to resale, leaving delayed VIP corporate traveler stranded at midnight.",
      estimatedLatencyMinutes: 45,
      costOfInaction: input.resCorporateAccountAnnualValue ? Math.round(input.resCorporateAccountAnnualValue * 0.3) : 45000,
      rootCause: "Night audit automation operates on rigid clock cutoff without ingesting external flight radar telemetry or corporate MSA waiver clauses.",
      remediationProtocol: "Inject real-time airline flight tracking trigger into night audit pre-check routine to automatically place protective room hold.",
      severity: "CRITICAL",
      timestamp: new Date().toISOString(),
    });
  }

  // 6. Ownership Ambiguity / Shadow Processes
  if (input.unauthorizedReleaseAttempt || (!input.roomAuthorizedReleaseOwner && input.domain === "ROOM_RECONCILIATION")) {
    fractures.push({
      id: `frac-own-amb-${Date.now()}-6`,
      sourceDepartment: "Front Office",
      destinationDepartment: "Housekeeping",
      fractureType: "OWNERSHIP_AMBIGUITY",
      title: "Unresolved Asset Release Authority Between Front Desk and Floor Supervision",
      operationalConsequence: "Front Desk attempting to issue room keys without certified Housekeeping or Engineering release authorization.",
      estimatedLatencyMinutes: 20,
      costOfInaction: 1800,
      rootCause: "Unclear RACI boundaries: Front Desk assumes commercial authority while Floor Supervisor retains physical safety authority.",
      remediationProtocol: "Electronic lockout enforced until certified supervisor biometric or role pin signoff is completed.",
      severity: "HIGH",
      timestamp: new Date().toISOString(),
    });
  }

  // 7. Shadow backchannel process
  if (
    input.customContextNotes?.toLowerCase().includes("phone call") ||
    input.customContextNotes?.toLowerCase().includes("verbal") ||
    input.customContextNotes?.toLowerCase().includes("informal")
  ) {
    fractures.push({
      id: `frac-shadow-${Date.now()}-7`,
      sourceDepartment: "Front Office",
      destinationDepartment: "Maintenance",
      fractureType: "SHADOW_BACKCHANNEL",
      title: "Undocumented Verbal Coordination Bypassing System of Record",
      operationalConsequence: "Coordination conducted via direct verbal request or messaging; leaves zero audit trail, causing lost accountability upon shift handover.",
      estimatedLatencyMinutes: 35,
      costOfInaction: 1500,
      rootCause: "Staff bypass slow formal CMMS ticket creation due to perceived urgency.",
      remediationProtocol: "Convert informal communication into structured rapid-dispatch ticket channel with automated SLA tracking.",
      severity: "MEDIUM",
      timestamp: new Date().toISOString(),
    });
  }

  return fractures;
}

export function detectDepartmentalSilos(input: LiveDecisionInput): DepartmentalSiloReport[] {
  const silos: DepartmentalSiloReport[] = [];

  // Silo 1: Group Sales & F&B Operations
  if (
    input.fbDemandCovers &&
    input.fbCapacityPerHour &&
    input.fbDemandCovers > input.fbCapacityPerHour * 1.15
  ) {
    silos.push({
      id: `silo-sales-fb-${Date.now()}`,
      departmentA: "Revenue Management",
      departmentB: "Food & Beverage",
      departmentsInConflict: ["Revenue Management", "Food & Beverage"],
      telemetryDiscrepancy: `Sales contracted ${input.fbDemandCovers} covers with inclusive breakfast against venue physical cap of ${input.fbCapacityPerHour} covers/hr.`,
      operationalConsequence: "Overtime labor spike (+28%), table waiting queue of 22 minutes, and satisfaction degradation among premium transient guests.",
      costOfInaction: 18500,
      estimatedFinancialExposure: 18500,
      frictionIndex: 82,
      frictionSeverity: "CRITICAL",
      realignmentAction: "Institute mandatory F&B capacity signoff into Group Sales CRM workflow; deploy satellite continental station.",
      recommendedRealignment: "Institute mandatory F&B capacity signoff into Group Sales CRM workflow; deploy satellite continental station.",
      severity: "CRITICAL",
    });
  }

  // Silo 2: Front Desk & Housekeeping on Room State
  if (
    input.roomPmsStatus === "VACANT_CLEAN" &&
    (input.roomHousekeepingStatus === "INSPECTION_PENDING" || input.roomHousekeepingStatus === "DEEP_CLEAN_REQUIRED" || input.roomHousekeepingStatus === "DIRTY")
  ) {
    silos.push({
      id: `silo-fo-hk-${Date.now()}`,
      departmentA: "FRONT_OFFICE",
      departmentB: "HOUSEKEEPING",
      departmentsInConflict: ["Front Office", "Housekeeping"],
      telemetryDiscrepancy: "PMS reports Vacant Clean while Housekeeping supervisor audit is pending.",
      operationalConsequence: "Front Office attempting room release while Housekeeping inspection is incomplete.",
      costOfInaction: 3200,
      estimatedFinancialExposure: 3200,
      frictionIndex: 78,
      frictionSeverity: "CRITICAL",
      realignmentAction: "Implement joint electronic release gate locking room assignment until physical clearance is confirmed by floor supervisor.",
      recommendedRealignment: "Implement joint electronic release gate locking room assignment until physical clearance is confirmed by floor supervisor.",
      severity: "CRITICAL",
    });
  }

  // Silo 3: Housekeeping & Engineering on Lockout / CMMS
  if (
    input.roomMaintenanceStatus === "OPEN_LOCKOUT"
  ) {
    silos.push({
      id: `silo-hk-eng-${Date.now()}`,
      departmentA: "HOUSEKEEPING",
      departmentB: "ENGINEERING",
      departmentsInConflict: ["Housekeeping", "Maintenance"],
      telemetryDiscrepancy: "Housekeeping cleaning verified or underway but Engineering CMMS maintains active OPEN_LOCKOUT ticket.",
      operationalConsequence: "Engineering lockout unreleased while room marked ready for guest arrival.",
      costOfInaction: 4500,
      estimatedFinancialExposure: 4500,
      frictionIndex: 88,
      frictionSeverity: "CRITICAL",
      realignmentAction: "Mandate physical maintenance lockout release by Chief Engineer before room release.",
      recommendedRealignment: "Mandate physical maintenance lockout release by Chief Engineer before room release.",
      severity: "CRITICAL",
    });
  }

  // Silo 4: Night Audit Automation vs Corporate Sales MSA
  if (
    input.resFlightDelayedOrCancelled &&
    input.resCorporateAccountAnnualValue &&
    input.resCorporateAccountAnnualValue > 50000
  ) {
    silos.push({
      id: `silo-res-sales-${Date.now()}`,
      departmentA: "Reservations",
      departmentB: "Corporate Sales",
      departmentsInConflict: ["Reservations", "Corporate Sales", "Front Office"],
      telemetryDiscrepancy: "Standard Night Audit rules dictate auto-release and penalty billing, contradicting Corporate MSA Section 4.2 severe weather protection.",
      operationalConsequence: "High risk of walking executive client arriving at 01:30 AM, threatening renewal of £140,000 corporate account.",
      costOfInaction: Math.round(input.resCorporateAccountAnnualValue * 0.3),
      estimatedFinancialExposure: Math.round(input.resCorporateAccountAnnualValue * 0.3),
      frictionIndex: 84,
      frictionSeverity: "CRITICAL",
      realignmentAction: "Add corporate tier and airline flight telemetry pre-gate to night audit cancellation script.",
      recommendedRealignment: "Add corporate tier and airline flight telemetry pre-gate to night audit cancellation script.",
      severity: "CRITICAL",
    });
  }

  // Silo 5: Explicit conflicting departmental inputs
  if (input.conflictingDepartmentTelemetry && silos.length === 0) {
    silos.push({
      id: `silo-general-${Date.now()}`,
      departmentA: "Front Office",
      departmentB: "Housekeeping",
      departmentsInConflict: ["Front Office", "Housekeeping", "Revenue Management"],
      telemetryDiscrepancy: "Conflicting inter-departmental telemetry flags unaligned operational assumptions.",
      operationalConsequence: "Information latency leading to duplicated approvals, delayed room releases, and labor waste.",
      costOfInaction: 4200,
      estimatedFinancialExposure: 4200,
      frictionIndex: 72,
      frictionSeverity: "HIGH",
      realignmentAction: "Trigger cross-departmental operations standup and synchronize operational state across PMS, CMMS, and RMS.",
      recommendedRealignment: "Trigger cross-departmental operations standup and synchronize operational state across PMS, CMMS, and RMS.",
      severity: "HIGH",
    });
  }

  return silos;
}

export function evaluateRaciAuthority(
  domain: string,
  decisionOwner: string,
  authorityOwner: string,
  input: LiveDecisionInput,
): RaciRoleAssignment {
  let responsible = "Duty Supervisor";
  let accountable = "Department Manager";
  let consulted: string[] = [];
  let informed: string[] = [];
  let authorityMatch = true;
  let authorityAmbiguityWarning: string | undefined;

  switch (domain) {
    case "ROOM_RECONCILIATION": {
      responsible = decisionOwner === "Chief Engineer" ? "Chief Engineer" : "Front Desk Agent & Housekeeping Attendant";
      accountable = authorityOwner === "Director of Operations" ? "Director of Operations" : "Housekeeping Floor Supervisor & Duty Engineer";
      consulted = ["Chief Engineer", "Front Office Duty Manager"];
      informed = ["Guest Services", "General Manager"];

      const isClerkOrAgent =
        decisionOwner.toLowerCase().includes("agent") ||
        decisionOwner.toLowerCase().includes("reception") ||
        decisionOwner.toLowerCase().includes("clerk") ||
        (input.roomAuthorizedReleaseOwner?.toLowerCase().includes("clerk") ?? false) ||
        (input.roomAuthorizedReleaseOwner?.toLowerCase().includes("agent") ?? false);

      const isLockedMaintenance =
        input.roomMaintenanceStatus === "OPEN_LOCKOUT" &&
        !input.roomAuthorizedReleaseOwner?.toLowerCase().includes("engineer");

      if (
        isClerkOrAgent ||
        input.unauthorizedReleaseAttempt ||
        !input.roomAuthorizedReleaseOwner ||
        isLockedMaintenance
      ) {
        authorityMatch = false;
        authorityAmbiguityWarning = "Authority Mismatch: Front Desk Clerk / Agent possesses customer assignment authority, but lacks physical release authority for rooms with active maintenance or pending inspection. Physical release is unauthorized without Engineering / Housekeeping certification.";
      }
      break;
    }

    case "FB_CAPACITY": {
      responsible = "Restaurant Floor Manager & Head Chef";
      accountable = "Director of Food & Beverage";
      consulted = ["Revenue Director", "Banquet Operations Lead", "Purchasing Manager"];
      informed = ["General Manager", "Front Desk Manager"];

      if (decisionOwner.toLowerCase().includes("sales") || decisionOwner.toLowerCase().includes("revenue")) {
        authorityMatch = false;
        authorityAmbiguityWarning = "Authority Mismatch: Revenue Management cannot unilaterally commit dining capacity without F&B Director operational signoff.";
      }
      break;
    }

    case "HOUSEKEEPING_TURNOVER": {
      responsible = "Floor Housekeeper & Front Desk Receptionist";
      accountable = "Executive Housekeeper";
      consulted = ["Front Office Manager", "Maintenance Supervisor"];
      informed = ["VIP Relations Manager", "Duty Manager"];

      if (decisionOwner.toLowerCase().includes("agent") || (input.hkLateCheckoutsCount && input.hkLateCheckoutsCount > 8)) {
        authorityMatch = false;
        authorityAmbiguityWarning = "Authority Mismatch: Late checkouts during peak turnover exceed standard frontline discretion; requires Executive Housekeeper concurrence.";
      }
      break;
    }

    case "REVENUE_PICKUP": {
      responsible = "Revenue Analyst / RMS System";
      accountable = "Director of Revenue Management & Commercial Director";
      consulted = ["Director of Sales", "City Event Bureau Lead", "General Manager"];
      informed = ["Front Office Manager", "Central Reservations"];
      break;
    }

    case "RESERVATION_POLICY": {
      responsible = "Night Auditor & Front Desk Reception";
      accountable = "Night Duty Manager & Director of Corporate Sales";
      consulted = ["Corporate Account Lead", "Airport Flight Telemetry Feed"];
      informed = ["General Manager", "Finance Controller"];

      if (decisionOwner.toLowerCase().includes("bot") || decisionOwner.toLowerCase().includes("auditor")) {
        authorityMatch = false;
        authorityAmbiguityWarning = "Authority Mismatch: Automated night audit script or junior auditor lacks authority to waive cancellation penalties or override Tier-1 corporate account contracts.";
      }
      break;
    }

    default: {
      responsible = decisionOwner || "Duty Supervisor";
      accountable = authorityOwner || "Department Head";
      consulted = ["Shift Supervisor", "Operations Lead"];
      informed = ["Duty Manager"];
    }
  }

  return {
    step: `${domain} Decision & Governance Execution`,
    domain,
    responsible,
    accountable,
    consulted,
    informed,
    authorityMatch,
    authorityAmbiguityWarning,
  };
}

export function generateInstitutionalProtocol(asset: RelationshipCapitalAsset): InstitutionalThresholdProtocol {
  let authorizedChannel = "Direct Bidirectional API / Certified Mobile Priority Channel";
  let escalationRule = "Escalate to Duty Manager after 15 minutes if response unacknowledged";
  let backupRole = "Assistant Department Manager";
  let sop = "Standardize operational handoff in central system of record with audit trail";

  if (asset.id === "rc-1-frontdesk-engineering") {
    authorizedChannel = "Priority 1 Rapid-Dispatch Channel in PMS/CMMS Interlock";
    escalationRule = "If engineering technician not dispatched within 12 minutes, auto-escalate to Chief Engineer";
    backupRole = "Assistant Front Desk Manager & Duty Engineer";
    sop = "Convert WhatsApp informal messaging into electronic rapid-dispatch ticket tagged 'SUITE_VIP_HOLD'.";
  } else if (asset.id === "rc-2-concierge-vip") {
    authorizedChannel = "Encrypted Central Guest Profile Repository (PMS VIP Preference Vault)";
    escalationRule = "Any VIP arrival without verified preference match triggers Guest Experience Director alert 4 hours prior to check-in";
    backupRole = "VIP Relations Coordinator & Duty Manager";
    sop = "Migrate personal notebook preferences into structured digital profile with multi-agent accessibility and change auditing.";
  } else if (asset.id === "rc-3-sales-corporate-msa") {
    authorizedChannel = "Automated Flight Radar Telemetry Feed + Electronic MSA Policy Rule Engine";
    escalationRule = "Force-majeure weather delays auto-lock reservations; requires Commercial Director electronic approval to cancel";
    backupRole = "Key Account Manager & Night Duty Manager";
    sop = "Embed MSA Section 4.2 weather clause into automated night audit pre-check batch logic.";
  } else if (asset.id === "rc-4-fb-supplier-liaison") {
    authorizedChannel = "Authorized Electronic Purchase Order Interlink with Guaranteed Weekend On-Call SLA";
    escalationRule = "If emergency replenishment unconfirmed by 06:00 AM, auto-trigger backup local distributor protocol";
    backupRole = "Sous Chef & F&B Operations Manager";
    sop = "Formalize supplier SLA with contractual Sunday delivery window and multi-user order authorization.";
  }

  return {
    id: `itp-${asset.id}`,
    assetId: asset.id,
    relationshipAssetId: asset.id,
    title: `Institutional Protocol: ${asset.sourceDepartment} ↔ ${asset.counterpartyDepartment}`,
    protocolName: `${asset.sourceDepartment} ↔ ${asset.counterpartyDepartment} Inter-Department Protocol`,
    sourceRole: asset.primaryOwnerRole,
    targetRole: asset.counterpartyRoleOrEntity,
    formalizedRole: asset.primaryOwnerRole,
    authorizedInterface: asset.counterpartyRoleOrEntity,
    authorizedCoordinationChannel: authorizedChannel,
    escalationRule,
    escalationLadder: escalationRule,
    slaResponseMinutes: 15,
    backupOwnerRole: backupRole,
    redundantBackupRoles: [backupRole, "Duty Operations Manager", "Executive On-Duty"],
    standardOperatingProcedure: sop,
    standardOperatingProcedureRef: `SOP-OPS-${asset.id.slice(3, 7).toUpperCase()}`,
    status: "ACTIVE_INSTITUTIONALIZED",
    institutionalThresholdStatus: "INSTITUTIONALIZED",
    dateEstablished: new Date().toISOString().split("T")[0],
  };
}

export function evaluateRelationshipCapital(
  input: LiveDecisionInput,
  orgId = "default-org",
): {
  assets: RelationshipCapitalAsset[];
  protocols: InstitutionalThresholdProtocol[];
  networkMetrics: {
    totalNodes: number;
    networkDensity: number;
    keyPersonDependencyScore: number;
    uninstitutionalizedAssetsCount: number;
  };
} {
  const assets: RelationshipCapitalAsset[] = [
    {
      id: "rc-1-frontdesk-engineering",
      personName: "Marcus Vance",
      role: "Front Desk Duty Supervisor",
      primaryOwnerName: "Marcus Vance",
      primaryOwnerRole: "Front Desk Duty Supervisor",
      sourceDepartment: "Front Office",
      counterpartyName: "George MacIntyre",
      counterpartyRoleOrEntity: "Lead Maintenance Engineer",
      counterpartyDepartment: "Maintenance",
      departmentA: "Front Office",
      departmentB: "Maintenance",
      relationshipType: "DIAGONAL_COORDINATION",
      operationalContext: "Marcus directly coordinates with George to fast-track emergency plumbing/HVAC fixes on VIP suites via WhatsApp, bypassing the 45-minute CMMS ticket queue.",
      criticality: "CRITICAL",
      keyPersonDependencyRisk: "CRITICAL",
      hiddenFrictionRiskScore: 78,
      tacitKnowledgeSummary: "Informal fast-track plumbing/HVAC dispatch on VIP suites bypassing CMMS queue.",
      operationalFragility: "Suite maintenance turnaround latency surges by 45 minutes if Marcus or George departs.",
      departureImpactDetail: "If Marcus or George leaves, suite maintenance turnaround latency surges by 45 minutes; Front Desk loses direct access to informal expedite capacity.",
      institutionalStatus: "INSTITUTIONAL_PROTOCOL_RECOMMENDED",
    },
    {
      id: "rc-2-concierge-vip",
      personName: "Elena Rostova",
      role: "Head Concierge",
      primaryOwnerName: "Elena Rostova",
      primaryOwnerRole: "Head Concierge",
      sourceDepartment: "Concierge & VIP Services",
      counterpartyName: "Sir Arthur Pendelton / Apex Executive Group",
      counterpartyRoleOrEntity: "Tier-1 Corporate Account Principal",
      counterpartyDepartment: "Corporate Sales",
      departmentA: "Concierge & VIP Services",
      departmentB: "Corporate Sales",
      relationshipType: "KEY_PERSON_DEPENDENCY",
      operationalContext: "Elena holds 6 years of tacit knowledge regarding personal security preferences, pillow requirements, and private transport arrangements for top corporate accounts in personal notes.",
      criticality: "CRITICAL",
      keyPersonDependencyRisk: "CRITICAL",
      hiddenFrictionRiskScore: 92,
      tacitKnowledgeSummary: "Holds 6 years of unlogged personal security, dining, and suite preferences for top 12 corporate accounts.",
      operationalFragility: "VIP service continuity fails; accounts experience generic service threatening renewal.",
      departureImpactDetail: "If Elena is off-duty or leaves, guest service continuity fails; VIPs experience generic standard service, threatening £140,000 annual corporate spend.",
      institutionalStatus: "INSTITUTIONAL_PROTOCOL_RECOMMENDED",
    },
    {
      id: "rc-3-sales-corporate-msa",
      personName: "David Thornton",
      role: "Director of Corporate Sales",
      primaryOwnerName: "David Thornton",
      primaryOwnerRole: "Director of Corporate Sales",
      sourceDepartment: "Corporate Sales",
      counterpartyName: "Apex Financial Travel Lead",
      counterpartyRoleOrEntity: "Global Travel Procurement Director",
      counterpartyDepartment: "Reservations",
      departmentA: "Corporate Sales",
      departmentB: "Reservations",
      relationshipType: "TACIT_KNOWLEDGE",
      operationalContext: "David maintains verbal trust and agreement that flight cancellations due to severe London weather receive penalty waivers and automatic room holds until 02:00 AM.",
      criticality: "HIGH",
      keyPersonDependencyRisk: "HIGH",
      hiddenFrictionRiskScore: 84,
      tacitKnowledgeSummary: "Verbal agreement with corporate clients that flight cancellations receive fee waivers without formal claims.",
      operationalFragility: "Automated night audit algorithms cancel reservations, triggering immediate contractual disputes.",
      departureImpactDetail: "Automated night audit algorithms enforce rigid penalties in David's absence, triggering commercial disputes and potential contract termination.",
      institutionalStatus: "INSTITUTIONAL_PROTOCOL_RECOMMENDED",
    },
    {
      id: "rc-4-fb-supplier-liaison",
      personName: "Antoine Laurent",
      role: "Executive Chef",
      primaryOwnerName: "Chef Antoine Laurent",
      primaryOwnerRole: "Executive Chef",
      sourceDepartment: "Food & Beverage",
      counterpartyName: "Brixham Fresh Catch & Fine Meats",
      counterpartyRoleOrEntity: "Primary Seafood & Artisan Meat Wholesaler",
      counterpartyDepartment: "Food & Beverage",
      departmentA: "Food & Beverage",
      departmentB: "Food & Beverage",
      relationshipType: "INFORMAL_CHANNEL",
      operationalContext: "Chef Antoine arranges weekend emergency breakfast replenishment deliveries on Sunday mornings via personal cell phone when wholesale group surges occur.",
      criticality: "HIGH",
      keyPersonDependencyRisk: "HIGH",
      hiddenFrictionRiskScore: 81,
      tacitKnowledgeSummary: "Personal mobile relationship with fresh meat/fish purveyors for Sunday morning emergency replenishment.",
      operationalFragility: "Weekend supply chain collapses during unexpected breakfast volume surges if chef is absent.",
      departureImpactDetail: "Weekend supply chain replenishment collapses during unexpected high occupancy if Antoine is on leave.",
      institutionalStatus: "INSTITUTIONAL_PROTOCOL_RECOMMENDED",
    },
  ];

  if (input.activeKeyPersonDependency) {
    assets[1].criticality = "CRITICAL";
    assets[1].keyPersonDependencyRisk = "CRITICAL";
    assets[1].hiddenFrictionRiskScore = 95;
  }

  const protocols: InstitutionalThresholdProtocol[] = assets
    .filter((a) => a.institutionalStatus === "INSTITUTIONAL_PROTOCOL_RECOMMENDED")
    .map(generateInstitutionalProtocol);

  const totalNodes = new Set(assets.flatMap((a) => [a.sourceDepartment, a.counterpartyDepartment])).size;
  const keyPersonDependencyScore = Math.round(
    assets.reduce((sum, a) => sum + a.hiddenFrictionRiskScore, 0) / Math.max(1, assets.length),
  );
  const networkMetrics = {
    totalNodes: Math.max(totalNodes, 5),
    networkDensity: 0.68,
    keyPersonDependencyScore,
    uninstitutionalizedAssetsCount: assets.filter((a) => a.institutionalStatus !== "INSTITUTIONALIZED").length,
  };

  return { assets, protocols, networkMetrics };
}

// ==========================================
// 3. MASTER DYNAMIC DECISION ENGINE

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
    const peakCapacity = capacityPerHour;
    capacityRatio = Number((demand / capacityPerHour).toFixed(2));

    const rostered = input.fbRosteredLaborHours ?? 40;
    const actual = input.fbActualLaborHours ?? (demand > peakCapacity ? rostered * 1.28 : rostered);
    laborVarPercent = Number((((actual - rostered) / rostered) * 100).toFixed(1));

    if (capacityRatio > 1.05 || laborVarPercent > 10) {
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
    if (
      input.resFlightDelayedOrCancelled ||
      input.resHasSevereWeatherClause ||
      (input.resRatePlanType === "CORPORATE_MSA" && input.resCancellationCutoffTimePassed) ||
      (input.resGuestTier && input.resGuestTier !== "STANDARD" && input.resCancellationCutoffTimePassed)
    ) {
      status = "HUMAN_OVERRIDE_REQUIRED";
      reason = "Contractual & Contextual Exception: Inbound guest is delayed due to documented severe weather or flight disruption. Preferred Corporate MSA Section 4.2 grants penalty waiver and mandatory room hold.";
      evidence.push(
        input.resFlightDelayedOrCancelled
          ? "Live flight radar telemetry confirms British Airways BA1398 delayed by 2h 45m"
          : "Corporate MSA force-majeure weather exception activated",
      );
      evidence.push(
        `Corporate account value (£${(input.resCorporateAccountAnnualValue ?? 140000).toLocaleString()}/yr) protected under force-majeure clause`,
      );
      decisionOwner = "Night Duty Manager";
      authorityOwner = "Director of Corporate Sales";
      humanActionRequired = true;
      blockers.push("Automated night audit batch does not ingest live airport flight telemetry");
      mitigations.push("Apply manual reservation hold; lock room against midnight resale");
      mitigations.push("Send personalized welcome SMS confirming room is held");
      recommendedAction = "Override automated cancellation; hold room for late arrival.";
      expectedOutcome = "Guest arrives smoothly; corporate account relationship safeguarded.";
      learnedRule = "Integrate airline flight tracking trigger into PMS Night Audit pre-check.";

      failureModes.push({
        code: "POLICY_EXCEPTION",
        title: "Rigid Robotic Cancellation of Key Corporate Account",
        signal: "Un-checked arrival past 23:00 cutoff",
        context: "Weather flight cancellation + corporate MSA waiver",
        failureMode: "Blind Robotic Penalty Enforcement",
        rootCause: "Night audit automation operates on rigid clock cutoff without ingesting external flight radar telemetry or corporate MSA waiver clauses.",
        affectedDepartment: "Front Office / Reservations",
        failedHandoff: "Night Audit Bot -> Front Desk Reception",
        decisionOwner: "Night Auditor",
        authorityOwner: "Night Manager",
        authorityBoundary: "Director of Corporate Sales retains waiver authority",
        decisionState: "HUMAN_OVERRIDE_REQUIRED",
        intervention: "Hold room; waive penalty under MSA clause",
        humanIntervention: "Electronic reservation hold and welcome pack preparation",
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

  // DOMAIN 6: RELATIONSHIP CONTINUITY & KEY-PERSON DEPENDENCY
  else if (input.domain === "RELATIONSHIP_CONTINUITY") {
    status = "HUMAN_OVERRIDE_REQUIRED";
    reason = "Relationship Capital Risk Detected: High key-person dependency in diagonal coordination network. Operational problem-solving is concentrated in informal personal channels rather than institutional protocols.";
    evidence.push("Key-person dependency identified across informal problem-solving network");
    evidence.push("Operation loses critical coordination capacity if key employee departs or is off-duty");
    decisionOwner = "Operations Director";
    authorityOwner = "General Manager";
    humanActionRequired = true;
    blockers.push("Undocumented coordination channels carry single-point-of-failure risk");
    mitigations.push("Formalize Institutional Threshold Protocols with cross-trained backup roles and certified rapid-dispatch channels");
    recommendedAction = "Convert personal relationship capital into institutional operational protocols.";
    expectedOutcome = "Preserve operational continuity and remove key-person friction.";
    learnedRule = "Identify personal relationship dependencies and mandate institutional protocol conversion before scale.";

    failureModes.push({
      code: "OWNERSHIP_FAILURE",
      title: "Key-Person Relationship Dependency Risk",
      signal: "Single individual carries critical VIP/Supplier problem-solving channel",
      context: "Informal personal relationship network bypassing institutional SOP",
      failureMode: "Un-institutionalized Relationship Capital Dependency",
      rootCause: "Knowledge and coordination channels held as personal capital rather than documented institutional roles.",
      affectedDepartment: "Concierge & VIP Services",
      failedHandoff: "Informal Personal Channel -> Shift Handover",
      decisionOwner: "Head Concierge",
      authorityOwner: "General Manager",
      authorityBoundary: "Executive Committee retains operational continuity governance",
      decisionState: "HUMAN_OVERRIDE_REQUIRED",
      intervention: "Institutionalize relationship into standard protocol with backup owner",
      humanIntervention: "Digital profile migration and cross-training backup role",
      outcome: "Zero coordination loss upon employee absence or departure",
      financialExposure: "£140,000 (VIP / Corporate Account Retention Risk)",
      learning: "Mandate Institutional Threshold Protocol for any personal relationship carrying > £50k annual exposure.",
    });
  }

  // CONTEXTUAL UNCERTAINTY & TACIT KNOWLEDGE GUARDRAIL (Never manufacture certainty!)
  let contextualInsufficiency = false;
  if (
    input.tacitContextMissing ||
    input.customContextNotes?.toLowerCase().includes("insufficient context") ||
    input.customContextNotes?.toLowerCase().includes("ambiguous")
  ) {
    contextualInsufficiency = true;
    status = "ABSTAIN";
    reason = "Insufficient context — human review required. Critical operational, guest, or contractual parameters are unverified. Automation must not proceed on assumptions.";
    evidence.push("Tacit floor context or guest circumstances missing from structured data feeds");
    evidence.push("Risk of premature automated execution under severe contextual ambiguity");
    humanActionRequired = true;
    decisionOwner = "Duty Operations Manager";
    authorityOwner = "General Manager / Department Head";
    recommendedAction = "Halt automated workflow. Request immediate on-site human verification.";
    expectedOutcome = "Prevents catastrophic compliance, safety, or contractual failure.";
    learnedRule = "Halt automation when required tacit context drops below operating certainty threshold.";
  }

  // EVALUATE FLOOR OPERATIONAL ENGINES: HANDOFFS, SILOS, RACI, RELATIONSHIP CAPITAL
  const handoffFractures = detectHandoffFractures(input);
  const departmentalSilos = detectDepartmentalSilos(input);
  const raciAssessment = evaluateRaciAuthority(input.domain, decisionOwner, authorityOwner, input);
  const { assets: relationshipCapitalAssets, protocols: recommendedInstitutionalProtocols } =
    evaluateRelationshipCapital(input);

  // If RACI authority mismatch is detected, enforce escalation/override
  if (!raciAssessment.authorityMatch) {
    if (status === "RECOMMEND") {
      status = "ESCALATE";
    }
    if (raciAssessment.authorityAmbiguityWarning) {
      evidence.push(raciAssessment.authorityAmbiguityWarning);
      blockers.push("Process owner does not hold legitimate decision authority for this asset release.");
      mitigations.push(`Obtain explicit authorization from accountable owner: ${raciAssessment.accountable}`);
    }
  }

  // If critical conflicting status fracture exists, prevent automated execution
  if (handoffFractures.some((f) => f.fractureType === "CONFLICTING_STATUS" && f.severity === "CRITICAL")) {
    if (status === "RECOMMEND") {
      status = "ABSTAIN";
      reason = "Conflicting inter-departmental status detected. Automation halted until physical status is reconciled.";
      humanActionRequired = true;
    }
  }

  // If departmental silo detected, add to blockers/evidence
  if (departmentalSilos.length > 0) {
    departmentalSilos.forEach((s) => {
      evidence.push(`Departmental Silo [${s.departmentsInConflict.join(" ↔ ")}]: ${s.telemetryDiscrepancy}`);
      blockers.push(s.operationalConsequence);
    });
  }

  // Final Gate Result
  const gateResult: HumanJudgmentGateResult = {
    decision_status: status,
    confidence_score: contextualInsufficiency ? 25 : dataQuality.overallScore,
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
    { stage: "CONFIDENCE", title: "Data Quality & Uncertainty Check", detail: `Data confidence calculated at ${gateResult.confidence_score}% with ${dataQuality.freshnessMinutes}m freshness.` },
    { stage: "OWNERSHIP", title: "RACI Ownership Assignment", detail: `Responsible: ${raciAssessment.responsible} | Accountable: ${raciAssessment.accountable}` },
    { stage: "AUTHORITY", title: "Authority Verification", detail: raciAssessment.authorityMatch ? `Authority Validated: ${authorityOwner}` : `Authority Mismatch: ${raciAssessment.authorityAmbiguityWarning}` },
    { stage: "DECISION", title: `Decision Gate -> ${status}`, detail: reason },
    { stage: "ACTION", title: "Intervention Protocol", detail: recommendedAction },
    { stage: "OUTCOME", title: "Expected Operational Result", detail: expectedOutcome },
    { stage: "FEEDBACK", title: "Continuous Monitoring & Handoff Tracking", detail: `${handoffFractures.length} handoff fractures monitored across active shifts.` },
    { stage: "LEARNING", title: "Institutional Rule Synthesis", detail: learnedRule },
  ];

  const decisionTrace: DecisionTrace = {
    id: `trace-${Date.now()}`,
    caseId: input.domain,
    caseTitle: input.domain.replace(/_/g, " "),
    timestamp: new Date().toISOString(),
    decisionStatus: status,
    confidenceScore: gateResult.confidence_score,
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
      authorityClarity: authorityOwner && raciAssessment.authorityMatch ? "Verified" : "Ambiguous",
      contextualInsufficiency,
    },
    decisionTrace,
    failureModesIdentified: failureModes,
    handoffFracturesIdentified: handoffFractures,
    departmentalSilosIdentified: departmentalSilos,
    raciAssessment,
    relationshipCapitalAssets,
    recommendedInstitutionalProtocols,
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
    keyPersonDependencyScore: 86,
    siloFrictionIndex: 74,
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
      keyPersonDependencyScore: 86,
      siloFrictionIndex: 74,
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
    recurringHandoffFractures: [
      {
        type: "CONFLICTING_STATUS",
        count: 11,
        departmentPair: "Front Office ↔ Housekeeping",
        impact: "Late checkout collisions causing VIP room release latency.",
      },
      {
        type: "DELAYED_HANDOFF",
        count: 8,
        departmentPair: "Housekeeping ↔ Maintenance",
        impact: "Room defect work order handoff latency averaging 48 mins.",
      },
      {
        type: "MISSING_HANDOFF",
        count: 5,
        departmentPair: "Revenue / Sales ↔ Food & Beverage",
        impact: "Large tour group breakfast volumes contracted without venue capacity modeling.",
      },
      {
        type: "INFORMATION_LATENCY",
        count: 6,
        departmentPair: "Reservations / Night Audit ↔ Front Office",
        impact: "Automatic cancellation batches ignoring airport flight groundings and MSA clauses.",
      },
    ],
    recurringOwnershipGaps: [
      {
        area: "Suite Release Authority",
        unresolvedOccurrences: 14,
        authorityMismatch: "Front Desk Agent attempting unilateral release while Floor Supervisor audit is pending.",
      },
      {
        area: "F&B Group Commitment Authority",
        unresolvedOccurrences: 6,
        authorityMismatch: "Group Sales committing full breakfast inclusion without F&B Director operational concurrency.",
      },
      {
        area: "Corporate No-Show Cancellation Waiver",
        unresolvedOccurrences: 8,
        authorityMismatch: "Night Audit bot auto-releasing rooms without Director of Corporate Sales review.",
      },
    ],
    recurringRelationshipDependencies: [
      {
        personOrRole: "Head Concierge (Elena Rostova)",
        counterparty: "Tier-1 Corporate Account Principals & VIP Services",
        criticality: "CRITICAL",
        institutionalizationStatus: "Protocol Recommended — Knowledge held in personal notes",
      },
      {
        personOrRole: "Front Desk Duty Supervisor (Marcus Vance)",
        counterparty: "Lead Maintenance Engineer (George MacIntyre)",
        criticality: "CRITICAL",
        institutionalizationStatus: "Protocol Recommended — Rapid WhatsApp dispatch bypasses CMMS",
      },
      {
        personOrRole: "Executive Chef (Antoine Laurent)",
        counterparty: "Wholesale Seafood & Meat Wholesaler",
        criticality: "HIGH",
        institutionalizationStatus: "Protocol Recommended — Sunday morning emergency delivery reliance",
      },
    ],
    structuralWeaknesses: [
      "Operating Model Weakness #1: High reliance on informal diagonal problem-solving networks between Front Desk and Engineering; vulnerability to key staff turnover.",
      "Operating Model Weakness #2: Disconnect between commercial sales incentives (occupancy maximization) and frontline operational throughput caps (F&B dining capacity & housekeeping turnaround pacing).",
      "Operating Model Weakness #3: Desynchronized system of record where PMS 'Vacant Clean' status is mistaken for physical operational readiness.",
      "Operating Model Weakness #4: Rigid automation batch routines lacking external contextual inputs (airline flight groundings, convention date shifts).",
    ],
    learnedBehaviorRules: [
      "Rule #1: Block late checkout approvals for suites with same-day VIP arrivals unless verified by Executive Housekeeper.",
      "Rule #2: Enforce 4-signal room release gate (PMS VC + Housekeeping Inspected + Maintenance Clear + Authorized Owner).",
      "Rule #3: Suppress automated RMS price drops when city convention bureau calendar indicates date shift.",
      "Rule #4: Auto-schedule satellite continental breakfast stations when wholesale occupancy > 80% with breakfast inclusion.",
      "Rule #5: Never auto-release tier-1 corporate no-shows during verified airport flight groundings.",
      "Rule #6: Institutionalize personal problem-solving relationships carrying > £50k annual exposure into standard operating protocols.",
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
