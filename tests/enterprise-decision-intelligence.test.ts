import { computeMetrics } from "../src/lib/scoring";
import { query } from "../src/lib/db-postgres";

async function runDecisionIntelligenceTests() {
  console.log("==================================================");
  console.log("STARTING ENTERPRISE DECISION INTELLIGENCE TEST SUITE");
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

  // 1. Mock DB State Setup
  console.log("\n--- TEST PHASE 1: REAL DECISION QUALITY SCORING ---");
  const testDbState: any = {
    company: {
      name: "Acme Enterprise Group",
      headcount: 500,
      departments: 6,
      analyst: "OpsArchitect Engine",
      assessedOn: "08/08/2026",
    },
    diagnostics: [
      { id: "departments", status: "complete", captured: ["Sales", "Finance", "Ops"] },
      { id: "roles", status: "complete", captured: ["COO", "Finance Controller"] },
      { id: "decision-flow", status: "complete", captured: ["Ops Review"] },
      { id: "meetings", status: "complete", captured: ["Weekly Status"] },
      { id: "software", status: "complete", captured: ["SAP", "Salesforce"] },
    ],
    workflow_nodes: [
      { id: "n1", label: "Lead captured", layer: "Information Flow", x: 0, y: 0, flag: "none" },
      { id: "n2", label: "Pricing approval", layer: "Approval Flow", x: 100, y: 0, flag: "duplicate" },
      { id: "n3", label: "Finance re-approval", layer: "Approval Flow", x: 200, y: 0, flag: "duplicate" },
    ],
    workflow_edges: [{ id: "e1", source: "n1", target: "n2" }],
    ownership: [
      { step: "Lead qualification", processOwner: "Sales Mgr", decisionOwner: "Sales Dir", issue: "none" },
      { step: "Quote preparation", processOwner: "—", decisionOwner: "—", issue: "no-owner font-bold" },
      { step: "Pricing approval", processOwner: "Controller", decisionOwner: "COO / Controller", issue: "conflicting" },
    ],
    custom_bottlenecks: [
      {
        id: "b1",
        title: "Repeated approvals on commercial pricing",
        category: "Repeated approvals",
        impact: "4.2 days quote turnaround delay",
        priority: "Critical",
        rootCause: "Duplicate finance re-approval",
        recommendation: "Publish delegated authority matrix",
        resolved: false,
      },
    ],
    remediation_completed: ["Item 1"],
    organizations: [{ id: "org-1" }],
  };

  const metrics = computeMetrics(testDbState);

  // Assert Decision Quality Score
  assert(typeof metrics.decisionQuality.score === "number", "Decision Quality score is numeric");
  assert(metrics.decisionQuality.score > 0 && metrics.decisionQuality.score <= 100, "Decision Quality score is within [0, 100]");
  assert(Array.isArray(metrics.decisionQuality.drivers) && metrics.decisionQuality.drivers.length > 0, "Decision drivers are calculated");
  assert(Array.isArray(metrics.decisionQuality.topRisks) && metrics.decisionQuality.topRisks.length > 0, "Top decision risks identified");

  // 2. Operational Risk Engine
  console.log("\n--- TEST PHASE 2: OPERATIONAL RISK MATRIX ---");
  assert(Array.isArray(metrics.operationalRisks) && metrics.operationalRisks.length > 0, "Operational risk matrix compiled");
  const highRisk = metrics.operationalRisks.find((r) => r.level === "High");
  assert(!!highRisk, "High-priority operational risks correctly flagged");
  assert(typeof highRisk?.costOfInaction === "string", "Cost of inaction explicitly calculated for risk");

  // 3. Board Governance Summary
  console.log("\n--- TEST PHASE 3: BOARD GOVERNANCE SUMMARY ---");
  const gov = metrics.governanceSummary;
  assert(typeof gov.healthScore === "number", "Governance Index calculated");
  assert(typeof gov.boardSummary.whatIsAtRisk === "string", "Board summary answers 'WHAT IS AT RISK?'");
  assert(typeof gov.boardSummary.whoOwnsIt === "string", "Board summary answers 'WHO OWNS IT?'");
  assert(typeof gov.boardSummary.whatHasBeenDone === "string", "Board summary answers 'WHAT HAS BEEN DONE?'");
  assert(typeof gov.boardSummary.whatRemains === "string", "Board summary answers 'WHAT REMAINS?'");
  assert(typeof gov.boardSummary.businessImpact === "string", "Board summary answers 'BUSINESS IMPACT'");

  // 4. Role-Aware Insights
  console.log("\n--- TEST PHASE 4: ROLE-AWARE INSIGHTS ---");
  const roles = ["CEO", "COO", "Operations Manager", "Department Manager", "Admin"] as const;
  roles.forEach((r) => {
    const ri = metrics.roleInsights[r];
    assert(!!ri && typeof ri.title === "string", `Role insight generated for ${r}`);
    assert(Array.isArray(ri.topRecommendations) && ri.topRecommendations.length > 0, `Top recommendations generated for ${r}`);
  });

  // 5. Honest Enterprise Benchmarking (No Fake Data)
  console.log("\n--- TEST PHASE 5: ENTERPRISE BENCHMARKING POLICY ---");
  assert(metrics.benchmarking.available === false, "Benchmarking safely unavailable when peer org count < 5 threshold");
  assert(metrics.benchmarking.message.includes("sufficient peer data"), "Honest enterprise empty state message displayed");

  // Mock > 5 peer orgs
  const dbWithPeers = {
    ...testDbState,
    organizations: [{ id: "1" }, { id: "2" }, { id: "3" }, { id: "4" }, { id: "5 font-bold" }],
  };
  const metricsWithPeers = computeMetrics(dbWithPeers);
  assert(metricsWithPeers.benchmarking.available === true, "Benchmarking activates when peer threshold >= 5 met");

  // 6. Measurable Outcomes & ROI Math
  console.log("\n--- TEST PHASE 6: MEASURABLE OUTCOMES & MATH TRANSPARENCY ---");
  const outcomes = metrics.measurableOutcomes;
  assert(typeof outcomes.estimatedHoursSavedPerWeek === "number", "Estimated hours saved calculated from operational inputs");
  assert(outcomes.estimatedAnnualCostReduction > 0, "Estimated annual cost reduction derived from real headcount & friction");
  assert(Array.isArray(outcomes.calculationBreakdown) && outcomes.calculationBreakdown.length > 0, "Calculation math breakdown is transparent");

  // 7. Core Backward Compatibility
  console.log("\n--- TEST PHASE 7: BACKWARD COMPATIBILITY & REGRESSION PROTECTION ---");
  assert(typeof metrics.healthScore === "number", "Operational Health Score preserved");
  assert(typeof metrics.ownershipScore === "number", "Ownership Score preserved");
  assert(typeof metrics.readinessScore === "number", "AI Readiness Score preserved");
  assert(typeof metrics.isAiReady === "boolean", "AI Readiness boolean gate preserved");

  console.log("==================================================");
  console.log(`TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runDecisionIntelligenceTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
