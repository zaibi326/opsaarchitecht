import assert from "node:assert/strict";
import { runStressTest } from "../src/lib/hospitality/engine";
import { toStressLabView } from "../src/lib/hospitality/audit-view";

const run = (scenarioId: string) => toStressLabView(runStressTest({ scenarioId } as any));

const q = run("Q_SCARCE_LABOR_DEADLOCK").scarceLaborDeadlockAudit;
assert.equal(q.contentionRatio, q.totalDemand / q.availableCapacity);
assert.ok(q.allocationDecisions.length > 0 && q.cascadeAnalyses.length > 0);
assert.ok(q.governanceState && q.arbitrationReasoning);

const r = run("R_SIMULTANEOUS_CRITICAL_TTL_COLLISION").simultaneousCollisionAudit;
assert.ok(Array.isArray(r.executiveAlertControl.unsuppressedCriticalAlerts));
assert.ok(Array.isArray(r.auditableAlertLedger));
for (const [part, keys] of Object.entries({
  fbHardAutomation: ["walkInThrottlePercentage", "kitchenTicketCapPerMinute", "policyId", "actionExplanation"],
  frontOfficeContainment: ["inventoryLocked", "nonCriticalRoomMovesSuppressedCount", "containmentExplanation"],
  housekeepingConsolidatedEscalation: ["routedToRole", "requiredSupervisoryAction"],
  executiveAlertControl: ["totalAlertsIngested", "lowMidTierAlertsClusteredCount", "silentDiscardsCount"],
}))
  for (const k of keys) assert.notEqual(r[part][k], undefined, `${part}.${k}`);

const s = run("S_FB_FO_COLLISION_WORKLOAD_HANDOFF");
assert.equal(typeof s.learning, "string");
assert.ok(s.containmentExplanation.whatDetected && s.current_signal.capacityPressureRatio > 0);

const m = run("M_ALERT_FATIGUE_COMPOUNDING").alertFatigueAudit;
assert.equal(m.rollingAccumulation.cumulativeToleranceScore, 131);
assert.match(m.rollingAccumulation.recurrenceMultiplier, /^\d+\.\d\dx$/);

const o = run("O_CROSS_DEPT_CONFLICT_DEADLOCK").conflictDeadlockAudit;
for (const v of [o.arbitrationMatrix.compositeScore, ...Object.values(o.arbitrationMatrix.dimensions)])
  assert.equal(typeof v, "number");
console.log("stress lab view: ok");
