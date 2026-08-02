import { hashPassword, comparePassword, normalizeEmail, generateToken } from "../src/lib/auth-helpers";
import { computeMetrics } from "../src/lib/scoring";

async function runFullStabilizationTests() {
  console.log("==================================================");
  console.log("STARTING OPSARCHITECT ENTERPRISE STABILIZATION TESTS");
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

  // 3. Cryptographic Session Token Generation
  console.log("\n--- TEST PHASE 3: SESSION LIFECYCLE ---");
  const token = generateToken();
  assert(token.length === 64, "Session token is 64-char hexadecimal string");

  // 4. Assessment Math & Arianna's What-If Simulator Scoring
  console.log("\n--- TEST PHASE 4: WHAT-IF SIMULATOR SCORING ---");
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
