import assert from "node:assert/strict";
import { getAuthenticatedContext } from "../src/lib/auth-helpers";
import { query } from "../src/lib/db-postgres";
import { collapseRepeatedLabels, summarizeLabels } from "../src/lib/findings/labels";

const expires = new Date(Date.now() + 86_400_000);
await query("INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)", ["u-a", "a@example.com", "x", "Owner"]);
await query("INSERT INTO user_organizations (user_id, organization_id, role) VALUES ($1, $2, $3)", ["u-a", "org-a", "Owner"]);
await query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", ["valid-token", "u-a", expires]);
await query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", ["old-token", "u-a", new Date(0)]);

assert.equal((await getAuthenticatedContext("valid-token"))?.organizationId, "org-a");
assert.equal(await getAuthenticatedContext("made-up-token"), null, "an unknown token must not open another user's session");
assert.equal(await getAuthenticatedContext("old-token"), null, "an expired token must be rejected");
assert.equal(await getAuthenticatedContext(), null, "no token means no session");

assert.equal(summarizeLabels(["A", "B", "A"]), "A (x2), B");
const old = "Bottleneck: Redundant approval points in workflow: Pricing approval, Finance re-approval, Pricing approval [Critical]";
assert.equal(collapseRepeatedLabels(old), "Bottleneck: Redundant approval points in workflow: Pricing approval (x2), Finance re-approval [Critical]");
assert.equal(collapseRepeatedLabels("Nothing to change"), "Nothing to change");
console.log("session isolation and label tests passed");
