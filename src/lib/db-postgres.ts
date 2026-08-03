import pg from "pg";
import { PGlite } from "@electric-sql/pglite";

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

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;
let pgliteInstance: PGlite | null = null;
let mode: "pg_pool" | "pglite" = "pglite";

function getPgEngine() {
  if (process.env.DATABASE_URL) {
    mode = "pg_pool";
    if (!poolInstance) {
      poolInstance = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL.includes("sslmode=require")
          ? { rejectUnauthorized: false }
          : false,
      });
    }
    return { type: "pg_pool" as const, instance: poolInstance };
  } else {
    mode = "pglite";
    if (!pgliteInstance) {
      // The production runtime has no writable application directory.
      // An omitted dataDir keeps PGlite in memory instead of attempting a
      // filesystem write that fails with `operation not permitted`.
      pgliteInstance = new PGlite();
    }
    return { type: "pglite" as const, instance: pgliteInstance };
  }
}

let migrationsRun = false;
let migrationsPromise: Promise<void> | null = null;

export async function runAutoMigrations() {
  if (migrationsRun) return;
  if (!migrationsPromise) {
    migrationsPromise = (async () => {
      console.log(`[DATABASE_INIT] Initializing PostgreSQL engine (mode: ${process.env.DATABASE_URL ? "PRODUCTION_PG_POOL" : "WASM_PGLITE"})...`);
      try {
        const engine = getPgEngine();
        if (engine.type === "pg_pool") {
          const client = await engine.instance.connect();
          client.release();
          const { runMigrations } = await import("./migrations");
          await runMigrations();
        } else {
          // Run DDL migrations on PGlite WASM PostgreSQL engine
          try {
            await engine.instance.exec('CREATE EXTENSION IF NOT EXISTS "pgcrypto";');
          } catch {
            // Ignored if extension is built-in
          }

          await engine.instance.exec(`
            CREATE TABLE IF NOT EXISTS users (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              email VARCHAR(255) UNIQUE NOT NULL,
              password_hash TEXT NOT NULL,
              role VARCHAR(50) DEFAULT 'User',
              created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS organizations (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              name VARCHAR(255) NOT NULL,
              headcount INTEGER DEFAULT 0,
              departments INTEGER DEFAULT 0,
              analyst VARCHAR(255),
              assessed_on VARCHAR(255),
              created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS user_organizations (
              user_id UUID REFERENCES users(id) ON DELETE CASCADE,
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              role VARCHAR(50) DEFAULT 'Member',
              PRIMARY KEY (user_id, organization_id)
            );
            CREATE TABLE IF NOT EXISTS sessions (
              id VARCHAR(255) PRIMARY KEY,
              user_id UUID REFERENCES users(id) ON DELETE CASCADE,
              expires_at TIMESTAMP WITH TIME ZONE NOT NULL
            );
            CREATE TABLE IF NOT EXISTS diagnostics (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              section_id VARCHAR(255) NOT NULL,
              captured TEXT[] NOT NULL DEFAULT '{}',
              status VARCHAR(50) NOT NULL DEFAULT 'open',
              updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
              UNIQUE(organization_id, section_id)
            );
            CREATE TABLE IF NOT EXISTS workflow_nodes (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              node_id VARCHAR(255) NOT NULL,
              label VARCHAR(255) NOT NULL,
              x REAL NOT NULL,
              y REAL NOT NULL,
              layer VARCHAR(255) NOT NULL,
              flag VARCHAR(255) DEFAULT 'none',
              description TEXT,
              UNIQUE(organization_id, node_id)
            );
            CREATE TABLE IF NOT EXISTS workflow_edges (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              edge_id VARCHAR(255) NOT NULL,
              source VARCHAR(255) NOT NULL,
              target VARCHAR(255) NOT NULL,
              UNIQUE(organization_id, edge_id)
            );
            CREATE TABLE IF NOT EXISTS ownership (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              step VARCHAR(255) NOT NULL,
              process_owner VARCHAR(255) DEFAULT '—',
              decision_owner VARCHAR(255) DEFAULT '—',
              data_owner VARCHAR(255) DEFAULT '—',
              kpi_owner VARCHAR(255) DEFAULT '—',
              ai_owner VARCHAR(255) DEFAULT '—',
              issue VARCHAR(255) DEFAULT 'no-owner',
              UNIQUE(organization_id, step)
            );
            CREATE TABLE IF NOT EXISTS bottlenecks (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              bottleneck_id VARCHAR(255) NOT NULL,
              title VARCHAR(255) NOT NULL,
              category VARCHAR(255) NOT NULL,
              impact TEXT NOT NULL,
              priority VARCHAR(50) NOT NULL,
              root_cause TEXT NOT NULL,
              recommendation TEXT NOT NULL,
              resolved BOOLEAN DEFAULT FALSE,
              created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
              UNIQUE(organization_id, bottleneck_id)
            );
            CREATE TABLE IF NOT EXISTS remediation_completed (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              item_name VARCHAR(255) NOT NULL,
              completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
              UNIQUE(organization_id, item_name)
            );
            CREATE TABLE IF NOT EXISTS bookings (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              name VARCHAR(255) NOT NULL,
              email VARCHAR(255) NOT NULL,
              role VARCHAR(255),
              company VARCHAR(255) NOT NULL,
              context TEXT,
              requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS automations (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              name VARCHAR(255) NOT NULL,
              trigger_type VARCHAR(100) NOT NULL,
              actions JSONB NOT NULL DEFAULT '[]',
              status VARCHAR(50) DEFAULT 'active',
              created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS automation_runs (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
              automation_id UUID REFERENCES automations(id) ON DELETE CASCADE,
              status VARCHAR(50) NOT NULL,
              payload JSONB NOT NULL DEFAULT '{}',
              result TEXT,
              created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
          `);
        }
        migrationsRun = true;
        console.log(`[DATABASE_SUCCESS] PostgreSQL schema initialized successfully.`);
      } catch (err: any) {
        console.error(`[DATABASE_ERROR] PostgreSQL connection/migration initialization failed: ${err.message}`);
        throw err;
      }
    })();
  }
  return migrationsPromise;
}

export async function query(text: string, params?: unknown[]): Promise<{ rows: any[]; rowCount: number }> {
  await runAutoMigrations();
  const engine = getPgEngine();

  const start = Date.now();
  try {
    let result: { rows: any[]; rowCount: number };
    if (engine.type === "pg_pool") {
      const pgRes = await engine.instance.query(text, params);
      result = { rows: pgRes.rows, rowCount: pgRes.rowCount ?? pgRes.rows.length };
    } else {
      const pgliteRes = await engine.instance.query(text, params as any[]);
      result = { rows: pgliteRes.rows, rowCount: pgliteRes.rows.length };
    }
    const duration = Date.now() - start;
    console.log(
      `[DB_QUERY] POSTGRES (${duration}ms) - Query: ${text.trim().substring(0, 120)}... | Params:`,
      params,
    );
    return result;
  } catch (error: any) {
    console.error(
      `[DB_ERROR] Error running PostgreSQL query: ${error.message} | Query: ${text} | Params:`,
      params,
    );
    throw error;
  }
}

export async function runBatched<T>(fn: () => Promise<T>): Promise<T> {
  return await fn();
}
