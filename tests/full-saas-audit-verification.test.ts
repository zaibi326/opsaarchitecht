import { query } from "../src/lib/db-postgres";
import { computeMetrics, explainScoreTrace, type RoleKey } from "../src/lib/scoring";
import { getResilienceAnalysis } from "../src/lib/outcomes-resilience/engine";
import { DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT } from "../src/lib/decision-intelligence/engine";

console.log("================================================================================");
console.log("STARTING FULL OPSARCHITECT 2.0 SAAS AUDIT VERIFICATION");
console.log("Testing Complete Product Lifecycle & Multi-Module Attention Queue Integration");
console.log("================================================================================\n");

let passed = 0;
let failed = 0;

function check(desc: string, condition: boolean, detail?: string) {
  if (condition) {
    passed++;
    console.log(`✓ [PASS] ${desc}`);
  } else {
    failed++;
    console.error(`✗ [FAIL] ${desc}${detail ? ` -> ${detail}` : ""}`);
  }
}

async function runAuditVerification() {
  const orgA = `test-audit-org-a-${Date.now()}`;
  const orgB = `test-audit-org-b-${Date.now()}`;

  try {
    // -------------------------------------------------------------------------
    // TEST 1: RESILIENCE ENGINE -> OPERATIONAL FINDING PROMOTION
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 1: RESILIENCE ENGINE -> OPERATIONAL ATTENTION QUEUE ---");
    const resilienceAnalysis = getResilienceAnalysis();
    const targetResItem = resilienceAnalysis.items.find((i) => i.capabilityStatus === "RESCUED_BY_INDIVIDUAL") || resilienceAnalysis.items[0];

    const resFindingId = `FIND-RES-${targetResItem.id}-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO operational_findings (
        id, organization_id, source_evidence, operating_context, process, signal,
        category, severity, business_impact, owner, decision_owner, decision_right,
        required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
        outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
        audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)`,
      [
        resFindingId,
        orgA,
        `Resilience Fragility Audit: "${targetResItem.rescuePattern}". Defect: "${targetResItem.underlyingProcessDefect}". Annual Rescue Cost: £${targetResItem.costOfRescueAnnually}/yr.`,
        "Enterprise",
        targetResItem.title,
        `Fragility Alert: ${targetResItem.title} (Rescued by People)`,
        "SINGLE_PERSON_DEPENDENCY",
        "Critical",
        `Annual operational friction £${targetResItem.costOfRescueAnnually.toLocaleString()}/yr.`,
        targetResItem.keyRoleInvolved,
        targetResItem.backupRole || "Operations Director",
        "Formalize institutional handover and codify SOP. Sanction designated backup decision authority.",
        targetResItem.recommendedRemediation,
        "DECISION_REQUIRED",
        "2026-10-15",
        JSON.stringify({
          isEscalated: true,
          escalationThreshold: "Critical single-person dependency without documented backup SOP",
          mandatoryHumanBoundary: "Manual managerial sign-off required for process deviations",
          unresolvedConsequence: targetResItem.riskIfPersonUnavailable,
        }),
        "Eliminate personal heroics dependency; establish documented SOP with trained backup role within 60 days.",
        "",
        0,
        "BASELINE_CAPTURED",
        "",
        "",
        JSON.stringify([
          {
            id: `aud-${Date.now()}-res`,
            timestamp: new Date().toISOString(),
            actor: "Resilience Engine",
            action: "Promoted to Operational Attention Queue from Fragility Audit",
          },
        ]),
        JSON.stringify([
          { targetDay: 0, name: "Baseline", dueDate: "2026-09-12", status: "COMPLETED", evidenceNotes: "Baseline established", metricSnapshot: "Day 0" },
          { targetDay: 30, name: "Backup Appointment", dueDate: "2026-10-12", status: "PENDING", evidenceNotes: "Codify SOP", metricSnapshot: "Day 30" },
          { targetDay: 60, name: "Validation", dueDate: "2026-11-12", status: "PENDING", evidenceNotes: "Audit floor handoffs", metricSnapshot: "Day 60" },
          { targetDay: 90, name: "Learning", dueDate: "2026-12-12", status: "PENDING", evidenceNotes: "Codify permanent policy", metricSnapshot: "Day 90" },
        ]),
        null,
        null,
        targetResItem.costOfRescueAnnually,
        new Date().toISOString(),
        new Date().toISOString(),
      ]
    );

    const findingsAfterRes = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [orgA]);
    const savedResFinding = findingsAfterRes.rows.find((f: any) => f.id === resFindingId);
    check("Resilience finding successfully persisted in database", Boolean(savedResFinding));
    check("Resilience finding has category SINGLE_PERSON_DEPENDENCY", savedResFinding?.category === "SINGLE_PERSON_DEPENDENCY");
    check("Resilience finding has owner mapped from keyRoleInvolved", savedResFinding?.owner === targetResItem.keyRoleInvolved);
    check("Resilience finding has cost of inaction / exposure tracked", Number(savedResFinding?.cost_of_inaction_annual) === targetResItem.costOfRescueAnnually);

    // -------------------------------------------------------------------------
    // TEST 2: SIGNAL INTELLIGENCE -> OPERATIONAL FINDING PROMOTION
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 2: SIGNAL INTELLIGENCE -> OPERATIONAL ATTENTION QUEUE ---");
    const targetSignal = DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT.find((s) => !s.hasDirectAuthority) || DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT[0];
    const sigFindingId = `FIND-SIG-${targetSignal.id}-${Date.now().toString(36)}`;

    await query(
      `INSERT INTO operational_findings (
        id, organization_id, source_evidence, operating_context, process, signal,
        category, severity, business_impact, owner, decision_owner, decision_right,
        required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
        outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
        audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)`,
      [
        sigFindingId,
        orgA,
        `Signal Intelligence: Detected by "${targetSignal.signalOwnerRole}" with ${targetSignal.actualResponseTimeHours}h actual response time vs ${targetSignal.expectedResponseTimeHours}h expected (+${targetSignal.latencyGapHours}h latency). Cost of delay: £${targetSignal.costOfDelayPerDay}/day.`,
        "Enterprise",
        targetSignal.signalName,
        `Signal Disconnect: ${targetSignal.signalName} (Authority Mismatch)`,
        "AUTHORITY_AMBIGUITY",
        targetSignal.latencyGapHours > 24 ? "Critical" : "High",
        targetSignal.impactOfDelay,
        targetSignal.signalOwnerRole,
        targetSignal.decisionOwnerRole,
        `Sanction direct decision right to ${targetSignal.signalOwnerRole} to eliminate ${targetSignal.latencyGapHours}h delay loop.`,
        targetSignal.governanceFix,
        "DECISION_REQUIRED",
        "2026-10-15",
        JSON.stringify({
          isEscalated: true,
          escalationThreshold: `SLA delay exceeding ${targetSignal.expectedResponseTimeHours} hours`,
          mandatoryHumanBoundary: "Manual managerial sign-off required",
          unresolvedConsequence: targetSignal.impactOfDelay,
        }),
        `Reduce signal-to-decision response latency from ${targetSignal.actualResponseTimeHours}h to under ${targetSignal.expectedResponseTimeHours}h.`,
        "",
        0,
        "BASELINE_CAPTURED",
        "",
        "",
        JSON.stringify([
          {
            id: `aud-${Date.now()}-sig`,
            timestamp: new Date().toISOString(),
            actor: "Signal Intelligence Engine",
            action: "Signal promoted to Operational Attention Queue",
          },
        ]),
        JSON.stringify([
          { targetDay: 0, name: "Baseline", dueDate: "2026-09-12", status: "COMPLETED", evidenceNotes: "Baseline latency gap captured", metricSnapshot: "Day 0" },
          { targetDay: 30, name: "Governance Realignment", dueDate: "2026-10-12", status: "PENDING", evidenceNotes: "Authorize direct decision right", metricSnapshot: "Day 30" },
          { targetDay: 60, name: "Outcome Validation", dueDate: "2026-11-12", status: "PENDING", evidenceNotes: "Verify cycle latency reduction", metricSnapshot: "Day 60" },
          { targetDay: 90, name: "Institutional Learning", dueDate: "2026-12-12", status: "PENDING", evidenceNotes: "Institutionalize SOP", metricSnapshot: "Day 90" },
        ]),
        null,
        null,
        targetSignal.costOfDelayPerDay * 365,
        new Date().toISOString(),
        new Date().toISOString(),
      ]
    );

    const findingsAfterSig = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [orgA]);
    const savedSigFinding = findingsAfterSig.rows.find((f: any) => f.id === sigFindingId);
    check("Signal finding successfully persisted in database", Boolean(savedSigFinding));
    check("Signal finding has category AUTHORITY_AMBIGUITY", savedSigFinding?.category === "AUTHORITY_AMBIGUITY");
    check("Signal finding tracks latency gap in source evidence", savedSigFinding?.source_evidence.includes(`${targetSignal.latencyGapHours}h latency`));

    // -------------------------------------------------------------------------
    // TEST 3: OWNERSHIP RACI CONFLICT -> OPERATIONAL FINDING PROMOTION
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 3: OWNERSHIP RACI CONFLICT -> OPERATIONAL ATTENTION QUEUE ---");
    const raciFindingId = `FIND-OWN-step-pricing-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO operational_findings (
        id, organization_id, source_evidence, operating_context, process, signal,
        category, severity, business_impact, owner, decision_owner, decision_right,
        required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
        outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
        audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)`,
      [
        raciFindingId,
        orgA,
        'RACI Matrix Audit: Step "Special Pricing Review" has status "Multiple Accountable". Process Owner: Sales Director. Decision Owner: Commercial Finance Controller.',
        "Enterprise",
        "Special Pricing Review",
        "RACI Governance Conflict: Special Pricing Review (Multiple Accountable)",
        "AUTHORITY_AMBIGUITY",
        "Critical",
        "Unowned or conflicting authority creates manual rework and unmonitored execution. Estimated friction drag: £45,000/yr.",
        "Sales Director",
        "Commercial Finance Controller",
        "Designate Commercial Finance Controller as sole Accountable (A) authority up to 15% discount.",
        "Clarify single-point accountability and convert Sales Director to Consulted.",
        "DECISION_REQUIRED",
        "2026-10-15",
        JSON.stringify({
          isEscalated: true,
          escalationThreshold: "Discount requests exceeding 15%",
          mandatoryHumanBoundary: "Manual sign-off required for non-standard payment terms",
          unresolvedConsequence: "Commercial cycle delays and pricing inconsistencies",
        }),
        "Establish single-point accountability for Special Pricing Review with zero RACI ambiguity.",
        "",
        0,
        "BASELINE_CAPTURED",
        "",
        "",
        JSON.stringify([
          {
            id: `aud-${Date.now()}-raci`,
            timestamp: new Date().toISOString(),
            actor: "RACI Governance Engine",
            action: "Ownership conflict promoted to Operational Attention Queue",
          },
        ]),
        JSON.stringify([
          { targetDay: 0, name: "Baseline", dueDate: "2026-09-12", status: "COMPLETED", evidenceNotes: "RACI conflict identified", metricSnapshot: "Day 0" },
          { targetDay: 30, name: "Owner Appointment", dueDate: "2026-10-12", status: "PENDING", evidenceNotes: "Single owner appointed", metricSnapshot: "Day 30" },
          { targetDay: 60, name: "Outcome Validation", dueDate: "2026-11-12", status: "PENDING", evidenceNotes: "Audit turnaround latency", metricSnapshot: "Day 60" },
          { targetDay: 90, name: "Institutional Learning", dueDate: "2026-12-12", status: "PENDING", evidenceNotes: "Formalize SOP threshold", metricSnapshot: "Day 90" },
        ]),
        null,
        "Special Pricing Review",
        45000,
        new Date().toISOString(),
        new Date().toISOString(),
      ]
    );

    const findingsAfterRaci = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [orgA]);
    const savedRaciFinding = findingsAfterRaci.rows.find((f: any) => f.id === raciFindingId);
    check("RACI conflict finding successfully persisted in database", Boolean(savedRaciFinding));
    check("RACI conflict links directly to sourceOwnershipStep", savedRaciFinding?.source_ownership_step === "Special Pricing Review");

    // -------------------------------------------------------------------------
    // TEST 4: BOTTLENECK ENGINE -> OPERATIONAL FINDING PROMOTION
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 4: BOTTLENECK ENGINE -> OPERATIONAL ATTENTION QUEUE ---");
    const botFindingId = `FIND-BOT-dual-approval-${Date.now().toString(36)}`;
    await query(
      `INSERT INTO operational_findings (
        id, organization_id, source_evidence, operating_context, process, signal,
        category, severity, business_impact, owner, decision_owner, decision_right,
        required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
        outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
        audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)`,
      [
        botFindingId,
        orgA,
        'Bottleneck Diagnostic: "Dual Approval Invoice Loop". Root Cause: Dual sign-off required for invoices > £1,000. Lost Capacity: 34 hrs/wk. Financial Drag: £45,000/yr.',
        "Enterprise",
        "Dual Approval Invoice Loop",
        "Operational Bottleneck: Dual Approval Invoice Loop [Critical]",
        "UNRESOLVED_DECISION",
        "Critical",
        "Late payment penalties and supplier relationship degradation (£45,000/yr drag, 34 hrs lost weekly).",
        "Finance Operations",
        "Finance Director",
        "Increase automated delegation threshold to £5,000 for verified catalog suppliers.",
        "Consolidate into single approval with automated PO match verification.",
        "DECISION_REQUIRED",
        "2026-10-15",
        JSON.stringify({
          isEscalated: true,
          escalationThreshold: "Invoice turnaround exceeding 72 hours",
          mandatoryHumanBoundary: "Manual approval required for non-PO invoices exceeding £5,000",
          unresolvedConsequence: "Supplier delivery stops and late penalty charges",
        }),
        "Reduce invoice approval turnaround from 4.8 days to under 24 hours.",
        "",
        0,
        "BASELINE_CAPTURED",
        "",
        "",
        JSON.stringify([
          {
            id: `aud-${Date.now()}-bot`,
            timestamp: new Date().toISOString(),
            actor: "Bottleneck Engine",
            action: "Bottleneck promoted to Operational Attention Queue",
          },
        ]),
        JSON.stringify([
          { targetDay: 0, name: "Baseline", dueDate: "2026-09-12", status: "COMPLETED", evidenceNotes: "Baseline turnaround 4.8 days", metricSnapshot: "Day 0" },
          { targetDay: 30, name: "Intervention Deployed", dueDate: "2026-10-12", status: "PENDING", evidenceNotes: "Delegation threshold raised", metricSnapshot: "Day 30" },
          { targetDay: 60, name: "Outcome Validation", dueDate: "2026-11-12", status: "PENDING", evidenceNotes: "Measure cycle time reduction", metricSnapshot: "Day 60" },
          { targetDay: 90, name: "Institutional Learning", dueDate: "2026-12-12", status: "PENDING", evidenceNotes: "SOP policy codified", metricSnapshot: "Day 90" },
        ]),
        "b-dual-approval-101",
        null,
        45000,
        new Date().toISOString(),
        new Date().toISOString(),
      ]
    );

    const findingsAfterBot = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [orgA]);
    const savedBotFinding = findingsAfterBot.rows.find((f: any) => f.id === botFindingId);
    check("Bottleneck finding successfully persisted in database", Boolean(savedBotFinding));
    check("Bottleneck finding tracks sourceBottleneckId", savedBotFinding?.source_bottleneck_id === "b-dual-approval-101");

    // -------------------------------------------------------------------------
    // TEST 5: OPERATIONAL FOLLOW-THROUGH LIFECYCLE (DECISION -> ACTION -> OUTCOME -> LEARNING)
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 5: OPERATIONAL FOLLOW-THROUGH LIFECYCLE ---");

    // Advance status to ACTION_IN_PROGRESS
    const currentRes = await query("SELECT * FROM operational_findings WHERE id = $1 AND organization_id = $2", [resFindingId, orgA]);
    const existingAudit = typeof currentRes.rows[0].audit_history === "string" ? JSON.parse(currentRes.rows[0].audit_history) : currentRes.rows[0].audit_history || [];
    existingAudit.push({
      id: `aud-${Date.now()}-advance`,
      timestamp: new Date().toISOString(),
      actor: "COO",
      action: "Status changed to ACTION_IN_PROGRESS",
    });

    await query(
      "UPDATE operational_findings SET status = $1, audit_history = $2, updated_at = $3 WHERE id = $4 AND organization_id = $5",
      ["ACTION_IN_PROGRESS", JSON.stringify(existingAudit), new Date().toISOString(), resFindingId, orgA]
    );

    const findingsAfterAction = await query("SELECT * FROM operational_findings WHERE id = $1 AND organization_id = $2", [resFindingId, orgA]);
    const updatedFinding = findingsAfterAction.rows[0];
    check("Finding status successfully advanced to ACTION_IN_PROGRESS", updatedFinding?.status === "ACTION_IN_PROGRESS");
    const parsedAudit = typeof updatedFinding?.audit_history === "string" ? JSON.parse(updatedFinding.audit_history) : updatedFinding?.audit_history;
    check("Audit history includes status advance entry", parsedAudit.some((a: any) => a.action?.includes("Status changed to ACTION_IN_PROGRESS")));

    // Record Outcome & Learning
    const currentMilestones = typeof updatedFinding.milestones === "string" ? JSON.parse(updatedFinding.milestones) : updatedFinding.milestones || [];
    const updatedMilestones = currentMilestones.map((m: any) => {
      if (m.targetDay === 60 || m.targetDay === 90) return { ...m, status: "COMPLETED" };
      return m;
    });

    await query(
      `UPDATE operational_findings SET
        actual_outcome = $1,
        outcome_variance_percent = $2,
        validation_status = $3,
        learning_generated = $4,
        policy_or_rule_update = $5,
        status = $6,
        milestones = $7,
        updated_at = $8
      WHERE id = $9 AND organization_id = $10`,
      [
        "Named backup fully trained; zero escalation needed during primary lead 2-week leave.",
        15.0,
        "VALIDATED",
        "Delegating authority with documented checklist eliminated hero reliance and reduced cycle variance by 40%.",
        "SOP-RES-102: Mandate minimum 2 qualified backup roles for all critical tier-1 processes.",
        "LEARNED",
        JSON.stringify(updatedMilestones),
        new Date().toISOString(),
        resFindingId,
        orgA,
      ]
    );

    const findingsAfterLearning = await query("SELECT * FROM operational_findings WHERE id = $1 AND organization_id = $2", [resFindingId, orgA]);
    const learnedFinding = findingsAfterLearning.rows[0];
    check("Actual outcome recorded and persisted", learnedFinding?.actual_outcome?.includes("Named backup fully trained"));
    check("Outcome variance percent recorded", Number(learnedFinding?.outcome_variance_percent) === 15.0);
    check("Validation status updated to VALIDATED", learnedFinding?.validation_status === "VALIDATED");
    check("Finding promoted to LEARNED status", learnedFinding?.status === "LEARNED");
    check("Institutional learning text persisted", learnedFinding?.learning_generated?.includes("reduced cycle variance by 40%"));
    check("Permanent policy rule update codified", learnedFinding?.policy_or_rule_update?.includes("SOP-RES-102"));
    const finalMilestones = typeof learnedFinding.milestones === "string" ? JSON.parse(learnedFinding.milestones) : learnedFinding.milestones;
    check("Day 60 and Day 90 milestones marked COMPLETED", finalMilestones.filter((m: any) => m.status === "COMPLETED").length >= 3);

    // -------------------------------------------------------------------------
    // TEST 6: MULTI-TENANT ISOLATION
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 6: MULTI-TENANT ISOLATION ---");
    const orgBFindings = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [orgB]);
    check("Org B has 0 findings from Org A (Strict Tenant Isolation)", orgBFindings.rows.length === 0);

    // -------------------------------------------------------------------------
    // TEST 7: EXECUTIVE PERSPECTIVES
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 7: EXECUTIVE PERSPECTIVES AUDIT ---");
    const dummyState = {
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
      const computed = computeMetrics(dummyState, r);
      check(`Role perspective '${r}' computes tailored banner metrics`, computed.roleFilteredView.bannerMetrics.length > 0);
      check(`Role perspective '${r}' provides top recommendations`, computed.roleInsights[r].topRecommendations.length > 0);
    }

    // -------------------------------------------------------------------------
    // TEST 8: CLEAN TEARDOWN
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 8: TEARDOWN & PURGE ---");
    await query("DELETE FROM operational_findings WHERE organization_id = $1", [orgA]);
    await query("DELETE FROM operational_findings WHERE organization_id = $1", [orgB]);
    const finalFindingsA = await query("SELECT * FROM operational_findings WHERE organization_id = $1", [orgA]);
    check("Clean teardown verified", finalFindingsA.rows.length === 0);

  } catch (error: any) {
    failed++;
    console.error("Test execution failed with error:", error);
  }

  console.log("\n================================================================================");
  console.log(`FULL SAAS AUDIT VERIFICATION COMPLETE: ${passed} PASSED | ${failed} FAILED`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runAuditVerification();
