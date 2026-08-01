import fs from "node:fs/promises";
import path from "node:path";
import {
  company as initialCompany,
  diagnosticSections as initialDiagnostics,
  initialNodes as initialWorkflowNodes,
  ownershipRows as initialOwnership,
  bottlenecks as initialBottlenecks,
} from "./ops-data";

const DB_FILE = path.join(process.cwd(), "db.json");

// Structure of our DB JSON
export interface DbSchema {
  company: typeof initialCompany;
  diagnostics: typeof initialDiagnostics;
  workflow_nodes: typeof initialWorkflowNodes;
  workflow_edges: Array<{ id: string; source: string; target: string }>;
  ownership: typeof initialOwnership;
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
  remediation_completed: string[]; // List of recommendation items completed
  bookings?: Array<{
    id: string;
    name: string;
    role: string;
    company: string;
    email: string;
    context: string;
    requestedAt: string;
  }>;
}

// Initial workflow edges to define connections (Process Mapping)
const initialWorkflowEdges = [
  { id: "e1", source: "n1", target: "n2" },
  { id: "e2", source: "n2", target: "n3" },
  { id: "e3", source: "n3", target: "n4" },
  { id: "e4", source: "n4", target: "n5" },
  { id: "e5", source: "n5", target: "n6" },
  { id: "e6", source: "n6", target: "n7" },
  { id: "e7", source: "n7", target: "n8" },
];

const defaultData: DbSchema = {
  company: { ...initialCompany },
  diagnostics: [...initialDiagnostics],
  workflow_nodes: [...initialWorkflowNodes],
  workflow_edges: [...initialWorkflowEdges],
  ownership: [...initialOwnership],
  custom_bottlenecks: initialBottlenecks.map((b, i) => ({
    id: `b${i + 1}`,
    ...b,
    resolved: false,
  })),
  remediation_completed: [],
  bookings: [],
};

// Lock mechanism to prevent race conditions during file write
let writeQueue = Promise.resolve();

async function readDbFile(): Promise<DbSchema> {
  try {
    const data = await fs.readFile(DB_FILE, "utf-8");
    return JSON.parse(data) as DbSchema;
  } catch (error) {
    // If file doesn't exist, create it with default data
    await writeDbFile(defaultData);
    return defaultData;
  }
}

async function writeDbFile(data: DbSchema): Promise<void> {
  // Chain the write operations to avoid overlaps
  writeQueue = writeQueue.then(async () => {
    try {
      const dir = path.dirname(DB_FILE);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error("Failed to write to database file:", err);
    }
  });
  return writeQueue;
}

export const db = {
  async get(): Promise<DbSchema> {
    return readDbFile();
  },

  async save(data: DbSchema): Promise<void> {
    await writeDbFile(data);
  },

  async reset(): Promise<DbSchema> {
    await writeDbFile(defaultData);
    return defaultData;
  },

  async updateCompany(companyData: Partial<DbSchema["company"]>): Promise<DbSchema> {
    const data = await readDbFile();
    data.company = { ...data.company, ...companyData };
    await writeDbFile(data);
    return data;
  },

  async updateDiagnostics(diagnostics: DbSchema["diagnostics"]): Promise<DbSchema> {
    const data = await readDbFile();
    data.diagnostics = diagnostics;
    await writeDbFile(data);
    return data;
  },

  async updateWorkflowNodes(nodes: DbSchema["workflow_nodes"]): Promise<DbSchema> {
    const data = await readDbFile();
    data.workflow_nodes = nodes;
    await writeDbFile(data);
    return data;
  },

  async updateWorkflowEdges(edges: DbSchema["workflow_edges"]): Promise<DbSchema> {
    const data = await readDbFile();
    data.workflow_edges = edges;
    await writeDbFile(data);
    return data;
  },

  async updateOwnership(ownership: DbSchema["ownership"]): Promise<DbSchema> {
    const data = await readDbFile();
    data.ownership = ownership;
    await writeDbFile(data);
    return data;
  },

  async updateCustomBottlenecks(bottlenecks: DbSchema["custom_bottlenecks"]): Promise<DbSchema> {
    const data = await readDbFile();
    data.custom_bottlenecks = bottlenecks;
    await writeDbFile(data);
    return data;
  },

  async updateRemediationCompleted(completed: string[]): Promise<DbSchema> {
    const data = await readDbFile();
    data.remediation_completed = completed;
    await writeDbFile(data);
    return data;
  },

  async addBooking(booking: {
    name: string;
    role: string;
    company: string;
    email: string;
    context: string;
  }): Promise<DbSchema> {
    const data = await readDbFile();
    if (!data.bookings) {
      data.bookings = [];
    }
    data.bookings.push({
      id: `bk-${Date.now()}`,
      requestedAt: new Date().toISOString(),
      ...booking,
    });
    await writeDbFile(data);
    return data;
  },
};
