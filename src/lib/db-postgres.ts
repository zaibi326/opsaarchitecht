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

let poolInstance: pg.Pool | null = null;

// Creating a pg Pool may perform runtime I/O/random generation. Keep it inside
// the server-function request instead of evaluating it in the Worker global scope.
export function getPool(): pg.Pool {
  if (poolInstance) return poolInstance;
  const connectionString =
    process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/opsarchitect";
  poolInstance = new Pool({
    connectionString,
    ssl: process.env.DATABASE_URL?.includes("sslmode=require")
      ? { rejectUnauthorized: false }
      : false,
  });
  return poolInstance;
}

let migrationsRun = false;
let migrationsPromise: Promise<void> | null = null;

async function runAutoMigrations() {
  if (migrationsRun) return;
  if (!migrationsPromise) {
    migrationsPromise = (async () => {
      console.log("DATABASE: Probing connection and running auto migrations on PostgreSQL...");
      try {
        const client = await getPool().connect();
        client.release();
        const { runMigrations } = await import("./migrations");
        await runMigrations();
        migrationsRun = true;
        console.log("DATABASE: PostgreSQL is connected and migrations have run successfully.");
      } catch (err: any) {
        console.error("DATABASE: Failed to connect to PostgreSQL or run migrations: " + err.message);
        throw err; // Fail fast!
      }
    })();
  }
  return migrationsPromise;
}

export async function query(text: string, params?: unknown[]) {
  // Fail fast: ensure connection probe/migrations completed before running query
  await runAutoMigrations();

  const start = Date.now();
  try {
    const result = await getPool().query(text, params);
    const duration = Date.now() - start;
    console.log(
      `[DB_QUERY] POSTGRES (${duration}ms) - Query: ${text.trim().substring(0, 120)}... | Params:`,
      params,
    );
    return result;
  } catch (error: any) {
    console.error(
      `[DB_ERROR] Error running query: ${error.message} | Query: ${text} | Params:`,
      params,
    );
    throw error; // Fail fast!
  }
}

// Group sequential writes compatibility pass-through wrapper
export async function runBatched<T>(fn: () => Promise<T>): Promise<T> {
  return await fn();
}
