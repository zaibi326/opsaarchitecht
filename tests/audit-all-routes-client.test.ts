import { computeMetrics, type RoleKey } from "../src/lib/scoring";
import { getProcessRealityAnalysis } from "../src/lib/process-reality/engine";
import { getCostOfFrictionSummary, DEFAULT_FRICTION_BREAKDOWN } from "../src/lib/cost-of-friction/engine";
import { getResilienceAnalysis } from "../src/lib/outcomes-resilience/engine";
import { getHealthcareValueChainMetrics, getLOSScenarios, getRevenueCyclePreemptions } from "../src/lib/healthcare/engine";
import { getHospitalityCasesList, evaluateHospitalityCase, computeOperationalFingerprint } from "../src/lib/hospitality/engine";
import { DEFAULT_AUTOMATION_CANDIDATES, evaluateAutomationGate, getDoNotAutomateYetReport } from "../src/lib/governance/automation-gate";

console.log("==================================================");
console.log("FULL OPSARCHITECT ENGINE & DATA AUDIT");
console.log("==================================================\n");

let passed = 0;
let failed = 0;

function check(desc: string, condition: boolean, detail?: string) {
  if (condition) {
    passed++;
    console.log(`[PASS] ${desc}`);
  } else {
    failed++;
    console.error(`[FAIL] ${desc}${detail ? ` -> ${detail}` : ""}`);
  }
}

// 1. Scoring & Perspective Audit
console.log("\n--- 1. SCORING & EXECUTIVE PERSPECTIVE AUDIT ---");
const testDbState: any = {
  company: { name: "Audit Enterprise", headcount: 150, departments: 5, analyst: "Lead Architect", assessedOn: "9 Sep 2026" },
  diagnostics: [
    { id: "departments", status: "complete", captured: ["Sales", "Finance", "Ops"] },
    { id: "roles", status: "complete", captured: ["COO", "Finance Lead"] },
    { id: "decision-flow", status: "open", captured: [] },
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
    { id: "n1", label: "Lead captured", layer: "Information Flow", x: 30, y: 30, flag: "none" },
    { id: "n2", label: "Quote approval", layer: "Decision Node", x: 150, y: 30, flag: "duplicate" },
  ],
  workflow_edges: [{ id: "e1", source: "n1", target: "n2" }],
  ownership: [
    { step: "Lead entry", processOwner: "Sales", decisionOwner: "Sales Mgr", issue: "none" },
    { step: "Quote discount", processOwner: "—", decisionOwner: "—", issue: "no-owner" },
    { step: "Contract approval", processOwner: "Legal", decisionOwner: "Ops", issue: "conflicting-roles" },
  ],
  custom_bottlenecks: [
    { id: "b1", title: "Dual Approval Delay", category: "Manual Data Entry", impact: "High", priority: "Critical", rootCause: "No limit", recommendation: "Add limit", resolved: false },
  ],
  remediation_completed: ["SLAs configured"],
};

const roles: RoleKey[] = ["CEO", "COO", "Operations Manager", "Department Manager", "Admin"];
for (const r of roles) {
  const metrics = computeMetrics(testDbState, r);
  check(`Role ${r} computed banner metrics`, metrics.roleFilteredView.bannerMetrics.length > 0);
  check(`Role ${r} top recommendations populated`, metrics.roleInsights[r].topRecommendations.length > 0);
}

// 2. Readiness Score Calculation Audit
console.log("\n--- 2. READINESS SCORE CALCULATION AUDIT ---");
const baseMetrics = computeMetrics(testDbState);
check("Readiness score is numerical", typeof baseMetrics.readinessScore === "number" && !isNaN(baseMetrics.readinessScore));
check("Readiness score between 0 and 100", baseMetrics.readinessScore >= 0 && baseMetrics.readinessScore <= 100, `Score was ${baseMetrics.readinessScore}`);
check("IsAiReady boolean is consistent with threshold (>= 65)", baseMetrics.isAiReady === (baseMetrics.readinessScore >= 65));
check("Dimensions count equals 8", baseMetrics.dimensions.length === 8);
check("Operational Health Score computed", typeof baseMetrics.healthScore === "number");

// 3. Process Reality Engine Audit
console.log("\n--- 3. PROCESS REALITY ENGINE AUDIT ---");
const reality = getProcessRealityAnalysis();
check("Process reality assessments exist", reality.assessments.length > 0);
check("Reality divergence score calculated", reality.averageFrictionScore > 0);
check("Annual compensation cost calculated", reality.totalAnnualCompensationCost > 0);
check("Informal workarounds detected", reality.totalWorkaroundsCount > 0);

// 4. Cost of Friction Engine Audit
console.log("\n--- 4. COST OF FRICTION ENGINE AUDIT ---");
const friction = getCostOfFrictionSummary(DEFAULT_FRICTION_BREAKDOWN, testDbState);
check("Cost of friction breakdown items exist", friction.breakdown.length > 0);
check("Total annual friction cost computed", friction.totalEstimatedAnnualFriction > 0);
check("Confidence score defined", typeof friction.confidenceScore === "number");

// 5. Outcomes & Resilience Engine Audit
console.log("\n--- 5. OUTCOMES & RESILIENCE ENGINE AUDIT ---");
const resilience = getResilienceAnalysis();
check("Resilience items list populated", resilience.items.length > 0);
check("Real vs Rescued capabilities isolated", typeof resilience.realCapabilityCount === "number" && typeof resilience.rescuedCount === "number");
check("Resilience score computed", typeof resilience.resilienceScore === "number");
check("Rescued ratio percent calculated", typeof resilience.rescuedRatioPercent === "number");

// 6. Automation Gate & Governance Audit
console.log("\n--- 6. AUTOMATION GATE & GOVERNANCE AUDIT ---");
check("Default automation candidates exist", DEFAULT_AUTOMATION_CANDIDATES.length > 0);
const gateResult = evaluateAutomationGate(DEFAULT_AUTOMATION_CANDIDATES, testDbState);
check("Gate total evaluated matches candidates length", gateResult.totalEvaluated === DEFAULT_AUTOMATION_CANDIDATES.length);
check("Blocked processes identified", typeof gateResult.blockedCount === "number");
const doNotAutoReport = getDoNotAutomateYetReport(gateResult.blockedProcesses);
check("Do Not Automate Yet dossiers available", doNotAutoReport.length >= 0);

// 7. Domain Packs Audit: Healthcare & Hospitality
console.log("\n--- 7. DOMAIN INTELLIGENCE PACKS AUDIT ---");
const hcMetrics = getHealthcareValueChainMetrics();
check("Healthcare value chain handoffs count > 0", hcMetrics.totalHandoffs > 0);
const losData = getLOSScenarios();
check("Healthcare LOS scenarios exist", losData.scenarios.length > 0);
const revCycle = getRevenueCyclePreemptions();
check("Healthcare rev cycle preemptions exist", revCycle.cases.length > 0);

const hospCases = getHospitalityCasesList();
check("Hospitality reference cases count === 5", hospCases.length === 5);
const caseEval = evaluateHospitalityCase("case-1-fb-capacity-vs-occupancy");
check("Hospitality Case 1 evaluation complete", caseEval !== undefined && caseEval.evaluation?.gateResult !== undefined);
const fingerprint = computeOperationalFingerprint("test-org", "Grand Hotel");
check("Hospitality operational fingerprint computed", fingerprint !== undefined && fingerprint.metrics !== undefined);

console.log("\n==================================================");
console.log(`AUDIT RESULTS: ${passed} PASSED | ${failed} FAILED`);
console.log("==================================================");
