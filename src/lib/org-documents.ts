import { getAdmin } from "./db-postgres";

/**
 * One saved document per organization and kind, each in its own app_state row.
 * Separate rows keep these saves clear of the shared state document, and the
 * version check stops one person's save from silently replacing another's.
 */
export const ORG_DOCUMENT_KINDS = [
  "healthcare_cases",
  "custom_industry",
  "friction_costs",
  "signals",
  "escalations",
  "resilience",
] as const;
export type OrgDocumentKind = (typeof ORG_DOCUMENT_KINDS)[number];

export interface OrgDocument {
  version: number;
  payload: unknown;
  updatedBy?: string;
  updatedAt?: string;
}

export type SaveResult = { ok: true; version: number } | { ok: false; current: OrgDocument };

const EMPTY: OrgDocument = { version: 0, payload: null };
const MAX_BYTES = 2_000_000;
const memory = new Map<string, OrgDocument>();

const rowId = (organizationId: string, kind: OrgDocumentKind) => `org:${organizationId}:${kind}`;
const hasCloud = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function validateOrgDocument(kind: unknown, payload: any): asserts kind is OrgDocumentKind {
  let valid = false;
  const isList = (v: unknown) =>
    Array.isArray(v) && v.every((x) => x && typeof x === "object" && typeof x.id === "string");
  if (kind === "healthcare_cases") {
    valid = isList(payload) && new Set(payload.map((c: any) => c.id)).size === payload.length;
  } else if (kind === "signals" || kind === "escalations" || kind === "resilience") {
    const [text, numbers] =
      kind === "signals"
        ? [
            ["signalName", "signalOwnerRole", "decisionOwnerRole", "authorityLevel", "escalationPath", "impactOfDelay", "governanceFix"],
            ["expectedResponseTimeHours", "actualResponseTimeHours", "costOfDelayPerDay"],
          ]
        : kind === "resilience"
          ? [
              [
                "title",
                "department",
                "keyRoleInvolved",
                "backupRole",
                "severity",
                "riskIfPersonUnavailable",
                "rescuePattern",
                "underlyingProcessDefect",
                "recommendedRemediation",
              ],
              ["costOfRescueAnnually"],
            ]
          : [
            [
              "decisionArea",
              "triggerCondition",
              "automatedBoundary",
              "humanOverrideRequirement",
              "escalationThreshold",
              "escalatesToRole",
              "boundaryOwnerRole",
              "unresolvedConsequence",
            ],
            ["slaHours"],
          ];
    valid =
      isList(payload) &&
      new Set(payload.map((x: any) => x.id)).size === payload.length &&
      payload.every(
        (x: any) =>
          text.every((k) => typeof x[k] === "string") &&
          numbers.every((k) => typeof x[k] === "number" && Number.isFinite(x[k]) && x[k] >= 0),
      );
  } else if (kind === "friction_costs") {
    const amount = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
    valid =
      isList(payload) &&
      payload.every(
        (x: any) => typeof x.name === "string" && amount(x.hoursPerWeek) && amount(x.hourlyCost) && amount(x.otherAnnualCost),
      );
  } else if (kind === "custom_industry") {
    valid =
      typeof payload?.industryName === "string" &&
      ["operationalSignals", "coreProcesses", "decisionRules", "outcomeMetrics"].every((k) => isList(payload[k]));
  }
  if (!valid) throw new Error("This data is not in the expected format.");
  if (new TextEncoder().encode(JSON.stringify(payload)).length > MAX_BYTES)
    throw new Error("This is too much data to save at once.");
}

export async function readOrgDocument(organizationId: string, kind: OrgDocumentKind): Promise<OrgDocument> {
  const id = rowId(organizationId, kind);
  if (!hasCloud()) return memory.get(id) ?? EMPTY;
  const admin = await getAdmin();
  const { data, error } = await admin.from("app_state").select("data").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.data as OrgDocument | undefined) ?? EMPTY;
}

export async function writeOrgDocument(
  organizationId: string,
  kind: OrgDocumentKind,
  payload: unknown,
  expectedVersion: number,
  updatedBy: string,
): Promise<SaveResult> {
  const id = rowId(organizationId, kind);
  const updatedAt = new Date().toISOString();
  const next: OrgDocument = { version: expectedVersion + 1, payload, updatedBy, updatedAt };

  if (!hasCloud()) {
    const current = memory.get(id) ?? EMPTY;
    if (current.version !== expectedVersion) return { ok: false, current };
    memory.set(id, next);
    return { ok: true, version: next.version };
  }

  const admin = await getAdmin();
  if (expectedVersion === 0) {
    const { error } = await admin.from("app_state").insert({ id, data: next, updated_at: updatedAt });
    if (!error) return { ok: true, version: next.version };
    if (error.code !== "23505") throw new Error(error.message);
  } else {
    const { data, error } = await admin
      .from("app_state")
      .update({ data: next, updated_at: updatedAt })
      .eq("id", id)
      .eq("data->>version", String(expectedVersion))
      .select("id");
    if (error) throw new Error(error.message);
    if (data.length === 1) return { ok: true, version: next.version };
  }
  return { ok: false, current: await readOrgDocument(organizationId, kind) };
}

export async function deleteOrgDocuments(organizationId: string): Promise<void> {
  const ids = ORG_DOCUMENT_KINDS.map((k) => rowId(organizationId, k));
  if (!hasCloud()) {
    ids.forEach((id) => memory.delete(id));
    return;
  }
  const admin = await getAdmin();
  const { error } = await admin.from("app_state").delete().in("id", ids);
  if (error) throw new Error(error.message);
}
