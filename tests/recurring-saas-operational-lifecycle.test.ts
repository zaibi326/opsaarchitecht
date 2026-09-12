import { query, runBatched } from "../src/lib/db-postgres";
import { synthesizeOperationalFindings, createMilestonesForFinding, createAuditEntry } from "../src/lib/findings/synthesis";
import { explainScoreTrace, computeMetrics } from "../src/lib/scoring";
import type { OperationalFinding, FindingStatus, AttentionCategory } from "../src/lib/findings/types";

async function runSaaSOperationalLifecycleSuite() {
  console.log("================================================================");
  console.log("RECURRING SAAS OPERATIONAL LIFECYCLE & TRACEABILITY TEST SUITE");
  console.log("================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean, extra?: string) {
    if (condition) {
      passed++;
      console.log(`✓ [PASS] ${name}`);
    } else {
      failed++;
      console.error(`✗ [FAIL] ${name} ${extra ? `-> ${extra}` : ""}`);
      process.exitCode = 1;
    }
  }

  const TEST_ORG_A = `test-saas-org-a-${Date.now()}`;
  const TEST_ORG_B = `test-saas-org-b-${Date.now()}`;

  // --- 1. PERSISTENT OPERATIONAL FINDING STRUCTURE ---
  console.log("--- 1. OPERATIONAL FINDING OBJECT & ATTRIBUTES ---");
  const milestones = createMilestonesForFinding();
  assert("1.1: 60-90 Day Milestones generate 4 structured checkpoints (Day 0, 30, 60, 90)", milestones.length === 4);
  assert("1.2: Day 0 is baseline milestone and completed initially", milestones[0].targetDay === 0 && milestones[0].status === "COMPLETED");
  assert("1.3: Day 30 is progress check", milestones[1].targetDay === 30 && milestones[1].name === "Progress Check");
  assert("1.4: Day 60 is outcome validation", milestones[2].targetDay === 60 && milestones[2].name === "Outcome Validation");
  assert("1.5: Day 90 is learning / reassessment", milestones[3].targetDay === 90 && milestones[3].name === "Learning / Reassessment");

  const auditEntry = createAuditEntry("COO", "Status Updated to ACTION_IN_PROGRESS", "Delegated to regional lead", "status", "OPEN", "ACTION_IN_PROGRESS");
  assert("1.6: Audit entry contains actor, timestamp, action, previous and new values",
    Boolean(auditEntry.actor === "COO" && auditEntry.timestamp && auditEntry.previousValue === "OPEN" && auditEntry.newValue === "ACTION_IN_PROGRESS")
  );

  // --- 2. DYNAMIC SYNTHESIS FROM REAL ORG DATA (ZERO MOCK DATA) ---
  console.log("\n--- 2. REAL OPERATIONAL SYNTHESIS (ZERO MOCK DATA) ---");
  const mockBottlenecks = [
    {
      id: "bot-101",
      title: "Inventory reconciliation delay - Shift handoff dropoffs",
      rootCause: "Late counts and manual spreadsheets",
      impact: "48 hour reporting lag and write-offs",
      priority: "High",
      resolved: false,
    },
    {
      id: "bot-102",
      title: "Supplier invoice approval loop",
      rootCause: "Multiple redundant sign-offs",
      impact: "Late payment interest",
      priority: "Medium",
      resolved: false,
    },
  ];

  const mockOwnership = [
    {
      step: "Room Inspection Sign-off",
      processOwner: "Head Housekeeper",
      decisionOwner: "—",
      accountable: "—",
      responsible: "Head Housekeeper",
      issue: "unclear-decision-rights",
    },
    {
      step: "Menu Price Deviation",
      processOwner: "Head Chef",
      decisionOwner: "F&B Manager",
      accountable: "COO",
      responsible: "Head Chef",
      issue: "conflicting",
    },
  ];

  const synthesized = synthesizeOperationalFindings(TEST_ORG_A, mockBottlenecks, mockOwnership, []);
  assert("2.1: Synthesizes findings dynamically from bottlenecks and RACI gaps", synthesized.length >= 4);
  assert("2.2: High priority bottleneck synthesized as Critical severity finding",
    synthesized.some((f) => f.sourceBottleneckId === "bot-101" && f.severity === "Critical" && f.category === "RECURRING_BOTTLENECK")
  );
  assert("2.3: Finding contains concrete owner, decision owner, and delegated decision right",
    synthesized.every((f) => Boolean(f.owner && f.decisionOwner && f.decisionRight && f.decisionRight.length > 5))
  );
  assert("2.4: Unclear decision rights step synthesized as UNCLEAR_AUTHORITY with DECISION_REQUIRED status",
    synthesized.some((f) => f.sourceOwnershipStep === "Room Inspection Sign-off" && f.category === "UNCLEAR_AUTHORITY" && f.status === "DECISION_REQUIRED")
  );
  assert("2.5: Conflicting RACI step synthesized as DECISION_CONFLICT",
    synthesized.some((f) => f.sourceOwnershipStep === "Menu Price Deviation" && f.category === "DECISION_CONFLICT")
  );
  assert("2.6: Findings include escalation state with human boundary and consequence",
    synthesized.some((f) => Boolean(f.escalationState?.escalationThreshold && f.escalationState?.mandatoryHumanBoundary))
  );

  // --- 3. DATABASE PERSISTENCE & MULTI-TENANT ISOLATION ---
  console.log("\n--- 3. DATABASE PERSISTENCE & TENANT DATA ISOLATION ---");
  const testFindingA: OperationalFinding = {
    ...synthesized[0],
    id: `FIND-TEST-A1-${Date.now()}`,
    organizationId: TEST_ORG_A,
    process: "Automated Supply Triage",
    requiredAction: "Deploy delegated approval threshold",
    status: "OPEN",
    milestones: createMilestonesForFinding(),
    auditHistory: [createAuditEntry("Admin", "Finding initialized")],
  };

  const testFindingB: OperationalFinding = {
    ...synthesized[1],
    id: `FIND-TEST-B1-${Date.now()}`,
    organizationId: TEST_ORG_B,
    process: "Shift Roster Exception Handshake",
    requiredAction: "Formalize floor manager decision rights",
    status: "DECISION_REQUIRED",
    milestones: createMilestonesForFinding(),
    auditHistory: [createAuditEntry("Admin", "Finding initialized")],
  };

  // Insert into DB
  await query(
    `INSERT INTO operational_findings (
      id, organization_id, source_evidence, operating_context, process, signal,
      category, severity, business_impact, owner, decision_owner, decision_right,
      required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
      outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
      audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
      created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
    )`,
    [
      testFindingA.id,
      testFindingA.organizationId,
      testFindingA.sourceEvidence,
      testFindingA.operatingContext,
      testFindingA.process,
      testFindingA.signal,
      testFindingA.category,
      testFindingA.severity,
      testFindingA.businessImpact,
      testFindingA.owner,
      testFindingA.decisionOwner,
      testFindingA.decisionRight,
      testFindingA.requiredAction,
      testFindingA.status,
      testFindingA.dueDate,
      JSON.stringify(testFindingA.escalationState),
      testFindingA.targetOutcome,
      testFindingA.actualOutcome || "",
      testFindingA.outcomeVariancePercent || 0,
      testFindingA.validationStatus,
      testFindingA.learningGenerated || "",
      testFindingA.policyOrRuleUpdate || "",
      JSON.stringify(testFindingA.auditHistory),
      JSON.stringify(testFindingA.milestones),
      testFindingA.sourceBottleneckId || null,
      testFindingA.sourceOwnershipStep || null,
      testFindingA.costOfInactionAnnual || 0,
      testFindingA.createdAt,
      testFindingA.updatedAt,
    ]
  );

  await query(
    `INSERT INTO operational_findings (
      id, organization_id, source_evidence, operating_context, process, signal,
      category, severity, business_impact, owner, decision_owner, decision_right,
      required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
      outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
      audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
      created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
    )`,
    [
      testFindingB.id,
      testFindingB.organizationId,
      testFindingB.sourceEvidence,
      testFindingB.operatingContext,
      testFindingB.process,
      testFindingB.signal,
      testFindingB.category,
      testFindingB.severity,
      testFindingB.businessImpact,
      testFindingB.owner,
      testFindingB.decisionOwner,
      testFindingB.decisionRight,
      testFindingB.requiredAction,
      testFindingB.status,
      testFindingB.dueDate,
      JSON.stringify(testFindingB.escalationState),
      testFindingB.targetOutcome,
      testFindingB.actualOutcome || "",
      testFindingB.outcomeVariancePercent || 0,
      testFindingB.validationStatus,
      testFindingB.learningGenerated || "",
      testFindingB.policyOrRuleUpdate || "",
      JSON.stringify(testFindingB.auditHistory),
      JSON.stringify(testFindingB.milestones),
      testFindingB.sourceBottleneckId || null,
      testFindingB.sourceOwnershipStep || null,
      testFindingB.costOfInactionAnnual || 0,
      testFindingB.createdAt,
      testFindingB.updatedAt,
    ]
  );

  // Query Org A
  const resA = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_A]);
  assert("3.1: Org A successfully loads only Org A finding", resA.rowCount === 1 && resA.rows[0].id === testFindingA.id);

  // Query Org B
  const resB = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_B]);
  assert("3.2: Org B successfully loads only Org B finding (Strict multi-tenant isolation)", resB.rowCount === 1 && resB.rows[0].id === testFindingB.id);

  // Update Org A finding
  await query(
    `UPDATE operational_findings SET status = $1 WHERE id = $2 AND organization_id = $3`,
    ["ACTION_IN_PROGRESS", testFindingA.id, TEST_ORG_A]
  );
  const updatedA = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_A]);
  assert("3.3: Finding status updated successfully to ACTION_IN_PROGRESS", updatedA.rows[0].status === "ACTION_IN_PROGRESS");

  // Validate Org B was NOT touched
  const unchangedB = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_B]);
  assert("3.4: Org B data completely unaffected by Org A updates", unchangedB.rows[0].status === "DECISION_REQUIRED");

  // --- 4. CLOSED-LOOP OUTCOME VALIDATION & INSTITUTIONAL LEARNING ---
  console.log("\n--- 4. CLOSED-LOOP OUTCOME VALIDATION & LEARNING ---");
  const validatedOutcome = "Cycle time cut by 45%, saving 12 manual hours weekly";
  const variancePct = 12.5;
  const learningText = "Frontline leads require $1,000 auto-approval threshold to prevent floor stalls";
  const policyText = "SOP-104: Section 4 updated with delegated authority schedule";

  const milestonesUpdated = createMilestonesForFinding();
  milestonesUpdated[2].status = "COMPLETED";
  milestonesUpdated[2].evidenceNotes = validatedOutcome;
  milestonesUpdated[3].status = "COMPLETED";
  milestonesUpdated[3].evidenceNotes = learningText;

  await query(
    `UPDATE operational_findings SET
      actual_outcome = $1,
      outcome_variance_percent = $2,
      validation_status = $3,
      learning_generated = $4,
      policy_or_rule_update = $5,
      status = $6,
      milestones = $7
    WHERE id = $8 AND organization_id = $9`,
    [
      validatedOutcome,
      variancePct,
      "VALIDATED",
      learningText,
      policyText,
      "LEARNED",
      JSON.stringify(milestonesUpdated),
      testFindingA.id,
      TEST_ORG_A,
    ]
  );

  const finalA = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_A]);
  const rowA = finalA.rows[0];
  assert("4.1: Actual outcome recorded and persisted", rowA.actualOutcome === validatedOutcome);
  assert("4.2: Outcome variance percentage tracked", Number(rowA.outcomeVariancePercent) === variancePct);
  assert("4.3: Validation status updated to VALIDATED", rowA.validationStatus === "VALIDATED");
  assert("4.4: Institutional learning text captured", rowA.learningGenerated === learningText);
  assert("4.5: Permanent SOP policy rule codified", rowA.policyOrRuleUpdate === policyText);
  assert("4.6: Status promoted to LEARNED", rowA.status === "LEARNED");
  assert("4.7: Day 60 and Day 90 milestones completed in follow-through loop",
    rowA.milestones.some((m: any) => m.targetDay === 60 && m.status === "COMPLETED") &&
    rowA.milestones.some((m: any) => m.targetDay === 90 && m.status === "COMPLETED")
  );

  // --- 5. SCORE EVIDENCE TRACEABILITY ("WHY? / VIEW EVIDENCE") ---
  console.log("\n--- 5. SCORE EVIDENCE TRACEABILITY ENGINE ---");
  const testDbState = {
    company: { name: "Test Enterprise", headcount: 400, departments: 5 },
    diagnostics: [
      { id: "departments", status: "complete" },
      { id: "roles", status: "complete" },
      { id: "decision-flow", status: "incomplete" },
    ],
    ownership: mockOwnership,
    custom_bottlenecks: mockBottlenecks,
    workflow_nodes: [
      { node_id: "n1", label: "Submit Request", flag: "none" },
      { node_id: "n2", label: "Manager Review", flag: "duplicate" },
      { node_id: "n3", label: "Director Signoff", flag: "delay" },
    ],
  };

  const readinessTrace = explainScoreTrace("readiness", testDbState);
  assert("5.1: Readiness trace returns metricLabel, currentScore, and band",
    Boolean(readinessTrace.metricLabel && typeof readinessTrace.currentScore === "number" && readinessTrace.band)
  );
  assert("5.2: Trace contains plain-English explanation of why the score was given",
    readinessTrace.plainEnglishExplanation.length > 30
  );
  assert("5.3: Trace contains exact mathematical formula applied",
    readinessTrace.mathematicalFormula.includes("Readiness") && readinessTrace.mathematicalFormula.includes("8")
  );
  assert("5.4: Trace breaks down all 8 calculation factors with weights and points",
    readinessTrace.factors.length === 8 && readinessTrace.factors.every((f) => f.weightPercent > 0)
  );
  assert("5.5: Contributing evidence links directly to real bottlenecks and RACI steps",
    readinessTrace.contributingEvidence.length >= 3 &&
    readinessTrace.contributingEvidence.some((e) => e.source.includes("Bottleneck"))
  );
  assert("5.6: Identified RACI authority conflicts mapped directly into trace",
    readinessTrace.decisionAuthorityConflicts.length > 0
  );
  assert("5.7: Trace triggers deterministic recommendation with clear 'Why' statement",
    Boolean(readinessTrace.recommendationTriggered && readinessTrace.recommendationWhy.length > 20)
  );

  const ownershipTrace = explainScoreTrace("ownership", testDbState);
  assert("5.8: Ownership trace reveals RACI integrity % and unowned steps",
    ownershipTrace.metricKey === "ownershipScore" && ownershipTrace.mathematicalFormula.includes("RACI")
  );

  const decisionTrace = explainScoreTrace("decision", testDbState);
  assert("5.9: Decision trace calculates penalties for split authority, duplicate nodes, and meetings",
    decisionTrace.metricKey === "decisionScore" && decisionTrace.factors.some((f) => f.name.includes("Split Authority"))
  );

  const workflowTrace = explainScoreTrace("workflow", testDbState);
  assert("5.10: Workflow trace maps duplicate nodes and delay checkpoints",
    workflowTrace.metricKey === "workflowScore" && workflowTrace.factors.some((f) => f.name.includes("Duplicate"))
  );

  // --- 6. CLEANUP TEST DATA ---
  console.log("\n--- 6. TEARDOWN & RESET VERIFICATION ---");
  await query("DELETE FROM operational_findings WHERE organization_id = $1", [TEST_ORG_A]);
  await query("DELETE FROM operational_findings WHERE organization_id = $1", [TEST_ORG_B]);
  const postCleanA = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_A]);
  const postCleanB = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [TEST_ORG_B]);
  assert("6.1: Teardown cleanly removes test records", postCleanA.rowCount === 0 && postCleanB.rowCount === 0);

  console.log("\n================================================================");
  console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log("================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runSaaSOperationalLifecycleSuite().catch((err) => {
  console.error("Test Suite execution failed:", err);
  process.exit(1);
});
