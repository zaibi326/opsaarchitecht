import pg from "pg";
import fs from "node:fs";
import path from "node:path";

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
    label: string;
    layer: "Information Flow" | "Decision Flow" | "Approval Flow";
    x: number;
    y: number;
    flag?: "duplicate" | "no-owner" | "delay" | "none";
    description?: string;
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
}

// Lightweight .env file loader for Node context
try {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf-8").split("\n");
    for (const line of lines) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = (match[2] ?? "").trim();
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.substring(1, value.length - 1);
        } else if (value.startsWith("'") && value.endsWith("'")) {
          value = value.substring(1, value.length - 1);
        }
        process.env[key] = value;
      }
    }
  }
} catch {
  // Gracefully fallback
}

const { Pool } = pg;

const connectionString =
  process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/opsarchitect";

// Pool creation must never throw at module scope: the serverless (Worker)
// runtime has no TCP Postgres and a throw here 500s every route.
function createPool(): pg.Pool {
  try {
    return new Pool({
      connectionString,
      ssl: process.env.DATABASE_URL?.includes("sslmode=require")
        ? { rejectUnauthorized: false }
        : false,
    });
  } catch {
    return {
      connect: async () => {
        throw new Error("Postgres unavailable in this runtime");
      },
      query: async () => {
        throw new Error("Postgres unavailable in this runtime");
      },
    } as unknown as pg.Pool;
  }
}

export const pool = createPool();

let usePostgres = false;

// Async function to run PG connection probe
async function probeDatabase() {
  try {
    const client = await pool.connect();
    client.release();
    usePostgres = true;
    console.log("DATABASE: PostgreSQL is connected. Operating in SQL mode.");

    // Trigger auto migrations on PostgreSQL
    const { runMigrations } = await import("./migrations");
    await runMigrations();
  } catch (error: any) {
    console.warn("DATABASE: PostgreSQL not reachable (" + error.message + "). Falling back to local JSON multi-tenant database.");
    usePostgres = false;
  }
}

let probePromise: Promise<void> | null = null;

export function getProbePromise(): Promise<void> {
  if (!probePromise) {
    probePromise = probeDatabase();
  }
  return probePromise;
}

// Trigger probe immediately on load
getProbePromise();

// Local JSON File Database Mock Schema Manager.
// Serverless runtimes have no writable filesystem, so fall back to an
// in-memory store instead of throwing during module init.
let JSON_DB_FILE = "db_multitenant.json";
try {
  JSON_DB_FILE = path.join(process.cwd(), "db_multitenant.json");
} catch {
  // keep relative default
}

let memoryDb: any = null;
let fileDbUsable = true;
// Durable cloud persistence: serverless isolates lose in-memory/file state,
// which silently destroyed accounts + sessions between requests.
const CLOUD_STATE_ID = "opsarchitect";
let cloudUsable = true;
let cache: { db: any; at: number } | null = null;
const CACHE_TTL_MS = 750;
let batchDepth = 0;
let batchDirty = false;

// Groups many writes into a single cloud round-trip. Without this, flows like
// signup (30+ sequential writes) take many seconds and appear to hang.
export async function runBatched<T>(fn: () => Promise<T>): Promise<T> {
  batchDepth++;
  try {
    return await fn();
  } finally {
    batchDepth--;
    if (batchDepth === 0 && batchDirty) {
      batchDirty = false;
      if (cache?.db) await writeCloudDb(cache.db);
    }
  }
}

let _admin: any = null;
async function getAdmin() {
  if (_admin) return _admin;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("cloud env missing");
  const { createClient } = await import("@supabase/supabase-js");
  _admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input: any, init: any) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        return fetch(input, { ...init, headers });
      },
    },
  });
  return _admin;
}

async function readCloudDb(): Promise<any | null> {
  if (!cloudUsable) return null;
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
    console.warn("DATABASE: cloud state unavailable (" + e?.message + "). Using local fallback.");
    cloudUsable = false;
    return null;
  }
}

async function writeCloudDb(db: any): Promise<boolean> {
  if (!cloudUsable) return false;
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
    cloudUsable = false;
    return false;
  }
}

function defaultDbStructure() {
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
  };
}

function initJsonDb() {
  if (!fileDbUsable) return;
  try {
    if (!fs.existsSync(JSON_DB_FILE)) {
      fs.writeFileSync(JSON_DB_FILE, JSON.stringify(defaultDbStructure(), null, 2), "utf-8");
    }
  } catch {
    fileDbUsable = false;
  }
}

try {
  initJsonDb();
} catch {
  fileDbUsable = false;
}

function readJsonDb(): any {
  if (fileDbUsable) {
    try {
      initJsonDb();
      if (fileDbUsable) {
        return JSON.parse(fs.readFileSync(JSON_DB_FILE, "utf-8"));
      }
    } catch {
      fileDbUsable = false;
    }
  }
  if (!memoryDb) memoryDb = defaultDbStructure();
  return memoryDb;
}

async function saveJsonDb(data: any) {
  if (batchDepth > 0 && cloudUsable) {
    cache = { db: data, at: Date.now() };
    batchDirty = true;
    return;
  }
  if (await writeCloudDb(data)) { memoryDb = data; return; }
  if (fileDbUsable) {
    try {
      fs.writeFileSync(JSON_DB_FILE, JSON.stringify(data, null, 2), "utf-8");
      return;
    } catch {
      fileDbUsable = false;
    }
  }
  memoryDb = data;
}

async function queryJson(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
  const db = (await readCloudDb()) ?? readJsonDb();
  const cleanSql = text.trim();

  // 1. SELECT Dispatcher
  if (cleanSql.toUpperCase().startsWith("SELECT")) {
    const tableMatch = cleanSql.match(/FROM\s+(\w+)/i);
    if (tableMatch) {
      const tableName = tableMatch[1].toLowerCase();

      // Custom session + user join lookup
      if (cleanSql.includes("FROM sessions s JOIN users u")) {
        const sess = db.sessions.find((s: any) => s.id === params[0]);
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
        if (cleanSql.includes("organization_id = $1")) {
          rows = rows.filter((x: any) => x.organization_id === params[0]);
        }

        // Map database columns to standard schema keys
        if (tableName === "diagnostics") {
          rows = rows.map((r: any) => ({
            id: r.section_id,
            status: r.status,
            captured: r.captured,
          }));
        } else if (tableName === "workflow_nodes") {
          rows = rows.map((r: any) => ({
            id: r.node_id,
            label: r.label,
            x: r.x,
            y: r.y,
            layer: r.layer,
            flag: r.flag,
            description: r.description,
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
            triggerType: r.trigger_type,
            actions: r.actions,
            status: r.status,
            createdAt: r.created_at,
          }));
        } else if (tableName === "automation_runs") {
          rows = rows.map((r: any) => ({
            id: r.id,
            status: r.status,
            payload: r.payload,
            result: r.result,
            createdAt: r.created_at,
          }));
        }

        // Custom filter checks
        if (cleanSql.includes("WHERE email = $1")) {
          rows = rows.filter((x: any) => x.email.toLowerCase() === params[0].toLowerCase());
        } else if (cleanSql.includes("WHERE user_id = $1")) {
          rows = rows.filter((x: any) => x.user_id === params[0]);
        } else if (cleanSql.includes("WHERE id = $1")) {
          rows = rows.filter((x: any) => x.id === params[0]);
        }

        return { rows, rowCount: rows.length };
      }
    }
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
            (x: any) => !(x.organization_id === params[0] && x.node_id === params[1]),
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
        const idx = db.organizations.findIndex((x: any) => x.id === params[4]);
        if (idx !== -1) {
          db.organizations[idx].name = params[0];
          db.organizations[idx].headcount = params[1];
          db.organizations[idx].departments = params[2];
          db.organizations[idx].analyst = params[3];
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
      } else if (tableName === "ownership") {
        const fieldMatch = cleanSql.match(/SET\s+(\w+)\s*=/i);
        if (fieldMatch) {
          const field = fieldMatch[1];
          const idx = db.ownership.findIndex(
            (x: any) => x.organization_id === params[1] && x.step === params[2],
          );
          if (idx !== -1) {
            db.ownership[idx][field] = params[0];
            db.ownership[idx].issue = "none";
          }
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
        const id = `u-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const user = {
          id,
          email: params[0],
          password_hash: params[1],
          role: "User",
          created_at: new Date().toISOString(),
        };
        db.users.push(user);
        await saveJsonDb(db);
        return { rows: [{ id, email: user.email, role: user.role }], rowCount: 1 };
      }

      if (tableName === "organizations") {
        const id = `org-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const org = {
          id,
          name: params[0],
          headcount: 0,
          departments: 0,
          analyst: "Analyst Desk",
          assessed_on: params[1],
        };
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
        db.workflow_nodes.push({
          organization_id: params[0],
          node_id: params[1],
          label: params[2],
          x: params[3],
          y: params[4],
          layer: params[5],
          flag: params[6],
          description: params[7] || "",
        });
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
        db.bookings.push({
          id: `bk-${Date.now()}`,
          organization_id: params[0],
          name: params[1],
          email: params[2],
          role: params[3],
          company: params[4],
          context: params[5],
          requested_at: new Date().toISOString(),
        });
      } else if (tableName === "automations") {
        const id = `auto-${Date.now()}`;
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
        const id = `run-${Date.now()}`;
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
      }

      await saveJsonDb(db);
      return { rows: [], rowCount: 1 };
    }
  }

  return { rows: [], rowCount: 0 };
}

export async function query(text: string, params?: unknown[]) {
  // Await database connection probe to prevent race conditions during cold starts
  await getProbePromise();

  const start = Date.now();
  try {
    let result;
    if (usePostgres) {
      result = await pool.query(text, params);
    } else {
      result = await queryJson(text, params);
    }
    const duration = Date.now() - start;
    console.log(
      `[DB_QUERY] ${usePostgres ? "POSTGRES" : "JSON_FALLBACK"} (${duration}ms) - Query: ${text.trim().substring(0, 120)}... | Params:`,
      params,
    );
    return result;
  } catch (error: any) {
    console.error(
      `[DB_ERROR] Error running query: ${error.message} | Query: ${text} | Params:`,
      params,
    );
    throw error;
  }
}

export async function runBatched<T>(fn: () => Promise<T>): Promise<T> {
  return await fn();
}
