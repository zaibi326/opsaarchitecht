import { collapseRepeatedLabels } from "./findings/labels";
import { ownershipIssue } from "./ownership-issue";

export interface DbSchema {
  company: {
    name: string;
    headcount: number;
    departments: number;
    analyst: string;
    assessedOn: string;
  };
  diagnostics: Array<{
    id: string;
    title: string;
    question: string;
    captured: string[];
    status: "complete" | "partial" | "open";
  }>;
  workflow_nodes: Array<{
    id: string;
    node_id?: string;
    label: string;
    department?: string;
    layer: "Information Flow" | "Decision Flow" | "Approval Flow";
    x: number;
    y: number;
    flag?: "duplicate" | "no-owner" | "delay" | "none";
    description?: string;
    domain?: string;
  }>;
  workflow_edges: Array<{ id: string; source: string; target: string }>;
  ownership: Array<{
    step: string;
    processOwner: string;
    decisionOwner: string;
    dataOwner: string;
    kpiOwner: string;
    aiOwner: string;
    issue: "none" | "no-owner" | "multiple" | "conflicting" | "missing-accountability";
  }>;
  custom_bottlenecks: Array<{
    id: string;
    title: string;
    category: string;
    impact: string;
    priority: "Critical" | "High" | "Medium";
    rootCause: string;
    recommendation: string;
    resolved: boolean;
  }>;
  remediation_completed: string[];
  bookings?: Array<{
    id: string;
    name: string;
    role: string;
    company: string;
    email: string;
    context: string;
    requestedAt: string;
  }>;
  automations?: Array<{
    id: string;
    name: string;
    triggerType: string;
    actions: any;
    status: string;
    createdAt: string;
  }>;
  operational_findings?: any[];
  decision_ledger?: any[];
}

// Local fallback is memory-only; production persistence uses Supabase (app_state table).
let memoryDb: any = null;
// Durable cloud persistence: serverless isolates lose in-memory/file state,
// which silently destroyed accounts + sessions between requests.
const CLOUD_STATE_ID = "opsarchitect";
let cache: { db: any; at: number } | null = null;
// A dashboard read performs several sequential projections from the same
// document. Keep that snapshot for the full request instead of downloading
// the document again between queries.
const CACHE_TTL_MS = 30_000;
let batchDepth = 0;
let batchDirty = false;
let pendingDb: any = null;

export function clearDbCache() {
  cache = null;
}

// Groups many writes into a single cloud round-trip. Without this, flows like
// signup (30+ sequential writes) take many seconds and appear to hang.
export async function runBatched<T>(fn: () => Promise<T>): Promise<T> {
  if (batchDepth === 0) clearDbCache();
  batchDepth++;
  try {
    return await fn();
  } finally {
    batchDepth--;
    if (batchDepth === 0 && batchDirty) {
      batchDirty = false;
      // Use the pending snapshot, not `cache`: handlers may call
      // clearDbCache() inside the batch, which would otherwise drop the write.
      const toWrite = pendingDb ?? cache?.db;
      pendingDb = null;
      if (toWrite) await writeCloudDb(toWrite);
      cache = null;
    }
  }
}

export async function getAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("cloud env missing");
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function readCloudDb(): Promise<any | null> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.db;
  try {
    const admin = await getAdmin();
    const { data, error } = await admin
      .from("app_state")
      .select("data")
      .eq("id", CLOUD_STATE_ID)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      const fresh = defaultDbStructure();
      await admin.from("app_state").upsert({ id: CLOUD_STATE_ID, data: fresh });
      cache = { db: fresh, at: Date.now() };
      return fresh;
    }
    const db = { ...defaultDbStructure(), ...(data.data || {}) };
    cache = { db, at: Date.now() };
    return db;
  } catch (e: any) {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("DATABASE: cloud state temporarily unavailable (" + e?.message + ").");
      throw e;
    }
    console.warn("DATABASE: cloud environment unavailable. Using local fallback.");
    return null;
  }
}

async function writeCloudDb(db: any): Promise<boolean> {
  cache = { db, at: Date.now() };
  try {
    const admin = await getAdmin();
    const { error } = await admin
      .from("app_state")
      .upsert({ id: CLOUD_STATE_ID, data: db, updated_at: new Date().toISOString() });
    if (error) throw error;
    return true;
  } catch (e: any) {
    console.warn("DATABASE: cloud state write failed (" + e?.message + ").");
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) throw e;
    return false;
  }
}

export function defaultDbStructure() {
  return {
      users: [],
      organizations: [],
      user_organizations: [],
      sessions: [],
      diagnostics: [],
      workflow_nodes: [],
      workflow_edges: [],
      ownership: [],
      bottlenecks: [],
      remediation_completed: [],
      bookings: [],
      automations: [],
      automation_runs: [],
      hospitality_operational_data: [],
      hospitality_real_decisions: [],
      hospitality_scenarios: [],
      hospitality_traces: [],
      hospitality_fingerprints: [],
      hospitality_feedback: [],
      operational_interventions: [],
      operational_evidence: [],
      operational_decision_audits: [],
      operational_findings: [],
      decision_ledger: [],
      hospitality_alert_clusters: [],
      hospitality_override_tracking: [],
      hospitality_conflict_deadlocks: [],
      hospitality_governance_configs: [],
  };
}

function readJsonDb(): any {
  if (!memoryDb) memoryDb = defaultDbStructure();
  return memoryDb;
}

async function saveJsonDb(data: any) {
  memoryDb = data;
  if (batchDepth > 0 && process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    cache = { db: data, at: Date.now() };
    pendingDb = data;
    batchDirty = true;
    return;
  }
  if (await writeCloudDb(data)) { return; }
}

async function queryJson(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
  const cleanSql = text.trim();
  // The whole state is one document, so a write made from a stale snapshot would
  // undo changes made by another server instance. Always write from a fresh read.
  if (batchDepth === 0 && !cleanSql.toUpperCase().startsWith("SELECT")) clearDbCache();
  const db = (await readCloudDb()) ?? readJsonDb();

  // 1. SELECT Dispatcher
  if (cleanSql.toUpperCase().startsWith("SELECT")) {
    const tableMatch = cleanSql.match(/FROM\s+(\w+)/i);
    if (tableMatch) {
      const tableName = tableMatch[1].toLowerCase();

      // Custom session + user join lookup
      if (cleanSql.includes("FROM sessions s JOIN users u")) {
        let sess: any;
        if (params.length > 0 && params[0]) {
          sess = db.sessions.find((s: any) => s.id === params[0]);
        }
        if (!sess) return { rows: [], rowCount: 0 };
        const u = db.users.find((x: any) => x.id === sess.user_id);
        if (!u) return { rows: [], rowCount: 0 };
        return {
          rows: [
            {
              user_id: sess.user_id,
              expires_at: sess.expires_at,
              email: u.email,
              role: u.role,
            },
          ],
          rowCount: 1,
        };
      }

      if (db[tableName]) {
        let rows = db[tableName];

        // Filter organization boundary
        if (cleanSql.includes("organization_id = $1") && tableName !== "users" && tableName !== "sessions") {
          rows = rows.filter((x: any) => x.organization_id === params[0]);
        }

        // Map database columns to standard schema keys
        if (tableName === "diagnostics") {
          rows = rows.map((r: any) => ({
            id: r.section_id,
            status: r.status,
            captured: r.captured,
            title: r.title,
            question: r.question,
          }));
        } else if (tableName === "workflow_nodes") {
          rows = rows.map((r: any) => ({
            id: r.node_id || r.id,
            node_id: r.node_id || r.id,
            label: r.label,
            department: r.department || r.domain || "Sales",
            domain: r.department || r.domain || "Sales",
            x: Number(r.x ?? 100),
            y: Number(r.y ?? 100),
            layer: r.layer,
            flag: r.flag || "none",
            description: r.description || "",
          }));
        } else if (tableName === "workflow_edges") {
          rows = rows.map((r: any) => ({
            id: r.edge_id,
            source: r.source,
            target: r.target,
          }));
        } else if (tableName === "ownership") {
          rows = rows.map((r: any) => ({
            step: r.step,
            processOwner: r.process_owner,
            decisionOwner: r.decision_owner,
            dataOwner: r.data_owner,
            kpiOwner: r.kpi_owner,
            aiOwner: r.ai_owner,
            issue: r.issue,
          }));
        } else if (tableName === "bottlenecks") {
          rows = rows.map((r: any) => ({
            id: r.bottleneck_id,
            title: r.title,
            category: r.category,
            impact: r.impact,
            priority: r.priority,
            rootCause: r.root_cause,
            recommendation: r.recommendation,
            resolved: r.resolved,
          }));
        } else if (tableName === "remediation_completed") {
          rows = rows.map((r: any) => ({ item_name: r.item_name }));
        } else if (tableName === "bookings") {
          rows = rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            email: r.email,
            role: r.role,
            company: r.company,
            context: r.context,
            requestedAt: r.requested_at,
          }));
        } else if (tableName === "automations") {
          rows = rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            organization_id: r.organization_id,
            triggerType: r.trigger_type,
            // Older rows hold the action list as a JSON string.
            actions: typeof r.actions === "string" ? JSON.parse(r.actions) : r.actions,
            status: r.status,
            createdAt: r.created_at,
          }));
        } else if (tableName === "hospitality_operational_data") {
          rows = rows
            .map((r: any) => ({
              id: r.id,
              datasetType: r.dataset_type,
              format: r.format,
              payload: r.payload,
              recordCount: r.record_count,
              importedAt: r.imported_at,
            }))
            .reverse();
        } else if (tableName === "automation_runs") {
          if (cleanSql.includes("automation_id = $2")) rows = rows.filter((r: any) => r.automation_id === params[1]);
          rows = rows
            .map((r: any) => ({
              id: r.id,
              status: r.status,
              payload: r.payload,
              result: r.result,
              createdAt: r.created_at,
            }))
            .reverse()
            .slice(0, 50);
        } else if (tableName === "operational_findings") {
          rows = rows.map((r: any) => ({
            id: r.id,
            organizationId: r.organization_id || r.organizationId,
            organization_id: r.organization_id || r.organizationId,
            sourceEvidence: collapseRepeatedLabels(r.source_evidence || r.sourceEvidence || ""),
            source_evidence: collapseRepeatedLabels(r.source_evidence || r.sourceEvidence || ""),
            operatingContext: r.operating_context || r.operatingContext || "Core Enterprise",
            operating_context: r.operating_context || r.operatingContext || "Core Enterprise",
            process: collapseRepeatedLabels(r.process || ""),
            signal: collapseRepeatedLabels(r.signal || ""),
            category: r.category || "UNCLEAR_AUTHORITY",
            severity: r.severity || "High",
            businessImpact: collapseRepeatedLabels(r.business_impact || r.businessImpact || ""),
            business_impact: collapseRepeatedLabels(r.business_impact || r.businessImpact || ""),
            owner: r.owner || "—",
            decisionOwner: r.decision_owner || r.decisionOwner || "—",
            decision_owner: r.decision_owner || r.decisionOwner || "—",
            decisionRight: collapseRepeatedLabels(r.decision_right || r.decisionRight || "—"),
            decision_right: collapseRepeatedLabels(r.decision_right || r.decisionRight || "—"),
            requiredAction: r.required_action || r.requiredAction || "",
            required_action: r.required_action || r.requiredAction || "",
            status: r.status || "OPEN",
            dueDate: r.due_date || r.dueDate || "",
            due_date: r.due_date || r.dueDate || "",
            escalationState: typeof r.escalation_state === "string" ? JSON.parse(r.escalation_state) : r.escalation_state || r.escalationState || { isEscalated: false },
            escalation_state: typeof r.escalation_state === "string" ? JSON.parse(r.escalation_state) : r.escalation_state || r.escalationState || { isEscalated: false },
            targetOutcome: r.target_outcome || r.targetOutcome || "",
            target_outcome: r.target_outcome || r.targetOutcome || "",
            actualOutcome: r.actual_outcome || r.actualOutcome || "",
            actual_outcome: r.actual_outcome || r.actualOutcome || "",
            outcomeVariancePercent: r.outcome_variance_percent !== undefined ? Number(r.outcome_variance_percent) : r.outcomeVariancePercent || 0,
            outcome_variance_percent: r.outcome_variance_percent !== undefined ? Number(r.outcome_variance_percent) : r.outcomeVariancePercent || 0,
            validationStatus: r.validation_status || r.validationStatus || "NOT_STARTED",
            validation_status: r.validation_status || r.validationStatus || "NOT_STARTED",
            learningGenerated: r.learning_generated || r.learningGenerated || "",
            learning_generated: r.learning_generated || r.learningGenerated || "",
            policyOrRuleUpdate: r.policy_or_rule_update || r.policyOrRuleUpdate || "",
            policy_or_rule_update: r.policy_or_rule_update || r.policyOrRuleUpdate || "",
            auditHistory: typeof r.audit_history === "string" ? JSON.parse(r.audit_history) : r.audit_history || r.auditHistory || [],
            audit_history: typeof r.audit_history === "string" ? JSON.parse(r.audit_history) : r.audit_history || r.auditHistory || [],
            milestones: typeof r.milestones === "string" ? JSON.parse(r.milestones) : r.milestones || [],
            sourceBottleneckId: r.source_bottleneck_id || r.sourceBottleneckId,
            source_bottleneck_id: r.source_bottleneck_id || r.sourceBottleneckId,
            sourceOwnershipStep: r.source_ownership_step || r.sourceOwnershipStep,
            source_ownership_step: r.source_ownership_step || r.sourceOwnershipStep,
            costOfInactionAnnual: r.cost_of_inaction_annual !== undefined ? Number(r.cost_of_inaction_annual) : r.costOfInactionAnnual !== undefined ? Number(r.costOfInactionAnnual) : 0,
            cost_of_inaction_annual: r.cost_of_inaction_annual !== undefined ? Number(r.cost_of_inaction_annual) : r.costOfInactionAnnual !== undefined ? Number(r.costOfInactionAnnual) : 0,
            financial_exposure: r.cost_of_inaction_annual !== undefined ? Number(r.cost_of_inaction_annual) : r.financial_exposure || 0,
            financialExposure: r.cost_of_inaction_annual !== undefined ? Number(r.cost_of_inaction_annual) : r.financialExposure || 0,
            createdAt: r.created_at || r.createdAt || new Date().toISOString(),
            created_at: r.created_at || r.createdAt || new Date().toISOString(),
            updatedAt: r.updated_at || r.updatedAt || new Date().toISOString(),
            updated_at: r.updated_at || r.updatedAt || new Date().toISOString(),
          }));
        } else if (tableName === "decision_ledger") {
          rows = rows.map((r: any) => ({
            id: r.id || r.decision_id || r.decisionId,
            decisionId: r.decision_id || r.decisionId || r.id,
            decision_id: r.decision_id || r.decisionId || r.id,
            timestamp: r.timestamp || r.created_at || new Date().toISOString(),
            decision: r.decision || "",
            processContext: r.process_context || r.processContext || "",
            process_context: r.process_context || r.processContext || "",
            decisionOwner: r.decision_owner || r.decisionOwner || "",
            decision_owner: r.decision_owner || r.decisionOwner || "",
            processOwner: r.process_owner || r.processOwner || "",
            process_owner: r.process_owner || r.processOwner || "",
            decisionAuthority: r.decision_authority || r.decisionAuthority || "",
            decision_authority: r.decision_authority || r.decisionAuthority || "",
            authorityLevelBoundary: r.authority_level_boundary || r.authorityLevelBoundary || "",
            authority_level_boundary: r.authority_level_boundary || r.authorityLevelBoundary || "",
            evidenceAvailable: typeof r.evidence_available === "string" ? JSON.parse(r.evidence_available) : r.evidence_available || r.evidenceAvailable || [],
            evidence_available: typeof r.evidence_available === "string" ? JSON.parse(r.evidence_available) : r.evidence_available || r.evidenceAvailable || [],
            evidenceSource: r.evidence_source || r.evidenceSource || "",
            evidence_source: r.evidence_source || r.evidenceSource || "",
            conditionsRequired: typeof r.conditions_required === "string" ? JSON.parse(r.conditions_required) : r.conditions_required || r.conditionsRequired || [],
            conditions_required: typeof r.conditions_required === "string" ? JSON.parse(r.conditions_required) : r.conditions_required || r.conditionsRequired || [],
            conditionsSatisfied: typeof r.conditions_satisfied === "string" ? JSON.parse(r.conditions_satisfied) : r.conditions_satisfied || r.conditionsSatisfied || [],
            conditions_satisfied: typeof r.conditions_satisfied === "string" ? JSON.parse(r.conditions_satisfied) : r.conditions_satisfied || r.conditionsSatisfied || [],
            policyGovernanceRule: r.policy_governance_rule || r.policyGovernanceRule || "",
            policy_governance_rule: r.policy_governance_rule || r.policyGovernanceRule || "",
            riskAtDecisionTime: r.risk_at_decision_time || r.riskAtDecisionTime || "",
            risk_at_decision_time: r.risk_at_decision_time || r.riskAtDecisionTime || "",
            financialExposureAtDecisionTime: Number(r.financial_exposure_at_decision_time ?? r.financialExposureAtDecisionTime ?? 0),
            financial_exposure_at_decision_time: Number(r.financial_exposure_at_decision_time ?? r.financialExposureAtDecisionTime ?? 0),
            authorizedAction: r.authorized_action || r.authorizedAction || "",
            authorized_action: r.authorized_action || r.authorizedAction || "",
            actualActionTaken: r.actual_action_taken || r.actualActionTaken || "",
            actual_action_taken: r.actual_action_taken || r.actualActionTaken || "",
            interventionWindow: r.intervention_window || r.interventionWindow || "",
            intervention_window: r.intervention_window || r.interventionWindow || "",
            outcome: r.outcome || "",
            evidenceOfOutcome: r.evidence_of_outcome || r.evidenceOfOutcome || "",
            evidence_of_outcome: r.evidence_of_outcome || r.evidenceOfOutcome || "",
            validationStatus: r.validation_status || r.validationStatus || "ESTIMATED",
            validation_status: r.validation_status || r.validationStatus || "ESTIMATED",
            confidence: r.confidence || "HIGH",
            exceptionOverride: Boolean(r.exception_override ?? r.exceptionOverride),
            exception_override: Boolean(r.exception_override ?? r.exceptionOverride),
            overrideReason: r.override_reason || r.overrideReason || "",
            override_reason: r.override_reason || r.overrideReason || "",
            organizationalLearning: r.organizational_learning || r.organizationalLearning || "",
            organizational_learning: r.organizational_learning || r.organizationalLearning || "",
            followUpReassessment: r.follow_up_reassessment || r.followUpReassessment || "",
            follow_up_reassessment: r.follow_up_reassessment || r.followUpReassessment || "",
            domain: r.domain || "Enterprise",
            isDemoData: Boolean(r.is_demo_data ?? r.isDemoData),
            is_demo_data: Boolean(r.is_demo_data ?? r.isDemoData),
            historicalSnapshot: typeof r.historical_snapshot === "string" ? JSON.parse(r.historical_snapshot) : r.historical_snapshot || r.historicalSnapshot || {},
            organizationId: r.organization_id || r.organizationId || "",
            organization_id: r.organization_id || r.organizationId || "",
          }));
        }

        // Custom filter checks
        if (cleanSql.includes("organization_id = $1 AND item_name = $2")) {
          rows = rows.filter((x: any) => x.item_name === params[1]);
        } else if (cleanSql.includes("organization_id = $1 AND section_id = $2")) {
          rows = rows.filter((x: any) => (x.id || x.section_id) === params[1]);
        } else if (cleanSql.includes("organization_id = $1 AND node_id = $2")) {
          rows = rows.filter((x: any) => (x.id || x.node_id) === params[1]);
        } else if (cleanSql.includes("organization_id = $1 AND bottleneck_id = $2")) {
          rows = rows.filter((x: any) => (x.id || x.bottleneck_id) === params[1]);
        } else if (cleanSql.includes("organization_id = $1 AND step = $2")) {
          rows = rows.filter((x: any) => x.step === params[1]);
        } else if (cleanSql.includes("organization_id = $1 AND id = $2")) {
          rows = rows.filter((x: any) => x.id === params[1]);
        } else if (cleanSql.includes("WHERE email = $1")) {
          rows = rows.filter((x: any) => x.email.toLowerCase() === params[0].toLowerCase());
        } else if (cleanSql.includes("WHERE user_id = $1")) {
          rows = rows.filter((x: any) => x.user_id === params[0]);
        } else if (cleanSql.includes("WHERE id = $1")) {
          rows = rows.filter((x: any) => x.id === params[0]);
        }

        return { rows, rowCount: rows.length };
      }
      return { rows: [], rowCount: 0 };
    }
    return { rows: [], rowCount: 0 };
  }

  // 2. DELETE Dispatcher
  if (cleanSql.toUpperCase().startsWith("DELETE")) {
    const tableMatch = cleanSql.match(/FROM\s+(\w+)/i);
    if (tableMatch) {
      const tableName = tableMatch[1].toLowerCase();
      if (db[tableName]) {
        if (cleanSql.includes("organization_id = $1 AND section_id = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && x.section_id === params[1]),
          );
        } else if (cleanSql.includes("organization_id = $1 AND step = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && x.step === params[1]),
          );
        } else if (cleanSql.includes("organization_id = $1 AND bottleneck_id = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && x.bottleneck_id === params[1]),
          );
        } else if (cleanSql.includes("organization_id = $1 AND item_name = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && x.item_name === params[1]),
          );
        } else if (cleanSql.includes("organization_id = $1 AND node_id = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && (x.node_id === params[1] || x.id === params[1])),
          );
        } else if (cleanSql.includes("organization_id = $1 AND department = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && (x.department || "Sales") === params[1]),
          );
        } else if (cleanSql.includes("organization_id = $1 AND (source = $2 OR target = $2)")) {
          db[tableName] = db[tableName].filter(
            (x: any) =>
              !(
                x.organization_id === params[0] &&
                (x.source === params[1] || x.target === params[1])
              ),
          );
        } else if (cleanSql.includes("organization_id = $1 AND id = $2")) {
          db[tableName] = db[tableName].filter(
            (x: any) => !(x.organization_id === params[0] && x.id === params[1]),
          );
        } else if (cleanSql.includes("WHERE id = $1")) {
          db[tableName] = db[tableName].filter((x: any) => x.id !== params[0]);
        } else if (cleanSql.includes("organization_id = $1")) {
          db[tableName] = db[tableName].filter((x: any) => x.organization_id !== params[0]);
        }
        await saveJsonDb(db);
        return { rows: [], rowCount: 1 };
      }
    }
  }

  // 3. UPDATE Dispatcher
  if (cleanSql.toUpperCase().startsWith("UPDATE")) {
    const tableMatch = cleanSql.match(/UPDATE\s+(\w+)/i);
    if (tableMatch) {
      const tableName = tableMatch[1].toLowerCase();
      if (tableName === "organizations") {
        // Generic SET parser: supports literals and $n placeholders, WHERE id = $n
        const setPart = cleanSql.slice(
          cleanSql.toUpperCase().indexOf(" SET ") + 5,
          cleanSql.toUpperCase().lastIndexOf(" WHERE "),
        );
        const whereMatch = cleanSql.match(/WHERE\s+id\s*=\s*\$(\d+)/i);
        const orgId = whereMatch ? params[Number(whereMatch[1]) - 1] : params[params.length - 1];
        const idx = db.organizations.findIndex((x: any) => x.id === orgId);
        if (idx !== -1) {
          for (const assign of setPart.split(/,(?![^(]*\))/)) {
            const m = assign.match(/^\s*(\w+)\s*=\s*(.+?)\s*$/);
            if (!m) continue;
            const col = m[1];
            const raw = m[2];
            let value: any;
            if (/^\$\d+$/.test(raw)) value = params[Number(raw.slice(1)) - 1];
            else if (/^'.*'$/.test(raw)) value = raw.slice(1, -1);
            else if (/^-?\d+(\.\d+)?$/.test(raw)) value = Number(raw);
            else value = raw;
            db.organizations[idx][col] = value;
          }
        }
      } else if (tableName === "bottlenecks") {

        const idx = db.bottlenecks.findIndex(
          (x: any) => x.organization_id === params[0] && x.bottleneck_id === params[1],
        );
        if (idx !== -1) {
          if (cleanSql.includes("resolved = NOT resolved")) {
            db.bottlenecks[idx].resolved = !db.bottlenecks[idx].resolved;
          } else if (cleanSql.includes("resolved = TRUE")) {
            db.bottlenecks[idx].resolved = true;
          }
        }
      } else if (tableName === "automations") {
        const idx = db.automations.findIndex(
          (x: any) => x.organization_id === params[1] && x.id === params[2],
        );
        if (idx !== -1) {
          db.automations[idx].status = params[0];
        }
      } else if (tableName === "automation_runs") {
        const run = db.automation_runs.find((x: any) => x.id === params[2]);
        if (run) {
          run.status = params[0];
          run.result = params[1];
        }
      } else if (tableName === "ownership") {
        const fieldMatch = cleanSql.match(/SET\s+(\w+)\s*=/i);
        if (fieldMatch) {
          const field = fieldMatch[1];
          const idx = db.ownership.findIndex(
            (x: any) => x.organization_id === params[1] && x.step === params[2],
          );
          if (idx !== -1) {
            db.ownership[idx][field] = params[0];
            const row = db.ownership[idx];
            if (field === "process_owner") row.responsible = params[0];
            if (field === "decision_owner") row.accountable = params[0];
            row.issue = ownershipIssue({
              processOwner: row.process_owner,
              decisionOwner: row.decision_owner,
              dataOwner: row.data_owner,
              kpiOwner: row.kpi_owner,
            });
          }
        }
      } else if (tableName === "operational_findings") {
        if (!db.operational_findings) db.operational_findings = [];
        const setMatch = cleanSql.match(/\bSET\s+/i);
        const whereMatch = cleanSql.match(/\bWHERE\s+/i);
        const setStart = setMatch ? setMatch.index! + setMatch[0].length : 0;
        const whereStart = whereMatch ? whereMatch.index! : cleanSql.length;
        const setPart = cleanSql.slice(setStart, whereStart);

        const idMatch = cleanSql.match(/\bid\s*=\s*(\$\d+|'[^']*'|[\w-]+)/i);
        let targetId = "";
        if (idMatch) {
          const raw = idMatch[1];
          if (/^\$\d+$/.test(raw)) targetId = params[Number(raw.slice(1)) - 1];
          else if (/^'.*'$/.test(raw)) targetId = raw.slice(1, -1);
          else targetId = raw;
        }

        const orgMatch = cleanSql.match(/\borganization_id\s*=\s*(\$\d+|'[^']*'|[\w-]+)/i);
        let targetOrg = "";
        if (orgMatch) {
          const raw = orgMatch[1];
          if (/^\$\d+$/.test(raw)) targetOrg = params[Number(raw.slice(1)) - 1];
          else if (/^'.*'$/.test(raw)) targetOrg = raw.slice(1, -1);
          else targetOrg = raw;
        }

        const idx = db.operational_findings.findIndex(
          (x: any) => x.id === targetId && (!targetOrg || x.organization_id === targetOrg),
        );
        if (idx !== -1) {
          for (const assign of setPart.split(/,(?![^(]*\))/)) {
            const m = assign.trim().match(/^(\w+)\s*=\s*([\s\S]+)$/);
            if (!m) continue;
            const col = m[1].trim();
            const raw = m[2].trim();
            let value: any;
            if (/^\$\d+$/.test(raw)) value = params[Number(raw.slice(1)) - 1];
            else if (/^'.*'$/.test(raw)) value = raw.slice(1, -1);
            else if (/^-?\d+(\.\d+)?$/.test(raw)) value = Number(raw);
            else value = raw;
            if (["escalation_state", "audit_history", "milestones"].includes(col) && typeof value === "string") {
              try { value = JSON.parse(value); } catch {}
            }
            db.operational_findings[idx][col] = value;
            if (col === "actual_outcome") db.operational_findings[idx].actualOutcome = value;
            if (col === "actualOutcome") db.operational_findings[idx].actual_outcome = value;
            if (col === "outcome_variance_percent") db.operational_findings[idx].outcomeVariancePercent = value;
            if (col === "outcomeVariancePercent") db.operational_findings[idx].outcome_variance_percent = value;
            if (col === "validation_status") db.operational_findings[idx].validationStatus = value;
            if (col === "validationStatus") db.operational_findings[idx].validation_status = value;
            if (col === "learning_generated") db.operational_findings[idx].learningGenerated = value;
            if (col === "learningGenerated") db.operational_findings[idx].learning_generated = value;
            if (col === "policy_or_rule_update") db.operational_findings[idx].policyOrRuleUpdate = value;
            if (col === "policyOrRuleUpdate") db.operational_findings[idx].policy_or_rule_update = value;
          }
          db.operational_findings[idx].updated_at = new Date().toISOString();
        }
      }
      await saveJsonDb(db);
      return { rows: [], rowCount: 1 };
    }
  }

  // 4. INSERT Dispatcher
  if (cleanSql.toUpperCase().startsWith("INSERT")) {
    const tableMatch = cleanSql.match(/INSERT\s+INTO\s+(\w+)/i);
    if (tableMatch) {
      const tableName = tableMatch[1].toLowerCase();

      if (tableName === "users") {
        let id = `u-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        let email = params[0];
        let password_hash = params[1];
        let role = "User";

        if (cleanSql.includes("(id, email, password_hash")) {
          id = params[0];
          email = params[1];
          password_hash = params[2];
        }

        const user = {
          id,
          email,
          password_hash,
          role,
          created_at: new Date().toISOString(),
        };
        db.users.push(user);
        await saveJsonDb(db);
        return { rows: [{ id, email: user.email, role: user.role }], rowCount: 1 };
      }

      if (tableName === "organizations") {
        const id = `org-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        // Column order in the INSERT determines which params map where.
        const colsMatch = cleanSql.match(/INSERT\s+INTO\s+organizations\s*\(([^)]+)\)/i);
        const valsMatch = cleanSql.match(/VALUES\s*\(([^)]+)\)/i);
        const org: any = {
          id,
          name: "",
          headcount: 0,
          departments: 0,
          analyst: "Analyst Desk",
          assessed_on: "",
        };
        if (colsMatch && valsMatch) {
          const cols = colsMatch[1].split(",").map((c) => c.trim());
          const vals = valsMatch[1].split(",").map((v) => v.trim());
          cols.forEach((col, i) => {
            const raw = vals[i];
            if (raw === undefined) return;
            if (/^\$\d+$/.test(raw)) org[col] = params[Number(raw.slice(1)) - 1];
            else if (/^'.*'$/.test(raw)) org[col] = raw.slice(1, -1);
            else if (/^-?\d+(\.\d+)?$/.test(raw)) org[col] = Number(raw);
          });
        } else {
          org.name = params[0];
          org.assessed_on = params[1];
        }
        org.headcount = Number(org.headcount) || 0;
        org.departments = Number(org.departments) || 0;
        db.organizations.push(org);
        await saveJsonDb(db);
        return { rows: [{ id, name: org.name }], rowCount: 1 };
      }


      if (tableName === "user_organizations") {
        db.user_organizations.push({
          user_id: params[0],
          organization_id: params[1],
          role: "Owner",
        });
        await saveJsonDb(db);
        return { rows: [], rowCount: 1 };
      }

      if (tableName === "sessions") {
        db.sessions.push({ id: params[0], user_id: params[1], expires_at: params[2] });
        await saveJsonDb(db);
        return { rows: [], rowCount: 1 };
      }

      if (tableName === "diagnostics") {
        const idx = db.diagnostics.findIndex(
          (x: any) => x.organization_id === params[0] && x.section_id === params[1],
        );
        const row = {
          title: params[4] ?? db.diagnostics[idx]?.title,
          question: params[5] ?? db.diagnostics[idx]?.question,
          organization_id: params[0],
          section_id: params[1],
          captured: params[2],
          status: params[3],
          updated_at: new Date().toISOString(),
        };
        if (idx !== -1) {
          if (!cleanSql.includes("DO NOTHING")) db.diagnostics[idx] = row;
        } else {
          db.diagnostics.push(row);
        }
      } else if (tableName === "ownership") {
        const idx = db.ownership.findIndex(
          (x: any) => x.organization_id === params[0] && x.step === params[1],
        );
        const row = {
          organization_id: params[0],
          step: params[1],
          process_owner: params[2],
          decision_owner: params[3],
          data_owner: params[4],
          kpi_owner: params[5],
          ai_owner: params[6],
          issue: params[7],
        };
        if (idx !== -1) {
          if (!cleanSql.includes("DO NOTHING")) db.ownership[idx] = row;
        } else {
          db.ownership.push(row);
        }
      } else if (tableName === "workflow_nodes") {
        const colsMatch = cleanSql.match(/INSERT\s+INTO\s+workflow_nodes\s*\(([^)]+)\)/i);
        const valsMatch = cleanSql.match(/VALUES\s*\(([^)]+)\)/i);
        const record: any = {
          organization_id: params[0] || "",
          node_id: params[1] || "",
          id: params[1] || "",
          label: "",
          department: "Sales",
          domain: "Sales",
          x: 100,
          y: 100,
          layer: "Information Flow",
          flag: "none",
          description: "",
        };

        if (colsMatch && valsMatch) {
          const cols = colsMatch[1].split(",").map((c) => c.trim().toLowerCase());
          const rawValues = valsMatch[1].match(/(?:'[^']*'|[^,])+/g) || [];
          cols.forEach((col, idx) => {
            const rawVal = rawValues[idx]?.trim();
            if (rawVal === undefined) return;
            let val: any;
            if (/^\$\d+$/.test(rawVal)) {
              val = params[Number(rawVal.slice(1)) - 1];
            } else if (/^'.*'$/.test(rawVal)) {
              val = rawVal.slice(1, -1);
            } else if (/^-?\d+(\.\d+)?$/.test(rawVal)) {
              val = Number(rawVal);
            } else {
              val = rawVal;
            }

            if (col === "x" || col === "y") {
              record[col] = Number(val ?? 100);
            } else if (col === "domain") {
              record.domain = val;
              record.department = val;
            } else if (col === "department") {
              record.department = val;
              record.domain = val;
            } else {
              record[col] = val;
            }
          });
        } else {
          record.label = params[2] || "";
          record.department = params[3] && typeof params[3] === "string" && !Number(params[3]) ? params[3] : "Sales";
          record.domain = record.department;
          record.x = Number(params[4] ?? params[3] ?? 100);
          record.y = Number(params[5] ?? params[4] ?? 100);
          record.layer = params[6] ?? params[5] ?? "Information Flow";
          record.flag = params[7] ?? params[6] ?? "none";
          record.description = params[8] ?? params[7] ?? "";
        }

        if (!record.department) record.department = record.domain || "Sales";
        if (!record.domain) record.domain = record.department;
        if (!record.node_id) record.node_id = record.id;
        if (!record.id) record.id = record.node_id;

        const existingIdx = db.workflow_nodes.findIndex(
          (x: any) =>
            x.organization_id === record.organization_id &&
            (x.node_id === record.node_id || x.id === record.node_id),
        );
        if (existingIdx !== -1) {
          db.workflow_nodes[existingIdx] = { ...db.workflow_nodes[existingIdx], ...record };
        } else {
          db.workflow_nodes.push(record);
        }
        await saveJsonDb(db);
        return { rows: [record], rowCount: 1 };
      } else if (tableName === "workflow_edges") {
        db.workflow_edges.push({
          organization_id: params[0],
          edge_id: params[1],
          source: params[2],
          target: params[3],
        });
      } else if (tableName === "bottlenecks") {
        db.bottlenecks.push({
          organization_id: params[0],
          bottleneck_id: params[1],
          title: params[2],
          category: params[3],
          impact: params[4],
          priority: params[5],
          root_cause: params[6],
          recommendation: params[7],
          resolved: false,
        });
      } else if (tableName === "remediation_completed") {
        db.remediation_completed.push({ organization_id: params[0], item_name: params[1] });
      } else if (tableName === "bookings") {
        const id = `bk-${Date.now()}`;
        const bk = {
          id,
          organization_id: params[0],
          name: params[1],
          email: params[2],
          role: params[3],
          company: params[4],
          context: params[5],
          requested_at: new Date().toISOString(),
        };
        db.bookings.push(bk);
        await saveJsonDb(db);
        return { rows: [{ id: bk.id, name: bk.name, company: bk.company }], rowCount: 1 };
      } else if (tableName === "automations") {
        // The ID is the webhook address, so it must not be guessable.
        const id = `auto-${crypto.randomUUID()}`;
        db.automations.push({
          id,
          organization_id: params[0],
          name: params[1],
          trigger_type: params[2],
          actions: JSON.parse(JSON.stringify(params[3])),
          status: "active",
          created_at: new Date().toISOString(),
        });
        await saveJsonDb(db);
        return { rows: [{ id }], rowCount: 1 };
      } else if (tableName === "automation_runs") {
        const id = `run-${crypto.randomUUID()}`;
        db.automation_runs.push({
          id,
          organization_id: params[0],
          automation_id: params[1],
          status: params[2],
          payload: JSON.parse(JSON.stringify(params[3])),
          result: params[4],
          created_at: new Date().toISOString(),
        });
        await saveJsonDb(db);
        return { rows: [{ id }], rowCount: 1 };
      } else if (tableName === "hospitality_operational_data") {
        const id = `hop-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        db.hospitality_operational_data.push({
          id,
          organization_id: params[0],
          dataset_type: params[1],
          format: params[2],
          payload: typeof params[3] === "string" ? JSON.parse(params[3]) : params[3],
          record_count: params[4] || 0,
          imported_at: new Date().toISOString(),
        });
        await saveJsonDb(db);
        return { rows: [{ id }], rowCount: 1 };
      } else if (tableName === "hospitality_real_decisions") {
        const id = `dec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        db.hospitality_real_decisions.push({
          id,
          organization_id: params[0],
          domain: params[1],
          decision_status: params[2],
          confidence_score: params[3],
          data_quality: typeof params[4] === "string" ? JSON.parse(params[4]) : params[4],
          financial_exposure: typeof params[5] === "string" ? JSON.parse(params[5]) : params[5],
          input_payload: typeof params[6] === "string" ? JSON.parse(params[6]) : params[6],
          output_payload: typeof params[7] === "string" ? JSON.parse(params[7]) : params[7],
          evaluated_at: new Date().toISOString(),
        });
        await saveJsonDb(db);
        return { rows: [{ id }], rowCount: 1 };
      } else if (tableName === "hospitality_feedback") {
        const id = `fb-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        db.hospitality_feedback.push({
          id,
          organization_id: params[0],
          case_id: params[1],
          decision_status: params[2],
          intervention: params[3],
          actual_outcome: params[4],
          financial_variance: params[5] || 0,
          learning_note: params[6] || "",
          created_at: new Date().toISOString(),
        });
        await saveJsonDb(db);
        return { rows: [{ id }], rowCount: 1 };
      } else if (tableName === "operational_interventions") {
        const colsMatch = cleanSql.match(/INSERT\s+INTO\s+operational_interventions\s*\(([^)]+)\)/i);
        const valsMatch = cleanSql.match(/VALUES\s*\(([^)]+)\)/i);
        const recordId = (params && typeof params[0] === "string" && params[0].startsWith("int-")) ? params[0] : `int-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record: any = {
          id: recordId,
          organization_id: "",
          domain: "Enterprise",
          process: "",
          problem: "",
          process_owner: "—",
          decision_owner: "—",
          decision_authority: "—",
          baseline_period: "",
          baseline_value: 0,
          baseline_unit: "",
          intervention_date: new Date().toISOString().split("T")[0],
          action_description: "",
          target_outcome: "",
          target_value: 0,
          current_value: 0,
          previous_value: 0,
          leading_indicators: [],
          lagging_indicators: [],
          operational_signals: [],
          expected_improvement: "",
          risk_consequence: "",
          evidence_sources: [],
          measurement_period: "",
          status: "PLANNED",
          sustainability_status: {},
          estimated_friction_annual: 0,
          observed_friction_reduction: 0,
          validation_verdict: "Not Yet Measured",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        if (colsMatch && valsMatch) {
          const cols = colsMatch[1].split(",").map((c) => c.trim());
          const vals = valsMatch[1].split(",").map((v) => v.trim());
          cols.forEach((col, i) => {
            const raw = vals[i];
            if (raw === undefined) return;
            if (/^\$\d+$/.test(raw)) {
              let val = params[Number(raw.slice(1)) - 1];
              if (typeof val === "string" && (col === "leading_indicators" || col === "lagging_indicators" || col === "operational_signals" || col === "sustainability_status")) {
                try { val = JSON.parse(val); } catch {}
              }
              record[col] = val;
            } else if (/^'.*'$/.test(raw)) {
              record[col] = raw.slice(1, -1);
            } else if (/^-?\d+(\.\d+)?$/.test(raw)) {
              record[col] = Number(raw);
            }
          });
        }

        // Upsert if exists with same ID
        const existingIdx = db.operational_interventions.findIndex((x: any) => x.id === record.id);
        if (existingIdx !== -1) {
          db.operational_interventions[existingIdx] = { ...db.operational_interventions[existingIdx], ...record, updated_at: new Date().toISOString() };
        } else {
          db.operational_interventions.push(record);
        }
        await saveJsonDb(db);
        return { rows: [{ id: record.id }], rowCount: 1 };
      } else if (tableName === "operational_evidence") {
        const colsMatch = cleanSql.match(/INSERT\s+INTO\s+operational_evidence\s*\(([^)]+)\)/i);
        const valsMatch = cleanSql.match(/VALUES\s*\(([^)]+)\)/i);
        const recordId = `evid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record: any = {
          id: recordId,
          organization_id: "",
          intervention_id: "",
          evidence_id: `EVID-${Date.now().toString().slice(-4)}`,
          process: "",
          problem: "",
          owner: "—",
          decision_owner: "—",
          authority: "—",
          baseline: "",
          intervention: "",
          measurement: "",
          outcome: "",
          evidence_source: "",
          measurement_period: "",
          before_value: 0,
          after_value: 0,
          target_value: 0,
          unit: "",
          confidence: "INSUFFICIENT",
          confidence_rationale: "",
          validation_status: "NOT STARTED",
          notes: "",
          created_at: new Date().toISOString(),
        };

        if (colsMatch && valsMatch) {
          const cols = colsMatch[1].split(",").map((c) => c.trim());
          const vals = valsMatch[1].split(",").map((v) => v.trim());
          cols.forEach((col, i) => {
            const raw = vals[i];
            if (raw === undefined) return;
            if (/^\$\d+$/.test(raw)) {
              record[col] = params[Number(raw.slice(1)) - 1];
            } else if (/^'.*'$/.test(raw)) {
              record[col] = raw.slice(1, -1);
            } else if (/^-?\d+(\.\d+)?$/.test(raw)) {
              record[col] = Number(raw);
            }
          });
        }
        db.operational_evidence.push(record);
        await saveJsonDb(db);
        return { rows: [{ id: record.id, evidence_id: record.evidence_id }], rowCount: 1 };
      } else if (tableName === "operational_decision_audits") {
        const recordId = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record: any = {
          id: recordId,
          organization_id: params[0],
          intervention_id: params[1],
          workflow_name: params[2],
          decision_made: Boolean(params[3]),
          made_within_expected_time: Boolean(params[4]),
          correct_authority_involved: Boolean(params[5]),
          required_info_available: Boolean(params[6]),
          exception_encountered: Boolean(params[7]),
          what_happened_after: params[8] || "",
          expected_outcome_occurred: Boolean(params[9]),
          audit_notes: params[10] || "",
          audited_at: new Date().toISOString(),
        };
        db.operational_decision_audits.push(record);
        await saveJsonDb(db);
        return { rows: [{ id: record.id }], rowCount: 1 };
      } else if (tableName === "operational_findings") {
        const colsMatch = cleanSql.match(/INSERT\s+INTO\s+operational_findings\s*\(([^)]+)\)/i);
        const valsMatch = cleanSql.match(/VALUES\s*\(([^)]+)\)/i);
        const recordId = (params && typeof params[0] === "string" && params[0].trim().length > 0)
          ? params[0].trim()
          : `opfind-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record: any = {
          id: recordId,
          organization_id: "",
          source_evidence: "",
          operating_context: "Core Enterprise",
          process: "",
          signal: "",
          category: "UNCLEAR_AUTHORITY",
          severity: "High",
          business_impact: "",
          owner: "—",
          decision_owner: "—",
          decision_right: "—",
          required_action: "",
          status: "OPEN",
          due_date: "",
          escalation_state: { isEscalated: false },
          target_outcome: "",
          actual_outcome: "",
          outcome_variance_percent: 0,
          validation_status: "NOT_STARTED",
          learning_generated: "",
          policy_or_rule_update: "",
          audit_history: [],
          milestones: [],
          source_bottleneck_id: null,
          source_ownership_step: null,
          cost_of_inaction_annual: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        if (colsMatch && valsMatch) {
          const cols = colsMatch[1].split(",").map((c) => c.trim());
          const vals = valsMatch[1].split(",").map((v) => v.trim());
          cols.forEach((col, i) => {
            const raw = vals[i];
            if (raw === undefined) return;
            let val: any;
            if (/^\$\d+$/.test(raw)) {
              val = params[Number(raw.slice(1)) - 1];
            } else if (/^'.*'$/.test(raw)) {
              val = raw.slice(1, -1);
            } else if (/^-?\d+(\.\d+)?$/.test(raw)) {
              val = Number(raw);
            } else {
              val = raw;
            }
            if (["escalation_state", "audit_history", "milestones"].includes(col) && typeof val === "string") {
              try { val = JSON.parse(val); } catch {}
            }
            record[col] = val;
          });
        }

        if (!db.operational_findings) {
          db.operational_findings = [];
        }
        const existingIdx = db.operational_findings.findIndex((x: any) => x.id === record.id);
        if (existingIdx !== -1) {
          db.operational_findings[existingIdx] = { ...db.operational_findings[existingIdx], ...record, updated_at: new Date().toISOString() };
        } else {
          db.operational_findings.push(record);
        }
        await saveJsonDb(db);
        return { rows: [{ id: record.id }], rowCount: 1 };
      } else if (tableName === "decision_ledger") {
        const recordId = (params && typeof params[0] === "string" && params[0].trim().length > 0)
          ? params[0].trim()
          : `DEC-${Date.now().toString().slice(-6)}`;
        
        const record: any = {
          id: recordId,
          decision_id: recordId,
          timestamp: new Date().toISOString(),
          decision: "",
          process_context: "",
          decision_owner: "",
          process_owner: "",
          decision_authority: "",
          authority_level_boundary: "",
          evidence_available: [],
          evidence_source: "",
          conditions_required: [],
          conditions_satisfied: [],
          policy_governance_rule: "",
          risk_at_decision_time: "",
          financial_exposure_at_decision_time: 0,
          authorized_action: "",
          actual_action_taken: "",
          intervention_window: "",
          outcome: "",
          evidence_of_outcome: "",
          validation_status: "ESTIMATED",
          confidence: "HIGH",
          exception_override: false,
          override_reason: "",
          organizational_learning: "",
          follow_up_reassessment: "",
          domain: "Enterprise",
          is_demo_data: false,
          historical_snapshot: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const colsMatch = cleanSql.match(/INSERT\s+INTO\s+decision_ledger\s*\(([^)]+)\)/i);
        const valsMatch = cleanSql.match(/VALUES\s*\(([^)]+)\)/i);
        if (colsMatch && valsMatch) {
          const cols = colsMatch[1].split(",").map((c) => c.trim());
          const vals = valsMatch[1].split(",").map((v) => v.trim());
          cols.forEach((col, i) => {
            const raw = vals[i];
            if (raw === undefined) return;
            let val: any;
            if (/^\$\d+$/.test(raw)) {
              val = params[Number(raw.slice(1)) - 1];
            } else if (/^'.*'$/.test(raw)) {
              val = raw.slice(1, -1);
            } else if (/^-?\d+(\.\d+)?$/.test(raw)) {
              val = Number(raw);
            } else {
              val = raw;
            }
            if (["evidence_available", "conditions_required", "conditions_satisfied", "historical_snapshot"].includes(col) && typeof val === "string") {
              try { val = JSON.parse(val); } catch {}
            }
            record[col] = val;
          });
        }

        if (!db.decision_ledger) {
          db.decision_ledger = [];
        }
        const existingIdx = db.decision_ledger.findIndex((x: any) => (x.decision_id || x.decisionId || x.id) === (record.decision_id || record.id));
        if (existingIdx !== -1) {
          db.decision_ledger[existingIdx] = { ...db.decision_ledger[existingIdx], ...record, updated_at: new Date().toISOString() };
        } else {
          db.decision_ledger.push(record);
        }
        await saveJsonDb(db);
        return { rows: [{ id: record.id, decision_id: record.decision_id }], rowCount: 1 };
      }

      await saveJsonDb(db);
      return { rows: [], rowCount: 1 };
    }
  }

  return { rows: [], rowCount: 0 };
}

export async function query(text: string, params?: unknown[]) {
  const start = Date.now();
  try {
    // The deployed runtime does not support direct TCP PostgreSQL clients.
    // Always use the durable HTTP-backed cloud state adapter instead.
    const result = await queryJson(text, params);
    const duration = Date.now() - start;
    // Never log params: they contain password hashes, session tokens and customer data.
    if (duration > 1000) {
      console.warn(`[DB_SLOW] ${duration}ms: ${text.trim().substring(0, 120)}`);
    }
    return result;
  } catch (error: any) {
    console.error(
      `[DB_ERROR] Error running query: ${error.message} | Query: ${text}`);
    throw error;
  }
}
