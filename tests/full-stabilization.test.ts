import { hashPassword, comparePassword, normalizeEmail, generateToken } from "../src/lib/auth-helpers";
import { computeMetrics } from "../src/lib/scoring";
import { query } from "../src/lib/db-postgres";
import bcrypt from "bcryptjs";

async function runFullStabilizationTests() {
  console.log("==================================================");
  console.log("STARTING FULL END-TO-END AUTHENTICATION INTEGRATION TESTS");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName}`);
      failed++;
    }
  }

  // 1. Password Hashing with Bcrypt & Salt
  console.log("\n--- TEST PHASE 1: PASSWORDS & BCRYPT ---");
  const rawPassword = "EnterprisePassword2026!";
  const hash = hashPassword(rawPassword);
  assert(hash.startsWith("$2a$") || hash.startsWith("$2b$"), "Password hash format is valid bcrypt");
  assert(comparePassword(rawPassword, hash), "bcrypt.compareSync succeeds with correct password");
  assert(!comparePassword("WrongPassword!", hash), "bcrypt.compareSync rejects wrong password");

  // 2. Email Normalization
  console.log("\n--- TEST PHASE 2: EMAIL NORMALIZATION ---");
  const unnormalized = "  Executive.User@Northwind.COM  ";
  const normalized = normalizeEmail(unnormalized);
  assert(normalized === "executive.user@northwind.com", "Email is trimmed and converted to lowercase");

  // 3. PostgreSQL Database Registration & User Verification
  console.log("\n--- TEST PHASE 3: POSTGRESQL REGISTRATION & LOOKUP ---");
  const testEmail = `e2e_user_${Date.now()}@enterprise.com`;
  const passHash = hashPassword("SecurePass123!");

  // Insert user into PostgreSQL
  const userRes = await query(
    "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, 'User') RETURNING id, email, role",
    [testEmail, passHash],
  );
  assert(userRes.rowCount === 1, "User record created in PostgreSQL users table");
  const userId = userRes.rows[0].id;

  // Read back from PostgreSQL
  const checkRes = await query("SELECT id, email, password_hash, role FROM users WHERE email = $1", [testEmail]);
  assert(checkRes.rowCount === 1, "User retrieved from PostgreSQL users table");
  const dbUser = checkRes.rows[0];
  assert(bcrypt.compareSync("SecurePass123!", dbUser.password_hash), "PostgreSQL stored bcrypt hash verifies correctly");

  // 4. Session Token Lifecycle in PostgreSQL
  console.log("\n--- TEST PHASE 4: POSTGRESQL SESSION LIFECYCLE ---");
  const token = generateToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  // Insert session token into PostgreSQL
  await query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", [token, userId, expiresAt]);
  
  // Read back session
  const sessRes = await query(
    "SELECT s.user_id, s.expires_at, u.email, u.role FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.id = $1",
    [token],
  );
  assert(sessRes.rowCount === 1, "Active session token verified in PostgreSQL sessions JOIN users table");

  // Delete session token on logout
  await query("DELETE FROM sessions WHERE id = $1", [token]);
  const deletedSessRes = await query("SELECT * FROM sessions WHERE id = $1", [token]);
  assert(deletedSessRes.rowCount === 0, "Session token deleted from PostgreSQL on logout");

  // 5. Strategy Session Booking Database Verification
  console.log("\n--- TEST PHASE 5: STRATEGY SESSION BOOKING WORKFLOW ---");
  const bookingEmail = `booking_${Date.now()}@acme.co.uk`;
  const bookingRes = await query(
    "INSERT INTO bookings (organization_id, name, email, role, company, context) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, company",
    [null, "Jane Doe", bookingEmail, "Chief Operations Officer", "Acme Holdings", "SAP workflow optimization"],
  );
  assert(bookingRes.rowCount === 1, "Guest strategy session booking saved into PostgreSQL bookings table");
  const bookingId = bookingRes.rows[0].id;

  const readBookingRes = await query("SELECT id, name, email, company, context FROM bookings WHERE id = $1", [bookingId]);
  assert(readBookingRes.rowCount === 1 && readBookingRes.rows[0].email === bookingEmail, "Strategy session booking retrieved from PostgreSQL");

  // 6. Assessment Math & Arianna's What-If Simulator Scoring
  console.log("\n--- TEST PHASE 6: WHAT-IF SIMULATOR SCORING MATH ---");
  const mockDbState: any = {
    authenticated: true,
    company: { name: "Test Corp", headcount: 350, departments: 4, analyst: "Analyst", assessedOn: "02/08/2026" },
    diagnostics: [{ id: "departments", captured: ["Sales", "Finance"], status: "complete" }],
    workflow_nodes: [{ id: "n1", label: "Lead captured", layer: "Information Flow", x: 32, y: 32, flag: "none" }],
    workflow_edges: [],
    ownership: [{ step: "Quote preparation", processOwner: "—", decisionOwner: "—", issue: "no-owner" }],
    custom_bottlenecks: [],
    remediation_completed: [],
    bookings: [],
    automations: [],
  };

  const metricsInitial = computeMetrics(mockDbState);
  assert(typeof metricsInitial.healthScore === "number", "Health score computed dynamically");
  assert(typeof metricsInitial.readinessScore === "number", "Readiness score computed dynamically");
  assert(Array.isArray(metricsInitial.computedBottlenecks), "Bottlenecks array compiled dynamically");

  console.log("==================================================");
  console.log(`TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runFullStabilizationTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
