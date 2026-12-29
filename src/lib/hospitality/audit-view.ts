import type { StressTestResult } from "./types";

/**
 * The stress lab reads flat field names, while the engine returns nested audits.
 * This maps one to the other so panels show real engine output, not blanks or defaults.
 */
export function toStressLabView(result: StressTestResult): any {
  const view: any = { ...result };

  const labor: any = result.scarceLaborDeadlockAudit;
  if (labor) {
    const arb = labor.arbitrationResult ?? {};
    const demands: any[] = labor.demands ?? [];
    const overloaded = demands.some((d) => d.currentOwnerWorkload === "OVERLOADED");
    const cascades = new Map<string, any>();
    for (const c of Object.values(arb.cascadeAnalysis ?? {}) as any[]) cascades.set(c.department, c);
    view.scarceLaborDeadlockAudit = {
      ...labor,
      governanceState: arb.operationalState ?? arb.contentionState,
      availableHeadcount: labor.availableCapacity,
      totalDemandedHeadcount: labor.totalDemand,
      contentionRatio: labor.availableCapacity > 0 ? labor.totalDemand / labor.availableCapacity : null,
      timeToLiveRemainingSeconds: demands.length ? Math.min(...demands.map((d) => d.ttlRemainingSeconds ?? 0)) : 0,
      isSafetyHardStopActive: demands.some((d) => d.isSafetyHardStop) || arb.governanceDecision === "HARD_STOP",
      humanWorkloadAssessment: { dutyManagerLoadStatus: overloaded ? "OVERLOADED" : "BALANCED" },
      allocationDecisions: (arb.allocations ?? []).map((a: any) => ({ ...a, requestedHeadcount: a.requested })),
      arbitrationReasoning: arb.arbitrationExplanation,
      cascadeAnalyses: [...cascades.values()],
      executiveIncident: arb.parentGovernanceIncident,
    };
  }

  const collision: any = result.simultaneousCollisionAudit;
  if (collision) {
    const fb = collision.fbHardAutomation;
    const fo = collision.frontOfficeContainment;
    const hk = collision.housekeepingConsolidatedEscalation;
    const ex = collision.executiveAlertControl;
    view.simultaneousCollisionAudit = {
      ...collision,
      masterQueuePriorityRank: collision.masterQueueItem?.rank ?? 1,
      simultaneousTtlSeconds: collision.remainingTtlSeconds,
      auditableAlertLedger: (ex.auditableAlertLedger ?? []).map((a: any) => ({
        ...a,
        disposition: a.isLifeSafetyOrCompliance ? "UNSUPPRESSED_CRITICAL" : a.status,
      })),
      fbHardAutomation: {
        ...fb,
        automationExecuted: fb.isAutonomousExecution,
        walkInThrottlePercentage: fb.walkInReductionPercent,
        kitchenTicketCapPerMinute: fb.ticketInjectionCapPerMinute,
        policyId: fb.preAuthorizedPolicyApplied,
        actionExplanation: fb.automatedActionTrace,
      },
      frontOfficeContainment: {
        ...fo,
        inventoryLocked: fo.inventoryDistributionLocked,
        nonCriticalRoomMovesSuppressedCount: fo.suppressedRoomMoveRequestsCount,
        vipMovesPreservedCount: fo.preservedVipCasesCount,
        safetyMovesPreservedCount: fo.preservedSafetyComplianceCasesCount,
        containmentExplanation: fo.traceDetail,
      },
      housekeepingConsolidatedEscalation: {
        ...hk,
        routedToRole: hk.assignedSupervisorRole,
        shiftLoadBalanced: hk.reassignedDueToWorkload,
        requiredSupervisoryAction: hk.requiredSupervisorAction,
      },
      executiveAlertControl: {
        ...ex,
        silentDiscardsCount: ex.silentDiscardCount,
        totalAlertsIngested: ex.totalAlertsReceived,
        lowMidTierAlertsClusteredCount: ex.lowMidTierAlertsClusteredOrDeferredCount,
        deferredAlertsReleasedPostWindowCount: ex.reassessmentPostWindow?.releasedCount ?? 0,
        unsuppressedCriticalAlertsCount: ex.alertsIntentionallyNotSuppressedCount,
        unsuppressedCriticalAlerts: (ex.unsuppressedAlerts ?? []).map((a: any) => ({
          ...a,
          department: a.category,
          suppressionJustification: a.reasonNotSuppressed,
        })),
      },
    };
  }

  const fatigue: any = result.alertFatigueAudit;
  if (fatigue) {
    const top = fatigue.clusters?.[0];
    const w = fatigue.rollingWindowAccumulation ?? top?.rollingWindowAccumulation;
    view.alertFatigueAudit = {
      ...fatigue,
      rollingAccumulation: w && {
        ...w,
        // Ratio the engine actually applied to the top cluster.
        recurrenceMultiplier: top?.accumulatedSeverityScore
          ? `${(top.compoundedRiskScore / top.accumulatedSeverityScore).toFixed(2)}x`
          : "n/a",
        velocityPerHour: w.varianceVelocity,
      },
    };
  }

  const conflict: any = result.conflictDeadlockAudit;
  if (conflict) {
    const m = conflict.arbitrationMatrixResult;
    view.conflictDeadlockAudit = {
      ...conflict,
      contestedEntity: conflict.entity?.replace(/^\w+:/, ""),
      arbitrationMatrix: m && {
        compositeScore: m.compositeArbitrationScore,
        dimensions: {
          safetyAndCompliance: m.dimensions.safetyComplianceRisk,
          guestExperience: m.dimensions.guestImpact,
          financialExposure: m.dimensions.financialExposure,
          operationalDisruption: m.dimensions.operationalContinuity,
          timeSensitivity: m.dimensions.timeSensitivity,
          evidenceConfidence: m.dimensions.evidenceConfidence,
        },
      },
    };
  }

  const latency: any = result.overrideLatencyAudit;
  if (latency) {
    view.overrideLatencyAudit = {
      ...latency,
      safeFallbacksAppliedCount: latency.safeFallbacksExecutedCount,
      queue: (latency.queue ?? []).map((q: any) => ({
        ...q,
        safeFallbackApplied: q.fallbackExecuted,
        safeFallbackPolicy: q.safeFallbackPolicy && {
          ...q.safeFallbackPolicy,
          fallbackActionName: q.safeFallbackPolicy.actionName?.replace(/_/g, " "),
        },
      })),
    };
  }

  // The F&B / Front Office collision returns its own summary shape.
  const fbFo: any = result.fbFoCollisionAudit;
  if (fbFo) {
    const raw: any = result;
    view.current_signal = {
      ...raw.current_signal,
      projectedDemandCovers: fbFo.fbSignal.coversDemand,
      capacityPressureRatio: Number(fbFo.fbSignal.capacityPressureRatio.toFixed(2)),
    };
    view.contextual_interpretation = {
      ...raw.contextual_interpretation,
      demandType: raw.contextual_interpretation.demandType ?? fbFo.handoffImpact?.handoffClassification ?? "LOCALIZED",
    };
    view.dataConfidence = raw.dataConfidence ?? fbFo.correlation.correlationConfidence;
    view.learning = typeof raw.learning === "string" ? raw.learning : raw.learning?.institutionalKnowledgeUpdate;
    view.containmentExplanation = {
      whatDetected: raw.containmentExplanation?.rootCause,
      whatContained: raw.containmentExplanation?.containmentBoundary,
      whatRefusedToDecide: "Safety and human-authority decisions stay with people.",
      decisionOwner: raw.governanceFlow?.authority,
    };
  }
  return view;
}
