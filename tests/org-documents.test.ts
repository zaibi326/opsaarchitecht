import assert from "node:assert/strict";
import { deleteOrgDocuments, readOrgDocument, validateOrgDocument, writeOrgDocument } from "../src/lib/org-documents";
import { parseCasesFromCsv } from "../src/lib/healthcare/engine";

const kind = "healthcare_cases" as const;
assert.equal((await readOrgDocument("org-a", kind)).version, 0);

assert.deepEqual(await writeOrgDocument("org-a", kind, [{ id: "1" }], 0, "a@x"), { ok: true, version: 1 });
assert.deepEqual((await readOrgDocument("org-a", kind)).payload, [{ id: "1" }]);
assert.equal((await readOrgDocument("org-b", kind)).payload, null, "another organization sees nothing");

const stale = await writeOrgDocument("org-a", kind, [{ id: "2" }], 0, "b@x");
assert.equal(stale.ok, false, "a save from old data is refused");
assert.deepEqual((await readOrgDocument("org-a", kind)).payload, [{ id: "1" }]);

await deleteOrgDocuments("org-a");
assert.equal((await readOrgDocument("org-a", kind)).payload, null);

assert.throws(() => validateOrgDocument("other", []));
assert.throws(() => validateOrgDocument(kind, { id: "1" }));
assert.throws(() => validateOrgDocument(kind, [{ id: "1" }, { id: "1" }]), "duplicate case IDs are refused");
assert.throws(() => validateOrgDocument(kind, [{ id: "1", note: "x".repeat(2_000_001) }]));
validateOrgDocument(kind, [{ id: "1" }]);

const csv = parseCasesFromCsv("Case ID,Patient Reference,Claim Amount\nA,PT-1,100\nB,PT-2,");
assert.deepEqual(csv.cases.map((c) => c.id), ["A"], "a row with no claim amount is not given an invented one");
assert.equal(csv.errors.length, 1);
console.log("org documents: ok");
