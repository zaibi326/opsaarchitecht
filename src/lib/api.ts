import * as fn from "./server-functions";
import { STATE_LISTS } from "./own-records";
import type { OrgDocumentKind, SaveResult } from "./org-documents";

const storedToken = () =>
  typeof window !== "undefined" ? localStorage.getItem("session_token") || undefined : undefined;

export const getOrgDocument = (kind: OrgDocumentKind): Promise<any> =>
  (fn.getOrgDocument as any)({ data: { kind, token: storedToken() } });
export const saveOrgDocument = (kind: OrgDocumentKind, payload: unknown, version: number): Promise<SaveResult> =>
  (fn.saveOrgDocument as any)({ data: { kind, payload, version, token: storedToken() } });

export const getDbState = (token?: string) => {
  const sessionToken = token || storedToken();
  return (fn.getDbState as any)({ data: { token: sessionToken } }).then((state: any) => {
    // The shared demo is not saved to the database, so its entries live in this tab.
    if (!state?.isShared || typeof window === "undefined") return state;
    try {
      const own = Object.entries(STATE_LISTS).map(([name, kind]) => [
        name,
        JSON.parse(sessionStorage.getItem(`demo:${kind}`) || "[]"),
      ]);
      return { ...state, ...Object.fromEntries(own) };
    } catch {
      return state;
    }
  });
};
export const resetDatabase = () => fn.resetDatabase();
export const getUserSession = () => fn.getUserSession();
export const logoutUser = () => fn.logoutUser();
export const getAutomations = () => fn.getAutomations();

export const signupUser = async (data: any) => (fn.signupUser as any)({ data });

export const loginUser = async (data: any) => (fn.loginUser as any)({ data });

export const loginDemoUser = async () => (fn.loginDemoUser as any)();

export const updateCompany = async (data: any) => (fn.updateCompany as any)({ data });

export const saveDiagnosticAnswer = async (data: any) => (fn.saveDiagnosticAnswer as any)({ data });

export const addDiagnosticQuestion = async (data: any) => (fn.addDiagnosticQuestion as any)({ data });

export const deleteDiagnosticQuestion = async (data: any) => (fn.deleteDiagnosticQuestion as any)({ data });

export const saveWorkflowNodes = async (data: any) => (fn.saveWorkflowNodes as any)({ data });

export const saveWorkflowEdges = async (data: any) => (fn.saveWorkflowEdges as any)({ data });

export const addWorkflowNode = async (data: any) => (fn.addWorkflowNode as any)({ data });

export const deleteWorkflowNode = async (data: any) => (fn.deleteWorkflowNode as any)({ data });

export const saveOwnershipRow = async (data: any) => (fn.saveOwnershipRow as any)({ data });

export const addOwnershipRow = async (data: any) => (fn.addOwnershipRow as any)({ data });

export const deleteOwnershipRow = async (data: any) => (fn.deleteOwnershipRow as any)({ data });

export const toggleBottleneckResolved = async (data: any) => (fn.toggleBottleneckResolved as any)({ data });

export const addBottleneck = async (data: any) => (fn.addBottleneck as any)({ data });

export const deleteBottleneck = async (data: any) => (fn.deleteBottleneck as any)({ data });

export const toggleRemediationItem = async (item: string) =>
  (fn.toggleRemediationItem as any)({ data: { item } });

export const createBooking = async (data: any) => (fn.createBooking as any)({ data });

export const createAutomation = async (data: any) => (fn.createAutomation as any)({ data });

export const updateAutomationStatus = async (data: any) => (fn.updateAutomationStatus as any)({ data });

export const deleteAutomation = async (data: any) => (fn.deleteAutomation as any)({ data });

export const getAutomationRuns = async (data: any) => (fn.getAutomationRuns as any)({ data });

export const runAutomationManually = async (data: any) => (fn.runAutomationManually as any)({ data });

export const getDecisionQualityMetrics = () => fn.getDecisionQualityMetrics();
export const getOperationalRisks = () => fn.getOperationalRisks();
export const getGovernanceSummary = () => fn.getGovernanceSummary();
export const getBenchmarkingData = () => fn.getBenchmarkingData();
export const getRoleInsights = async (role?: string) => (fn.getRoleInsights as any)({ data: { role } });
export const getMeasurableOutcomes = () => fn.getMeasurableOutcomes();

export const getHospitalityCases = () => fn.getHospitalityCases();
export const getHospitalityCase = async (caseId: string) => (fn.getHospitalityCase as any)({ data: { caseId } });
export const evaluateHospitalityDecision = async (data: any) => (fn.evaluateHospitalityDecision as any)({ data });
export const runHospitalityStressTest = async (data: any) => (fn.runHospitalityStressTest as any)({ data });
export const getOperationalFingerprint = async (hotelName?: string) => (fn.getOperationalFingerprint as any)({ data: { hotelName } });
export const recordHospitalityFeedback = async (data: any) => (fn.recordHospitalityFeedback as any)({ data });
export const getHospitalityFailureModes = () => fn.getHospitalityFailureModes();

export const importHospitalityData = async (data: {
  format: "CSV" | "JSON" | "MANUAL";
  datasetType: "FB_OPERATIONS" | "HOUSEKEEPING_ROOMS" | "PICKUP_PACING" | "RESERVATIONS";
  rawData: string;
}) => (fn.importHospitalityData as any)({ data });

export const getHospitalityOperationalData = () => fn.getHospitalityOperationalData();

export const evaluateLiveHospitalityDecision = async (data: { input: any; mode?: "DEMO" | "REAL" }) =>
  (fn.evaluateLiveHospitalityDecision as any)({ data });

export const getDataQualityMetrics = async (data: { input: any }) =>
  (fn.getDataQualityMetrics as any)({ data });

export const getHospitalityHandoffFractures = async (data?: { input?: any }) =>
  (fn.getHospitalityHandoffFractures as any)({ data });

export const getRelationshipCapitalAnalysis = async (data?: { input?: any }) =>
  (fn.getRelationshipCapitalAnalysis as any)({ data });

export const getDepartmentalSiloReports = async (data?: { input?: any }) =>
  (fn.getDepartmentalSiloReports as any)({ data });

export const getOperationalInterventions = async () =>
  (fn.getOperationalInterventions as any)();

export const saveOperationalIntervention = async (intervention: any) =>
  (fn.saveOperationalIntervention as any)({ data: { intervention } });

export const deleteOperationalIntervention = async (id: string) =>
  (fn.deleteOperationalIntervention as any)({ data: { id } });

export const getOperationalEvidence = async () =>
  (fn.getOperationalEvidence as any)();

export const saveOperationalEvidence = async (evidence: any) =>
  (fn.saveOperationalEvidence as any)({ data: { evidence } });

export const saveDecisionAudit = async (audit: any) =>
  (fn.saveDecisionAudit as any)({ data: { audit } });

export const getOperationalFindings = async () =>
  (fn.getOperationalFindings as any)();

export const saveOperationalFinding = async (finding: any) =>
  (fn.saveOperationalFinding as any)({ data: { finding } });

export const updateFindingStatus = async (id: string, status: string, notes?: string, actor?: string) =>
  (fn.updateFindingStatus as any)({ data: { id, status, notes, actor } });

export const recordFindingOutcomeAndLearning = async (data: {
  id: string;
  actualOutcome: string;
  outcomeVariancePercent?: number;
  validationStatus: string;
  learningGenerated: string;
  policyOrRuleUpdate?: string;
}) => (fn.recordFindingOutcomeAndLearning as any)({ data });

export const recordDecisionLedgerEntry = async (entry: any) =>
  (fn.recordDecisionLedgerEntry as any)({ data: entry });

export const updateDecisionLedgerOutcome = async (data: {
  decisionId: string;
  outcome: string;
  evidenceOfOutcome: string;
  validationStatus: string;
  organizationalLearning?: string;
}) => (fn.updateDecisionLedgerOutcome as any)({ data });

export const getHospitalityAlertClusters = async () =>
  (fn.getHospitalityAlertClusters as any)();

export const getHospitalityOverrideLatencyQueue = async () =>
  (fn.getHospitalityOverrideLatencyQueue as any)();

export const getHospitalityConflictDeadlocks = async () =>
  (fn.getHospitalityConflictDeadlocks as any)();

export const resolveHospitalityConflictDeadlock = async (data: {
  conflictId?: string;
  deadlockId?: string;
  resolutionAction?: string;
  chosenActionId?: string;
  resolvedByRole: string;
  notes?: string;
  rationale?: string;
}) => (fn.resolveHospitalityConflictDeadlock as any)({ data });

export const executeHospitalitySimultaneousLoad = async (data: { targetVolume: number; referenceTimeMs?: number }) =>
  (fn.executeHospitalitySimultaneousLoad as any)({ data });

export const getHospitalityFrictionHeatmap = async (data?: any) =>
  (fn.getHospitalityFrictionHeatmap as any)({ data });

export const getHospitalityCircuitBreakerStatus = async (data: {
  activeExceptionCount: number;
  pendingDecisionsCount: number;
  unresolvedConflictCount: number;
}) => (fn.getHospitalityCircuitBreakerStatus as any)({ data });

export const recoverHospitalityCircuitBreaker = async (data: {
  currentEvent: any;
  authorizedRole: string;
  authorizedUserId: string;
  recoveryNotes: string;
  verifyConditions: {
    rootCauseResolved: boolean;
    authorizedHumanReviewCompleted: boolean;
    confidenceRestored: boolean;
    loopTerminated: boolean;
  };
}) => (fn.recoverHospitalityCircuitBreaker as any)({ data });

export const runHospitalityFailureInjection = async (data: {
  scenarioType: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L" | "M";
}) => (fn.runHospitalityFailureInjection as any)({ data });

export const getHospitalityMasterQueue = async (data?: any) =>
  (fn.getHospitalityMasterQueue as any)({ data });

export const evaluateYieldToCostArbitration = async (data: any) =>
  (fn.evaluateYieldToCostArbitrationFn as any)({ data });

export const evaluateGhostPickupThrottle = async (data: any) =>
  (fn.evaluateGhostPickupThrottleFn as any)({ data });

export const evaluateTtlContainmentFlow = async (data: any) =>
  (fn.evaluateTtlContainmentFlowFn as any)({ data });

export const executeCommercialBoundaryExtremeLoad = async (data: { volume: 100 | 250 | 500 | 1000 }) =>
  (fn.executeCommercialBoundaryExtremeLoadFn as any)({ data });

export const runCommercialBoundaryFailureInjections = async () =>
  (fn.runCommercialBoundaryFailureInjectionsFn as any)();

export const getDistributedConcurrencyAudit = async () =>
  (fn.getDistributedConcurrencyAuditFn as any)();

export const evaluateScarceLaborArbitration = async (data: any) =>
  (fn.evaluateScarceLaborArbitrationFn as any)({ data });

export const executeScarceLaborStressMatrix = async (data: any) =>
  (fn.executeScarceLaborStressMatrixFn as any)({ data });

export const runScarceLaborFailureInjections = async (data?: any) =>
  (fn.runScarceLaborFailureInjectionsFn as any)({ data });

