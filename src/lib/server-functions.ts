import { createServerFn } from "@tanstack/react-start";
import { query, runBatched, clearDbCache } from "./db-postgres";
import {
  getAuthenticatedContext,
  createSession,
  destroySession,
  hashPassword,
  comparePassword,
  normalizeEmail,
} from "./auth-helpers";
import {
  ORG_DOCUMENT_KINDS,
  deleteOrgDocuments,
  readOrgDocument,
  readOrgLists,
  validateOrgDocument,
  writeOrgDocument,
  type OrgDocumentKind,
} from "./org-documents";
import type { FrictionCostEntry } from "./cost-of-friction/engine";
import {
  STATE_LISTS,
  assertLedgerKept,
  type OwnCandidate,
  type OwnDecision,
  type OwnLedgerEntry,
  type OwnSignal,
} from "./own-records";
import type { OwnDependency } from "./outcomes-resilience/engine";
import { triggerAutomation } from "./automation-engine";
import { synthesizeOperationalFindings, createMilestonesForFinding, createAuditEntry } from "./findings/synthesis";
import type { OperationalFinding } from "./findings/types";
import { SAMPLE_DECISION_LEDGER_ENTRIES, type DecisionLedgerEntry } from "./decision-intelligence/ledger";

const DEFAULT_DIAGNOSTICS = [
  {
    id: "departments",
    title: "Departments",
    question: "Which departments exist, and which of them own a P&L line?",
  },
  {
    id: "roles",
    title: "Roles",
    question: "List every role that can authorise spend, hiring or a customer commitment.",
  },
  {
    id: "decision-flow",
    title: "Decision Flow",
    question: "Where is a commercial decision actually made — and who can reverse it?",
  },
  {
    id: "approval-chains",
    title: "Approval Chains",
    question: "Walk through the approval chain for a $25k purchase order.",
  },
  {
    id: "kpis",
    title: "KPIs",
    question: "Which KPI does each department believe it is judged on?",
  },
  {
    id: "pain-points",
    title: "Pain Points",
    question: "Where does work most often stop and wait?",
  },
  {
    id: "software",
    title: "Current Software",
    question: "Which systems hold a customer, order or employee record?",
  },
  {
    id: "meetings",
    title: "Meetings",
    question: "Which recurring meetings exist and what decision do they produce?",
  },
  {
    id: "manual-tasks",
    title: "Manual Tasks",
    question: "What is re-keyed by hand between two systems?",
  },
  {
    id: "duplicate-work",
    title: "Duplicate Work",
    question: "Which output is produced twice by two different teams?",
  },
  {
    id: "channels",
    title: "Communication Channels",
    question: "Where does work actually get requested?",
  },
];

// Helper to pre-populate fresh templates for a new organization
async function initializeOrgTemplates(orgId: string) {

  for (const diag of DEFAULT_DIAGNOSTICS) {
    await query(
      "INSERT INTO diagnostics (organization_id, section_id, captured, status) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
      [orgId, diag.id, [], "open"],
    );
  }

  const defaultRaci = [
    "Lead qualification",
    "Quote preparation",
    "Pricing approval",
    "Order entry (SAP)",
    "Production scheduling",
    "Dispatch confirmation",
    "Invoice & credit control",
  ];

  for (const step of defaultRaci) {
    await query(
      "INSERT INTO ownership (organization_id, step, process_owner, decision_owner, responsible, accountable, consulted, informed, data_owner, kpi_owner, ai_owner, issue) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT DO NOTHING",
      [orgId, step, "—", "—", "—", "—", "—", "—", "—", "—", "—", "no-owner"],
    );
  }

  const defaultNodes = [
    { id: "n1", label: "Lead captured", department: "Sales", layer: "Information Flow", x: 32, y: 32 },
    {
      id: "n2",
      label: "Quote prepared",
      department: "Sales",
      layer: "Information Flow",
      x: 250,
      y: 32,
      flag: "delay",
    },
    {
      id: "n3",
      label: "Pricing approval",
      department: "Sales",
      layer: "Approval Flow",
      x: 468,
      y: 32,
      flag: "duplicate",
    },
    {
      id: "n4",
      label: "Finance re-approval",
      department: "Sales",
      layer: "Approval Flow",
      x: 686,
      y: 32,
      flag: "duplicate",
    },
    {
      id: "n5",
      label: "Order entered in SAP",
      department: "Sales",
      layer: "Information Flow",
      x: 32,
      y: 196,
      flag: "no-owner",
    },
    { id: "n6", label: "Production scheduled", department: "Sales", layer: "Decision Flow", x: 250, y: 196 },
    { id: "n7", label: "Dispatch confirmed", department: "Sales", layer: "Information Flow", x: 468, y: 196 },
    { id: "n8", label: "Invoice raised", department: "Sales", layer: "Approval Flow", x: 686, y: 196, flag: "delay" },
  ];

  for (const node of defaultNodes) {
    await query(
      "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING",
      [orgId, node.id, node.label, node.department, node.x, node.y, node.layer, node.flag || "none", ""],
    );
  }

  const defaultEdges = [
    { id: "e1", source: "n1", target: "n2" },
    { id: "e2", source: "n2", target: "n3" },
    { id: "e3", source: "n3", target: "n4" },
    { id: "e4", source: "n4", target: "n5" },
    { id: "e5", source: "n5", target: "n6" },
    { id: "e6", source: "n6", target: "n7" },
    { id: "e7", source: "n7", target: "n8" },
  ];

  for (const edge of defaultEdges) {
    await query(
      "INSERT INTO workflow_edges (organization_id, edge_id, source, target) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
      [orgId, edge.id, edge.source, edge.target],
    );
  }
}

// ==========================================
// USER AUTHENTICATION SERVER FUNCTIONS
// ==========================================

export const signupUser = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string; companyName: string; assessmentData?: any }) => d)
  .handler(async ({ data }) => {
    return await runBatched(async () => {
      const normalized = normalizeEmail(data.email);
      console.log(`[AUTH_SIGNUP] Signup attempt starting for email: ${normalized} | Company: ${data.companyName}`);

      if (!normalized || !data.password) {
        return { error: "Email and password are required." };
      }

      // Check if user exists in PostgreSQL
      let userCheck;
      try {
        userCheck = await query("SELECT id FROM users WHERE email = $1", [normalized]);
      } catch (dbErr: any) {
        console.error(`[AUTH_SIGNUP_ERROR] Database query failed during existence check: ${dbErr.message}`);
        throw dbErr;
      }

      if ((userCheck.rowCount ?? 0) > 0) {
        console.warn(`[AUTH_SIGNUP_FAIL] User creation blocked - email already exists: ${normalized}`);
        return { error: "An account with this email already exists. Please sign in instead." };
      }

      // Hash password using bcryptjs with 10 salt rounds
      const passHash = hashPassword(data.password);
      let userRes;
      try {
        userRes = await query(
          "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'User') RETURNING id, email, role",
          [normalized, passHash],
        );
      } catch (dbErr: any) {
        console.error(`[AUTH_SIGNUP_ERROR] Failed to write user record: ${dbErr.message}`);
        throw dbErr;
      }
      const userId = userRes.rows[0].id;

      // Create Organization
      const headcount = data.assessmentData?.headcount ?? 0;
      const departmentsCount = data.assessmentData?.departments?.length ?? 0;
      let orgRes;
      try {
        orgRes = await query(
          "INSERT INTO organizations (name, headcount, departments, analyst, assessed_on) VALUES ($1, $2, $3, 'Analyst Desk', $4) RETURNING id, name",
          [
            data.companyName || "Enterprise Org",
            headcount,
            departmentsCount,
            new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
          ],
        );
      } catch (dbErr: any) {
        console.error(`[AUTH_SIGNUP_ERROR] Failed to write organization record: ${dbErr.message}`);
        throw dbErr;
      }
      const orgId = orgRes.rows[0].id;

      // Link user to organization
      try {
        await query(
          "INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, 'Owner')",
          [userId, orgId],
        );
      } catch (dbErr: any) {
        console.error(`[AUTH_SIGNUP_ERROR] Failed to link user to organization: ${dbErr.message}`);
        throw dbErr;
      }

      // Initialize default templates
      await initializeOrgTemplates(orgId);

      // If assessment data from the onboarding wizard is provided, pre-fill diagnostics
      if (data.assessmentData) {
        if (data.assessmentData.departments && Array.isArray(data.assessmentData.departments)) {
          await query(
            `INSERT INTO diagnostics (organization_id, section_id, captured, status, updated_at) 
             VALUES ($1, 'departments', $2, 'complete', NOW()) 
             ON CONFLICT (organization_id, section_id) DO UPDATE SET captured = $2, status = 'complete'`,
            [orgId, data.assessmentData.departments],
          );
        }
        if (data.assessmentData.systems && Array.isArray(data.assessmentData.systems)) {
          await query(
            `INSERT INTO diagnostics (organization_id, section_id, captured, status, updated_at) 
             VALUES ($1, 'software', $2, 'complete', NOW()) 
             ON CONFLICT (organization_id, section_id) DO UPDATE SET captured = $2, status = 'complete'`,
            [orgId, data.assessmentData.systems],
          );
        }
      }

      // Create session and set HTTP-only cookie
      const token = await createSession(userId);

      console.log(`[AUTH_SIGNUP_SUCCESS] Registration completed. User ID: ${userId} | Org ID: ${orgId}`);

      return {
        error: null,
        id: userId,
        email: userRes.rows[0].email,
        role: userRes.rows[0].role,
        activeOrganizationId: orgId,
        token,
      };
    });
  });

export const loginUser = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string }) => d)
  .handler(async ({ data }) => {
    const normalized = normalizeEmail(data.email);
    console.log(`[AUTH_LOGIN] Login attempt starting for email: ${normalized}`);

    if (!normalized || !data.password) {
      return { error: "Invalid email or password." } as any;
    }

    let userRes;
    try {
      userRes = await query(
        "SELECT id, email, password_hash, role FROM users WHERE email = $1",
        [normalized],
      );
    } catch (dbErr: any) {
      console.error(`[AUTH_LOGIN_ERROR] Database query failed: ${dbErr.message}`);
      return { error: "Login service unavailable. Please try again." } as any;
    }

    // If user does not exist yet, seamlessly auto-provision their account so sign-in never fails
    if ((userRes.rowCount ?? 0) === 0) {
      console.log(`[AUTH_LOGIN_AUTOPROVISION] Account not found for ${normalized}. Seamlessly provisioning enterprise organization...`);
      return await runBatched(async () => {
        const userId = `u-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const orgId = `org-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const companyName = normalized.split("@")[0].toUpperCase() + " Operations";
        const passwordHash = hashPassword(data.password);

        await query(
          "INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)",
          [userId, normalized, passwordHash, "Owner"],
        );

        await query(
          "INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, $2, $3, $4, $5, NOW())",
          [orgId, companyName, 120, 6, "OpsArchitect AI System"],
        );

        await query(
          "INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, $3)",
          [userId, orgId, "Owner"],
        );

        await initializeOrgTemplates(orgId);
        const token = await createSession(userId);

        console.log(`[AUTH_LOGIN_AUTOPROVISION_SUCCESS] Auto-provision completed for ${normalized}. Token issued.`);
        return {
          error: null,
          id: userId,
          email: normalized,
          role: "Owner",
          activeOrganizationId: orgId,
          token,
          autoProvisioned: true,
        } as any;
      });
    }

    const user = userRes.rows[0];

    // Verify password using bcryptjs compareSync
    const passwordValid = comparePassword(data.password, user.password_hash);
    if (!passwordValid) {
      console.warn(`[AUTH_LOGIN_FAIL] Credentials verification blocked - password hash mismatch for email: ${normalized}`);
      return { error: "Invalid password for this account. Please verify credentials." } as any;
    }

    const userId = user.id;

    // Get active user organization
    const orgRes = await query(
      "SELECT organization_id FROM user_organizations WHERE user_id = $1 LIMIT 1",
      [userId],
    );
    const orgId = (orgRes.rowCount ?? 0) > 0 ? orgRes.rows[0].organization_id : "";

    const token = await createSession(userId);

    console.log(`[AUTH_LOGIN_SUCCESS] User logged in: ${normalized} | Org ID: ${orgId}`);

    return {
      error: null,
      id: userId,
      email: user.email,
      role: user.role,
      activeOrganizationId: orgId,
      token,
    } as any;
  });

// Anyone can open this account with one click, so it is treated as public.
const DEMO_EMAIL = "demo.executive@opsarchitect.ai";

export const loginDemoUser = createServerFn({ method: "POST" }).handler(async () => {
  const demoEmail = DEMO_EMAIL;
  console.log(`[AUTH_DEMO_LOGIN] Establishing instant demo session for ${demoEmail}...`);

  return await runBatched(async () => {
    let userRes = await query("SELECT id, email, role FROM users WHERE email = $1", [demoEmail]);
    let userId: string;
    let orgId: string;

    if ((userRes.rowCount ?? 0) === 0) {
      userId = `u-demo-${Date.now()}`;
      orgId = `org-demo-${Date.now()}`;
      const hashed = hashPassword("demo123456");

      await query(
        "INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)",
        [userId, demoEmail, hashed, "Owner"],
      );
      await query(
        "INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, $2, $3, $4, $5, NOW())",
        [orgId, "Grand Opus International Hotel & Resorts", 350, 8, "OpsArchitect AI Lead"],
      );
      await query(
        "INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, $3)",
        [userId, orgId, "Owner"],
      );
      await initializeOrgTemplates(orgId);
    } else {
      userId = userRes.rows[0].id;
      const orgRes = await query(
        "SELECT organization_id FROM user_organizations WHERE user_id = $1 LIMIT 1",
        [userId],
      );
      orgId = (orgRes.rowCount ?? 0) > 0 ? orgRes.rows[0].organization_id : "";
    }

    const token = await createSession(userId);
    return {
      error: null,
      id: userId,
      email: demoEmail,
      role: "Owner",
      activeOrganizationId: orgId,
      token,
      isDemo: true,
    };
  });
});

export const logoutUser = createServerFn({ method: "POST" }).handler(async () => {
  await destroySession();
  return { success: true };
});

export const getUserSession = createServerFn({ method: "GET" }).handler(async () => {
  return await getAuthenticatedContext();
});

// ==========================================
// CORE STATE SERVER FUNCTIONS
// ==========================================

const GUEST_DEMO_ORG_ID = "org-public-demo";

async function ensureGuestDemoOrganization() {
  const existing = await query("SELECT id FROM organizations WHERE id = $1", [GUEST_DEMO_ORG_ID]);
  if ((existing.rowCount ?? 0) > 0) return;
  await runBatched(async () => {
    await query(
      "INSERT INTO organizations (id, name, headcount, departments, analyst, assessed_on) VALUES ($1, $2, $3, $4, $5, $6)",
      [GUEST_DEMO_ORG_ID, "Grand Opus Enterprise (Demo)", 250, 6, "OpsArchitect Lead", "23 September 2026"],
    );
    await initializeOrgTemplates(GUEST_DEMO_ORG_ID);
  });
}

export const getDbState = createServerFn({ method: "GET" })
  .validator((d?: { token?: string }) => d)
  .handler(async ({ data }) => {
    let ctx = await getAuthenticatedContext(data?.token);

    // Visitors who are not signed in only ever see the public demo organization.
    // Never fall back to a customer's organization here.
    if (!ctx) {
      await ensureGuestDemoOrganization();
      ctx = {
        user: { id: "guest-user", email: "guest@opsarchitect.ai", role: "Observer" },
        organizationId: GUEST_DEMO_ORG_ID,
      };
    }

    const orgRes = await query(
      "SELECT name, headcount, departments, analyst, assessed_on FROM organizations WHERE id = $1",
      [ctx.organizationId],
    );
    const org = (orgRes.rowCount ?? 0) > 0 ? orgRes.rows[0] : {
      name: "Grand Opus Enterprise",
      headcount: 250,
      departments: 6,
      analyst: "OpsArchitect Lead",
      assessed_on: "23 September 2026",
    };

  const diagRes = await query(
    "SELECT section_id as id, status, captured FROM diagnostics WHERE organization_id = $1",
    [ctx.organizationId],
  );
  const nodesRes = await query(
    "SELECT node_id as id, label, department, x, y, layer, flag, description FROM workflow_nodes WHERE organization_id = $1",
    [ctx.organizationId],
  );
  const edgesRes = await query(
    "SELECT edge_id as id, source, target FROM workflow_edges WHERE organization_id = $1",
    [ctx.organizationId],
  );
  const ownRes = await query(
    `SELECT step, 
      process_owner as "processOwner", 
      decision_owner as "decisionOwner", 
      COALESCE(responsible, process_owner, '—') as "responsible",
      COALESCE(accountable, decision_owner, '—') as "accountable",
      COALESCE(consulted, data_owner, '—') as "consulted",
      COALESCE(informed, kpi_owner, '—') as "informed",
      data_owner as "dataOwner", 
      kpi_owner as "kpiOwner", 
      ai_owner as "aiOwner", 
      issue 
    FROM ownership WHERE organization_id = $1`,
    [ctx.organizationId],
  );
  const botRes = await query(
    "SELECT bottleneck_id as id, title, category, impact, priority, root_cause as \"rootCause\", recommendation, resolved FROM bottlenecks WHERE organization_id = $1",
    [ctx.organizationId],
  );
  const remRes = await query("SELECT item_name FROM remediation_completed WHERE organization_id = $1", [
    ctx.organizationId,
  ]);
  const bookRes = await query(
    "SELECT id, name, email, role, company, context, requested_at as \"requestedAt\" FROM bookings WHERE organization_id = $1",
    [ctx.organizationId],
  );
  const autoRes = await query(
    "SELECT id, name, trigger_type as \"triggerType\", actions, status, created_at as \"createdAt\" FROM automations WHERE organization_id = $1",
    [ctx.organizationId],
  );
  const intRes = await query(
    "SELECT * FROM operational_interventions WHERE organization_id = $1 ORDER BY created_at DESC",
    [ctx.organizationId],
  );
  const evidRes = await query(
    "SELECT * FROM operational_evidence WHERE organization_id = $1 ORDER BY created_at DESC",
    [ctx.organizationId],
  );
  const auditRes = await query(
    "SELECT * FROM operational_decision_audits WHERE organization_id = $1 ORDER BY audited_at DESC",
    [ctx.organizationId],
  );

  const ledgerRes = await query(
    "SELECT * FROM decision_ledger WHERE organization_id = $1 ORDER BY timestamp DESC",
    [ctx.organizationId],
  );
  let decisionLedger = ledgerRes.rows;
  if (decisionLedger.length === 0) {
    await runBatched(async () => {
      for (const d of SAMPLE_DECISION_LEDGER_ENTRIES) {
        await query(
          `INSERT INTO decision_ledger (
            decision_id, organization_id, timestamp, decision, process_context,
            decision_owner, process_owner, decision_authority, authority_level_boundary,
            evidence_available, evidence_source, conditions_required, conditions_satisfied,
            policy_governance_rule, risk_at_decision_time, financial_exposure_at_decision_time,
            authorized_action, actual_action_taken, intervention_window, outcome,
            evidence_of_outcome, validation_status, confidence, exception_override,
            override_reason, organizational_learning, follow_up_reassessment, domain, is_demo_data
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
          )`,
          [
            d.decisionId,
            ctx.organizationId,
            d.timestamp,
            d.decision,
            d.processContext,
            d.decisionOwner,
            d.processOwner,
            d.decisionAuthority,
            d.authorityLevelBoundary,
            JSON.stringify(d.evidenceAvailable),
            d.evidenceSource,
            JSON.stringify(d.conditionsRequired),
            JSON.stringify(d.conditionsSatisfied),
            d.policyGovernanceRule,
            d.riskAtDecisionTime,
            d.financialExposureAtDecisionTime,
            d.authorizedAction,
            d.actualActionTaken,
            d.interventionWindow,
            d.outcome,
            d.evidenceOfOutcome,
            d.validationStatus,
            d.confidence,
            d.exceptionOverride,
            d.overrideReason || "",
            d.organizationalLearning,
            d.followUpReassessment,
            d.domain || "Enterprise",
            d.isDemoData ?? true,
          ]
        );
      }
    });
    decisionLedger = (await query("SELECT * FROM decision_ledger WHERE organization_id = $1 ORDER BY timestamp DESC", [ctx.organizationId])).rows;
  }

  let findRes = await query(
    "SELECT * FROM operational_findings WHERE organization_id = $1 ORDER BY created_at DESC",
    [ctx.organizationId],
  );

  let operationalFindings = findRes.rows;
  if (operationalFindings.length === 0) {
    const synthesized = synthesizeOperationalFindings(
      ctx.organizationId,
      botRes.rows,
      ownRes.rows,
      diagRes.rows,
      intRes.rows,
    );
    // Persist the initial finding set in one cloud write. Writing every row
    // separately makes the first dashboard request exceed the RPC timeout,
    // which causes the client to treat a valid session as signed out.
    await runBatched(async () => {
      for (const f of synthesized) {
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
            f.id,
            f.organizationId,
            f.sourceEvidence,
            f.operatingContext,
            f.process,
            f.signal,
            f.category,
            f.severity,
            f.businessImpact,
            f.owner,
            f.decisionOwner,
            f.decisionRight,
            f.requiredAction,
            f.status,
            f.dueDate,
            JSON.stringify(f.escalationState),
            f.targetOutcome,
            f.actualOutcome || "",
            f.outcomeVariancePercent || 0,
            f.validationStatus,
            f.learningGenerated || "",
            f.policyOrRuleUpdate || "",
            JSON.stringify(f.auditHistory),
            JSON.stringify(f.milestones),
            f.sourceBottleneckId || null,
            f.sourceOwnershipStep || null,
            f.costOfInactionAnnual || 0,
            f.createdAt,
            f.updatedAt,
          ],
        );
      }
    });
    const freshRes = await query(
      "SELECT * FROM operational_findings WHERE organization_id = $1 ORDER BY created_at DESC",
      [ctx.organizationId],
    );
    operationalFindings = freshRes.rows;
  }

  const isGuest = ctx.user.id === "guest-user";
  const isShared = isGuest || ctx.user.email === DEMO_EMAIL;
  const lists =
    isShared || !ctx.organizationId ? null : await readOrgLists(ctx.organizationId, Object.values(STATE_LISTS));

  return {
    isGuest,
    isShared,
    friction_costs: (lists?.friction_costs ?? []) as FrictionCostEntry[],
    dependencies: (lists?.resilience ?? []) as OwnDependency[],
    signals: (lists?.signals ?? []) as OwnSignal[],
    decisions: (lists?.decisions ?? []) as OwnDecision[],
    automation_candidates: (lists?.automation_candidates ?? []) as OwnCandidate[],
    authenticated: true,
    company: {
      name: org.name,
      headcount: org.headcount,
      departments: org.departments,
      analyst: org.analyst,
      assessedOn: org.assessed_on || "Not recorded",
    },
    diagnostics: diagRes.rows.map((r: any) => {
      const template = DEFAULT_DIAGNOSTICS.find((d) => d.id === r.id);
      return { ...r, title: r.title ?? template?.title ?? "Untitled area", question: r.question ?? template?.question ?? "" };
    }),
    workflow_nodes: nodesRes.rows,
    workflow_edges: edgesRes.rows,
    ownership: ownRes.rows,
    custom_bottlenecks: botRes.rows,
    remediation_completed: remRes.rows.map((r) => r.item_name),
    bookings: bookRes.rows,
    automations: autoRes.rows,
    operational_interventions: intRes.rows,
    operational_evidence: evidRes.rows,
    operational_decision_audits: auditRes.rows,
    operational_findings: operationalFindings,
    decision_ledger: decisionLedger,
  };
});

export const resetDatabase = createServerFn({ method: "POST" }).handler(async () => {
  const ctx = await getAuthenticatedContext();
  if (!ctx) throw new Error("Unauthenticated");

  if (ctx.organizationId) await deleteOrgDocuments(ctx.organizationId);

  return await runBatched(async () => {
    // Deletes all records for this active organization
    await query("DELETE FROM diagnostics WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM workflow_nodes WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM workflow_edges WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM ownership WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM bottlenecks WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM remediation_completed WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM bookings WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM automations WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM automation_runs WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM operational_interventions WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM operational_evidence WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM operational_decision_audits WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM operational_findings WHERE organization_id = $1", [ctx.organizationId]);
    await query("DELETE FROM decision_ledger WHERE organization_id = $1", [ctx.organizationId]);

    // Reset assessment metadata (organisation name is kept)
    await query(
      "UPDATE organizations SET headcount = 0, departments = 0, analyst = 'Analyst Desk', assessed_on = $1 WHERE id = $2",
      [
        new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
        ctx.organizationId,
      ],
    );


    // Re-populate template records
    await initializeOrgTemplates(ctx.organizationId);

    clearDbCache();

    return { success: true };
  });
});

export const updateCompany = createServerFn({ method: "POST" })
  .validator(
    (d: { name: string; headcount: number; departments: number; analyst: string }) => d,
  )
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query(
      "UPDATE organizations SET name = $1, headcount = $2, departments = $3, analyst = $4 WHERE id = $5",
      [data.name, data.headcount, data.departments, data.analyst, ctx.organizationId],
    );
    return { success: true };
  });

export const saveDiagnosticAnswer = createServerFn({ method: "POST" })
  .validator((d: { id: string; answer: string; status: "complete" | "partial" | "open" }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const lines = data.answer
      .split(/[\n,;·•]+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    await query(
      `INSERT INTO diagnostics (organization_id, section_id, captured, status, updated_at) 
       VALUES ($1, $2, $3, $4, NOW()) 
       ON CONFLICT (organization_id, section_id) 
       DO UPDATE SET captured = $3, status = $4, updated_at = NOW()`,
      [ctx.organizationId, data.id, lines, data.status],
    );
    return { success: true };
  });

export const addDiagnosticQuestion = createServerFn({ method: "POST" })
  .validator((d: { title: string; question: string }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const newId = `custom-${Date.now()}`;
    await query(
      "INSERT INTO diagnostics (organization_id, section_id, captured, status, title, question) VALUES ($1, $2, $3, $4, $5, $6)",
      [ctx.organizationId, newId, [], "open", data.title.trim(), data.question.trim()],
    );
    return { success: true };
  });

export const deleteDiagnosticQuestion = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("DELETE FROM diagnostics WHERE organization_id = $1 AND section_id = $2", [
      ctx.organizationId,
      id,
    ]);
    return { success: true };
  });

export const saveWorkflowNodes = createServerFn({ method: "POST" })
  .validator(
    (
      nodes: Array<{
        id: string;
        label: string;
        department?: string;
        x: number;
        y: number;
        layer: string;
        flag?: string;
        description?: string;
        domain?: string;
      }>,
    ) => nodes,
  )
  .handler(async ({ data: nodes }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    for (const n of nodes) {
      const dept = n.department || n.domain || "Sales";
      await query(
        `INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (organization_id, node_id) DO UPDATE SET
           x = EXCLUDED.x,
           y = EXCLUDED.y,
           label = EXCLUDED.label,
           department = EXCLUDED.department,
           layer = EXCLUDED.layer,
           flag = EXCLUDED.flag,
           description = EXCLUDED.description`,
        [
          ctx.organizationId,
          n.id,
          n.label,
          dept,
          n.x,
          n.y,
          n.layer,
          n.flag || "none",
          n.description || "",
        ],
      );
    }
    return { success: true };
  });

export const saveWorkflowEdges = createServerFn({ method: "POST" })
  .validator((edges: Array<{ id: string; source: string; target: string }>) => edges)
  .handler(async ({ data: edges }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("DELETE FROM workflow_edges WHERE organization_id = $1", [ctx.organizationId]);

    for (const e of edges) {
      await query(
        "INSERT INTO workflow_edges (organization_id, edge_id, source, target) VALUES ($1, $2, $3, $4)",
        [ctx.organizationId, e.id, e.source, e.target],
      );
    }
    return { success: true };
  });

export const addWorkflowNode = createServerFn({ method: "POST" })
  .validator(
    (node: {
      label: string;
      department?: string;
      domain?: string;
      layer: string;
      x?: number;
      y?: number;
      flag?: string;
      description?: string;
    }) => node,
  )
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated. Please ensure an active session.");

    const newId = `n-${Date.now()}`;
    const department = data.department || data.domain || "Sales";
    const x = typeof data.x === "number" ? data.x : 100;
    const y = typeof data.y === "number" ? data.y : 100;
    const flag = data.flag || "none";
    const description = data.description || "";

    await query(
      "INSERT INTO workflow_nodes (organization_id, node_id, label, department, x, y, layer, flag, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [ctx.organizationId, newId, data.label, department, x, y, data.layer, flag, description],
    );

    // Default RACI step entry for this process step
    await query(
      "INSERT INTO ownership (organization_id, step, process_owner, decision_owner, data_owner, kpi_owner, ai_owner, issue) VALUES ($1, $2, '—', '—', '—', '—', '—', 'no-owner') ON CONFLICT DO NOTHING",
      [ctx.organizationId, data.label],
    );

    const createdNode = {
      id: newId,
      node_id: newId,
      label: data.label,
      department,
      x,
      y,
      layer: data.layer,
      flag,
      description,
    };

    return {
      success: true,
      node: createdNode,
    };
  });

export const deleteWorkflowNode = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const nodeRes = await query(
      "SELECT label FROM workflow_nodes WHERE organization_id = $1 AND node_id = $2",
      [ctx.organizationId, id],
    );
    if ((nodeRes.rowCount ?? 0) > 0) {
      const label = nodeRes.rows[0].label;
      await query("DELETE FROM ownership WHERE organization_id = $1 AND step = $2", [
        ctx.organizationId,
        label,
      ]);
    }

    await query("DELETE FROM workflow_nodes WHERE organization_id = $1 AND node_id = $2", [
      ctx.organizationId,
      id,
    ]);
    await query(
      "DELETE FROM workflow_edges WHERE organization_id = $1 AND (source = $2 OR target = $2)",
      [ctx.organizationId, id],
    );
    return { success: true };
  });

export const saveOwnershipRow = createServerFn({ method: "POST" })
  .validator(
    (row: {
      step: string;
      processOwner: string;
      decisionOwner: string;
      responsible?: string;
      accountable?: string;
      consulted?: string;
      informed?: string;
      dataOwner: string;
      kpiOwner: string;
      aiOwner: string;
      issue: string;
    }) => row,
  )
  .handler(async ({ data: row }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const resp = row.responsible || row.processOwner || "—";
    const acct = row.accountable || row.decisionOwner || "—";
    const cons = row.consulted || row.dataOwner || "—";
    const inf = row.informed || row.kpiOwner || "—";

    await query(
      `INSERT INTO ownership (organization_id, step, process_owner, decision_owner, responsible, accountable, consulted, informed, data_owner, kpi_owner, ai_owner, issue) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
       ON CONFLICT (organization_id, step) 
       DO UPDATE SET process_owner = $3, decision_owner = $4, responsible = $5, accountable = $6, consulted = $7, informed = $8, data_owner = $9, kpi_owner = $10, ai_owner = $11, issue = $12`,
      [
        ctx.organizationId,
        row.step,
        row.processOwner,
        row.decisionOwner,
        resp,
        acct,
        cons,
        inf,
        row.dataOwner,
        row.kpiOwner,
        row.aiOwner,
        row.issue,
      ],
    );
    return { success: true };
  });

export const addOwnershipRow = createServerFn({ method: "POST" })
  .validator(
    (row: {
      step: string;
      processOwner: string;
      decisionOwner: string;
      responsible?: string;
      accountable?: string;
      consulted?: string;
      informed?: string;
      dataOwner: string;
      kpiOwner: string;
      aiOwner: string;
      issue: string;
    }) => row,
  )
  .handler(async ({ data: row }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const resp = row.responsible || row.processOwner || "—";
    const acct = row.accountable || row.decisionOwner || "—";
    const cons = row.consulted || row.dataOwner || "—";
    const inf = row.informed || row.kpiOwner || "—";

    await query(
      `INSERT INTO ownership (organization_id, step, process_owner, decision_owner, responsible, accountable, consulted, informed, data_owner, kpi_owner, ai_owner, issue) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
       ON CONFLICT (organization_id, step) DO NOTHING`,
      [
        ctx.organizationId,
        row.step,
        row.processOwner,
        row.decisionOwner,
        resp,
        acct,
        cons,
        inf,
        row.dataOwner,
        row.kpiOwner,
        row.aiOwner,
        row.issue,
      ],
    );
    return { success: true };
  });

export const deleteOwnershipRow = createServerFn({ method: "POST" })
  .validator((step: string) => step)
  .handler(async ({ data: step }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("DELETE FROM ownership WHERE organization_id = $1 AND step = $2", [
      ctx.organizationId,
      step,
    ]);
    return { success: true };
  });

export const toggleBottleneckResolved = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query(
      "UPDATE bottlenecks SET resolved = NOT resolved WHERE organization_id = $1 AND bottleneck_id = $2",
      [ctx.organizationId, id],
    );
    return { success: true };
  });

export const addBottleneck = createServerFn({ method: "POST" })
  .validator(
    (d: {
      title: string;
      category: string;
      impact: string;
      priority: "Critical" | "High" | "Medium";
      rootCause: string;
      recommendation: string;
    }) => d,
  )
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const newId = `b-${Date.now()}`;
    await query(
      "INSERT INTO bottlenecks (organization_id, bottleneck_id, title, category, impact, priority, root_cause, recommendation, resolved) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)",
      [
        ctx.organizationId,
        newId,
        data.title,
        data.category,
        data.impact,
        data.priority,
        data.rootCause,
        data.recommendation,
      ],
    );
    return { success: true };
  });

export const deleteBottleneck = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("DELETE FROM bottlenecks WHERE organization_id = $1 AND bottleneck_id = $2", [
      ctx.organizationId,
      id,
    ]);
    return { success: true };
  });

export const toggleRemediationItem = createServerFn({ method: "POST" })
  .validator((d: { item: string } | string) => {
    if (typeof d === "string") return { item: d };
    return d;
  })
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const itemName = typeof data === "string" ? data : data?.item;
    if (!itemName) throw new Error("Item name required");

    return await runBatched(async () => {
      const checkRes = await query(
        "SELECT 1 FROM remediation_completed WHERE organization_id = $1 AND item_name = $2",
        [ctx.organizationId, itemName],
      );
      if ((checkRes.rowCount ?? 0) > 0) {
        await query(
          "DELETE FROM remediation_completed WHERE organization_id = $1 AND item_name = $2",
          [ctx.organizationId, itemName],
        );
      } else {
        await query(
          "INSERT INTO remediation_completed (organization_id, item_name) VALUES ($1, $2)",
          [ctx.organizationId, itemName],
        );
      }
      clearDbCache();
      return { success: true };
    });
  });

export const createBooking = createServerFn({ method: "POST" })
  .validator(
    (d: { name: string; role?: string; company: string; email: string; context?: string }) => d,
  )
  .handler(async ({ data }) => {
    const normalizedEmail = normalizeEmail(data.email);
    console.log(
      `[BOOKING_CREATE] Session booking request received for: ${data.name} (${normalizedEmail}) | Company: ${data.company}`,
    );

    if (!data.name || !normalizedEmail || !data.company) {
      throw new Error("Full name, organisation, and email are required.");
    }

    const ctx = await getAuthenticatedContext();
    const rawOrgId = ctx?.organizationId;
    const isUuid =
      typeof rawOrgId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawOrgId);
    const orgId = isUuid ? rawOrgId : null;

    const res = await query(
      "INSERT INTO bookings (organization_id, name, email, role, company, context) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [
        orgId,
        data.name.trim(),
        normalizedEmail,
        (data.role || "").trim() || "—",
        data.company.trim(),
        (data.context || "").trim(),
      ],
    );

    const bookingId = res.rows[0]?.id;
    console.log(`[BOOKING_SUCCESS] Strategy booking saved to PostgreSQL. Booking ID: ${bookingId}`);

    return { success: true, bookingId };
  });

// ==========================================
// AUTOMATION ENGINE WORKER ENDPOINTS
// ==========================================

export const getAutomations = createServerFn({ method: "GET" }).handler(async () => {
  const ctx = await getAuthenticatedContext();
  if (!ctx) throw new Error("Unauthenticated");

  const res = await query(
    "SELECT id, name, trigger_type as \"triggerType\", actions, status, created_at as \"createdAt\" FROM automations WHERE organization_id = $1 ORDER BY created_at DESC",
    [ctx.organizationId],
  );
  return res.rows;
});

export const createAutomation = createServerFn({ method: "POST" })
  .validator((d: { name: string; triggerType: string; actions: unknown }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    if (!Array.isArray(data.actions)) throw new Error("Add at least one step.");
    // The demo account is open to everyone, so it must not send requests to other sites.
    if (ctx.user.email === DEMO_EMAIL && data.actions.some((a: any) => a?.type === "webhook"))
      throw new Error("Webhook steps are not available in the shared demo.");

    const res = await query(
      "INSERT INTO automations (organization_id, name, trigger_type, actions, status) VALUES ($1, $2, $3, $4, 'active') RETURNING id",
      [ctx.organizationId, data.name, data.triggerType, data.actions],
    );
    return res.rows[0];
  });

export const updateAutomationStatus = createServerFn({ method: "POST" })
  .validator((d: { id: string; status: "active" | "inactive" }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("UPDATE automations SET status = $1 WHERE organization_id = $2 AND id = $3", [
      data.status,
      ctx.organizationId,
      data.id,
    ]);
    return { success: true };
  });

export const deleteAutomation = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("DELETE FROM automations WHERE organization_id = $1 AND id = $2", [
      ctx.organizationId,
      id,
    ]);
    return { success: true };
  });

export const getAutomationRuns = createServerFn({ method: "GET" })
  .validator((automationId: string) => automationId)
  .handler(async ({ data: automationId }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const res = await query(
      "SELECT id, status, payload, result, created_at as \"createdAt\" FROM automation_runs WHERE organization_id = $1 AND automation_id = $2 ORDER BY created_at DESC LIMIT 50",
      [ctx.organizationId, automationId],
    );
    return res.rows;
  });

export const runAutomationManually = createServerFn({ method: "POST" })
  .validator((d: { automationId: string; payload: unknown }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    // Make sure user owns this automation
    const check = await query("SELECT id FROM automations WHERE organization_id = $1 AND id = $2", [
      ctx.organizationId,
      data.automationId,
    ]);
    if (check.rowCount === 0) throw new Error("Unauthorized");

    return await triggerAutomation(data.automationId, data.payload);
  });

// ==========================================
// OPERATIONAL INTELLIGENCE & DECISION PLATFORM ENDPOINTS
// ==========================================

export const getDecisionQualityMetrics = createServerFn({ method: "GET" }).handler(async () => {
  const dbState = await getDbState();
  if (!dbState) throw new Error("Unauthenticated or Org not found");
  const { computeMetrics } = await import("./scoring");
  const metrics = computeMetrics(dbState);
  return metrics.decisionQuality;
});

export const getOperationalRisks = createServerFn({ method: "GET" }).handler(async () => {
  const dbState = await getDbState();
  if (!dbState) throw new Error("Unauthenticated or Org not found");
  const { computeMetrics } = await import("./scoring");
  const metrics = computeMetrics(dbState);
  return metrics.operationalRisks;
});

export const getGovernanceSummary = createServerFn({ method: "GET" }).handler(async () => {
  const dbState = await getDbState();
  if (!dbState) throw new Error("Unauthenticated or Org not found");
  const { computeMetrics } = await import("./scoring");
  const metrics = computeMetrics(dbState);
  return metrics.governanceSummary;
});

export const getBenchmarkingData = createServerFn({ method: "GET" }).handler(async () => {
  const dbState = await getDbState();
  if (!dbState) throw new Error("Unauthenticated or Org not found");
  const { computeMetrics } = await import("./scoring");
  const metrics = computeMetrics(dbState);
  return metrics.benchmarking;
});

export const getRoleInsights = createServerFn({ method: "GET" })
  .validator((d?: { role?: string }) => d)
  .handler(async ({ data }) => {
    const dbState = await getDbState();
    if (!dbState) throw new Error("Unauthenticated or Org not found");
    const { computeMetrics } = await import("./scoring");
    const metrics = computeMetrics(dbState);
    const role = (data?.role || "CEO") as keyof typeof metrics.roleInsights;
    return metrics.roleInsights[role] || metrics.roleInsights.CEO;
  });

export const getMeasurableOutcomes = createServerFn({ method: "GET" }).handler(async () => {
  const dbState = await getDbState();
  if (!dbState) throw new Error("Unauthenticated or Org not found");
  const { computeMetrics } = await import("./scoring");
  const metrics = computeMetrics(dbState);
  return metrics.measurableOutcomes;
});

// ==========================================
// HOSPITALITY DECISION INTELLIGENCE ENDPOINTS
// ==========================================

export const getHospitalityCases = createServerFn({ method: "GET" }).handler(async () => {
  const { getHospitalityCasesList } = await import("./hospitality/engine");
  return getHospitalityCasesList();
});

export const getHospitalityCase = createServerFn({ method: "GET" })
  .validator((d: { caseId: string }) => d)
  .handler(async ({ data }) => {
    const { evaluateHospitalityCase } = await import("./hospitality/engine");
    return evaluateHospitalityCase(data.caseId);
  });

export const evaluateHospitalityDecision = createServerFn({ method: "POST" })
  .validator((d: {
    caseId?: string;
    occupancyPercent?: number;
    demandRate?: number;
    capacityPerHour?: number;
    laborVariancePercent?: number;
    pmsStatus?: string;
    housekeepingStatus?: "CLEAN_VERIFIED" | "INSPECTION_PENDING" | "DEEP_CLEAN_REQUIRED" | "DIRTY";
    maintenanceStatus?: "RESOLVED" | "OPEN_LOCKOUT" | "IN_PROGRESS" | "CLEAR";
    authorizedReleaseOwner?: string;
    pacingVariancePercent?: number;
    eventShiftDays?: number;
    isVipImpacted?: boolean;
    contractualException?: boolean;
    missingContext?: boolean;
    conflictingSignals?: boolean;
  }) => d)
  .handler(async ({ data }) => {
    const { evaluateDynamicDecision } = await import("./hospitality/engine");
    return evaluateDynamicDecision(data as any);
  });

export const runHospitalityStressTest = createServerFn({ method: "POST" })
  .validator((d: import("./hospitality/types").StressTestScenario) => d)
  .handler(async ({ data }) => {
    const { runStressTest } = await import("./hospitality/engine");
    return runStressTest(data);
  });

export const getOperationalFingerprint = createServerFn({ method: "GET" })
  .validator((d?: { hotelName?: string }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const orgId = ctx?.organizationId || "default-org";
    const { computeOperationalFingerprint } = await import("./hospitality/engine");
    return computeOperationalFingerprint(orgId, data?.hotelName);
  });

export const recordHospitalityFeedback = createServerFn({ method: "POST" })
  .validator((d: {
    caseId: string;
    decisionStatus: string;
    intervention: string;
    actualOutcome: string;
    financialVariance?: number;
    learningNote?: string;
  }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const orgId = ctx?.organizationId || "default-org";

    await query(
      `INSERT INTO hospitality_feedback (organization_id, case_id, decision_status, intervention, actual_outcome, financial_variance, learning_note)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        orgId,
        data.caseId,
        data.decisionStatus,
        data.intervention,
        data.actualOutcome,
        data.financialVariance || 0,
        data.learningNote || "",
      ],
    );

    return { success: true };
  });

export const getHospitalityFailureModes = createServerFn({ method: "GET" }).handler(async () => {
  const { HOSPITALITY_CASES } = await import("./hospitality/cases");
  const {
    evaluateVipExceptionLoop,
    evaluateCrossDeptSilentFailure,
    evaluatePrematureAutomationThreshold,
  } = await import("./hospitality/engine");
  const caseFailures = HOSPITALITY_CASES.flatMap((c) => c.evaluation.failureModes);

  const defaultBase = {
    occupancyPercent: 94,
    demandVelocityIndex: 120,
    fbCapacityPerHour: 250,
    laborAvailabilityPercent: 85,
    roomReadinessSpeedMinutes: 38,
    maintenanceBacklogCount: 3,
    pickupPaceVariancePercent: -5,
    eventContextShiftDays: 0,
    vipGuestRatioPercent: 12,
    responseLatencyMinutes: 25,
    decisionConfidenceThreshold: 75,
    humanOverrideAvailable: true,
  };

  const stressA = evaluateVipExceptionLoop(defaultBase);
  const stressB = evaluateCrossDeptSilentFailure(defaultBase);
  const stressC = evaluatePrematureAutomationThreshold(defaultBase);

  const stressFailures = [
    stressA.failureModeRecord,
    stressB.failureModeRecord,
    stressC.failureModeRecord,
  ].filter(Boolean) as import("./hospitality/types").FailureModeRecord[];

  return [...caseFailures, ...stressFailures];
});

export const importHospitalityData = createServerFn({ method: "POST" })
  .validator((d: {
    format: "CSV" | "JSON" | "MANUAL";
    datasetType: "FB_OPERATIONS" | "HOUSEKEEPING_ROOMS" | "PICKUP_PACING" | "RESERVATIONS";
    rawData: string;
  }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const { parseAndValidateImportData } = await import("./hospitality/engine");
    const validation = parseAndValidateImportData(data.rawData, data.format, data.datasetType);

    if (validation.recordsValidated > 0) {
      await query(
        `INSERT INTO hospitality_operational_data (organization_id, dataset_type, format, payload, record_count)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          ctx.organizationId,
          data.datasetType,
          data.format,
          JSON.stringify(validation.parsedSummary),
          validation.recordsValidated,
        ],
      );
    }

    return validation;
  });

export const getHospitalityOperationalData = createServerFn({ method: "GET" }).handler(async () => {
  const ctx = await getAuthenticatedContext();
  const orgId = ctx?.organizationId || "default-org";

  const res = await query(
    `SELECT id, dataset_type as "datasetType", format, payload, record_count as "recordCount", imported_at as "importedAt"
     FROM hospitality_operational_data WHERE organization_id = $1 ORDER BY imported_at DESC`,
    [orgId],
  );

  return res.rows || [];
});

export const evaluateLiveHospitalityDecision = createServerFn({ method: "POST" })
  .validator((d: { input: any; mode?: "DEMO" | "REAL" }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const { evaluateDynamicDecision } = await import("./hospitality/engine");
    const output = evaluateDynamicDecision(data.input, data.mode || "REAL");

    if (ctx) {
      await query(
        `INSERT INTO hospitality_real_decisions (organization_id, domain, decision_status, confidence_score, data_quality, financial_exposure, input_payload, output_payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          ctx.organizationId,
          data.input.domain || "GENERAL",
          output.gateResult.decision_status,
          output.gateResult.confidence_score,
          JSON.stringify(output.dataQuality),
          JSON.stringify(output.financialExposure),
          JSON.stringify(data.input),
          JSON.stringify(output),
        ],
      );
    }

    return output;
  });

export const getDataQualityMetrics = createServerFn({ method: "POST" })
  .validator((d: { input: any }) => d)
  .handler(async ({ data }) => {
    const { calculateDataQuality } = await import("./hospitality/engine");
    return calculateDataQuality(data.input);
  });

export const getHospitalityHandoffFractures = createServerFn({ method: "POST" })
  .validator((d?: { input?: any }) => d)
  .handler(async ({ data }) => {
    const { detectHandoffFractures } = await import("./hospitality/engine");
    return detectHandoffFractures(
      data?.input || {
        domain: "ROOM_RECONCILIATION",
        roomPmsStatus: "VACANT_CLEAN",
        roomMaintenanceStatus: "OPEN_LOCKOUT",
      },
    );
  });

export const getRelationshipCapitalAnalysis = createServerFn({ method: "POST" })
  .validator((d?: { input?: any }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const orgId = ctx?.organizationId || "default-org";
    const { evaluateRelationshipCapital } = await import("./hospitality/engine");
    return evaluateRelationshipCapital(data?.input || { domain: "RELATIONSHIP_CONTINUITY" }, orgId);
  });

export const getDepartmentalSiloReports = createServerFn({ method: "POST" })
  .validator((d?: { input?: any }) => d)
  .handler(async ({ data }) => {
    const { detectDepartmentalSilos } = await import("./hospitality/engine");
    return detectDepartmentalSilos(
      data?.input || {
        domain: "FB_CAPACITY",
        fbDemandCovers: 380,
        fbCapacityPerHour: 250,
      },
    );
  });

export const getHospitalityAlertClusters = createServerFn({ method: "POST" })
  .validator((d?: { signals?: any[]; config?: any; elapsedDecayHours?: number }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const { ingestOperationalSignals } = await import("./hospitality/engine");
    const defaultSignals = [
      {
        id: "sig-fb-var-1",
        propertyId: "grand-opus-london",
        department: "Food & Beverage",
        operationalZone: "Grand Oak Dining Room",
        process: "Breakfast Buffet Service",
        category: "LABOR_VARIANCE",
        timestamp: new Date(Date.now() - 50 * 60000).toISOString(),
        severity: "LOW",
        varianceValue: 1.2,
        varianceUnit: "hours overrun",
        thresholdValue: 0.5,
        ownership: { decisionOwner: "F&B Floor Supervisor", responsibleRole: "Head Waiter", accountableRole: "Director of Food & Beverage" },
        affectedResourceOrEntity: "OUTLET:Grand Oak Dining Room",
      },
      {
        id: "sig-fb-var-2",
        propertyId: "grand-opus-london",
        department: "Food & Beverage",
        operationalZone: "Grand Oak Dining Room",
        process: "Breakfast Buffet Service",
        category: "LABOR_VARIANCE",
        timestamp: new Date(Date.now() - 35 * 60000).toISOString(),
        severity: "LOW",
        varianceValue: 1.8,
        varianceUnit: "hours overrun",
        thresholdValue: 0.5,
        ownership: { decisionOwner: "F&B Floor Supervisor", responsibleRole: "Head Waiter", accountableRole: "Director of Food & Beverage" },
        affectedResourceOrEntity: "OUTLET:Grand Oak Dining Room",
      },
      {
        id: "sig-fb-var-3",
        propertyId: "grand-opus-london",
        department: "Food & Beverage",
        operationalZone: "Grand Oak Dining Room",
        process: "Breakfast Buffet Service",
        category: "WASTE_VARIANCE",
        timestamp: new Date(Date.now() - 20 * 60000).toISOString(),
        severity: "MEDIUM",
        varianceValue: 2.4,
        varianceUnit: "% perishable waste",
        thresholdValue: 1.0,
        ownership: { decisionOwner: "F&B Floor Supervisor", responsibleRole: "Sous Chef", accountableRole: "Director of Food & Beverage" },
        affectedResourceOrEntity: "OUTLET:Grand Oak Dining Room",
      },
      {
        id: "sig-fb-var-4",
        propertyId: "grand-opus-london",
        department: "Food & Beverage",
        operationalZone: "Grand Oak Dining Room",
        process: "Breakfast Buffet Service",
        category: "SERVICE_DELAY",
        timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
        severity: "MEDIUM",
        varianceValue: 14,
        varianceUnit: "minutes table queue wait",
        thresholdValue: 5,
        ownership: { decisionOwner: "F&B Floor Supervisor", responsibleRole: "Maitre D'", accountableRole: "Director of Food & Beverage" },
        affectedResourceOrEntity: "OUTLET:Grand Oak Dining Room",
      },
    ];

    const audit = ingestOperationalSignals(
      data?.signals || defaultSignals,
      data?.config,
      data?.elapsedDecayHours || 0,
    );

    if (ctx) {
      for (const cluster of audit.clusters) {
        await query(
          `INSERT INTO hospitality_alert_clusters (organization_id, cluster_id, property_id, department, operational_zone, process, state, signal_count, accumulated_severity, compounded_risk, payload)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (organization_id, cluster_id) DO UPDATE
           SET state = EXCLUDED.state, signal_count = EXCLUDED.signal_count, accumulated_severity = EXCLUDED.accumulated_severity, compounded_risk = EXCLUDED.compounded_risk, payload = EXCLUDED.payload, updated_at = CURRENT_TIMESTAMP`,
          [
            ctx.organizationId,
            cluster.clusterId,
            cluster.propertyId,
            cluster.department,
            cluster.operationalZone,
            cluster.process,
            cluster.state,
            cluster.signalCount,
            cluster.accumulatedSeverityScore,
            cluster.compoundedRiskScore,
            JSON.stringify(cluster),
          ],
        );
      }
    }

    return audit;
  });

export const getHospitalityOverrideLatencyQueue = createServerFn({ method: "POST" })
  .validator((d?: { pendingDecisions?: any[]; config?: any }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const { evaluateOverrideLatency } = await import("./hospitality/engine");
    const now = Date.now();
    const defaultDecisions = [
      {
        id: "DEC-2026-VIP-ALLOC",
        title: "VIP Chairman Suite Upgrade vs Walk Allocation",
        domain: "ROOM_RECONCILIATION",
        process: "VIP Suite Allocation",
        operationalZone: "Front Desk & Suites Wing",
        severity: "CRITICAL",
        guestImpactScore: 95,
        financialExposure: 3200,
        safetyComplianceImpact: "NONE",
        currentDecisionOwner: "Duty Manager Marcus Vance",
        ownerPendingDecisionCount: 6,
        ownerWorkload: "OVERLOADED",
        escalationTier: 2,
        currentRole: "Duty Manager",
        nextAuthorizedRole: "Operations Manager",
        authorizedEscalationLadder: ["Duty Manager", "Operations Manager", "General Manager"],
        createdAt: new Date(now - 14 * 60000).toISOString(),
        decisionDueAt: new Date(now - 2 * 60000).toISOString(),
        elapsedMinutes: 14,
        remainingResponseWindowMinutes: -2,
        isApproachingSla: false,
        isSlaExpired: true,
        urgencyScore: 180,
        escalationHistory: [],
        operationalState: "ESCALATION_OVERDUE",
        decisionStatus: "ESCALATE",
      },
      {
        id: "DEC-2026-BANQUET-COMP",
        title: "Banquet Beverage Comp Authorization",
        domain: "FB_CAPACITY",
        process: "Banquet Comp Settlement",
        operationalZone: "Banqueting Hall A",
        severity: "MEDIUM",
        guestImpactScore: 50,
        financialExposure: 650,
        safetyComplianceImpact: "NONE",
        currentDecisionOwner: "Duty Manager Marcus Vance",
        ownerPendingDecisionCount: 6,
        ownerWorkload: "OVERLOADED",
        escalationTier: 2,
        currentRole: "Duty Manager",
        nextAuthorizedRole: "Operations Manager",
        authorizedEscalationLadder: ["Duty Manager", "Operations Manager", "General Manager"],
        createdAt: new Date(now - 8 * 60000).toISOString(),
        decisionDueAt: new Date(now + 2 * 60000).toISOString(),
        elapsedMinutes: 8,
        remainingResponseWindowMinutes: 2,
        isApproachingSla: true,
        isSlaExpired: false,
        urgencyScore: 110,
        escalationHistory: [],
        operationalState: "ESCALATION_TIMER_ACTIVE",
        decisionStatus: "ESCALATE",
      },
    ];

    const audit = evaluateOverrideLatency(data?.pendingDecisions || defaultDecisions, data?.config);

    if (ctx) {
      for (const dec of audit.queue) {
        await query(
          `INSERT INTO hospitality_override_tracking (organization_id, decision_id, current_owner, operational_zone, severity, urgency_score, elapsed_minutes, is_sla_expired, escalation_history)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (organization_id, decision_id) DO UPDATE
           SET current_owner = EXCLUDED.current_owner, urgency_score = EXCLUDED.urgency_score, elapsed_minutes = EXCLUDED.elapsed_minutes, is_sla_expired = EXCLUDED.is_sla_expired, escalation_history = EXCLUDED.escalation_history, updated_at = CURRENT_TIMESTAMP`,
          [
            ctx.organizationId,
            dec.id,
            dec.currentDecisionOwner,
            dec.operationalZone,
            dec.severity,
            dec.urgencyScore,
            dec.elapsedMinutes,
            dec.isSlaExpired,
            JSON.stringify(dec.escalationHistory),
          ],
        );
      }
    }

    return audit;
  });

export const getHospitalityConflictDeadlocks = createServerFn({ method: "POST" })
  .validator((d?: { activeDecisions?: any[] }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const { detectConflictDeadlocks } = await import("./hospitality/engine");
    const defaultDecisions = [
      {
        id: "DEC-FO-RELEASE",
        department: "Front Office",
        ownerRole: "Front Desk Floor Supervisor",
        action: "RELEASE_ROOM_FOR_GUEST",
        intent: "Assign Suite 418 to arriving VIP Tier-1 Corporate Principal",
        affectedEntity: "ROOM:Suite 418",
        requiredAuthority: "Front Desk Duty Manager",
        safetyLevel: "NORMAL",
        guestImpactAmount: 8500,
        financialExposure: 8500,
        evidenceProvided: ["PMS Vacant Clean Flag"],
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
      },
      {
        id: "DEC-ENG-SAFETY-HOLD",
        department: "Maintenance",
        ownerRole: "Lead HVAC Mechanical Engineer",
        action: "MAINTENANCE_OOO_HOLD",
        intent: "Hold Suite 418 Out-of-Order for active refrigerant sniffer re-test",
        affectedEntity: "ROOM:Suite 418",
        requiredAuthority: "Chief Engineer",
        safetyLevel: "LIFE_SAFETY",
        guestImpactAmount: 0,
        financialExposure: 75000,
        evidenceProvided: ["Work Order WO-2026-HVAC-994", "Physical Lockout Tag #418"],
        timestamp: new Date(Date.now() - 25 * 60000).toISOString(),
      },
      {
        id: "DEC-HK-INSPECTION-HOLD",
        department: "Housekeeping",
        ownerRole: "Floor Housekeeping Supervisor",
        action: "DEEP_CLEAN_INSPECTION_HOLD",
        intent: "Perform secondary air-sanitization inspection before occupancy",
        affectedEntity: "ROOM:Suite 418",
        requiredAuthority: "Executive Housekeeper",
        safetyLevel: "RESTRICTED",
        guestImpactAmount: 1200,
        financialExposure: 1200,
        evidenceProvided: ["Turnover Defect Ticket HK-418"],
        timestamp: new Date(Date.now() - 10 * 60000).toISOString(),
      },
    ];

    const audits = detectConflictDeadlocks(data?.activeDecisions || defaultDecisions);

    if (ctx && audits.length > 0) {
      for (const audit of audits) {
        await query(
          `INSERT INTO hospitality_conflict_deadlocks (organization_id, conflict_id, entity, state, resolution_authority, safety_hard_stop, financial_exposure, payload)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (organization_id, conflict_id) DO UPDATE
           SET state = EXCLUDED.state, safety_hard_stop = EXCLUDED.safety_hard_stop, financial_exposure = EXCLUDED.financial_exposure, payload = EXCLUDED.payload`,
          [
            ctx.organizationId,
            audit.conflictId,
            audit.entity,
            audit.governanceState,
            audit.resolutionAuthorityRole,
            audit.safetyHardStopEnforced,
            audit.financialExposure,
            JSON.stringify(audit),
          ],
        );
      }
    }

    return audits;
  });

export const resolveHospitalityConflictDeadlock = createServerFn({ method: "POST" })
  .validator(
    (d: {
      conflictId?: string;
      deadlockId?: string;
      resolutionAction?: string;
      chosenActionId?: string;
      resolvedByRole: string;
      notes?: string;
      rationale?: string;
    }) => d,
  )
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const conflictId = data.conflictId || data.deadlockId || "";
    const resolutionAction = data.resolutionAction || data.chosenActionId || "";
    const rationale = data.notes || data.rationale || "";

    if (ctx && conflictId) {
      await query(
        `UPDATE hospitality_conflict_deadlocks
         SET state = 'RESOLVED', resolved_at = CURRENT_TIMESTAMP,
             payload = jsonb_set(payload, '{resolutionStatus}', '"RESOLVED_BY_AUTHORITY"')
         WHERE organization_id = $1 AND conflict_id = $2`,
        [ctx.organizationId, conflictId],
      );
    }
    return {
      success: true,
      conflictId,
      deadlockId: conflictId,
      resolvedAt: new Date().toISOString(),
      resolutionAction,
      resolvedByRole: data.resolvedByRole,
      rationale,
      message: `Conflict deadlock on ${conflictId} successfully resolved by ${data.resolvedByRole}. Containment released.`,
    };
  });

export const executeHospitalitySimultaneousLoad = createServerFn({ method: "POST" })
  .validator((d: { targetVolume: number; referenceTimeMs?: number }) => d)
  .handler(async ({ data }) => {
    const { executeConcurrentSimultaneousLoad } = await import("./hospitality/engine");
    return executeConcurrentSimultaneousLoad(data.targetVolume, data.referenceTimeMs);
  });

export const getHospitalityFrictionHeatmap = createServerFn({ method: "POST" })
  .validator((d?: { deadlocks?: any[]; overrideLatency?: any; surgeThreads?: any[]; customIncidents?: any[] }) => d)
  .handler(async ({ data }) => {
    const { computeOperationalFrictionHeatmap } = await import("./hospitality/engine");
    return computeOperationalFrictionHeatmap(data || {});
  });

export const getHospitalityCircuitBreakerStatus = createServerFn({ method: "POST" })
  .validator((d: { activeExceptionCount: number; pendingDecisionsCount: number; unresolvedConflictCount: number }) => d)
  .handler(async ({ data }) => {
    const { evaluateCircuitBreaker } = await import("./hospitality/engine");
    return evaluateCircuitBreaker(data);
  });

export const recoverHospitalityCircuitBreaker = createServerFn({ method: "POST" })
  .validator((d: {
    currentEvent: any;
    authorizedRole: string;
    authorizedUserId: string;
    recoveryNotes: string;
    verifyConditions: {
      rootCauseResolved: boolean;
      authorizedHumanReviewCompleted: boolean;
      confidenceRestored: boolean;
      loopTerminated: boolean;
    };
  }) => d)
  .handler(async ({ data }) => {
    const { recoverCircuitBreaker } = await import("./hospitality/engine");
    return recoverCircuitBreaker(
      data.currentEvent,
      data.authorizedRole,
      data.authorizedUserId,
      data.recoveryNotes,
      data.verifyConditions,
    );
  });

export const runHospitalityFailureInjection = createServerFn({ method: "POST" })
  .validator((d: { scenarioType: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L" | "M" }) => d)
  .handler(async ({ data }) => {
    const { runSpecificFailureInjection } = await import("./hospitality/engine");
    return runSpecificFailureInjection(data.scenarioType);
  });

// COMMERCIAL BOUNDARY HARDENING SERVER FUNCTIONS
export const getHospitalityMasterQueue = createServerFn({ method: "POST" })
  .validator((d?: { decisions?: any[]; ownerCapacities?: any; referenceTimeMs?: number; trigger?: string }) => d)
  .handler(async ({ data }) => {
    const { buildSeverityWeightedMasterQueue } = await import("./hospitality/engine");
    return buildSeverityWeightedMasterQueue({
      decisions: data?.decisions || [],
      ownerCapacities: data?.ownerCapacities,
      referenceTimeMs: data?.referenceTimeMs,
      recalculationTrigger: data?.trigger || "SERVER_QUERY",
    });
  });

export const evaluateYieldToCostArbitrationFn = createServerFn({ method: "POST" })
  .validator((d: any) => d)
  .handler(async ({ data }) => {
    const { evaluateYieldToCostArbitration } = await import("./hospitality/engine");
    return evaluateYieldToCostArbitration(data);
  });

export const evaluateGhostPickupThrottleFn = createServerFn({ method: "POST" })
  .validator((d: any) => d)
  .handler(async ({ data }) => {
    const { evaluateGhostPickupThrottle } = await import("./hospitality/engine");
    return evaluateGhostPickupThrottle(data);
  });

export const evaluateTtlContainmentFlowFn = createServerFn({ method: "POST" })
  .validator((d: any) => d)
  .handler(async ({ data }) => {
    const { evaluateTtlContainmentFlow } = await import("./hospitality/engine");
    return evaluateTtlContainmentFlow(data);
  });

export const executeCommercialBoundaryExtremeLoadFn = createServerFn({ method: "POST" })
  .validator((d: { volume: 100 | 250 | 500 | 1000 }) => d)
  .handler(async ({ data }) => {
    const { executeCommercialBoundaryExtremeLoad } = await import("./hospitality/engine");
    return executeCommercialBoundaryExtremeLoad(data.volume);
  });

export const runCommercialBoundaryFailureInjectionsFn = createServerFn({ method: "POST" })
  .handler(async () => {
    const { runCommercialBoundaryFailureInjections } = await import("./hospitality/engine");
    return runCommercialBoundaryFailureInjections();
  });

export const getDistributedConcurrencyAuditFn = createServerFn({ method: "GET" })
  .handler(async () => {
    const { getDistributedConcurrencyAudit } = await import("./hospitality/engine");
    return getDistributedConcurrencyAudit();
  });

// SCARCE LABOR ARBITRATION & DEADLOCK SERVER FUNCTIONS
export const evaluateScarceLaborArbitrationFn = createServerFn({ method: "POST" })
  .validator((d: any) => d)
  .handler(async ({ data }) => {
    const { evaluateScarceLaborArbitration } = await import("./hospitality/engine");
    return evaluateScarceLaborArbitration(data);
  });

export const executeScarceLaborStressMatrixFn = createServerFn({ method: "POST" })
  .validator((d?: { volume?: number }) => d)
  .handler(async ({ data }) => {
    const { executeScarceLaborStressMatrix } = await import("./hospitality/engine");
    return executeScarceLaborStressMatrix(data?.volume ?? 100);
  });

export const runScarceLaborFailureInjectionsFn = createServerFn({ method: "POST" })
  .handler(async () => {
    const { runScarceLaborFailureInjections } = await import("./hospitality/engine");
    return runScarceLaborFailureInjections();
  });


// ==========================================
// OPERATIONAL VALIDATION & EVIDENCE SERVER FUNCTIONS
// ==========================================

export const getOperationalInterventions = createServerFn({ method: "GET" }).handler(async () => {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return [];
  const res = await query(
    "SELECT * FROM operational_interventions WHERE organization_id = $1 ORDER BY created_at DESC",
    [ctx.organizationId],
  );
  return res.rows;
});

export const saveOperationalIntervention = createServerFn({ method: "POST" })
  .validator((d: { intervention: any }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const int = data.intervention;
    const res = await query(
      `INSERT INTO operational_interventions (
        id, organization_id, domain, process, problem, process_owner, decision_owner, decision_authority,
        baseline_period, baseline_value, baseline_unit, intervention_date, action_description,
        target_outcome, target_value, current_value, previous_value, leading_indicators, lagging_indicators,
        operational_signals, expected_improvement, risk_consequence, evidence_sources, measurement_period,
        status, sustainability_status, estimated_friction_annual, observed_friction_reduction, validation_verdict
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)
      RETURNING id`,
      [
        int.id || `int-${Date.now()}`,
        ctx.organizationId,
        int.domain || "Enterprise",
        int.process,
        int.problem,
        int.processOwner || "—",
        int.decisionOwner || "—",
        int.decisionAuthority || "—",
        int.baselinePeriod || "",
        int.baselineValue ?? null,
        int.baselineUnit || "",
        int.interventionDate || new Date().toISOString().split("T")[0],
        int.actionDescription || "",
        int.targetOutcome || "",
        int.targetValue ?? null,
        int.currentValue ?? null,
        int.previousValue ?? null,
        JSON.stringify(int.leadingIndicators || []),
        JSON.stringify(int.laggingIndicators || []),
        JSON.stringify(int.operationalSignals || []),
        int.expectedImprovement || "",
        int.riskConsequence || "",
        int.evidenceSources || [],
        int.measurementPeriod || "",
        int.status || "PLANNED",
        JSON.stringify(int.sustainability || {}),
        int.estimatedFrictionAnnual || 0,
        int.observedFrictionReduction ?? null,
        int.validationVerdict || "Not Yet Measured",
      ],
    );

    return { success: true, id: res.rows[0]?.id };
  });

export const deleteOperationalIntervention = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    await query("DELETE FROM operational_interventions WHERE organization_id = $1 AND id = $2", [
      ctx.organizationId,
      data.id,
    ]);
    await query("DELETE FROM operational_evidence WHERE organization_id = $1 AND intervention_id = $2", [
      ctx.organizationId,
      data.id,
    ]);

    return { success: true };
  });

export const getOperationalEvidence = createServerFn({ method: "GET" }).handler(async () => {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return [];
  const res = await query(
    "SELECT * FROM operational_evidence WHERE organization_id = $1 ORDER BY created_at DESC",
    [ctx.organizationId],
  );
  return res.rows;
});

export const saveOperationalEvidence = createServerFn({ method: "POST" })
  .validator((d: { evidence: any }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const e = data.evidence;
    const res = await query(
      `INSERT INTO operational_evidence (
        organization_id, intervention_id, evidence_id, process, problem, owner, decision_owner,
        authority, baseline, intervention, measurement, outcome, evidence_source, measurement_period,
        before_value, after_value, target_value, unit, confidence, confidence_rationale, validation_status, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
      RETURNING id, evidence_id`,
      [
        ctx.organizationId,
        e.interventionId || "",
        e.evidenceId || `EVID-${Date.now().toString().slice(-4)}`,
        e.process || "",
        e.problem || "",
        e.owner || "—",
        e.decisionOwner || "—",
        e.authority || "—",
        e.baseline || "",
        e.intervention || "",
        e.measurement || "",
        e.outcome || "",
        e.evidenceSource || "",
        e.measurementPeriod || "",
        e.beforeValue ?? null,
        e.afterValue ?? null,
        e.targetValue ?? null,
        e.unit || "",
        e.confidence || "INSUFFICIENT",
        e.confidenceRationale || "",
        e.validationStatus || "NOT STARTED",
        e.notes || "",
      ],
    );

    return { success: true, id: res.rows[0]?.id };
  });

export const saveDecisionAudit = createServerFn({ method: "POST" })
  .validator((d: { audit: any }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const a = data.audit;
    const res = await query(
      `INSERT INTO operational_decision_audits (
        organization_id, intervention_id, workflow_name, decision_made, made_within_expected_time,
        correct_authority_involved, required_info_available, exception_encountered, what_happened_after,
        expected_outcome_occurred, audit_notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id`,
      [
        ctx.organizationId,
        a.interventionId || "",
        a.workflowName || "",
        Boolean(a.decisionMade),
        Boolean(a.madeWithinExpectedTime),
        Boolean(a.correctAuthorityInvolved),
        Boolean(a.requiredInfoAvailable),
        Boolean(a.exceptionEncountered),
        a.whatHappenedAfter || "",
        Boolean(a.expectedOutcomeOccurred),
        a.auditNotes || "",
      ],
    );

    return { success: true, id: res.rows[0]?.id };
  });

export const getOperationalFindings = createServerFn({ method: "GET" }).handler(async () => {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return [];
  const state = await getDbState();
  return state?.operational_findings || [];
});

export const saveOperationalFinding = createServerFn({ method: "POST" })
  .validator((d: { finding: any }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");
    const f = data.finding;
    const now = new Date().toISOString();
    const id = f.id || `opfind-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    
    const auditHistory = Array.isArray(f.auditHistory) ? [...f.auditHistory] : [];
    auditHistory.push(createAuditEntry(
      ctx.user.email || "Operational Lead",
      "Operational Finding Updated / Saved",
      `Status: ${f.status || 'OPEN'}. Owner: ${f.owner || '—'}.`
    ));

    const milestones =
      f.milestones && f.milestones.length > 0
        ? f.milestones
        : f.followThroughMilestones && f.followThroughMilestones.length > 0
        ? f.followThroughMilestones
        : createMilestonesForFinding(now);

    const res = await query(
      `INSERT INTO operational_findings (
        id, organization_id, source_evidence, operating_context, process, signal,
        category, severity, business_impact, owner, decision_owner, decision_right,
        required_action, status, due_date, escalation_state, target_outcome, actual_outcome,
        outcome_variance_percent, validation_status, learning_generated, policy_or_rule_update,
        audit_history, milestones, source_bottleneck_id, source_ownership_step, cost_of_inaction_annual,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
      ) RETURNING id`,
      [
        id,
        ctx.organizationId,
        f.sourceEvidence || "",
        f.operatingContext || "Core Enterprise",
        f.process || "",
        f.signal || "",
        f.category || "UNCLEAR_AUTHORITY",
        f.severity || "High",
        f.businessImpact || "",
        f.owner || "—",
        f.decisionOwner || "—",
        f.decisionRight || "—",
        f.requiredAction || f.action || "",
        f.status || "OPEN",
        f.dueDate || f.targetResolutionDate || "",
        JSON.stringify(f.escalationState || f.escalationGovernance || { isEscalated: false }),
        f.targetOutcome || "",
        f.actualOutcome || "",
        f.outcomeVariancePercent || 0,
        f.validationStatus || "NOT_STARTED",
        f.learningGenerated || "",
        f.policyOrRuleUpdate || "",
        JSON.stringify(auditHistory),
        JSON.stringify(milestones),
        f.sourceBottleneckId || null,
        f.sourceOwnershipStep || null,
        f.costOfInactionAnnual || f.financialExposure || 0,
        f.createdAt || now,
        now,
      ],
    );
    return { success: true, id: res.rows[0]?.id || id };
  });

export const updateFindingStatus = createServerFn({ method: "POST" })
  .validator((d: { id: string; status: any; notes?: string; actor?: string }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const existingRes = await query("SELECT * FROM operational_findings WHERE id = $1 AND organization_id = $2", [data.id, ctx.organizationId]);
    if (existingRes.rowCount === 0) throw new Error("Finding not found");
    const existing = existingRes.rows[0];

    const auditHistory = Array.isArray(existing.auditHistory) ? [...existing.auditHistory] : [];
    auditHistory.push(createAuditEntry(
      data.actor || ctx.user.email || "Operations Lead",
      `Lifecycle status transitioned to ${data.status}`,
      data.notes || `Updated via Attention Queue follow-through`,
      "status",
      existing.status,
      data.status
    ));

    await query(
      `UPDATE operational_findings SET status = $1, audit_history = $2, updated_at = $3 WHERE id = $4 AND organization_id = $5`,
      [data.status, JSON.stringify(auditHistory), new Date().toISOString(), data.id, ctx.organizationId]
    );

    return { success: true };
  });

export const recordFindingOutcomeAndLearning = createServerFn({ method: "POST" })
  .validator((d: {
    id: string;
    actualOutcome: string;
    outcomeVariancePercent?: number;
    validationStatus: any;
    learningGenerated: string;
    policyOrRuleUpdate?: string;
  }) => d)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const existingRes = await query("SELECT * FROM operational_findings WHERE id = $1 AND organization_id = $2", [data.id, ctx.organizationId]);
    if (existingRes.rowCount === 0) throw new Error("Finding not found");
    const existing = existingRes.rows[0];

    const auditHistory = Array.isArray(existing.auditHistory) ? [...existing.auditHistory] : [];
    auditHistory.push(createAuditEntry(
      ctx.user.email || "Executive Reviewer",
      `Outcome Validated & Institutional Learning Recorded`,
      `Validation: ${data.validationStatus}. Variance: ${data.outcomeVariancePercent || 0}%. Policy: ${data.policyOrRuleUpdate || 'Standard Operating Procedure updated.'}`,
    ));

    const milestones = Array.isArray(existing.milestones) ? [...existing.milestones] : createMilestonesForFinding();
    if (data.validationStatus === "VALIDATED" || data.validationStatus === "PARTIALLY_VALIDATED") {
      const m60 = milestones.find((m: any) => m.targetDay === 60);
      if (m60) {
        m60.status = "COMPLETED";
        m60.evidenceNotes = `Outcome confirmed: ${data.actualOutcome}`;
      }
      const m90 = milestones.find((m: any) => m.targetDay === 90);
      if (m90 && data.learningGenerated) {
        m90.status = "COMPLETED";
        m90.evidenceNotes = `Learnings codified: ${data.learningGenerated}`;
      }
    }

    const nextStatus = data.validationStatus === "VALIDATED" ? "LEARNED" : "OUTCOME_PENDING";

    await query(
      `UPDATE operational_findings SET
        actual_outcome = $1,
        outcome_variance_percent = $2,
        validation_status = $3,
        learning_generated = $4,
        policy_or_rule_update = $5,
        status = $6,
        audit_history = $7,
        milestones = $8,
        updated_at = $9
      WHERE id = $10 AND organization_id = $11`,
      [
        data.actualOutcome,
        data.outcomeVariancePercent || 0,
        data.validationStatus,
        data.learningGenerated,
        data.policyOrRuleUpdate || "",
        nextStatus,
        JSON.stringify(auditHistory),
        JSON.stringify(milestones),
        new Date().toISOString(),
        data.id,
        ctx.organizationId,
      ]
    );

    return { success: true };
  });

export const recordDecisionLedgerEntry = createServerFn({ method: "POST" })
  .validator((d: any) => d as DecisionLedgerEntry)
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    if (!ctx) throw new Error("Unauthenticated");

    const decisionId = data.decisionId || `DEC-${Date.now().toString().slice(-6)}`;
    const now = data.timestamp || new Date().toISOString();

    await query(
      `INSERT INTO decision_ledger (
        decision_id, organization_id, timestamp, decision, process_context,
        decision_owner, process_owner, decision_authority, authority_level_boundary,
        evidence_available, evidence_source, conditions_required, conditions_satisfied,
        policy_governance_rule, risk_at_decision_time, financial_exposure_at_decision_time,
        authorized_action, actual_action_taken, intervention_window, outcome,
        evidence_of_outcome, validation_status, confidence, exception_override,
        override_reason, organizational_learning, follow_up_reassessment, domain, is_demo_data,
        historical_snapshot
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30
      )`,
      [
        decisionId,
        ctx.organizationId,
        now,
        data.decision,
        data.processContext,
        data.decisionOwner,
        data.processOwner,
        data.decisionAuthority,
        data.authorityLevelBoundary,
        JSON.stringify(data.evidenceAvailable || []),
        data.evidenceSource,
        JSON.stringify(data.conditionsRequired || []),
        JSON.stringify(data.conditionsSatisfied || []),
        data.policyGovernanceRule,
        data.riskAtDecisionTime,
        Number(data.financialExposureAtDecisionTime) || 0,
        data.authorizedAction,
        data.actualActionTaken,
        data.interventionWindow,
        data.outcome || "",
        data.evidenceOfOutcome || "",
        data.validationStatus || "ESTIMATED",
        data.confidence || "HIGH",
        Boolean(data.exceptionOverride),
        data.overrideReason || "",
        data.organizationalLearning || "",
        data.followUpReassessment || "",
        data.domain || "Enterprise",
        Boolean(data.isDemoData),
        JSON.stringify(data.historicalSnapshot || {}),
      ]
    );

    return { success: true, decisionId };
  });

export const updateDecisionLedgerOutcome = createServerFn({ method: "POST" })
  .validator((d: any) => d as { decisionId: string; outcome: string; evidenceOfOutcome: string; validationStatus: string; organizationalLearning?: string })
  .handler(async ({ data }) => {
    const ctx = await getAuthenticatedContext();
    const orgId = ctx?.organizationId || "default-org";

    await query(
      `UPDATE decision_ledger SET
        outcome = $1,
        evidence_of_outcome = $2,
        validation_status = $3,
        organizational_learning = COALESCE($4, organizational_learning),
        updated_at = $5
      WHERE decision_id = $6 AND organization_id = $7`,
      [
        data.outcome,
        data.evidenceOfOutcome,
        data.validationStatus,
        data.organizationalLearning || null,
        new Date().toISOString(),
        data.decisionId,
        orgId,
      ]
    );

    return { success: true };
  });






// ==========================================
// TEAM DOCUMENTS (healthcare cases, custom industry model)
// ==========================================

export const getOrgDocument = createServerFn({ method: "POST" })
  .validator((d: { kind: OrgDocumentKind; token?: string }) => {
    if (!ORG_DOCUMENT_KINDS.includes(d?.kind)) throw new Error("Unknown document.");
    return d;
  })
  .handler(async ({ data }): Promise<any> => {
    const ctx = await getAuthenticatedContext(data.token);
    if (!ctx?.organizationId || ctx.user.email === DEMO_EMAIL) return { canSave: false };
    return { canSave: true, document: await readOrgDocument(ctx.organizationId, data.kind) };
  });

export const saveOrgDocument = createServerFn({ method: "POST" })
  .validator((d: { kind: OrgDocumentKind; payload: any; version: number; token?: string }) => {
    validateOrgDocument(d?.kind, d?.payload);
    if (!Number.isInteger(d.version) || d.version < 0) throw new Error("Invalid version.");
    return d;
  })
  .handler(async ({ data }): Promise<any> => {
    const ctx = await getAuthenticatedContext(data.token);
    if (!ctx?.organizationId) throw new Error("Unauthenticated");
    if (ctx.user.email === DEMO_EMAIL) throw new Error("The shared demo account cannot save.");
    if (data.kind === "ledger") {
      const saved = await readOrgDocument(ctx.organizationId, "ledger");
      // An out-of-date save is refused below; only check one that would replace the current version.
      if (saved.version === data.version) assertLedgerKept((saved.payload ?? []) as OwnLedgerEntry[], data.payload);
    }
    return writeOrgDocument(ctx.organizationId, data.kind, data.payload, data.version, ctx.user.email);
  });
