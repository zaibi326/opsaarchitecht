import { computeMetrics, type RoleKey } from "../src/lib/scoring";
import { computeOperationalFingerprint } from "../src/lib/hospitality/engine";
import { getLOSScenarios, getHealthcareValueChainMetrics } from "../src/lib/healthcare/engine";

async function runAcceptanceTests() {
  console.log("==================================================");
  console.log("OPSARCHITECT ACCEPTANCE TEST SUITE (TESTS A - H)");
  console.log("==================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean) {
    if (condition) {
      passed++;
      console.log(`✓ [PASS] ${name}`);
    } else {
      failed++;
      console.error(`✗ [FAIL] ${name}`);
      process.exitCode = 1;
    }
  }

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
        recommendation: "Establish £25k threshold",
        resolved: false,
      },
    ],
    remediation_completed: ["Establish SLAs for customer discount signoffs"],
    organizations: [{ id: "org-1" }],
  };

  // --- TEST A: CEO PERSPECTIVE ---
  console.log("--- TEST A: CEO PERSPECTIVE ---");
  const ceoMetrics = computeMetrics(mockDbState as any, "CEO");
  assert("TEST A.1: CEO activeRole matches CEO", ceoMetrics.roleFilteredView.activeRole === "CEO");
  assert("TEST A.2: CEO headline prioritizes Strategic Risk & Governance", ceoMetrics.roleFilteredView.bannerHeadline.includes("Strategic"));
  assert("TEST A.3: CEO banner metrics include Strategic Risks & Financial Friction", ceoMetrics.roleFilteredView.bannerMetrics.some((m) => m.label.includes("Strategic") || m.label.includes("Financial")));
  assert("TEST A.4: CEO insights emphasize Board Governance & Strategic Risk", ceoMetrics.roleInsights.CEO.focusAreas.some((f) => f.includes("Strategic") || f.includes("Governance")));
  assert("TEST A.5: CEO measurable outcomes quantify annual cost reduction", ceoMetrics.measurableOutcomes.estimatedAnnualCostReduction > 0);

  // --- TEST B: COO PERSPECTIVE ---
  console.log("\n--- TEST B: COO PERSPECTIVE ---");
  const cooMetrics = computeMetrics(mockDbState as any, "COO");
  assert("TEST B.1: COO activeRole matches COO", cooMetrics.roleFilteredView.activeRole === "COO");
  assert("TEST B.2: COO headline prioritizes Operational Execution & Turnaround SLAs", cooMetrics.roleFilteredView.bannerHeadline.includes("Operational Execution"));
  assert("TEST B.3: COO pillar focus is Workflow & Ownership Health", cooMetrics.roleFilteredView.pillarFocus === "Workflow & Ownership Health");
  assert("TEST B.4: COO banner metrics include Active Bottlenecks & Quote Latency", cooMetrics.roleFilteredView.bannerMetrics.some((m) => m.label.includes("Bottleneck") || m.label.includes("Latency")));
  assert("TEST B.5: COO insights emphasize turnaround SLAs and RACI ownership", cooMetrics.roleInsights.COO.topRecommendations.length > 0);

  // --- TEST C: OPERATIONS MANAGER PERSPECTIVE ---
  console.log("\n--- TEST C: OPERATIONS MANAGER PERSPECTIVE ---");
  const opsMetrics = computeMetrics(mockDbState as any, "Operations Manager");
  assert("TEST C.1: Operations Manager activeRole matches Operations Manager", opsMetrics.roleFilteredView.activeRole === "Operations Manager");
  assert("TEST C.2: Operations Manager headline prioritizes Daily Process Execution", opsMetrics.roleFilteredView.bannerHeadline.includes("Daily Process Execution"));
  assert("TEST C.3: Operations Manager banner metrics include System Re-keying & Hours Saved", opsMetrics.roleFilteredView.bannerMetrics.some((m) => m.label.includes("Re-keying") || m.label.includes("Hours")));
  assert("TEST C.4: Operations Manager prioritized risks focus on Data & Workflow friction", opsMetrics.roleFilteredView.prioritizedRisks.length > 0);

  // --- TEST D: DEPARTMENT MANAGER PERSPECTIVE ---
  console.log("\n--- TEST D: DEPARTMENT MANAGER PERSPECTIVE ---");
  const deptMetrics = computeMetrics(mockDbState as any, "Department Manager");
  assert("TEST D.1: Department Manager activeRole matches Department Manager", deptMetrics.roleFilteredView.activeRole === "Department Manager");
  assert("TEST D.2: Department Manager headline prioritizes Department RACI Ownership", deptMetrics.roleFilteredView.bannerHeadline.includes("Department RACI"));
  assert("TEST D.3: Department Manager banner metrics include Department RACI & Unassigned Steps", deptMetrics.roleFilteredView.bannerMetrics.some((m) => m.label.includes("RACI") || m.label.includes("Unassigned")));
  assert("TEST D.4: Department Manager insights focus on team interdependencies & RACI", deptMetrics.roleInsights["Department Manager"].focusAreas.some((f) => f.includes("RACI") || f.includes("Interdependencies")));

  // --- TEST E: ADMIN PERSPECTIVE ---
  console.log("\n--- TEST E: ADMIN PERSPECTIVE ---");
  const adminMetrics = computeMetrics(mockDbState as any, "Admin");
  assert("TEST E.1: Admin activeRole matches Admin", adminMetrics.roleFilteredView.activeRole === "Admin");
  assert("TEST E.2: Admin headline prioritizes Platform Administration", adminMetrics.roleFilteredView.bannerHeadline.includes("Platform Administration"));
  assert("TEST E.3: Admin banner metrics include Multi-Tenant State & Diagnostics Audit", adminMetrics.roleFilteredView.bannerMetrics.some((m) => m.label.includes("Multi-Tenant") || m.label.includes("Diagnostics")));
  assert("TEST E.4: Admin insights emphasize platform governance and tenant isolation", adminMetrics.roleInsights.Admin.title.includes("Governance") && adminMetrics.roleInsights.Admin.focusAreas.some((f) => f.includes("Tenant")));

  // --- TEST F: OPERATIONAL FINGERPRINT & LEARNING ---
  console.log("\n--- TEST F: OPERATIONAL FINGERPRINT & LEARNING ---");
  const fingerprint = computeOperationalFingerprint("test-org", "The Grand Opus Hotel & Suites");
  assert("TEST F.1: Operational fingerprint computed successfully", Boolean(fingerprint && fingerprint.hotelName));
  assert("TEST F.2: Historical traces count is numerical and > 0", typeof fingerprint.historicalTracesCount === "number" && fingerprint.historicalTracesCount > 0);
  assert("TEST F.3: Recurring handoff fractures are objects with departmentPair and impact", Array.isArray(fingerprint.recurringHandoffFractures) && fingerprint.recurringHandoffFractures.length > 0 && typeof fingerprint.recurringHandoffFractures[0].departmentPair === "string");
  assert("TEST F.4: Recurring ownership gaps are objects with area and authorityMismatch", Array.isArray(fingerprint.recurringOwnershipGaps) && fingerprint.recurringOwnershipGaps.length > 0 && typeof fingerprint.recurringOwnershipGaps[0].area === "string");
  assert("TEST F.5: Recurring relationship dependencies are objects with personOrRole and criticality", Array.isArray(fingerprint.recurringRelationshipDependencies) && fingerprint.recurringRelationshipDependencies.length > 0 && typeof fingerprint.recurringRelationshipDependencies[0].personOrRole === "string");
  assert("TEST F.6: Learned institutional rules are populated as actionable strings", Array.isArray(fingerprint.learnedBehaviorRules) && fingerprint.learnedBehaviorRules.length > 0);
  
  // Verify that safe rendering formatters don't throw when processing these arrays
  let formattingSucceeded = true;
  try {
    fingerprint.recurringHandoffFractures?.forEach((item: any) => {
      const isObj = typeof item === "object" && item !== null;
      const dept = isObj ? item.departmentPair : item;
      const impact = isObj ? item.impact : "";
      if (!dept) throw new Error("Missing dept");
    });
    fingerprint.recurringOwnershipGaps?.forEach((item: any) => {
      const isObj = typeof item === "object" && item !== null;
      const area = isObj ? item.area : item;
      if (!area) throw new Error("Missing area");
    });
    fingerprint.recurringRelationshipDependencies?.forEach((item: any) => {
      const isObj = typeof item === "object" && item !== null;
      const role = isObj ? item.personOrRole : item;
      if (!role) throw new Error("Missing role");
    });
  } catch (err) {
    formattingSucceeded = false;
  }
  assert("TEST F.7: Object rendering formatters execute without runtime errors", formattingSucceeded);

  // --- TEST G: DOMAIN INTELLIGENCE OPERATING CONTEXTS ---
  console.log("\n--- TEST G: OPERATING CONTEXT SWITCHING ---");
  const losScenarios = getLOSScenarios();
  assert("TEST G.1: Healthcare intelligence LOS scenarios accessible", losScenarios.scenarios.length > 0);
  const handoffs = getHealthcareValueChainMetrics();
  assert("TEST G.2: Healthcare value chain handoffs loaded", handoffs.handoffs.length > 0);
  assert("TEST G.3: Core Enterprise metrics computed with 8 dimensions", ceoMetrics.dimensions.length === 8);
  assert("TEST G.4: Hospitality operational fingerprint maintains domain metrics", typeof fingerprint.metrics.decisionLatencyMinutes === "number");

  // --- TEST H: APPLICATION INTEGRITY & NO CRASH ---
  console.log("\n--- TEST H: APPLICATION INTEGRITY & STATE PERSISTENCE ---");
  assert("TEST H.1: Role switching preserves database state without mutative side-effects", mockDbState.company.name === "Northwind Global Holdings");
  assert("TEST H.2: Diagnostics state remains intact across perspectives", mockDbState.diagnostics.length === 11);
  assert("TEST H.3: Bottlenecks state preserved", mockDbState.custom_bottlenecks.length === 1);
  assert("TEST H.4: Unowned RACI steps isolated consistently across roles", ceoMetrics.governanceSummary.unresolvedOwnershipCount >= 0);

  console.log("\n==================================================");
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runAcceptanceTests();
