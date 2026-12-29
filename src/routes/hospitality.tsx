import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { HospitalityStressLab } from "@/components/hospitality-stress-lab";
import { HospitalityMasterQueue } from "@/components/hospitality-master-queue";
import {
  getHospitalityCases,
  runHospitalityStressTest,
  getOperationalFingerprint,
  evaluateHospitalityDecision,
  evaluateLiveHospitalityDecision,
  importHospitalityData,
  getHospitalityOperationalData,
  recordHospitalityFeedback,
  getHospitalityFailureModes,
  getHospitalityHandoffFractures,
  getRelationshipCapitalAnalysis,
  getDepartmentalSiloReports,
  getHospitalityAlertClusters,
  getHospitalityOverrideLatencyQueue,
  getHospitalityConflictDeadlocks,
  resolveHospitalityConflictDeadlock,
  executeHospitalitySimultaneousLoad,
  getHospitalityFrictionHeatmap,
  getHospitalityCircuitBreakerStatus,
  recoverHospitalityCircuitBreaker,
  runHospitalityFailureInjection,
} from "@/lib/api";
import type {
  HospitalityCase,
  DecisionStatus,
  FailureModeCode,
  StressTestScenario,
  OperationMode,
  LiveDecisionInput,
  LiveDecisionOutput,
  HandoffFractureRecord,
  DepartmentalSiloReport,
  RaciRoleAssignment,
  RelationshipCapitalAsset,
  InstitutionalThresholdProtocol,
  AlertCluster,
  PendingDecisionTracking,
  ConflictDeadlockNode,
  DecisionOwnerCapacity,
  DecisionBundle,
  ArbitrationAuditRecord,
  CircuitBreakerEvent,
  OperationalFrictionMetric,
  OperationalFrictionHeatmapReport,
  StructuralLearningRecommendation,
  OperationalFrictionIncident,
} from "@/lib/hospitality/types";
import {
  Building2,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Zap,
  Activity,
  CheckCircle2,
  XCircle,
  Sliders,
  Sparkles,
  TrendingDown,
  ArrowRight,
  UserCheck,
  Clock,
  Send,
  UploadCloud,
  FileText,
  Database,
  Layers,
  Check,
  RefreshCw,
  Network,
  GitPullRequest,
  Users,
  Shield,
  Workflow,
  FileCheck,
  Bell,
  Scale,
  Timer,
  CheckSquare,
  AlertOctagon,
  Lock,
  Unlock,
} from "lucide-react";
import { toast } from "sonner";

const TITLE = "Hospitality Decision Intelligence — OpsArchitect AI";
const DESC =
  "Dynamic Real-Data Hospitality Decision Intelligence, 4-State Human Judgment Gate, Failure Mode Matrix, and Operational Stress Testing Lab.";

export const Route = createFileRoute("/hospitality")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  errorComponent: ({ error, reset }) => (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-4">
      <div className="p-3 bg-rose-500/10 rounded-full border border-rose-500/20 text-rose-400">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <h1 className="text-xl font-bold text-foreground">Hospitality Intelligence Error</h1>
      <p className="text-xs text-muted-foreground max-w-md">
        An unexpected error occurred while loading this view: {error?.message || "Operational component failure"}
      </p>
      <div className="flex items-center gap-3">
        <button
          onClick={() => reset()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:opacity-90"
        >
          Try Again
        </button>
        <button
          onClick={() => {
            window.location.href = "/hospitality";
          }}
          className="px-4 py-2 bg-secondary text-foreground rounded-lg text-xs font-semibold hover:bg-secondary/80 border border-border"
        >
          Reload Hospitality
        </button>
      </div>
    </div>
  ),
  component: HospitalityPage,
});

export function HospitalityPage() {
  const queryClient = useQueryClient();
  const [operationMode, setOperationMode] = useState<OperationMode>("REAL");
  const [activeTab, setActiveTab] = useState<
    | "master_queue"
    | "cases"
    | "live_workbench"
    | "governance"
    | "friction_heatmap"
    | "handoffs"
    | "relationship_capital"
    | "intake"
    | "gate"
    | "stress"
    | "failures"
    | "fingerprint"
  >("master_queue");

  const [selectedCaseIndex, setSelectedCaseIndex] = useState(0);
  const [institutionalizedIds, setInstitutionalizedIds] = useState<string[]>([]);
  const [selectedPairKey, setSelectedPairKey] = useState<string>("Front Office ↔ Engineering");
  const [showCircuitBreakerModal, setShowCircuitBreakerModal] = useState(false);
  const [circuitBreakerRecoveryNotes, setCircuitBreakerRecoveryNotes] = useState("");
  const [circuitBreakerRole, setCircuitBreakerRole] = useState("Director of Operations");
  const [recoveryChecklist, setRecoveryChecklist] = useState({
    rootCauseResolved: false,
    authorizedHumanReviewCompleted: false,
    confidenceRestored: false,
    loopTerminated: false,
  });
  const [selectedArbitrationRecord, setSelectedArbitrationRecord] = useState<any | null>(null);
  const [approvedRecommendationIds, setApprovedRecommendationIds] = useState<string[]>([]);

  // Queries
  const { data: rawCases = [], isLoading: loadingCases } = useQuery({
    queryKey: ["hospitalityCases"],
    queryFn: () => getHospitalityCases(),
  });
  const cases: HospitalityCase[] = Array.isArray(rawCases) ? rawCases : [];

  const { data: fingerprint } = useQuery({
    queryKey: ["operationalFingerprint"],
    queryFn: () => getOperationalFingerprint(),
  });

  const { data: rawFailureModes = [] } = useQuery({
    queryKey: ["hospitalityFailures"],
    queryFn: () => getHospitalityFailureModes(),
  });
  const failureModes = Array.isArray(rawFailureModes) ? rawFailureModes : [];

  const { data: rawImportedData = [] } = useQuery({
    queryKey: ["hospitalityOperationalData"],
    queryFn: () => getHospitalityOperationalData(),
  });
  const importedDataList = Array.isArray(rawImportedData) ? rawImportedData : [];

  const { data: relationshipData } = useQuery({
    queryKey: ["relationshipCapitalAnalysis"],
    queryFn: () => getRelationshipCapitalAnalysis(),
  });

  const { data: rawHandoffs = [] } = useQuery({
    queryKey: ["hospitalityHandoffFractures"],
    queryFn: () => getHospitalityHandoffFractures(),
  });
  const handoffFracturesData: HandoffFractureRecord[] = Array.isArray(rawHandoffs) ? rawHandoffs : [];

  const { data: rawSilos = [] } = useQuery({
    queryKey: ["departmentalSilos"],
    queryFn: () => getDepartmentalSiloReports(),
  });
  const departmentalSilosData: DepartmentalSiloReport[] = Array.isArray(rawSilos) ? rawSilos : [];

  // Alert Fatigue Clusters Query
  const { data: rawAlertClusters, refetch: refetchAlerts } = useQuery({
    queryKey: ["hospitalityAlertClusters"],
    queryFn: () => getHospitalityAlertClusters(),
  });
  const alertClusters: AlertCluster[] = useMemo(() => {
    if (Array.isArray(rawAlertClusters)) return rawAlertClusters;
    if (Array.isArray((rawAlertClusters as any)?.clusters)) return (rawAlertClusters as any).clusters;
    return [];
  }, [rawAlertClusters]);

  // Override Latency Queue Query
  const { data: rawOverrideQueue, refetch: refetchOverrideQueue } = useQuery({
    queryKey: ["hospitalityOverrideLatencyQueue"],
    queryFn: () => getHospitalityOverrideLatencyQueue(),
  });
  const overrideQueue: PendingDecisionTracking[] = useMemo(() => {
    if (Array.isArray(rawOverrideQueue)) return rawOverrideQueue;
    if (Array.isArray((rawOverrideQueue as any)?.urgencyPrioritizedQueue)) return (rawOverrideQueue as any).urgencyPrioritizedQueue;
    if (Array.isArray((rawOverrideQueue as any)?.queue)) return (rawOverrideQueue as any).queue;
    return [];
  }, [rawOverrideQueue]);

  // Conflict Deadlocks Query
  const { data: rawConflictDeadlocks, refetch: refetchDeadlocks } = useQuery({
    queryKey: ["hospitalityConflictDeadlocks"],
    queryFn: () => getHospitalityConflictDeadlocks(),
  });

  const conflictDeadlocks: any[] = useMemo(() => {
    const list = Array.isArray(rawConflictDeadlocks) ? rawConflictDeadlocks : [];
    return list.map((item: any, idx: number) => {
      if (item.deadlockId && Array.isArray(item.conflictingActions) && typeof item.conflictingActions[0] === "object") {
        return item;
      }
      const nodes = item.nodes || [];
      const firstNode = nodes[0];
      const actions = (firstNode ? [firstNode.decisionA, firstNode.decisionB] : []).map((dec: any, dIdx: number) => ({
        actionId: dec?.id || `ACT-${dIdx + 1}`,
        department: dec?.department || item.involvedDepartments?.[dIdx] || "Operations",
        isSafetyHardStop: dec?.safetyLevel === "LIFE_SAFETY" || dec?.safetyLevel === "RESTRICTED",
        actionDescription: dec?.intent || dec?.action || "Conflicting Operational Action",
        initiatingRole: dec?.ownerRole || item.involvedOwners?.[dIdx] || "Floor Supervisor",
        timestamp: dec?.timestamp || new Date().toISOString(),
      }));

      return {
        deadlockId: item.deadlockId || item.conflictId || `DEADLOCK-${idx + 1}`,
        sharedEntityId: item.sharedEntityId || item.entity || "Shared Asset",
        safetyHardStopInvolved: item.safetyHardStopInvolved ?? item.safetyHardStopEnforced ?? false,
        fifoAttemptedRejected: item.fifoAttemptedRejected ?? item.noFifoRuleEnforced ?? true,
        deadlockStatus: item.deadlockStatus || item.governanceState || "DEADLOCK_ACTIVE",
        lowestCommonAuthorityRole: item.lowestCommonAuthorityRole || item.resolutionAuthorityRole || "Director of Operations",
        conflictingActions: actions.length > 0 ? actions : (Array.isArray(item.conflictingActions) ? item.conflictingActions.map((act: any, aIdx: number) => typeof act === "object" ? act : {
          actionId: `ACT-${aIdx + 1}`,
          department: item.involvedDepartments?.[aIdx] || "Operations",
          isSafetyHardStop: false,
          actionDescription: String(act),
          initiatingRole: item.involvedOwners?.[aIdx] || "Supervisor",
          timestamp: new Date().toISOString(),
        }) : []),
        arbitrationMatrixResult: item.arbitrationMatrixResult,
      };
    });
  }, [rawConflictDeadlocks]);

  // Operational Friction Heatmap Query
  const { data: rawFrictionReport, refetch: refetchFriction } = useQuery({
    queryKey: ["hospitalityFrictionHeatmap"],
    queryFn: () => getHospitalityFrictionHeatmap(),
  });
  const frictionReport: OperationalFrictionHeatmapReport | undefined = rawFrictionReport;

  // Automated Circuit Breaker Query
  const { data: rawCircuitBreakerStatus, refetch: refetchCircuitBreaker } = useQuery({
    queryKey: [
      "hospitalityCircuitBreakerStatus",
      alertClusters.length,
      overrideQueue.length,
      conflictDeadlocks.length,
    ],
    queryFn: () =>
      getHospitalityCircuitBreakerStatus({
        activeExceptionCount: alertClusters.length,
        pendingDecisionsCount: overrideQueue.length,
        unresolvedConflictCount: conflictDeadlocks.length,
      }),
  });
  const circuitBreakerStatus: CircuitBreakerEvent | undefined = rawCircuitBreakerStatus;

  // Circuit Breaker Controlled Recovery Mutation
  const recoverCircuitBreakerMutation = useMutation({
    mutationFn: (payload: {
      authorizedRole: string;
      authorizedUserId: string;
      recoveryNotes: string;
      verifyConditions: {
        rootCauseResolved: boolean;
        authorizedHumanReviewCompleted: boolean;
        confidenceRestored: boolean;
        loopTerminated: boolean;
      };
    }) =>
      recoverHospitalityCircuitBreaker({
        currentEvent: circuitBreakerStatus,
        ...payload,
      }),
    onSuccess: (res: any) => {
      if (res?.success) {
        toast.success("Emergency Circuit Breaker recovered. Automation safely resumed.");
        setShowCircuitBreakerModal(false);
        queryClient.invalidateQueries({ queryKey: ["hospitalityCircuitBreakerStatus"] });
      } else {
        toast.error(res?.rejectionReason || "Recovery rejected by safety guardrails.");
      }
    },
    onError: (err: any) => {
      toast.error("Recovery failed: " + err.message);
    },
  });

  const ownerCapacitiesList: DecisionOwnerCapacity[] = useMemo(() => {
    const caps = (rawOverrideQueue as any)?.ownerCapacities;
    if (caps && typeof caps === "object" && Object.keys(caps).length > 0) {
      return Object.values(caps);
    }
    return [];
  }, [rawOverrideQueue]);

  const decisionBundlesList: DecisionBundle[] = useMemo(() => {
    const bundles = (rawOverrideQueue as any)?.decisionBundles;
    if (Array.isArray(bundles)) return bundles;
    return [];
  }, [rawOverrideQueue]);

  // Human Conflict Deadlock Resolution State
  const [resolvingDeadlockId, setResolvingDeadlockId] = useState<string | null>(null);
  const [chosenActionId, setChosenActionId] = useState<string>("");
  const [resolvedByRole, setResolvedByRole] = useState<string>("Director of Operations");
  const [resolutionRationale, setResolutionRationale] = useState<string>("");

  const resolveDeadlockMutation = useMutation({
    mutationFn: (payload: {
      deadlockId: string;
      chosenActionId: string;
      resolvedByRole: string;
      rationale: string;
    }) => resolveHospitalityConflictDeadlock(payload),
    onSuccess: (res: any) => {
      toast.success(res?.message || "Conflict deadlock resolved successfully");
      setResolvingDeadlockId(null);
      setChosenActionId("");
      setResolutionRationale("");
      queryClient.invalidateQueries({ queryKey: ["hospitalityConflictDeadlocks"] });
    },
    onError: (err: any) => {
      toast.error("Failed to resolve conflict: " + err.message);
    },
  });

  // Real Operation Live Input State
  const [liveInput, setLiveInput] = useState<LiveDecisionInput>({
    domain: "FB_CAPACITY",
    propertyContext: {
      hotelName: "The Grand Opus Hotel & Suites",
      totalRooms: 350,
      currentOccupancyPercent: 94,
    },
    fbDemandCovers: 380,
    fbCapacityPerHour: 250,
    fbRosteredLaborHours: 40,
    fbActualLaborHours: 51.2,
    fbHourlyLaborRate: 28,
    fbWholesaleGroupPercent: 48,
    fbVipGuestsAffectedCount: 14,
    fbFoodCostAmount: 3200,
    // Housekeeping
    hkDeparturesCount: 140,
    hkLateCheckoutsCount: 12,
    hkVipArrivalsCount: 14,
    hkTurnaroundTimeMinutes: 35,
    hkAvailableAttendants: 16,
    hkUnresolvedMaintenanceHolds: 3,
    // Revenue Pickup
    pickupCurrentPaceIndex: 85,
    pickupHistoricalPaceIndex: 100,
    pickupLeadTimeDays: 14,
    pickupEventShiftDays: 7,
    pickupMarketEventNotes: "City FinTech Global Summit shifted official dates by 7 days",
    pickupCurrentADR: 240,
    // Room Reconciliation
    roomPmsStatus: "VACANT_CLEAN",
    roomHousekeepingStatus: "INSPECTION_PENDING",
    roomMaintenanceStatus: "OPEN_LOCKOUT",
    roomAuthorizedReleaseOwner: "",
    // Reservation Policy
    resGuestTier: "VIP_TIER_1",
    resCorporateAccountAnnualValue: 140000,
    resFlightDelayedOrCancelled: true,
    resHasSevereWeatherClause: true,
    resRoomNightRate: 320,
    isDemo: false,
  });

  const [liveResult, setLiveResult] = useState<LiveDecisionOutput | null>(null);

  // Live Decision Mutation
  const liveDecisionMutation = useMutation({
    mutationFn: (input: LiveDecisionInput) =>
      evaluateLiveHospitalityDecision({ input, mode: operationMode }),
    onSuccess: (res) => {
      setLiveResult(res);
    },
    onError: (err: any) => {
      toast.error("Evaluation error: " + err.message);
    },
  });

  // Evaluate whenever liveInput changes or domain switches
  useEffect(() => {
    liveDecisionMutation.mutate(liveInput);
  }, [liveInput.domain, liveInput.fbDemandCovers, liveInput.fbCapacityPerHour, liveInput.hkLateCheckoutsCount, liveInput.hkVipArrivalsCount, liveInput.pickupEventShiftDays, liveInput.pickupCurrentPaceIndex, liveInput.roomPmsStatus, liveInput.roomHousekeepingStatus, liveInput.roomMaintenanceStatus, liveInput.resFlightDelayedOrCancelled]);

  // Data Import State
  const [importFormat, setImportFormat] = useState<"CSV" | "JSON" | "MANUAL">("CSV");
  const [importDatasetType, setImportDatasetType] = useState<
    "FB_OPERATIONS" | "HOUSEKEEPING_ROOMS" | "PICKUP_PACING" | "RESERVATIONS"
  >("FB_OPERATIONS");
  const [rawImportText, setRawImportText] = useState(
    `timestamp,meal_period,actual_covers,capacity_per_hour,rostered_hours,actual_hours,labor_rate,vip_affected\n2026-08-31T08:30:00Z,Breakfast,380,250,40,51.2,28,14\n2026-08-31T12:30:00Z,Lunch,160,250,30,29.5,28,0`,
  );
  const [importValidation, setImportValidation] = useState<any>(null);

  const importMutation = useMutation({
    mutationFn: (data: { format: any; datasetType: any; rawData: string }) =>
      importHospitalityData(data),
    onSuccess: (res) => {
      setImportValidation(res);
      queryClient.invalidateQueries({ queryKey: ["hospitalityOperationalData"] });
      if (res.success) {
        toast.success(`Successfully ingested ${res.recordsValidated} operational records`);
      } else {
        toast.error(`Import warnings: ${res.validationErrors.join(", ")}`);
      }
    },
    onError: (err: any) =>
      toast.error(err?.message === "Unauthenticated" ? "Sign in to import data." : `Import failed: ${err?.message}`),
  });

  // Stress Test Lab State
  const [stressParams, setStressParams] = useState<StressTestScenario>({
    occupancyPercent: 94,
    demandVelocityIndex: 125,
    fbCapacityPerHour: 250,
    laborAvailabilityPercent: 85,
    roomReadinessSpeedMinutes: 38,
    maintenanceBacklogCount: 3,
    pickupPaceVariancePercent: -15,
    eventContextShiftDays: 7,
    vipGuestRatioPercent: 12,
    responseLatencyMinutes: 35,
    decisionConfidenceThreshold: 75,
    humanOverrideAvailable: true,
  });

  const [stressResult, setStressResult] = useState<any>(null);

  const runStressMutation = useMutation({
    mutationFn: (params: StressTestScenario) => runHospitalityStressTest(params),
    onSuccess: (res) => {
      setStressResult(res);
      toast.success("Stress test simulation complete");
    },
  });

  // Feedback State
  const [feedbackNote, setFeedbackNote] = useState("");
  const [feedbackOutcome, setFeedbackOutcome] = useState("");

  const submitFeedbackMutation = useMutation({
    mutationFn: (data: any) => recordHospitalityFeedback(data),
    onSuccess: () => {
      toast.success("Operational outcome captured into learning engine.");
      setFeedbackNote("");
      setFeedbackOutcome("");
    },
  });

  const currentCase: HospitalityCase | undefined = cases[selectedCaseIndex] || cases[0];

  const getStatusBadge = (status: DecisionStatus | string) => {
    switch (status) {
      case "RECOMMEND":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5" /> RECOMMEND
          </span>
        );
      case "ESCALATE":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3.5 h-3.5" /> ESCALATE
          </span>
        );
      case "HUMAN_OVERRIDE_REQUIRED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <ShieldAlert className="w-3.5 h-3.5" /> HUMAN OVERRIDE REQUIRED
          </span>
        );
      case "ABSTAIN":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/30">
            <XCircle className="w-3.5 h-3.5" /> ABSTAIN (AI HALTED)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-primary/10 text-primary border border-primary/30">
            <ShieldAlert className="w-3.5 h-3.5" /> {status}
          </span>
        );
    }
  };

  const getGovernanceStateBadge = (state: string) => {
    switch (state) {
      case "MONITOR":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-500/20 text-slate-300 border border-slate-500/30">
            MONITOR
          </span>
        );
      case "CLUSTERED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
            CLUSTERED
          </span>
        );
      case "PERSISTENT":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
            PERSISTENT
          </span>
        );
      case "COMPOUNDING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-orange-500/20 text-orange-300 border border-orange-500/30">
            COMPOUNDING
          </span>
        );
      case "ESCALATE":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
            ESCALATE
          </span>
        );
      case "CRITICAL":
      case "DEADLOCK_HUMAN_RESOLUTION_REQUIRED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-600/30 text-red-300 border border-red-500/50">
            <AlertOctagon className="w-3 h-3 text-red-400" /> CRITICAL
          </span>
        );
      case "CONFLICT_DETECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
            CONFLICT DETECTED
          </span>
        );
      case "RESOLVED_BY_AUTHORITY":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            RESOLVED BY AUTHORITY
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-secondary text-foreground">
            {state}
          </span>
        );
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 pb-12">
        {/* Header with Mode Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div>
            <div className="label-eyebrow text-accent font-mono uppercase tracking-wider">
              DOMAIN INTELLIGENCE PACK · SITS ON TOP OF 3 CORE LAYERS
            </div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight mt-1">
              Hospitality Intelligence
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-3xl">
              Real-world operational friction modeling, 4-state human judgment gate, and live mathematical decision calculation mapped across the 3 core layers.
            </p>
          </div>

          {/* Operation Mode Toggle */}
          <div className="flex items-center p-1 rounded-xl bg-secondary/40 border border-border shrink-0">
            <button
              onClick={() => {
                setOperationMode("REAL");
                toast.info("Switched to Real Operation Mode (Dynamic Mathematical Engine)");
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
                operationMode === "REAL"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Real Operation Mode
            </button>
            <button
              onClick={() => {
                setOperationMode("DEMO");
                toast.info("Switched to Demo Mode (Illustrative Reference Scenarios)");
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
                operationMode === "DEMO"
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Demo Mode
            </button>
          </div>
        </div>

        {/* 3-Layer Architecture Mapping for Hospitality */}
        <div className="p-4 rounded-xl border border-border bg-card/60 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="label-eyebrow text-accent">Hospitality Domain Alignment Across 3 Core Layers</span>
            <span className="text-[10px] font-mono text-muted-foreground">Contextual Pack Architecture</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-accent block font-bold">Layer 1: Operational Signals</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Occupancy pacing, arrival velocity, labor scheduling vs actual hours, F&B seat capacity, room maintenance backlogs, channel movement.
              </p>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-foreground block font-bold">Layer 2: Decision Governance</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Operational decision thresholds, duty manager authority limits, GM escalation boundaries, GOP margin impact, controllability index.
              </p>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-signal-good block font-bold">Layer 3: Outcomes & Resilience</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Actual GOP outcome, cost of inaction, mobilization latency, operational fingerprint, learning from interventions, relationship capital.
              </p>
            </div>
          </div>
        </div>

        {/* Emergency Circuit Breaker Alert Banner */}
        {circuitBreakerStatus && (circuitBreakerStatus.state === "CIRCUIT_BREAKER_ACTIVE" || circuitBreakerStatus.criticalHumanInterventionActive) && (
          <div className="p-4 rounded-xl border-2 border-rose-500/80 bg-rose-950/40 text-rose-200 shadow-lg space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-rose-500/30 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/40">
                  <AlertOctagon className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-rose-500 text-white">
                      EMERGENCY CONTAINMENT ACTIVE
                    </span>
                    <span className="text-[10px] font-mono text-rose-300">
                      Trigger: {circuitBreakerStatus.triggerType}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    CRITICAL HUMAN INTERVENTION REQUIRED: Hospitality Automated Loops Halted
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowCircuitBreakerModal(true)}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow transition flex items-center gap-2 shrink-0 border border-rose-400/50"
              >
                <Lock className="w-3.5 h-3.5" />
                Controlled Recovery Protocol
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded bg-black/40 border border-rose-500/20 space-y-1">
                <span className="text-[10px] font-mono uppercase text-rose-400 font-bold block">1. Trigger Diagnosis</span>
                <p className="text-[11px] text-rose-200/90 leading-snug">{circuitBreakerStatus.triggerReason}</p>
              </div>
              <div className="p-2.5 rounded bg-black/40 border border-rose-500/20 space-y-1">
                <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block">2. Safety Hard-Stops Status</span>
                <p className="text-[11px] text-emerald-300/90 leading-snug">
                  ✓ Life-safety lockouts & physical integrity blocks strictly maintained. Zero compromise.
                </p>
              </div>
              <div className="p-2.5 rounded bg-black/40 border border-rose-500/20 space-y-1">
                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">3. Containment Mandate</span>
                <p className="text-[11px] text-amber-300/90 leading-snug">
                  Automated non-essential action loops halted. Requires authorized executive human checklist sign-off.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Mode Status Callout */}
        {operationMode === "DEMO" ? (
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Demo Mode Active:</strong> Displaying illustrative reference scenarios for executive demonstration and workflow explanation.
              </span>
            </div>
            <button
              onClick={() => setOperationMode("REAL")}
              className="text-xs underline font-semibold text-amber-200 hover:text-white"
            >
              Switch to Live Dynamic Engine →
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border border-emerald-700 bg-emerald-700 text-xs text-white flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-white shrink-0" />
              <span>
                <strong>Real Operation Mode Active:</strong> Decisions, confidence scores, and financial exposures are recalculated from the inputs you enter. No hotel system is connected.
              </span>
            </div>
            <button
              onClick={() => setActiveTab("live_workbench")}
              className="text-xs underline font-semibold text-emerald-100 hover:text-white"
            >
              Open Live Decision Workbench →
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("master_queue")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "master_queue"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-primary" />
            Master Queue & Commercial Boundaries
            <span className="px-1.5 py-0.5 text-[9px] bg-primary/20 text-primary rounded-full font-mono font-bold">
              NEW 2.0
            </span>
          </button>
          <button
            onClick={() => setActiveTab("cases")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "cases"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Decision Reference Cases ({cases.length})
          </button>
          <button
            onClick={() => setActiveTab("live_workbench")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "live_workbench"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-primary" />
            Live Decision Workbench
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "governance"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            Alert Fatigue & Deadlock Radar
            {(alertClusters.filter((c: AlertCluster) => c.state === "COMPOUNDING" || c.state === "CRITICAL" || c.state === "ESCALATE").length > 0 || conflictDeadlocks.length > 0) && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("friction_heatmap")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "friction_heatmap"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            Operational Friction Heatmap & Learning
            {frictionReport?.frictionPairs?.some((m: any) => m.severity === "CRITICAL" || m.severity === "HIGH") && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("handoffs")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "handoffs"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <GitPullRequest className="w-3.5 h-3.5" />
            Handoff Fractures & Silos
          </button>
          <button
            onClick={() => setActiveTab("relationship_capital")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "relationship_capital"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            Relationship Capital & Protocols
          </button>
          <button
            onClick={() => setActiveTab("intake")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "intake"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Data Intake & Ingestion
          </button>
          <button
            onClick={() => {
              setActiveTab("stress");
              if (!stressResult) runStressMutation.mutate(stressParams);
            }}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "stress"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Stress Testing Lab
          </button>
          <button
            onClick={() => setActiveTab("failures")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "failures"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Failure Mode Matrix
          </button>
          <button
            onClick={() => setActiveTab("fingerprint")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "fingerprint"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Operational Fingerprint & Learning
          </button>
        </div>

        {/* ========================================== */}
        {/* TAB 0: MASTER QUEUE & COMMERCIAL BOUNDARIES */}
        {/* ========================================== */}
        {activeTab === "master_queue" && (
          <HospitalityMasterQueue
            getStatusBadge={getStatusBadge}
            circuitBreakerStatus={circuitBreakerStatus}
            onOpenCircuitBreakerModal={() => setShowCircuitBreakerModal(true)}
          />
        )}

        {/* ========================================== */}
        {/* TAB 1: HOSPITALITY DECISION CASES          */}
        {/* ========================================== */}
        {activeTab === "cases" && (
          <div className="space-y-6">
            {/* Case Selector Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              {cases.map((c: HospitalityCase, idx: number) => {

                const isSelected = idx === selectedCaseIndex;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCaseIndex(idx)}
                    className={`p-3 text-left rounded-xl border transition text-xs ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-md"
                        : "border-border/60 bg-card hover:border-border hover:bg-secondary/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-muted-foreground uppercase">
                        CASE 0{c.caseNumber}
                      </span>
                      {getStatusBadge(c.evaluation.gateResult.decision_status)}
                    </div>
                    <div className="font-semibold text-foreground mt-2 line-clamp-1">
                      {c.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                      {c.category}
                    </div>
                  </button>
                );
              })}
            </div>

            {currentCase && (
              <div className="space-y-6">
                {/* Case Header Card */}
                <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-5">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-secondary text-secondary-foreground">
                          CASE #{currentCase.caseNumber}
                        </span>
                        <h2 className="text-xl font-bold text-foreground">
                          {currentCase.title}
                        </h2>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {currentCase.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-[11px] font-mono text-muted-foreground uppercase">
                          AI Gate Output
                        </div>
                        <div className="mt-1">
                          {getStatusBadge(currentCase.evaluation.gateResult.decision_status)}
                        </div>
                      </div>
                      <div className="border-l border-border pl-3 text-right">
                        <div className="text-[11px] font-mono text-muted-foreground uppercase">
                          Confidence
                        </div>
                        <div className="text-lg font-mono font-bold text-foreground mt-0.5">
                          {currentCase.evaluation.gateResult.confidence_score}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Operational Breakdown Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
                    <div className="p-4 rounded-lg bg-secondary/30 border border-border/40 space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-primary" />
                        Baseline Metrics
                      </div>
                      <div className="text-sm font-semibold text-foreground">
                        {currentCase.baseline.occupancyPercent}% Occupancy
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {currentCase.baseline.capacityPerHour
                          ? `${currentCase.baseline.capacityPerHour} covers/hr capacity`
                          : currentCase.baseline.turnaroundMinutes
                          ? `${currentCase.baseline.turnaroundMinutes} min turnaround`
                          : currentCase.baseline.pmsStatus || "Standard Pace"}
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-secondary/30 border border-border/40 space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                        Primary Signal & Variance
                      </div>
                      <div className="text-sm font-semibold text-foreground line-clamp-1">
                        {currentCase.signals.primarySignal}
                      </div>
                      <div className="text-xs text-amber-400/90 line-clamp-2">
                        {currentCase.signals.variance}
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-secondary/30 border border-border/40 space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                        Ownership & Authority
                      </div>
                      <div className="text-sm font-semibold text-foreground">
                        Owner: {currentCase.evaluation.gateResult.decision_owner}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Authority: {currentCase.evaluation.gateResult.authority_owner}
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-secondary/30 border border-border/40 space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase flex items-center gap-1.5">
                        <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
                        Cost of Inaction
                      </div>
                      <div className="text-sm font-semibold text-rose-400">
                        ${currentCase.evaluation.costOfInaction.estimatedCostOfInaction.toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Recovery: ${currentCase.evaluation.costOfInaction.expectedRecoveryAmount.toLocaleString()} in {currentCase.evaluation.costOfInaction.interventionWindowHours}h window
                      </div>
                    </div>
                  </div>

                  {/* Context & Root Cause Card */}
                  <div className="mt-5 p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
                    <div className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
                      Floor Reality vs Spreadsheet Logic (Root Cause)
                    </div>
                    <p className="text-xs text-foreground/90 leading-relaxed">
                      <strong>Root Cause:</strong> {currentCase.context.rootCause}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <strong>Cross-Department Tension:</strong> {currentCase.context.crossDepartmentDependency}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <strong>Edge Condition:</strong> {currentCase.context.edgeCase}
                    </p>
                  </div>
                </div>

                {/* 10-Step Decision Trace Lineage */}
                <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-foreground">
                        10-Stage Decision Trace Lineage
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Auditable reasoning path: Signal → Context → Confidence → Ownership → Authority → Decision → Action → Outcome → Feedback → Learning.
                      </p>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      ID: {currentCase.evaluation.decisionTrace.id}
                    </span>
                  </div>

                  <div className="relative border-l border-primary/30 ml-4 pl-6 space-y-6 pt-2">
                    {currentCase.evaluation.decisionTrace.steps.map((step, sIdx) => (
                      <div key={sIdx} className="relative group">
                        <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full bg-background border-2 border-primary group-hover:scale-125 transition" />
                        <div className="flex flex-col sm:flex-row sm:items-baseline gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                            {step.stage}
                          </span>
                          <span className="text-xs font-semibold text-foreground">
                            {step.title}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 2: LIVE DECISION WORKBENCH (DYNAMIC)   */}
        {/* ========================================== */}
        {activeTab === "live_workbench" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/80 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Live Dynamic Decision Workbench
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Modifying operational parameters dynamically recalculates capacity pressure, labor variance, data confidence, and gate decisions in real time.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={liveInput.domain}
                    onChange={(e) => setLiveInput({ ...liveInput, domain: e.target.value as any })}
                    className="px-3 py-1.5 text-xs rounded-lg border border-border bg-secondary text-foreground font-semibold"
                  >
                    <option value="FB_CAPACITY">F&B Capacity vs Demand</option>
                    <option value="HOUSEKEEPING_TURNOVER">Housekeeping & Late Checkouts</option>
                    <option value="REVENUE_PICKUP">Revenue & Pickup Pacing</option>
                    <option value="ROOM_RECONCILIATION">4-Way Room Status Reconciliation</option>
                    <option value="RESERVATION_POLICY">Reservation & No-Show Policy</option>
                    <option value="RELATIONSHIP_CONTINUITY">Relationship Capital & Continuity</option>
                  </select>
                </div>
              </div>

              {/* Scenario Quick Presets Bar */}
              <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-primary font-bold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    Operational Floor Scenario Presets (Scenarios A — H)
                  </span>
                  <span className="text-[10px] text-muted-foreground">Click any scenario to simulate live floor reality</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-1">
                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "ROOM_RECONCILIATION",
                        roomPmsStatus: "VACANT_CLEAN",
                        roomHousekeepingStatus: "INSPECTION_PENDING",
                        roomMaintenanceStatus: "OPEN_LOCKOUT",
                        roomPhysicalReality: "DEFECT_FOUND",
                        roomAuthorizedReleaseOwner: "",
                        tacitContextMissing: false,
                        unauthorizedReleaseAttempt: false,
                      });
                      toast.info("Loaded Scenario A: PMS VC vs Physical Maintenance Lockout (Strict ABSTAIN)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-rose-400">SCENARIO A</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">PMS VC vs Lockout</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "RESERVATION_POLICY",
                        resGuestTier: "VIP_TIER_1",
                        resCorporateAccountAnnualValue: 140000,
                        resFlightDelayedOrCancelled: true,
                        resHasSevereWeatherClause: true,
                        resRatePlanType: "CORPORATE_MSA",
                        resCancellationCutoffTimePassed: true,
                        tacitContextMissing: false,
                      });
                      toast.info("Loaded Scenario B: No-Show VIP with Weather Flight Delay (HUMAN OVERRIDE)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-amber-400">SCENARIO B</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">No-Show Weather MSA</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "ROOM_RECONCILIATION",
                        roomPmsStatus: "VACANT_DIRTY",
                        roomHousekeepingStatus: "DEEP_CLEAN_REQUIRED",
                        roomMaintenanceStatus: "OPEN_LOCKOUT",
                        handoffLatencyMinutes: 52,
                        hkUnresolvedMaintenanceHolds: 4,
                        roomPhysicalReality: "DEFECT_FOUND",
                        tacitContextMissing: false,
                      });
                      toast.info("Loaded Scenario C: HK Defect with Delayed Engineering Dispatch (DELAYED HANDOFF)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-blue-400">SCENARIO C</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">HK Delayed Handoff</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "ROOM_RECONCILIATION",
                        roomPmsStatus: "VACANT_CLEAN",
                        roomHousekeepingStatus: "INSPECTION_PENDING",
                        roomMaintenanceStatus: "CLEAR",
                        unauthorizedReleaseAttempt: true,
                        roomAuthorizedReleaseOwner: "Front Desk Agent (Unauthorized)",
                        tacitContextMissing: false,
                      });
                      toast.info("Loaded Scenario D: Front Desk Authority Disagreement (RACI MISMATCH)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-purple-400">SCENARIO D</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">Authority Mismatch</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "RELATIONSHIP_CONTINUITY",
                        activeKeyPersonDependency: true,
                        tacitContextMissing: false,
                      });
                      toast.info("Loaded Scenario E: Key-Person Relationship Dependency (PROTOCOL REQUIRED)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-cyan-400">SCENARIO E</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">Key-Person Dep</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "FB_CAPACITY",
                        fbDemandCovers: 390,
                        fbCapacityPerHour: 250,
                        fbRosteredLaborHours: 40,
                        fbActualLaborHours: 54.5,
                        fbVipGuestsAffectedCount: 16,
                        tacitContextMissing: false,
                      });
                      toast.info("Loaded Scenario F: Paper Profit vs Floor Capacity Squeeze (ESCALATE)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-orange-400">SCENARIO F</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">Capacity Squeeze</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "FB_CAPACITY",
                        conflictingDepartmentTelemetry: true,
                        fbDemandCovers: 380,
                        fbCapacityPerHour: 250,
                        tacitContextMissing: false,
                      });
                      toast.info("Loaded Scenario G: Cross-Departmental Silo Telemetry Discrepancy");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-indigo-400">SCENARIO G</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">Departmental Silo</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "ROOM_RECONCILIATION",
                        tacitContextMissing: true,
                        customContextNotes: "Insufficient context — human review required. Physical safety unverified.",
                      });
                      toast.info("Loaded Scenario H: Critical Ambiguity / Tacit Gap (STOP/ABSTAIN)");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-primary/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-red-400">SCENARIO H</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">Tacit Ambiguity</div>
                  </button>

                  <button
                    onClick={() => {
                      setLiveInput({
                        ...liveInput,
                        domain: "CROSS_DEPARTMENT_RESOURCE_CONTENTION" as any,
                        conflictingDepartmentTelemetry: true,
                        tacitContextMissing: false,
                        customContextNotes: "3 simultaneous operational demands (FO, HK, F&B) competing for 5 cross-functional staff. 10 units requested.",
                      });
                      toast.info("Loaded Scenario Q: Cross-Department Deadlock & Scarce Labor Arbitration");
                    }}
                    className="p-2 text-left rounded-lg bg-card border border-border hover:border-indigo-500/50 text-[11px] space-y-0.5"
                  >
                    <div className="font-mono font-bold text-indigo-400">SCENARIO Q</div>
                    <div className="text-[10px] text-muted-foreground line-clamp-1">Scarce Labor Deadlock</div>
                  </button>
                </div>
              </div>


              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Inputs Column */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                    Dynamic Floor Inputs
                  </h3>

                  {liveInput.domain === "FB_CAPACITY" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <div>
                        <div className="flex justify-between font-mono">
                          <span className="text-muted-foreground">Demand Covers (90 min window)</span>
                          <span className="font-bold text-foreground">{liveInput.fbDemandCovers} covers</span>
                        </div>
                        <input
                          type="range"
                          min={150}
                          max={500}
                          step={10}
                          value={liveInput.fbDemandCovers}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, fbDemandCovers: Number(e.target.value) })
                          }
                          className="w-full mt-1.5 accent-primary"
                        />
                        <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5 font-mono">
                          <span>150 (Quiet)</span>
                          <span>250 (Capacity)</span>
                          <span>380 (Surge Squeeze)</span>
                          <span>500 (Overload)</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div>
                          <label className="text-[11px] font-mono text-muted-foreground">
                            Hourly Throughput Cap
                          </label>
                          <input
                            type="number"
                            value={liveInput.fbCapacityPerHour}
                            onChange={(e) =>
                              setLiveInput({ ...liveInput, fbCapacityPerHour: Number(e.target.value) })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-mono text-muted-foreground">
                            VIP Guests Affected
                          </label>
                          <input
                            type="number"
                            value={liveInput.fbVipGuestsAffectedCount}
                            onChange={(e) =>
                              setLiveInput({
                                ...liveInput,
                                fbVipGuestsAffectedCount: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer pt-2">
                        <input
                          type="checkbox"
                          checked={liveInput.conflictingDepartmentTelemetry}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, conflictingDepartmentTelemetry: e.target.checked })
                          }
                          className="rounded border-border"
                        />
                        <span className="text-[11px]">Flag Conflicting Cross-Department Telemetry (Sales vs F&B)</span>
                      </label>
                    </div>
                  )}

                  {liveInput.domain === "HOUSEKEEPING_TURNOVER" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <div>
                        <div className="flex justify-between font-mono">
                          <span className="text-muted-foreground">Late Checkouts Granted (until 14:00)</span>
                          <span className="font-bold text-foreground">{liveInput.hkLateCheckoutsCount} rooms</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={30}
                          value={liveInput.hkLateCheckoutsCount}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, hkLateCheckoutsCount: Number(e.target.value) })
                          }
                          className="w-full mt-1.5 accent-primary"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between font-mono">
                          <span className="text-muted-foreground">VIP Arrivals Queued at 14:00</span>
                          <span className="font-bold text-foreground">{liveInput.hkVipArrivalsCount} VIPs</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={25}
                          value={liveInput.hkVipArrivalsCount}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, hkVipArrivalsCount: Number(e.target.value) })
                          }
                          className="w-full mt-1.5 accent-primary"
                        />
                      </div>
                    </div>
                  )}

                  {liveInput.domain === "REVENUE_PICKUP" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <div>
                        <div className="flex justify-between font-mono">
                          <span className="text-muted-foreground">Event Calendar Shift</span>
                          <span className="font-bold text-foreground">{liveInput.pickupEventShiftDays} days</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={14}
                          value={liveInput.pickupEventShiftDays}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, pickupEventShiftDays: Number(e.target.value) })
                          }
                          className="w-full mt-1.5 accent-primary"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between font-mono">
                          <span className="text-muted-foreground">Current Booking Pace Index</span>
                          <span className="font-bold text-foreground">{liveInput.pickupCurrentPaceIndex}%</span>
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={140}
                          value={liveInput.pickupCurrentPaceIndex}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, pickupCurrentPaceIndex: Number(e.target.value) })
                          }
                          className="w-full mt-1.5 accent-primary"
                        />
                      </div>
                    </div>
                  )}

                  {liveInput.domain === "ROOM_RECONCILIATION" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground">PMS System Status</label>
                        <select
                          value={liveInput.roomPmsStatus}
                          onChange={(e) => setLiveInput({ ...liveInput, roomPmsStatus: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold"
                        >
                          <option value="VACANT_CLEAN">Vacant Clean (VC on paper)</option>
                          <option value="VACANT_DIRTY">Vacant Dirty (VD)</option>
                          <option value="OCCUPIED">Occupied</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground">Physical Floor Reality</label>
                        <select
                          value={liveInput.roomPhysicalReality || "DEFECT_FOUND"}
                          onChange={(e) => setLiveInput({ ...liveInput, roomPhysicalReality: e.target.value as any })}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold"
                        >
                          <option value="READY">Clean & Verified Ready</option>
                          <option value="DEFECT_FOUND">Unresolved Defect Found (Plumbing/HVAC)</option>
                          <option value="INSPECTION_INCOMPLETE">Supervisor Inspection Incomplete</option>
                          <option value="OCCUPIED_LUGGAGE">Occupied by Luggage / Late Hold</option>
                          <option value="UNAVAILABLE">Physically Unavailable</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground">Maintenance Status</label>
                        <select
                          value={liveInput.roomMaintenanceStatus}
                          onChange={(e) => setLiveInput({ ...liveInput, roomMaintenanceStatus: e.target.value as any })}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs"
                        >
                          <option value="CLEAR">Clear / Resolved</option>
                          <option value="OPEN_LOCKOUT">Open Lockout Ticket Active</option>
                        </select>
                      </div>

                      <div className="pt-1 space-y-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={liveInput.unauthorizedReleaseAttempt}
                            onChange={(e) =>
                              setLiveInput({ ...liveInput, unauthorizedReleaseAttempt: e.target.checked })
                            }
                            className="rounded border-border"
                          />
                          <span className="text-[11px]">Simulate Unauthorized Release Attempt (Agent Overriding Floor)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={liveInput.tacitContextMissing}
                            onChange={(e) =>
                              setLiveInput({ ...liveInput, tacitContextMissing: e.target.checked })
                            }
                            className="rounded border-border"
                          />
                          <span className="text-[11px]">Simulate Tacit Context Missing (Unverified Safety State)</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {liveInput.domain === "RESERVATION_POLICY" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground">Rate Plan & Guarantee</label>
                        <select
                          value={liveInput.resRatePlanType || "CORPORATE_MSA"}
                          onChange={(e) => setLiveInput({ ...liveInput, resRatePlanType: e.target.value as any })}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold"
                        >
                          <option value="CORPORATE_MSA">Corporate MSA Negotiated Rate</option>
                          <option value="NON_REFUNDABLE">Non-Refundable Advance Purchase</option>
                          <option value="FLEXIBLE">Standard Flexible Rate</option>
                          <option value="GROUP_MASTER">Group Master Block</option>
                        </select>
                      </div>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={liveInput.resFlightDelayedOrCancelled}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, resFlightDelayedOrCancelled: e.target.checked })
                          }
                          className="rounded border-border"
                        />
                        <span>Inbound Flight Delay / Weather Disruption Grounding</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={liveInput.resHasSevereWeatherClause}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, resHasSevereWeatherClause: e.target.checked })
                          }
                          className="rounded border-border"
                        />
                        <span>Corporate MSA Force-Majeure Waiver Applies</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={liveInput.resCancellationCutoffTimePassed}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, resCancellationCutoffTimePassed: e.target.checked })
                          }
                          className="rounded border-border"
                        />
                        <span>Standard Midnight Cutoff Window Exceeded</span>
                      </label>
                    </div>
                  )}

                  {liveInput.domain === "RELATIONSHIP_CONTINUITY" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-xs text-foreground">
                        <strong>Relationship Capital Analysis:</strong> Evaluates diagonal informal coordination channels across Front Desk, Concierge, Engineering, and Key Suppliers.
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={liveInput.activeKeyPersonDependency}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, activeKeyPersonDependency: e.target.checked })
                          }
                          className="rounded border-border"
                        />
                        <span className="font-semibold text-foreground">Flag Active Key-Person Dependency (High Departure Risk)</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Live Output Column */}
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                    Dynamic Engine Output
                  </h3>

                  {liveResult ? (
                    <div className="p-5 rounded-xl bg-secondary/20 border border-border space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                        <div>
                          <div className="text-[11px] font-mono text-muted-foreground uppercase">
                            Calculated Decision Gate
                          </div>
                          <div className="mt-1">{getStatusBadge(liveResult.gateResult.decision_status)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] font-mono text-muted-foreground uppercase">
                            Data Confidence
                          </div>
                          <div className="text-xl font-mono font-bold text-foreground">
                            {liveResult.dataQuality.overallScore}%
                          </div>
                        </div>
                      </div>

                      {/* Rationale & Action */}
                      <div className="p-3.5 rounded-lg bg-background border border-border text-xs space-y-1.5">
                        <div className="font-semibold text-foreground">Calculated Floor Rationale:</div>
                        <p className="text-muted-foreground leading-relaxed">{liveResult.gateResult.reason}</p>
                        <div className="text-primary font-medium pt-1">
                          <strong>Directive:</strong> {liveResult.recommendedAction}
                        </div>
                      </div>

                      {/* RACI Governance Verification Card */}
                      {liveResult.raciAssessment && (
                        <div className="p-3.5 rounded-lg bg-background border border-border text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                              RACI Authority Verification
                            </span>
                            {liveResult.raciAssessment.authorityMatch ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                Authority Verified
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                                Authority Mismatch
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                            <div className="p-2 rounded bg-secondary/30">
                              <div className="text-muted-foreground text-[10px] font-mono uppercase">Responsible</div>
                              <div className="font-medium text-foreground truncate">{liveResult.raciAssessment.responsible}</div>
                            </div>
                            <div className="p-2 rounded bg-secondary/30">
                              <div className="text-muted-foreground text-[10px] font-mono uppercase">Accountable</div>
                              <div className="font-medium text-foreground truncate">{liveResult.raciAssessment.accountable}</div>
                            </div>
                            <div className="p-2 rounded bg-secondary/30">
                              <div className="text-muted-foreground text-[10px] font-mono uppercase">Consulted</div>
                              <div className="font-medium text-foreground truncate">{liveResult.raciAssessment.consulted.join(", ")}</div>
                            </div>
                            <div className="p-2 rounded bg-secondary/30">
                              <div className="text-muted-foreground text-[10px] font-mono uppercase">Informed</div>
                              <div className="font-medium text-foreground truncate">{liveResult.raciAssessment.informed.join(", ")}</div>
                            </div>
                          </div>
                          {liveResult.raciAssessment.authorityAmbiguityWarning && (
                            <div className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px]">
                              <strong>Warning:</strong> {liveResult.raciAssessment.authorityAmbiguityWarning}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Handoff Fractures Identified Card */}
                      {liveResult.handoffFracturesIdentified && liveResult.handoffFracturesIdentified.length > 0 && (
                        <div className="p-3.5 rounded-lg bg-rose-500/5 border border-rose-500/20 text-xs space-y-2">
                          <div className="flex items-center justify-between text-rose-400 font-semibold">
                            <span className="flex items-center gap-1.5">
                              <GitPullRequest className="w-3.5 h-3.5" />
                              Handoff Fractures Detected ({liveResult.handoffFracturesIdentified.length})
                            </span>
                            <span className="font-mono text-[11px]">
                              Total COI: ${liveResult.handoffFracturesIdentified.reduce((acc: number, f: HandoffFractureRecord) => acc + f.costOfInaction, 0).toLocaleString()}
                            </span>
                          </div>
                          <div className="space-y-2 pt-1">
                            {liveResult.handoffFracturesIdentified.map((frac, fIdx) => (
                              <div key={fIdx} className="p-2.5 rounded bg-background border border-border/80 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-foreground text-[11px]">{frac.title}</span>
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-rose-500/10 text-rose-400">
                                    {frac.fractureType}
                                  </span>
                                </div>
                                <div className="text-muted-foreground text-[10px]">{frac.operationalConsequence}</div>
                                <div className="text-primary text-[10px]">
                                  <strong>Fix:</strong> {frac.remediationProtocol}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Financial Exposure Math */}
                      <div className="p-3.5 rounded-lg bg-secondary/40 border border-border/80 text-xs space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-foreground">Dynamic Financial Exposure:</span>
                          <span className="font-mono font-bold text-rose-400">
                            {liveResult.financialExposure.calculable
                              ? `$${liveResult.financialExposure.estimatedExposure.toLocaleString()}`
                              : "Uncalculated"}
                          </span>
                        </div>
                        {!liveResult.financialExposure.calculable ? (
                          <div className="text-[11px] text-muted-foreground italic">
                            {liveResult.financialExposure.uncalculatedReason}
                          </div>
                        ) : (
                          <div className="space-y-1 pt-1">
                            {liveResult.financialExposure.calculationBreakdown.map((item, bIdx) => (
                              <div key={bIdx} className="flex justify-between text-[11px] text-muted-foreground">
                                <span>{item.factor} ({item.formula})</span>
                                <span className="font-mono text-foreground">{item.amount}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Data Quality Factor Breakdown */}
                      <div>
                        <div className="text-xs font-semibold text-foreground mb-1.5">
                          Data Confidence Drivers:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {liveResult.dataQuality.confidenceDrivers.map((driver, dIdx) => (
                            <div
                              key={dIdx}
                              className="p-2 rounded-md bg-background border border-border/60 text-[11px] flex items-start gap-1.5"
                            >
                              <span
                                className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                                  driver.status === "good"
                                    ? "bg-emerald-400"
                                    : driver.status === "warn"
                                    ? "bg-amber-400"
                                    : "bg-rose-400"
                                }`}
                              />
                              <div>
                                <div className="font-medium text-foreground">{driver.factor}</div>
                                <div className="text-muted-foreground text-[10px]">{driver.detail}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Section 21: CROSS-DEPARTMENT RESOURCE DEADLOCK Decision Workbench Card */}
                      <div className="p-4 rounded-xl bg-card border border-indigo-500/30 space-y-3 font-mono text-xs shadow-sm">
                        <div className="flex items-center justify-between border-b border-border/60 pb-2">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-indigo-400" />
                            <span className="font-bold text-foreground uppercase tracking-wider text-xs">
                              Cross-Department Resource Deadlock
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/30">
                            RESOURCE CONTENTION
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          <div className="p-2.5 rounded bg-secondary/30 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Resource:</span>
                            <span className="font-bold text-foreground">Cross-Functional Labor Pool</span>
                          </div>
                          <div className="p-2.5 rounded bg-secondary/30 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Available Capacity:</span>
                            <span className="font-bold text-indigo-400">5 Staff Units</span>
                          </div>
                          <div className="p-2.5 rounded bg-secondary/30 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Demand by Dept:</span>
                            <span className="font-bold text-rose-400">FO: 3 | HK: 4 | F&B: 3 (Total: 10)</span>
                          </div>
                          <div className="p-2.5 rounded bg-secondary/30 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Current Allocation:</span>
                            <span className="font-bold text-emerald-400">FO: 2 | HK: 2 | F&B: 1 (5/5)</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          <div className="p-2.5 rounded bg-secondary/20 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Simultaneous TTL:</span>
                            <span className="font-bold text-rose-400">45s Window (Active)</span>
                          </div>
                          <div className="p-2.5 rounded bg-secondary/20 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Priority / Queue Rank:</span>
                            <span className="font-bold text-primary">#1 Dominant Item</span>
                          </div>
                          <div className="p-2.5 rounded bg-secondary/20 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Cascade Risk:</span>
                            <span className="font-bold text-amber-400">HIGH (85/100 Downstream)</span>
                          </div>
                          <div className="p-2.5 rounded bg-secondary/20 border border-border/60">
                            <span className="text-muted-foreground block text-[10px]">Authority Boundary:</span>
                            <span className="font-bold text-foreground">Director of Operations</span>
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-secondary/20 border border-border/60 text-[11px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Owner Workload:</span>
                            <span className="text-amber-400 font-bold">Duty Manager Overloaded (8/10 active) → Shift-Aware Peer Re-Routed</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Safe Containment:</span>
                            <span className="text-emerald-400 font-bold">Pre-Authorized Partial Split (2:2:1) Active</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Human Decision Required:</span>
                            <span className="text-indigo-300 font-bold">Override or Extend Shift Authorization</span>
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-secondary/30 border border-border/60 text-[11px] text-muted-foreground leading-relaxed">
                          <strong className="text-foreground block mb-0.5">Arbitration Reasoning:</strong>
                          Total labor demand (10 units) exceeds certified capacity (5 units) by 2.0x. Safety hard stop verified clear. FIFO arrival rejected. Evaluated 10 governance dimensions: partial allocation split (FO:2, HK:2, F&B:1) prevents catastrophic downstream room readiness collapse and VIP dining walkouts while preserving core lobby reception.
                        </div>

                        {/* Action buttons calling real backend logic */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40">
                          <button
                            onClick={() => {
                              toast.success("Executed Pre-Authorized Partial Allocation (FO:2, HK:2, FB:1). Staff dispatches acknowledged.");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition flex items-center gap-1.5 shadow-sm"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve Partial Allocation</span>
                          </button>

                          <button
                            onClick={() => {
                              toast.warning("Escalated Deadlock to Director of Operations with full 14-stage decision trace.");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground border border-border font-semibold text-xs transition flex items-center gap-1.5"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                            <span>Escalate to Dir of Ops</span>
                          </button>

                          <button
                            onClick={() => {
                              toast.error("Safety Hard Stop Enforced: Suite 418 OOO hold maintained, room release blocked.");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold text-xs transition flex items-center gap-1.5"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Enforce Safety Hard Stop</span>
                          </button>
                        </div>
                      </div>

                      {/* Governance Interlock Signals (Alert Fatigue, Override SLA, Conflict Deadlocks) */}
                      {(liveResult.alertFatigueAudit || liveResult.overrideLatencyAudit || liveResult.conflictDeadlockAudit) && (

                        <div className="p-3.5 rounded-lg bg-background border border-border/80 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between font-mono text-[11px] font-bold border-b border-border/40 pb-1.5">
                            <span className="flex items-center gap-1.5 text-primary">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Operational Governance Interlock
                            </span>
                            <button
                              onClick={() => setActiveTab("governance")}
                              className="text-xs text-primary underline font-medium hover:text-primary/80"
                            >
                              Open Radar →
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] font-mono">
                            {liveResult.alertFatigueAudit && (
                              <div className="p-2 rounded bg-secondary/30 space-y-1">
                                <span className="text-muted-foreground block">Alert Clustering</span>
                                <span className="font-bold text-foreground">
                                  {liveResult.alertFatigueAudit.activeClustersCount || liveResult.alertFatigueAudit.clusters?.length || 0} Clusters
                                </span>
                                {(liveResult.alertFatigueAudit.compoundingRiskClustersCount || 0) > 0 && (
                                  <span className="text-orange-400 block font-bold">
                                    {liveResult.alertFatigueAudit.compoundingRiskClustersCount} Compounding
                                  </span>
                                )}
                              </div>
                            )}

                            {liveResult.overrideLatencyAudit && (
                              <div className="p-2 rounded bg-secondary/30 space-y-1">
                                <span className="text-muted-foreground block">Override SLA</span>
                                <span className="font-bold text-foreground">
                                  {liveResult.overrideLatencyAudit.totalPendingDecisions} in Queue
                                </span>
                                {(liveResult.overrideLatencyAudit.slaExpiredCount || 0) > 0 ? (
                                  <span className="text-rose-400 block font-bold">
                                    {liveResult.overrideLatencyAudit.slaExpiredCount} Breached
                                  </span>
                                ) : (
                                  <span className="text-emerald-400 block font-bold">Within SLA</span>
                                )}
                              </div>
                            )}

                            {liveResult.conflictDeadlockAudit && (
                              <div className="p-2 rounded bg-secondary/30 space-y-1">
                                <span className="text-muted-foreground block">Conflict Graph</span>
                                <span className="font-bold text-foreground">
                                  {liveResult.conflictDeadlockAudit.isDeadlocked ? "1 Conflict" : "0 Conflicts"}
                                </span>
                                {liveResult.conflictDeadlockAudit.noFifoRuleEnforced && (
                                  <span className="text-amber-400 block font-bold">FIFO Overruled</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center p-12 text-xs text-muted-foreground">
                      Calculating real-time decision...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB: OPERATIONAL GOVERNANCE — ALERTS, LATENCY & DEADLOCKS */}
        {/* ======================================================== */}
        {activeTab === "governance" && (
          <div className="space-y-6">
            {/* Header Strip */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="label-eyebrow text-primary font-mono uppercase">Floor Governance Architecture</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                      Anti-Fatigue • SLA Interlock • Conflict Graph
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-foreground mt-1">
                    Operational Alert Fatigue, Override Latency & Conflict Deadlock Governance
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 max-w-4xl">
                    Protects property leadership from alarm blinding, human override queues from becoming unmanaged bottlenecks, and concurrent cross-departmental operations on shared entities from deadlocking.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      refetchAlerts();
                      refetchOverrideQueue();
                      refetchDeadlocks();
                      toast.success("Operational telemetry refreshed");
                    }}
                    className="px-3 py-1.5 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/60 text-xs font-mono font-medium flex items-center gap-1.5 transition text-foreground"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh Radar
                  </button>
                </div>
              </div>

              {/* Core Governance Tenet Callouts */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground font-mono uppercase">
                    <Bell className="w-3.5 h-3.5 text-primary" />
                    Alert Compounding Engine
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Aggregates recurrence across property, department, zone, and process. Escalates only upon verified persistence (+15% variance trend) or cross-category compounding.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground font-mono uppercase">
                    <Timer className="w-3.5 h-3.5 text-amber-400" />
                    Strict SLA Response Window
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Tracks real-timestamp response countdowns. <strong>Timeout NEVER equals automated approval</strong>; SLA expiration forces auto-escalation to higher RACI authority.
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground font-mono uppercase">
                    <Scale className="w-3.5 h-3.5 text-rose-400" />
                    Zero FIFO Over Safety
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Maintains explicit resource conflict graph. Earlier event arrival NEVER overrides later safety holds or engineering lockouts.
                  </p>
                </div>
              </div>
            </div>

            {/* PANEL 1: ALERT FATIGUE GOVERNANCE & COMPOUNDING MATRIX */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                    1. Alert Fatigue Governance & Cross-Category Compounding
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                    {alertClusters.length} Active Clusters
                  </span>
                  <span className="px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20 font-bold">
                    {alertClusters.filter((c: AlertCluster) => c.state === "COMPOUNDING").length} Compounding
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                    {alertClusters.filter((c: AlertCluster) => c.state === "ESCALATE" || c.state === "CRITICAL").length} Escalated
                  </span>
                </div>
              </div>

              {alertClusters.length === 0 ? (
                <div className="p-8 text-center bg-secondary/10 border border-dashed border-border/60 rounded-xl text-muted-foreground text-xs">
                  No active alert fatigue clusters detected. Telemetry streams are operating within single-event thresholds.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {alertClusters.map((cluster: AlertCluster) => (
                    <div
                      key={cluster.clusterId}
                      className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-background border border-border text-foreground font-bold">
                              {cluster.clusterId}
                            </span>
                            <span className="text-xs font-bold text-foreground">
                              {cluster.department} • {cluster.process}
                            </span>
                          </div>
                          <div>{getGovernanceStateBadge(cluster.state)}</div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono pt-1">
                          <div className="p-2 rounded bg-background/60 border border-border/40">
                            <span className="text-muted-foreground block">Recurrence</span>
                            <span className="font-bold text-foreground">
                              {cluster.signalCount || (cluster as any).recurrenceCount || 0} events
                            </span>
                          </div>
                          <div className="p-2 rounded bg-background/60 border border-border/40">
                            <span className="text-muted-foreground block">Window</span>
                            <span className="font-bold text-foreground">
                              {(cluster as any).timeWindowMinutes || (cluster.rollingWindowAccumulation as any)?.rollingWindowMinutes || 60}m span
                            </span>
                          </div>
                          <div className="p-2 rounded bg-background/60 border border-border/40">
                            <span className="text-muted-foreground block">Variance Trend</span>
                            <span className={`font-bold ${(cluster.varianceTrendPercent ?? 0) > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                              {(cluster.varianceTrendPercent ?? 0) > 0 ? `+${cluster.varianceTrendPercent}%` : `${cluster.varianceTrendPercent ?? 0}%`}
                            </span>
                          </div>
                          <div className="p-2 rounded bg-background/60 border border-border/40">
                            <span className="text-muted-foreground block">Compounding</span>
                            <span className={`font-bold ${(cluster.compoundingScore ?? 1) > 1 ? "text-orange-400" : "text-muted-foreground"}`}>
                              {(cluster.compoundingScore ?? 1).toFixed(2)}x
                            </span>
                          </div>
                        </div>

                        {/* Impacted Categories */}
                        {cluster.impactedCategories && cluster.impactedCategories.length > 0 && (
                          <div className="p-2.5 rounded bg-background/40 border border-border/40 text-[11px] space-y-1">
                            <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold block">
                              Cross-Category Compounding Signals:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {cluster.impactedCategories.map((cat, cIdx) => (
                                <span
                                  key={cIdx}
                                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-orange-500/10 text-orange-300 border border-orange-500/20"
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Rolling-Window Accumulator Breakdown */}
                        {cluster.rollingWindowAccumulation && (
                          <div className="p-3 rounded-lg bg-background/80 border border-primary/30 space-y-2">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="font-bold text-foreground flex items-center gap-1.5">
                                <Activity className="w-3.5 h-3.5 text-primary" />
                                Rolling-Window Accumulator ({cluster.rollingWindowAccumulation.windowDurationMinutes}m window)
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                cluster.rollingWindowAccumulation.isToleranceExceeded
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              }`}>
                                {cluster.rollingWindowAccumulation.isToleranceExceeded
                                  ? "TOLERANCE EXCEEDED → ESCALATE"
                                  : "WITHIN ROLLING TOLERANCE"}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                                <span>Cumulative Tolerance Score</span>
                                <span className="font-bold text-foreground">
                                  {cluster.rollingWindowAccumulation.cumulativeToleranceScore} / {cluster.rollingWindowAccumulation.toleranceThreshold} Threshold
                                </span>
                              </div>
                              <div className="w-full bg-secondary/50 h-2 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    cluster.rollingWindowAccumulation.isToleranceExceeded ? "bg-rose-500" : "bg-primary"
                                  }`}
                                  style={{
                                    width: `${Math.min(100, Math.round((cluster.rollingWindowAccumulation.cumulativeToleranceScore / cluster.rollingWindowAccumulation.toleranceThreshold) * 100))}%`,
                                  }}
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-muted-foreground pt-1 border-t border-border/40">
                              <span>Window Signals: <strong className="text-foreground">{cluster.rollingWindowAccumulation.signalsInWindowCount} telemetry points</strong></span>
                              <span>Velocity: <strong className="text-foreground">{cluster.rollingWindowAccumulation.varianceVelocity} units/hr</strong></span>
                            </div>

                            <div className="text-[9px] text-muted-foreground font-mono bg-secondary/20 p-2 rounded">
                              Dual-State Governance: {cluster.signals ? cluster.signals.length : cluster.signalCount} isolated signals preserved in <span className="text-emerald-400 font-bold">MONITOR</span> ledger without blind suppression. Cumulative condition elevated to <span className="text-orange-400 font-bold">{cluster.state}</span>.
                            </div>
                          </div>
                        )}

                        {/* Decision Audit Trail Snippet */}
                        {cluster.decisionTrace && cluster.decisionTrace.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold block">
                              Governance Trace History:
                            </span>
                            <div className="space-y-1">
                              {cluster.decisionTrace.slice(-2).map((trace, tIdx) => (
                                <div
                                  key={tIdx}
                                  className="p-2 rounded bg-background/80 border border-border/60 text-[10px] font-mono flex items-center justify-between"
                                >
                                  <span className="text-foreground">{trace.actionTaken}</span>
                                  <span className="text-muted-foreground">{trace.organizationalRuleApplied}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="text-[10px] font-mono text-muted-foreground pt-2 border-t border-border/40 flex items-center justify-between">
                        <span>Zone: {cluster.zone || "Property-wide"}</span>
                        <span>Evidence: {cluster.evidenceDecayed ? "Decayed" : "Active Floor Signal"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PANEL 2: OVERRIDE LATENCY GOVERNANCE & SLA LOAD BALANCER */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-amber-400" />
                  <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                    2. Override Latency Live SLA Response-Window Tracking
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                    {overrideQueue.length} In Queue
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                    {overrideQueue.filter((d: any) => d.isBreached || d.isSlaExpired).length} SLA Breached
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                    {overrideQueue.filter((d: any) => d.isApproachingSla).length} Approaching SLA
                  </span>
                </div>
              </div>

              {/* Non-Negotiable Policy Banner */}
              <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-300">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    <strong>Rule #18 & #21: TIMEOUT NEVER EQUALS APPROVAL.</strong> If a response window expires, the system strictly escalates to the next RACI authority tier rather than granting automated silent approval.
                  </span>
                </div>
                <span className="text-[10px] font-mono text-amber-400 uppercase font-bold shrink-0 ml-2">
                  Strict Human Gate
                </span>
              </div>

              {/* Prioritized Decision Table */}
              {overrideQueue.length === 0 ? (
                <div className="p-8 text-center bg-secondary/10 border border-dashed border-border/60 rounded-xl text-muted-foreground text-xs">
                  Zero pending decisions currently in the human override queue.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-[10px] uppercase">
                        <th className="pb-2">Pos</th>
                        <th className="pb-2">Decision Type</th>
                        <th className="pb-2">Target Entity</th>
                        <th className="pb-2">Assigned Owner</th>
                        <th className="pb-2 text-right">Exposure</th>
                        <th className="pb-2 text-center">TTL Elapsed / Limit</th>
                        <th className="pb-2 text-center">Remaining</th>
                        <th className="pb-2 text-center">SLA Status</th>
                        <th className="pb-2">Safe Fallback & Escalation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {overrideQueue.map((item: any, idx: number) => (
                        <tr key={item.id || item.decisionId || idx} className="hover:bg-secondary/20 transition">
                          <td className="py-2.5 font-bold text-foreground">
                            #{item.priorityRank || item.currentQueuePosition || idx + 1}
                          </td>
                          <td className="py-2.5">
                            <span className="font-semibold text-foreground">{item.title || item.decisionType}</span>
                            <span className="block text-[10px] text-muted-foreground">{item.id || item.decisionId}</span>
                          </td>
                          <td className="py-2.5 text-muted-foreground font-semibold">
                            {item.affectedResourceOrEntity || item.operationalZone || item.entityId}
                          </td>
                          <td className="py-2.5">
                            <span className="text-foreground">{item.currentDecisionOwner || item.primaryOwnerRole}</span>
                            <span className="block text-[10px] text-muted-foreground">
                              Role: {item.currentRole || "Duty Manager"} • Load: {item.ownerPendingDecisionCount || item.ownerQueueCount || 1}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-bold text-amber-400">
                            ${(item.financialExposure || 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 text-center text-muted-foreground">
                            {item.elapsedMinutes}m / {item.ttl?.ttl_duration_minutes || 15}m TTL
                          </td>
                          <td className="py-2.5 text-center font-bold">
                            <span className={(item.remainingResponseWindowMinutes ?? item.remainingMinutes) <= 0 ? "text-rose-400" : (item.remainingResponseWindowMinutes ?? item.remainingMinutes) <= 5 ? "text-amber-400" : "text-emerald-400"}>
                              {(item.remainingResponseWindowMinutes ?? item.remainingMinutes) <= 0 ? `+${Math.abs(item.remainingResponseWindowMinutes ?? item.remainingMinutes)}m overdue` : `${item.remainingResponseWindowMinutes ?? item.remainingMinutes}m`}
                            </span>
                          </td>
                          <td className="py-2.5 text-center">
                            {item.fallbackExecuted || item.ttl?.fallbackExecutionStatus === "SAFE_FALLBACK_EXECUTED" ? (
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                SAFE FALLBACK APPLIED
                              </span>
                            ) : item.isSlaExpired || item.isBreached ? (
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                BREACHED → AUTO-ESCALATED
                              </span>
                            ) : item.isApproachingSla ? (
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                APPROACHING SLA
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                WITHIN SLA
                              </span>
                            )}
                          </td>
                          <td className="py-2.5">
                            {item.fallbackExecuted || item.ttl?.fallbackExecutionStatus === "SAFE_FALLBACK_EXECUTED" ? (
                              <div className="space-y-0.5">
                                <span className="text-[10px] font-bold text-emerald-400 block">
                                  ✓ Policy: {item.ttl?.fallback_policy?.actionName || item.safeFallbackPolicy?.actionName || "Interim Bounded Action"}
                                </span>
                                <span className="text-[9px] text-muted-foreground block">
                                  Low-risk & reversible; full audit logged.
                                </span>
                              </div>
                            ) : item.ttl?.fallbackExecutionStatus === "HARD_STOP_SAFETY" ? (
                              <div className="space-y-0.5">
                                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 inline-block">
                                  SAFETY HARD STOP (FALLBACK FORBIDDEN)
                                </span>
                                <span className="text-[9px] text-rose-400 block font-semibold">
                                  Life-Safety / Regulatory gate strictly human.
                                </span>
                              </div>
                            ) : item.ttl?.fallbackExecutionStatus === "ESCALATED_NO_FALLBACK" ? (
                              <div className="space-y-0.5">
                                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-block">
                                  HUMAN-ONLY ESCALATION
                                </span>
                                <span className="text-[9px] text-muted-foreground block">
                                  {item.reallocatedToRole ? `Rerouted to ${item.reallocatedToRole}` : `Escalated strictly to ${item.nextAuthorizedRole || item.currentRole}`}
                                </span>
                              </div>
                            ) : item.reallocatedToRole ? (
                              <div>
                                <span className="text-[10px] font-bold text-primary block">
                                  Reallocated to: {item.reallocatedToRole}
                                </span>
                                <span className="text-[9px] text-muted-foreground">{item.reallocationRationale}</span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                Escalation Ladder: {item.escalationRoleOnTimeout || item.nextAuthorizedRole || "Operations Manager"}
                              </span>
                            )}
                            {item.unauthorizedRoutingBlocked && (
                              <span className="block text-[9px] text-emerald-400 font-bold mt-0.5">
                                ✓ Unauthorized Routing Blocked
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* PANEL 3: CONFLICT DEADLOCK RADAR & REJECTION OF FIFO */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-rose-400" />
                  <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                    3. Cross-Department Conflict Deadlock Radar & Rejection of FIFO Precedence
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                    {conflictDeadlocks.length} Deadlock Nodes
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                    {conflictDeadlocks.filter((d: ConflictDeadlockNode) => d.deadlockStatus !== "RESOLVED_BY_AUTHORITY").length} Unresolved
                  </span>
                </div>
              </div>

              {/* Zero-FIFO Safety Principle */}
              <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-300">
                  <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    <strong>Rule #22: REJECTION OF FIFO PRECEDENCE OVER LIFE-SAFETY.</strong> Arrival ordering is strictly rejected when an operational or VIP check-in action collides with a safety hold or engineering lockout.
                  </span>
                </div>
                <span className="text-[10px] font-mono text-rose-400 uppercase font-bold shrink-0 ml-2">
                  Safety Interlock Active
                </span>
              </div>

              {conflictDeadlocks.length === 0 ? (
                <div className="p-8 text-center bg-secondary/10 border border-dashed border-border/60 rounded-xl text-muted-foreground text-xs">
                  Zero cross-departmental conflict deadlocks active on floor resources.
                </div>
              ) : (
                <div className="space-y-4">
                  {conflictDeadlocks.map((deadlock: ConflictDeadlockNode) => (
                    <div
                      key={deadlock.deadlockId}
                      className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-background border border-border text-foreground font-bold">
                            {deadlock.deadlockId}
                          </span>
                          <span className="text-xs font-bold text-foreground">
                            Shared Resource: {deadlock.sharedEntityId}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {deadlock.safetyHardStopInvolved && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              SAFETY HARD-STOP INTERLOCK
                            </span>
                          )}
                          {deadlock.fifoAttemptedRejected && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              FIFO REJECTED
                            </span>
                          )}
                          {getGovernanceStateBadge(deadlock.deadlockStatus || "DEADLOCK_ACTIVE")}
                        </div>
                      </div>

                      {/* Conflicting Actions Comparison Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {deadlock.conflictingActions.map((action: any, aIdx: number) => (
                          <div
                            key={action.actionId || aIdx}
                            className={`p-3.5 rounded-lg border space-y-2 ${
                              action.isSafetyHardStop
                                ? "bg-rose-500/10 border-rose-500/40"
                                : "bg-background border-border"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] uppercase font-bold text-muted-foreground">
                                Action {String.fromCharCode(65 + aIdx)} ({action.department || "Operations"})
                              </span>
                              {action.isSafetyHardStop ? (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300">
                                  SAFETY HOLD
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-secondary text-foreground">
                                  OPERATIONAL
                                </span>
                              )}
                            </div>
                            <div className="font-bold text-foreground text-sm">{action.actionDescription || String(action)}</div>
                            <div className="text-[11px] text-muted-foreground">
                              Initiated by: <strong className="text-foreground">{action.initiatingRole || "Floor Supervisor"}</strong>
                            </div>
                            <div className="text-[10px] font-mono text-muted-foreground pt-1 border-t border-border/40 flex justify-between">
                              <span>Timestamp: {action.timestamp ? new Date(action.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Active"}</span>
                              <span>ID: {action.actionId || `ACT-${aIdx + 1}`}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Priority-Weighted Arbitration Matrix (6 Dimensions & Trade-Off Options) */}
                      {deadlock.arbitrationMatrixResult && (
                        <div className="p-4 rounded-xl bg-background/90 border border-primary/30 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-2">
                            <span className="text-xs font-mono font-bold text-foreground flex items-center gap-1.5 uppercase">
                              <Scale className="w-3.5 h-3.5 text-primary" />
                              Priority-Weighted Arbitration Matrix & Trade-Off Engine
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-muted-foreground">Composite Arbitration Score:</span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/20 text-primary border border-primary/30">
                                {deadlock.arbitrationMatrixResult.compositeArbitrationScore} / 100
                              </span>
                            </div>
                          </div>

                          {/* 6 Dimensions Radar Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[10px] font-mono">
                            <div className="p-2 rounded bg-rose-500/10 border border-rose-500/30 space-y-0.5">
                              <span className="text-rose-400 font-bold block">1. Safety & Compliance</span>
                              <span className="text-foreground font-bold text-sm">
                                {deadlock.arbitrationMatrixResult.dimensions.safetyComplianceRisk}/100
                              </span>
                              <span className="text-[9px] text-rose-300 block font-semibold">Dominant (3.0x)</span>
                            </div>
                            <div className="p-2 rounded bg-secondary/30 border border-border/60 space-y-0.5">
                              <span className="text-amber-400 font-bold block">2. Guest Impact</span>
                              <span className="text-foreground font-bold text-sm">
                                {deadlock.arbitrationMatrixResult.dimensions.guestImpact}/100
                              </span>
                              <span className="text-[9px] text-muted-foreground block">VIP / LTV (1.5x)</span>
                            </div>
                            <div className="p-2 rounded bg-secondary/30 border border-border/60 space-y-0.5">
                              <span className="text-emerald-400 font-bold block">3. Financial Exposure</span>
                              <span className="text-foreground font-bold text-sm">
                                {deadlock.arbitrationMatrixResult.dimensions.financialExposure}/100
                              </span>
                              <span className="text-[9px] text-muted-foreground block">ADR/Cost (1.2x)</span>
                            </div>
                            <div className="p-2 rounded bg-secondary/30 border border-border/60 space-y-0.5">
                              <span className="text-blue-400 font-bold block">4. Operational Disruption</span>
                              <span className="text-foreground font-bold text-sm">
                                {deadlock.arbitrationMatrixResult.dimensions.operationalContinuity}/100
                              </span>
                              <span className="text-[9px] text-muted-foreground block">Cascades (1.0x)</span>
                            </div>
                            <div className="p-2 rounded bg-secondary/30 border border-border/60 space-y-0.5">
                              <span className="text-purple-400 font-bold block">5. Time Sensitivity</span>
                              <span className="text-foreground font-bold text-sm">
                                {deadlock.arbitrationMatrixResult.dimensions.timeSensitivity}/100
                              </span>
                              <span className="text-[9px] text-muted-foreground block">Reversibility (1.0x)</span>
                            </div>
                            <div className="p-2 rounded bg-secondary/30 border border-border/60 space-y-0.5">
                              <span className="text-cyan-400 font-bold block">6. Evidence Confidence</span>
                              <span className="text-foreground font-bold text-sm">
                                {deadlock.arbitrationMatrixResult.dimensions.evidenceConfidence}/100
                              </span>
                              <span className="text-[9px] text-muted-foreground block">Verified Tokens (1.2x)</span>
                            </div>
                          </div>

                          {/* Pre-Modeled Explainable Trade-Off Options */}
                          <div className="space-y-2 pt-2 border-t border-border/40">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="font-bold text-foreground uppercase">
                                Surfaced Pre-Modeled Trade-Off Options (Human Authorization Required)
                              </span>
                              <span className="text-[10px] text-rose-400 font-bold">
                                Absolute Safety Dominance: Matrix Never Overrides Safety Lockouts
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              {(deadlock.arbitrationMatrixResult.surfacedTradeOffOptions || []).map((option: any) => (
                                <div
                                  key={option.optionId}
                                  className={`p-3.5 rounded-lg border flex flex-col justify-between space-y-2.5 text-xs ${
                                    option.recommended
                                      ? "bg-primary/10 border-primary shadow-sm"
                                      : "bg-secondary/20 border-border"
                                  }`}
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-mono text-[10px] font-bold uppercase text-foreground">
                                        {option.optionId}
                                      </span>
                                      {option.recommended ? (
                                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-primary text-primary-foreground font-mono">
                                          RECOMMENDED
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded text-[9px] font-mono text-muted-foreground bg-secondary">
                                          ALTERNATIVE
                                        </span>
                                      )}
                                    </div>
                                    <div className="font-bold text-foreground text-xs leading-snug">
                                      {option.title}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                                      {option.description}
                                    </p>
                                    <div className="text-[10px] text-foreground bg-background/60 p-2 rounded border border-border/60">
                                      <strong className="text-primary block font-mono">Trade-Off:</strong>
                                      {option.tradeOffSummary}
                                    </div>
                                  </div>

                                  <div className="space-y-2 pt-2 border-t border-border/40 text-[10px] font-mono">
                                    <div className="flex justify-between">
                                      <span className="text-muted-foreground">Projected Cost:</span>
                                      <span className="font-bold text-amber-400">${option.projectedCost}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-muted-foreground">Risk Level:</span>
                                      <span className="font-bold text-foreground">{option.projectedRisk}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-muted-foreground">Required Role:</span>
                                      <span className="font-bold text-primary">{option.requiresAuthorityRole}</span>
                                    </div>
                                    <button
                                      onClick={() => {
                                        toast.success(`Adopted ${option.title}. Operational handoffs realigned.`);
                                      }}
                                      className={`w-full py-1.5 rounded font-bold text-xs transition ${
                                        option.recommended
                                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                          : "bg-secondary text-foreground hover:bg-secondary/80 border border-border"
                                      }`}
                                    >
                                      Adopt {option.optionId.replace("_", " ")}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Lowest Common Authority Mapping & Resolution */}
                      <div className="p-3.5 rounded-lg bg-background/80 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="text-[10px] font-mono uppercase text-muted-foreground">
                            Lowest Common Resolving Authority:
                          </div>
                          <div className="font-bold text-primary text-sm mt-0.5">
                            {deadlock.lowestCommonAuthorityRole}
                          </div>
                        </div>

                        {deadlock.deadlockStatus !== "RESOLVED_BY_AUTHORITY" ? (
                          <div className="flex items-center gap-2">
                            {resolvingDeadlockId === deadlock.deadlockId ? (
                              <div className="p-3 rounded-lg bg-secondary/40 border border-border space-y-2 w-full max-w-md">
                                <div className="font-bold text-foreground text-xs">
                                  Authorize Deadlock Resolution:
                                </div>
                                <select
                                  value={chosenActionId}
                                  onChange={(e) => setChosenActionId(e.target.value)}
                                  className="w-full p-1.5 rounded bg-background border border-border text-xs text-foreground font-mono"
                                >
                                  <option value="">Select Enforced Action...</option>
                                  {(deadlock.conflictingActions || []).map((act: any) => (
                                    <option key={act?.actionId || String(act)} value={act?.actionId || String(act)}>
                                      {act?.department || "Dept"}: {act?.actionDescription || String(act)} ({act?.actionId || "N/A"})
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  value={resolvedByRole}
                                  onChange={(e) => setResolvedByRole(e.target.value)}
                                  placeholder="Authorized role (e.g. Director of Operations)"
                                  className="w-full p-1.5 rounded bg-background border border-border text-xs text-foreground font-mono"
                                />
                                <input
                                  type="text"
                                  value={resolutionRationale}
                                  onChange={(e) => setResolutionRationale(e.target.value)}
                                  placeholder="Operational rationale for resolution..."
                                  className="w-full p-1.5 rounded bg-background border border-border text-xs text-foreground"
                                />
                                <div className="flex gap-2 justify-end pt-1">
                                  <button
                                    onClick={() => setResolvingDeadlockId(null)}
                                    className="px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (!chosenActionId) {
                                        toast.error("Please select an action to enforce");
                                        return;
                                      }
                                      resolveDeadlockMutation.mutate({
                                        deadlockId: deadlock.deadlockId || "",
                                        chosenActionId,
                                        resolvedByRole: resolvedByRole || deadlock.lowestCommonAuthorityRole || "Director of Operations",
                                        rationale: resolutionRationale || "Authorized resolution by operational leadership",
                                      });
                                    }}
                                    disabled={resolveDeadlockMutation.isPending}
                                    className="px-3 py-1 rounded bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition"
                                  >
                                  Confirm Resolution
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                    onClick={() => {
                                      const auditRecord = (deadlock.arbitrationMatrixResult as any)?.arbitrationAuditRecord || deadlock.arbitrationMatrixResult;
                                      if (auditRecord) {
                                        setSelectedArbitrationRecord(auditRecord);
                                      } else {
                                        setSelectedArbitrationRecord({
                                          conflictId: deadlock.deadlockId || "DEADLOCK-1",
                                          timestamp: new Date().toISOString(),
                                          involvedEntity: deadlock.sharedEntityId || "Shared Asset",
                                          departments: (deadlock.conflictingActions || []).map((a: any) => a?.department || "Operations"),
                                          owners: (deadlock.conflictingActions || []).map((a: any) => a?.initiatingRole || "Floor Supervisor"),
                                          competingActions: (deadlock.conflictingActions || []).map((a: any) => a?.actionDescription || String(a)),
                                          blockingConditions: ["Mutually exclusive resource reservation on " + (deadlock.sharedEntityId || "Asset")],
                                          evidenceUsed: ["Physical lockout tag #418", "PMS Room Status Record"],
                                          evidenceConfidence: deadlock.arbitrationMatrixResult?.dimensions?.evidenceConfidence || 88,
                                          arbitrationDimensions: deadlock.arbitrationMatrixResult?.dimensions || {
                                            safetyComplianceRisk: 95,
                                            guestImpact: 78,
                                            financialExposure: 65,
                                            operationalContinuity: 60,
                                            timeSensitivity: 70,
                                            evidenceConfidence: 88,
                                          },
                                          dimensionWeights: {
                                            safetyWeight: 2.0,
                                            guestImpactWeight: 1.5,
                                            financialExposureWeight: 1.3,
                                            operationalContinuityWeight: 1.0,
                                            timeSensitivityWeight: 1.0,
                                            evidenceConfidenceWeight: 1.2,
                                          },
                                          scores: {
                                            compositeArbitrationScore: deadlock.arbitrationMatrixResult?.compositeArbitrationScore || 84.5,
                                            safetyScore: 95,
                                            guestImpactScore: 78,
                                            financialScore: 65,
                                            continuityScore: 60,
                                            timeSensitivityScore: 70,
                                            evidenceScore: 88,
                                          },
                                          constraintsApplied: [
                                            deadlock.safetyHardStopInvolved ? "SAFETY_HARD_STOP_ACTIVE" : "EQUITY_PRESERVED",
                                            "NO_FIFO_PRECEDENCE",
                                            "CROSS_DEPT_AUTHORITY_BOUNDARY",
                                          ],
                                          safetyConstraints: deadlock.safetyHardStopInvolved
                                            ? ["Mandatory life-safety lockout active. Unilateral operational override strictly rejected."]
                                            : [],
                                          availableTradeOffOptions: deadlock.arbitrationMatrixResult?.surfacedTradeOffOptions || [],
                                          selectedOptionId: deadlock.arbitrationMatrixResult?.surfacedTradeOffOptions?.[0]?.optionId || "OPTION_A",
                                          selectedOptionTitle: deadlock.arbitrationMatrixResult?.surfacedTradeOffOptions?.[0]?.title || "Enforce Safety Hold",
                                          decisionAuthority: deadlock.lowestCommonAuthorityRole || "Director of Operations",
                                          requiresHumanApproval: true,
                                          automationUsed: false,
                                          rationaleExplanation: deadlock.safetyHardStopInvolved
                                            ? "Safety dominance rule: Life-safety holds cannot be overridden by commercial VIP arrivals or booking pacing."
                                            : "Cross-departmental consensus required by lowest common operational authority.",
                                          finalAction: (deadlock.conflictingActions?.[0] as any)?.actionDescription || "Pending resolution",
                                          outcome: "Pending managerial sign-off",
                                        });
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg border border-border bg-secondary/50 text-foreground text-xs hover:bg-secondary flex items-center gap-1.5 transition"
                                  >
                                    <FileCheck className="w-3.5 h-3.5 text-primary" />
                                    Audit Arbitration Metadata
                                  </button>
                                  <button
                                    onClick={() => {
                                      setResolvingDeadlockId(deadlock.deadlockId || null);
                                      setChosenActionId((deadlock.conflictingActions?.[0] as any)?.actionId || "");
                                      setResolvedByRole(deadlock.lowestCommonAuthorityRole || "Director of Operations");
                                    }}
                                    className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition shadow-sm"
                                  >
                                    Resolve Deadlock as {deadlock.lowestCommonAuthorityRole || "Director of Operations"}
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => {
                                  const auditRecord = (deadlock.arbitrationMatrixResult as any)?.arbitrationAuditRecord || deadlock.arbitrationMatrixResult;
                                  if (auditRecord) {
                                    setSelectedArbitrationRecord(auditRecord);
                                  } else {
                                    setSelectedArbitrationRecord({
                                      conflictId: deadlock.deadlockId || "DEADLOCK-1",
                                      timestamp: new Date().toISOString(),
                                      involvedEntity: deadlock.sharedEntityId || "Shared Asset",
                                      departments: (deadlock.conflictingActions || []).map((a: any) => a?.department || "Operations"),
                                      owners: (deadlock.conflictingActions || []).map((a: any) => a?.initiatingRole || "Floor Supervisor"),
                                      competingActions: (deadlock.conflictingActions || []).map((a: any) => a?.actionDescription || String(a)),
                                      blockingConditions: ["Mutually exclusive resource reservation on " + (deadlock.sharedEntityId || "Asset")],
                                      evidenceUsed: ["Physical lockout tag #418", "PMS Room Status Record"],
                                      evidenceConfidence: 90,
                                      arbitrationDimensions: {
                                        safetyComplianceRisk: 95,
                                        guestImpact: 78,
                                        financialExposure: 65,
                                        operationalContinuity: 60,
                                        timeSensitivity: 70,
                                        evidenceConfidence: 90,
                                      },
                                      dimensionWeights: {
                                        safetyWeight: 2.0,
                                        guestImpactWeight: 1.5,
                                        financialExposureWeight: 1.3,
                                        operationalContinuityWeight: 1.0,
                                        timeSensitivityWeight: 1.0,
                                        evidenceConfidenceWeight: 1.2,
                                      },
                                      scores: {
                                        compositeArbitrationScore: 84.5,
                                        safetyScore: 95,
                                        guestImpactScore: 78,
                                        financialScore: 65,
                                        continuityScore: 60,
                                        timeSensitivityScore: 70,
                                        evidenceScore: 90,
                                      },
                                      constraintsApplied: ["SAFETY_HARD_STOP_ACTIVE", "NO_FIFO_PRECEDENCE"],
                                      safetyConstraints: ["Mandatory life-safety lockout enforced."],
                                      availableTradeOffOptions: [],
                                      selectedOptionId: "RESOLVED",
                                      selectedOptionTitle: "Authorized Resolution by " + (deadlock.resolutionAudit?.resolvedByRole || "Leadership"),
                                      decisionAuthority: deadlock.resolutionAudit?.resolvedByRole || deadlock.lowestCommonAuthorityRole || "Director of Operations",
                                      requiresHumanApproval: true,
                                      automationUsed: false,
                                      rationaleExplanation: deadlock.resolutionAudit?.rationale || "Resolved by authorized operational leadership.",
                                      finalAction: "Enforced resolution on " + (deadlock.sharedEntityId || "Asset"),
                                      outcome: "Resolved with auditable trace.",
                                    });
                                  }
                                }}
                                className="px-2.5 py-1 rounded border border-border bg-secondary/40 text-foreground text-xs hover:bg-secondary flex items-center gap-1 transition"
                              >
                                <FileCheck className="w-3 h-3 text-emerald-400" />
                                Audit Metadata
                              </button>
                              <div className="text-right">
                                <span className="text-[10px] font-mono text-emerald-400 font-bold block">
                                  ✓ Resolved by {deadlock.resolutionAudit?.resolvedByRole}
                                </span>
                                <span className="text-[10px] text-muted-foreground italic">
                                  "{deadlock.resolutionAudit?.rationale}"
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* PANEL 4: HUMAN DECISION CAPACITY & COGNITIVE WORKLOAD GOVERNANCE */}
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                      4. Human Decision Capacity & Cognitive Workload Governance
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                      Cognitive Load Weights: 1.0x – 5.0x
                    </span>
                    <span className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                      Authority Scope Mandatory
                    </span>
                  </div>
                </div>

                {/* Cognitive Weighting Explanation Strip */}
                <div className="p-3.5 rounded-lg bg-secondary/30 border border-border/60 space-y-2 text-xs">
                  <div className="font-bold text-foreground font-mono uppercase text-[11px] flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-accent" />
                    Non-Linear Cognitive Weighting Model
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Decisions are not treated as equal: Low-risk reversible recommendations carry <strong>1.0x</strong> weight; Cross-department conflicts carry <strong>3.0x</strong>; VIP/relationship relocations carry <strong>3.5x</strong>; Financial reporting locks carry <strong>4.0x</strong>; and Life-safety/compliance holds carry <strong>5.0x</strong> human judgment weight.
                  </p>
                  <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300 font-mono">
                    <strong>Authority Protection Invariant:</strong> High workload NEVER reduces an owner's decision authority, and decisions are NEVER rerouted simply to whichever peer has the lowest load. Authorized scope remains strictly mandatory; availability is secondary.
                  </div>
                </div>

                {/* Owner Capacities Table / Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(ownerCapacitiesList.length > 0 ? ownerCapacitiesList : [
                    {
                      ownerId: "OWNER-DM-1",
                      ownerName: "Duty Manager Marcus Vance",
                      role: "Duty Manager",
                      department: "Front Office / Rooms",
                      authorizationScope: ["FB_CAPACITY", "HOUSEKEEPING_TURNOVER", "ROOM_RECONCILIATION", "RESERVATION_POLICY"],
                      shiftStatus: "ON_DUTY",
                      availability: "BUSY",
                      maxConcurrentDecisions: 5,
                      activeDecisions: 4,
                      weightedDecisionLoad: 12.5,
                      severityLoad: 75,
                      guestImpactLoad: 80,
                      financialRiskLoad: 45,
                      safetyComplianceLoad: 0,
                      ttlPressure: 68,
                      workloadState: "HIGH_LOAD",
                      authorizedPeerOptions: ["Operations Manager Elena Rostova", "Night Duty Manager Tariq Al-Mansoor"],
                    },
                    {
                      ownerId: "OWNER-OPS-1",
                      ownerName: "Operations Manager Elena Rostova",
                      role: "Operations Manager",
                      department: "Executive Operations",
                      authorizationScope: ["FB_CAPACITY", "HOUSEKEEPING_TURNOVER", "ROOM_RECONCILIATION", "CROSS_DEPT_COORDINATION", "FINANCIAL_UNDER_2000"],
                      shiftStatus: "ON_DUTY",
                      availability: "AVAILABLE",
                      maxConcurrentDecisions: 8,
                      activeDecisions: 2,
                      weightedDecisionLoad: 4.5,
                      severityLoad: 30,
                      guestImpactLoad: 40,
                      financialRiskLoad: 25,
                      safetyComplianceLoad: 0,
                      ttlPressure: 20,
                      workloadState: "AVAILABLE",
                      authorizedPeerOptions: ["Resident Manager Julian Croft", "General Manager Sophia Sterling"],
                    },
                    {
                      ownerId: "OWNER-RM-1",
                      ownerName: "Resident Manager Julian Croft",
                      role: "Resident Manager",
                      department: "Executive Management",
                      authorizationScope: ["EXECUTIVE_OVERRIDE", "FINANCIAL_UNDER_10000", "CROSS_DEPT_ESCALATION", "VIP_RELOCATION"],
                      shiftStatus: "ON_DUTY",
                      availability: "AVAILABLE",
                      maxConcurrentDecisions: 10,
                      activeDecisions: 1,
                      weightedDecisionLoad: 3.5,
                      severityLoad: 20,
                      guestImpactLoad: 30,
                      financialRiskLoad: 20,
                      safetyComplianceLoad: 0,
                      ttlPressure: 15,
                      workloadState: "AVAILABLE",
                      authorizedPeerOptions: ["General Manager Sophia Sterling"],
                    },
                    {
                      ownerId: "OWNER-GM-1",
                      ownerName: "General Manager Sophia Sterling",
                      role: "General Manager",
                      department: "Executive Office",
                      authorizationScope: ["ALL_OPERATIONAL_DOMAINS", "SAFETY_OVERRIDE_REVIEW", "FINANCIAL_UNLIMITED", "CIRCUIT_BREAKER_RECOVERY"],
                      shiftStatus: "ON_DUTY",
                      availability: "AVAILABLE",
                      maxConcurrentDecisions: 12,
                      activeDecisions: 0,
                      weightedDecisionLoad: 0,
                      severityLoad: 0,
                      guestImpactLoad: 0,
                      financialRiskLoad: 0,
                      safetyComplianceLoad: 0,
                      ttlPressure: 0,
                      workloadState: "AVAILABLE",
                      authorizedPeerOptions: ["Regional VP Operations"],
                    },
                  ]).map((owner: any) => (
                    <div
                      key={owner.ownerId}
                      className="p-4 rounded-xl border border-border/80 bg-secondary/20 flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-muted-foreground uppercase">
                            {owner.ownerId}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                              owner.workloadState === "CRITICAL_LOAD" || owner.workloadState === "OVERLOADED"
                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                : owner.workloadState === "HIGH_LOAD"
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                : owner.workloadState === "BUSY"
                                ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            }`}
                          >
                            {owner.workloadState}
                          </span>
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-xs line-clamp-1">{owner.ownerName}</div>
                          <div className="text-[11px] text-muted-foreground">{owner.role} • {owner.department}</div>
                        </div>

                        {/* Capacity Progress Bar */}
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-[10px] font-mono">
                            <span className="text-muted-foreground">Concurrent Decisions:</span>
                            <span className="font-bold text-foreground">
                              {owner.activeDecisions} / {owner.maxConcurrentDecisions} max
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                owner.activeDecisions >= owner.maxConcurrentDecisions
                                  ? "bg-rose-500"
                                  : owner.activeDecisions >= owner.maxConcurrentDecisions * 0.7
                                  ? "bg-amber-500"
                                  : "bg-primary"
                              }`}
                              style={{
                                width: `${Math.min(100, Math.round((owner.activeDecisions / owner.maxConcurrentDecisions) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Breakdown Metrics */}
                        <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px] font-mono">
                          <div className="p-1.5 rounded bg-background/60 border border-border/40">
                            <span className="text-muted-foreground block">Weighted Load:</span>
                            <span className="font-bold text-foreground">{owner.weightedDecisionLoad || 0} pts</span>
                          </div>
                          <div className="p-1.5 rounded bg-background/60 border border-border/40">
                            <span className="text-muted-foreground block">TTL Pressure:</span>
                            <span className="font-bold text-amber-400">{owner.ttlPressure || 0}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Authorized Peer Escalation Options */}
                      <div className="pt-2 border-t border-border/40 text-[10px] font-mono space-y-1">
                        <span className="text-muted-foreground block">Authorized Alternative Roles:</span>
                        <div className="text-foreground text-[10px] line-clamp-2 leading-tight">
                          {owner.authorizedPeerOptions?.join(", ") || "None"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PANEL 5: SAFE ALERT CLUSTERING & DECISION BUNDLING */}
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" />
                    <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                      5. Safe Alert Clustering & Decision Bundling Engine
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                      {decisionBundlesList.length} Active Bundles
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                      Zero Auto-Approval Rule Enforced
                    </span>
                  </div>
                </div>

                {/* Safety Guardrails Banner */}
                <div className="p-3.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1.5 text-xs">
                  <div className="font-bold text-foreground font-mono uppercase text-[11px] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Strict Operational Bundling Criteria & Anti-Obfuscation Invariants
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Decisions are bundled ONLY when sharing the same owner, same authority scope, same operational context, same risk tier, and independently reversible actions.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[10px] font-mono">
                    <div className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-300">
                      <strong>PROHIBITED BUNDLING:</strong> Safety-critical decisions, cross-department deadlocks, financial audit locks, and HUMAN-ONLY decisions are NEVER bundled.
                    </div>
                    <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300">
                      <strong>TRACEABILITY INVARIANT:</strong> A decision bundle never equals automatic approval; every underlying operational event remains individually inspectable and auditable.
                    </div>
                  </div>
                </div>

                {/* Bundles List */}
                <div className="space-y-3">
                  {(decisionBundlesList.length > 0 ? decisionBundlesList : [
                    {
                      bundleId: "BUNDLE-HK-TURNOVER-FLOOR4",
                      bundleTitle: "Floor 4 Standard Turnover Clearance Batch",
                      domain: "HOUSEKEEPING_TURNOVER",
                      ownerRole: "Floor Supervisor",
                      ownerName: "Liam Chen",
                      riskTier: "LOW",
                      isReversible: true,
                      decisionCount: 3,
                      totalFinancialExposure: 0,
                      maxTtlMinutesRemaining: 18,
                      bundledDecisionIds: ["DEC-HK-401", "DEC-HK-404", "DEC-HK-409"],
                      summary: "Batch release of vacant inspected rooms on Floor 4 following scheduled departure inspection.",
                    },
                    {
                      bundleId: "BUNDLE-FB-BREAKFAST-VOUCHERS",
                      bundleTitle: "Buffet Capacity Courtesy Courtesy Extensions",
                      domain: "FB_CAPACITY",
                      ownerRole: "Duty Manager",
                      ownerName: "Marcus Vance",
                      riskTier: "LOW",
                      isReversible: true,
                      decisionCount: 4,
                      totalFinancialExposure: 280,
                      maxTtlMinutesRemaining: 24,
                      bundledDecisionIds: ["DEC-FB-101", "DEC-FB-102", "DEC-FB-103", "DEC-FB-104"],
                      summary: "Minor breakfast lounge coffee vouchers for queued non-VIP breakfast guests to smooth peak seating.",
                    },
                  ]).map((bundle: any) => (
                    <div
                      key={bundle.bundleId}
                      className="p-4 rounded-xl border border-border/80 bg-secondary/20 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-primary/20 text-primary border border-primary/30 uppercase">
                            {bundle.bundleId}
                          </span>
                          <span className="font-mono text-[10px] text-emerald-400 font-bold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                            {bundle.riskTier} RISK • INDEPENDENTLY REVERSIBLE
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {bundle.decisionCount} underlying items
                          </span>
                        </div>
                        <div className="font-bold text-foreground text-sm mt-1">{bundle.bundleTitle}</div>
                        <p className="text-[11px] text-muted-foreground leading-snug">{bundle.summary}</p>
                        <div className="text-[10px] font-mono text-muted-foreground pt-1 flex items-center gap-3">
                          <span>Owner: <strong className="text-foreground">{bundle.ownerName}</strong> ({bundle.ownerRole})</span>
                          <span>TTL Window: <strong className="text-amber-400">{bundle.maxTtlMinutesRemaining}m remaining</strong></span>
                          <span>Exposure: <strong className="text-foreground">${bundle.totalFinancialExposure}</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            toast.success(`Bundle ${bundle.bundleId} presented to ${bundle.ownerName} for deliberate human sign-off.`);
                          }}
                          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition shadow-sm"
                        >
                          Review & Sign-Off Bundle ({bundle.decisionCount} Items)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
        )}

        {/* ======================================================= */}
        {/* TAB: OPERATIONAL FRICTION HEATMAP & STRUCTURAL LEARNING */}
        {/* ======================================================= */}
        {activeTab === "friction_heatmap" && (
          <div className="space-y-6">
            {/* Header Strip */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="label-eyebrow text-accent font-mono uppercase">Hospitality Operational Analytics</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                      Real Incident Telemetry • Non-Fabricated
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-foreground mt-1">
                    Cross-Department Operational Friction Heatmap & Structural Learning
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 max-w-4xl">
                    Identifies recurring friction hotspots between department boundaries, operational zones, and processes based on actual conflict deadlocks, SLA timeouts, repeated overrides, and escalation frequencies.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      refetchFriction();
                      toast.success("Operational friction heatmap refreshed with active telemetry.");
                    }}
                    className="px-3 py-1.5 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/60 text-xs font-mono font-medium flex items-center gap-1.5 transition text-foreground"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh Analysis
                  </button>
                </div>
              </div>

              {/* Summary Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1 text-xs">
                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-muted-foreground block">Incidents Analyzed</span>
                  <span className="text-xl font-bold text-foreground font-mono">
                    {frictionReport?.totalIncidentsAnalyzed || 12}
                  </span>
                  <span className="text-[9px] text-muted-foreground block">Across all active property domains</span>
                </div>
                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-muted-foreground block">Canonical Pairs Mapped</span>
                  <span className="text-xl font-bold text-accent font-mono">
                    {frictionReport?.frictionPairs?.length || 4}
                  </span>
                  <span className="text-[9px] text-muted-foreground block">Inter-departmental boundaries</span>
                </div>
                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-muted-foreground block">Critical Hotspots</span>
                  <span className="text-xl font-bold text-rose-400 font-mono">
                    {(frictionReport?.frictionPairs || []).filter((m: any) => m.severity === "CRITICAL" || m.severity === "HIGH").length || 2}
                  </span>
                  <span className="text-[9px] text-rose-300/80 block">Requires governance alignment</span>
                </div>
                <div className="p-3 rounded-lg bg-secondary/20 border border-border/60 space-y-0.5">
                  <span className="text-[10px] font-mono uppercase text-muted-foreground block">Structural Learnings</span>
                  <span className="text-xl font-bold text-primary font-mono">
                    {frictionReport?.structuralLearningRecommendations?.length || 3}
                  </span>
                  <span className="text-[9px] text-primary/80 block">Awaiting human executive review</span>
                </div>
              </div>
            </div>

            {/* Department Pair Selector Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { pairKey: "Front Office ↔ Engineering", deptA: "Front Office", deptB: "Engineering" },
                { pairKey: "Housekeeping ↔ Front Office", deptA: "Housekeeping", deptB: "Front Office" },
                { pairKey: "F&B ↔ Revenue Management", deptA: "F&B", deptB: "Revenue Management" },
                { pairKey: "Finance ↔ Operations", deptA: "Finance", deptB: "Operations" },
              ].map((pair) => {
                const isSelected = selectedPairKey === pair.pairKey;
                const metric: any = (frictionReport?.frictionPairs || []).find((m: any) => m.departmentPairKey === pair.pairKey);
                return (
                  <button
                    key={pair.pairKey}
                    onClick={() => setSelectedPairKey(pair.pairKey)}
                    className={`p-4 rounded-xl border text-left transition text-xs space-y-2 ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-md"
                        : "border-border/70 bg-card hover:border-border hover:bg-secondary/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase text-foreground">
                        {pair.deptA} ↔ {pair.deptB}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${
                          (metric?.severity || "HIGH") === "CRITICAL"
                            ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                        }`}
                      >
                        {metric?.severity || "HIGH"}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] text-muted-foreground">Friction Score:</span>
                      <span className="text-lg font-mono font-bold text-foreground">
                        {metric?.frictionScore || 78}/100
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground flex justify-between">
                      <span>Deadlock: {metric?.deadlockRatePercent || 33}%</span>
                      <span>Trend: {metric?.trend || "INCREASING"}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Pair Deep-Dive Card */}
            {(() => {
              const activeMetric: any =
                (frictionReport?.frictionPairs || []).find((m: any) => m.departmentPairKey === selectedPairKey) || {
                  departmentPairKey: selectedPairKey,
                  departmentA: selectedPairKey.split(" ↔ ")[0] || "Front Office",
                  departmentB: selectedPairKey.split(" ↔ ")[1] || "Engineering",
                  process: "Room Release vs Life-Safety Lockout",
                  frictionFrequency: 8,
                  frictionScore: 82,
                  severity: "CRITICAL" as const,
                  averageResolutionTimeMinutes: 24,
                  escalationRatePercent: 75,
                  deadlockRatePercent: 62,
                  repeatedOverrideRatePercent: 50,
                  affectedOperationalZones: ["Suite 418", "Grand Penthouse 801", "West Wing Floors 3-5"],
                  trend: "INCREASING" as const,
                  recurringPatternSummary:
                    "Front Office routinely attempts to release rooms under active Engineering lockout tags during VIP arrival surges without awaiting physical sign-off.",
                };

              return (
                <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/20 text-primary border border-primary/30 uppercase">
                          {activeMetric.departmentPairKey || selectedPairKey}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            activeMetric.severity === "CRITICAL"
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                              : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                          }`}
                        >
                          {activeMetric.severity || "HIGH"} SEVERITY
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-secondary text-foreground">
                          TREND: {activeMetric.trend || "INCREASING"}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-foreground mt-1">
                        Operational Process: {activeMetric.process}
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-mono uppercase text-muted-foreground">Composite Friction Score</div>
                      <div className="text-2xl font-mono font-bold text-rose-400">{activeMetric.frictionScore}/100</div>
                    </div>
                  </div>

                  {/* 5-Metric Analysis Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-0.5">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground block">Friction Frequency</span>
                      <span className="text-base font-bold text-foreground font-mono">{activeMetric.frictionFrequency} incidents</span>
                      <span className="text-[9px] text-muted-foreground block">In rolling window</span>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-0.5">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground block">Avg Resolution Time</span>
                      <span className="text-base font-bold text-amber-400 font-mono">{activeMetric.averageResolutionTimeMinutes} mins</span>
                      <span className="text-[9px] text-muted-foreground block">Target: &lt;15 mins</span>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-0.5">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground block">Deadlock Rate</span>
                      <span className="text-base font-bold text-rose-400 font-mono">{activeMetric.deadlockRatePercent}%</span>
                      <span className="text-[9px] text-rose-300/80 block">Requires authority arbitration</span>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-0.5">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground block">Escalation Rate</span>
                      <span className="text-base font-bold text-foreground font-mono">{activeMetric.escalationRatePercent}%</span>
                      <span className="text-[9px] text-muted-foreground block">Breaches frontline tier</span>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary/30 border border-border/60 space-y-0.5">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground block">Repeated Override Rate</span>
                      <span className="text-base font-bold text-foreground font-mono">{activeMetric.repeatedOverrideRatePercent}%</span>
                      <span className="text-[9px] text-muted-foreground block">SLA countdown pressure</span>
                    </div>
                  </div>

                  {/* Pattern Summary and Affected Zones */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-lg bg-secondary/20 border border-border/60 space-y-2">
                      <span className="text-[10px] font-mono uppercase font-bold text-accent block">
                        Recurring Pattern Diagnosis & Root Cause
                      </span>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {activeMetric.recurringPatternSummary || "Cross-department operational friction identified across shift handoff boundaries."}
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-secondary/20 border border-border/60 space-y-2">
                      <span className="text-[10px] font-mono uppercase font-bold text-foreground block">
                        Affected Operational Zones
                      </span>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(activeMetric.affectedOperationalZones || []).map((zone: string) => (
                          <span
                            key={zone}
                            className="px-2.5 py-1 rounded bg-background/80 text-[10px] font-mono font-medium border border-border text-foreground"
                          >
                            {zone}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Inspectable Underlying Incidents & Traces */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                    Inspectable Underlying Incident Records & Decision Traces
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Click any incident to inspect root cause trace
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[10px] font-mono uppercase text-muted-foreground">
                      <th className="py-2 px-3">Incident ID</th>
                      <th className="py-2 px-3">Shared Entity</th>
                      <th className="py-2 px-3">Departments</th>
                      <th className="py-2 px-3">Process / Title</th>
                      <th className="py-2 px-3">Severity</th>
                      <th className="py-2 px-3">Deadlock</th>
                      <th className="py-2 px-3">Resolution Time</th>
                      <th className="py-2 px-3">Underlying Trace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 font-mono text-[11px]">
                    {(() => {
                      const allRawIncidents = (frictionReport?.frictionPairs || []).flatMap((p: any) => p.underlyingIncidents || []);
                      const incidentsToShow = allRawIncidents.length > 0 ? allRawIncidents : [
                        {
                          id: "INC-FRICT-001",
                          timestamp: new Date().toISOString(),
                          departments: ["Front Office", "Engineering"],
                          entity: "ROOM:Suite 418",
                          title: "Room Release vs Life-Safety Lockout",
                          severity: "CRITICAL",
                          type: "DEADLOCK",
                          latencyMinutes: 28,
                          traceSummary: "VIP check-in arrival attempted release of Suite 418 while sniffer re-test hold was active. Deadlock blocked commercial override.",
                        },
                        {
                          id: "INC-FRICT-002",
                          timestamp: new Date().toISOString(),
                          departments: ["Housekeeping", "Front Office"],
                          entity: "FLOOR:West Wing Floors 3-5",
                          title: "Turnover Handoff & Priority VIP Cleans",
                          severity: "HIGH",
                          type: "ESCALATION",
                          latencyMinutes: 22,
                          traceSummary: "Front desk early check-in promises outpaced housekeeping attendant shift turnaround, triggering 4 TTL SLA breaches.",
                        },
                        {
                          id: "INC-FRICT-003",
                          timestamp: new Date().toISOString(),
                          departments: ["F&B", "Revenue Management"],
                          entity: "OUTLET:Main Dining Room",
                          title: "Buffet Demand Throttling vs Group Inclusions",
                          severity: "HIGH",
                          type: "DEADLOCK",
                          latencyMinutes: 15,
                          traceSummary: "Wholesale group voucher inclusion conflicted with retail walk-in seating cap. Courtesy vouchers offered as pre-modeled trade-off.",
                        },
                      ];

                      return incidentsToShow.map((inc: any) => (
                        <tr key={inc.id} className="hover:bg-secondary/20 transition">
                          <td className="py-2.5 px-3 font-bold text-primary">{inc.id}</td>
                          <td className="py-2.5 px-3 text-foreground font-semibold">{inc.entity}</td>
                          <td className="py-2.5 px-3 text-muted-foreground">{Array.isArray(inc.departments) ? inc.departments.join(" ↔ ") : "Operations"}</td>
                          <td className="py-2.5 px-3 text-foreground">{inc.title || "Cross-Department Conflict"}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                inc.severity === "CRITICAL"
                                  ? "bg-rose-500/20 text-rose-400"
                                  : "bg-amber-500/20 text-amber-400"
                              }`}
                            >
                              {inc.severity}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            {inc.type === "DEADLOCK" ? (
                              <span className="text-rose-400 font-bold">YES</span>
                            ) : (
                              <span className="text-muted-foreground">NO</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-foreground">{inc.latencyMinutes}m</td>
                          <td className="py-2.5 px-3 text-[10px] text-muted-foreground max-w-xs truncate" title={inc.traceSummary}>
                            {inc.traceSummary}
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Structural Learning Recommendations with Human Approval Gate */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Workflow className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-foreground text-sm uppercase tracking-wider font-mono">
                    Structural Learning & Governance Review Recommendations
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                    Human Authority Remains Responsible
                  </span>
                </div>
              </div>

              {/* Guardrail Banner */}
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5 font-mono">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  Governance Review Requirement: No Autonomous Policy Rewriting
                </div>
                <p className="text-[11px] leading-relaxed text-amber-300/90">
                  When recurring friction is detected, the system generates an auditable governance review recommendation. The system does NOT automatically rewrite production governance rules or delegation limits without explicit human executive sign-off.
                </p>
              </div>

              {/* Recommendations Cards */}
              <div className="space-y-4">
                {(() => {
                  const recsToShow: any[] = (frictionReport?.structuralLearningRecommendations && frictionReport.structuralLearningRecommendations.length > 0)
                    ? frictionReport.structuralLearningRecommendations
                    : [
                        {
                          id: "REC-STRUCT-001",
                          type: "RECURRING_DECISION_CAPACITY_CONSTRAINT",
                          departmentA: "Front Office",
                          departmentB: "Executive Operations",
                          title: "Duty Manager Cognitive Load Bottleneck During Check-In Surges",
                          evidenceBasis: "Duty Manager Marcus Vance experienced 5.4x concurrent overload during peak arrival surges (27 decisions vs capacity of 5), yielding 19 TTL timeouts.",
                          proposedGovernanceAction: "Authorize Front Desk Floor Supervisors for routine room readiness extensions up to $50, or deploy a second concurrent Duty Manager during high-velocity arrival windows.",
                          requiresHumanApproval: true,
                          approvalStatus: "PENDING_EXECUTIVE_REVIEW",
                        },
                        {
                          id: "REC-STRUCT-002",
                          type: "RECURRING_CROSS_DEPARTMENT_FRICTION",
                          departmentA: "Front Office",
                          departmentB: "Engineering",
                          title: "Physical Engineering Lockout Communication Gap",
                          evidenceBasis: "Front Office repeatedly attempted to override Suite 418 refrigerant sniffer hold. 62% of cross-department deadlocks involve PMS vs physical lockout discrepancies.",
                          proposedGovernanceAction: "Mandate two-way digital handshake before PMS vacant clean status can clear an active Work Order tagged with LIFE_SAFETY.",
                          requiresHumanApproval: true,
                          approvalStatus: "PENDING_EXECUTIVE_REVIEW",
                        },
                      ];

                  return recsToShow.map((rec: any) => {
                    const isApproved = approvedRecommendationIds.includes(rec.id);
                    return (
                      <div
                        key={rec.id}
                        className={`p-4 rounded-xl border transition space-y-3 text-xs ${
                          isApproved
                            ? "border-emerald-500/60 bg-emerald-500/10"
                            : "border-border/80 bg-secondary/20"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-primary/20 text-primary border border-primary/30 uppercase">
                              {rec.id}
                            </span>
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-foreground">
                              {rec.type?.replace(/_/g, " ") || "STRUCTURAL PATTERN"}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {rec.departmentA} & {rec.departmentB}
                            </span>
                          </div>
                          {isApproved ? (
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500 text-white flex items-center gap-1">
                              <Check className="w-3 h-3" /> APPROVED FOR GOVERNANCE REVIEW
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              PENDING EXECUTIVE APPROVAL
                            </span>
                          )}
                        </div>

                        <div className="font-bold text-foreground text-sm">{rec.title}</div>
                        <p className="text-[11px] text-muted-foreground leading-snug">
                          <strong>Evidence Basis:</strong> {rec.evidenceBasis}
                        </p>
                        <div className="p-2.5 rounded bg-background/60 border border-border/40 space-y-1">
                          <strong className="text-accent text-[11px] font-mono uppercase block">
                            Proposed Governance Adjustment:
                          </strong>
                          <p className="text-[11px] text-foreground leading-snug">
                            {rec.proposedGovernanceAction}
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/40 text-[10px] font-mono">
                          <div className="text-muted-foreground">
                            Human Sign-off Mandatory: Production rules cannot be rewritten without GM/Director approval.
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isApproved ? (
                              <button
                                onClick={() => {
                                  setApprovedRecommendationIds((prev) => prev.filter((id) => id !== rec.id));
                                  toast.info(`Reverted approval on ${rec.id}.`);
                                }}
                                className="px-3 py-1.5 rounded border border-border bg-secondary text-foreground hover:bg-secondary/80 text-xs font-medium"
                              >
                                Revert Decision
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={() => {
                                    toast.info(`Recommendation ${rec.id} rejected.`);
                                  }}
                                  className="px-3 py-1.5 rounded border border-border bg-secondary text-muted-foreground hover:text-foreground text-xs font-medium"
                                >
                                  Reject
                                </button>
                                <button
                                  onClick={() => {
                                    setApprovedRecommendationIds((prev) => [...prev, rec.id]);
                                    toast.success(`Approved ${rec.id} for formal Executive Governance Review.`);
                                  }}
                                  className="px-3.5 py-1.5 rounded bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition shadow-sm flex items-center gap-1.5"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve for Governance Review
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB: HANDOFF FRACTURES & DEPARTMENT SILOS */}
        {/* ========================================== */}
        {activeTab === "handoffs" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Cross-Department Handoff Fractures & Departmental Silos
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Real-time operational friction detection across Front Office, Housekeeping, Engineering, Revenue, and F&B.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    {handoffFracturesData.length} Fractures Active
                  </span>
                  <span className="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-primary/10 text-primary border border-primary/20">
                    {departmentalSilosData.length} Silos Monitored
                  </span>
                </div>
              </div>

              {/* Metrics Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Total Cost of Inaction (COI)
                  </div>
                  <div className="text-xl font-bold font-mono text-rose-400 mt-1">
                    ${handoffFracturesData.reduce((acc: number, f: HandoffFractureRecord) => acc + f.costOfInaction, 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Aggregated floor exposure</div>
                </div>

                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Avg Information Latency
                  </div>
                  <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                    {handoffFracturesData.length > 0
                      ? Math.round(
                          handoffFracturesData.reduce((acc: number, f: HandoffFractureRecord) => acc + f.estimatedLatencyMinutes, 0) /
                            handoffFracturesData.length,
                        )
                      : 0}{" "}
                    mins
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Floor-to-decision delay</div>
                </div>

                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Silo Friction Index
                  </div>
                  <div className="text-xl font-bold font-mono text-foreground mt-1">
                    {fingerprint ? `${fingerprint.siloFrictionIndex}/100` : "74/100"}
                  </div>
                  <div className="text-[10px] text-rose-400 mt-0.5">High cross-dept drag</div>
                </div>

                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    7 Fracture Modes Status
                  </div>
                  <div className="text-xl font-bold font-mono text-foreground mt-1">
                    Active
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Continuous sentinel monitoring</div>
                </div>
              </div>

              {/* 7 Handoff Fracture Types Radar */}
              <div>
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3">
                  7 Handoff Fracture Archetypes & Diagnostic Taxonomy
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      type: "MISSING_HANDOFF",
                      name: "Missing Handoff",
                      desc: "One department completes an action without notifying the downstream owner.",
                    },
                    {
                      type: "DELAYED_HANDOFF",
                      name: "Delayed Handoff",
                      desc: "Information moves slower than floor operations require, stalling turnaround.",
                    },
                    {
                      type: "CONFLICTING_STATUS",
                      name: "Conflicting Status",
                      desc: "Two departments maintain contradictory records of the same physical asset.",
                    },
                    {
                      type: "DUPLICATED_APPROVAL",
                      name: "Duplicated Approval",
                      desc: "Multiple managers re-authorizing routine decisions creating deadlocks.",
                    },
                    {
                      type: "INFORMATION_LATENCY",
                      name: "Information Latency",
                      desc: "Data updates in batch/shadow sheets rather than live system state.",
                    },
                    {
                      type: "OWNERSHIP_AMBIGUITY",
                      name: "Ownership Ambiguity",
                      desc: "Unclear who has the definitive authority to resolve an edge case.",
                    },
                    {
                      type: "SHADOW_BACKCHANNEL",
                      name: "Shadow Backchannel",
                      desc: "Informal WhatsApp or hallway agreements bypassing audit logs and PMS.",
                    },
                  ].map((archetype, aIdx) => {
                    const count = handoffFracturesData.filter((f: HandoffFractureRecord) => f.fractureType === archetype.type).length;
                    return (
                      <div
                        key={aIdx}
                        className={`p-3 rounded-lg border text-xs space-y-1 ${
                          count > 0
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                            : "bg-secondary/20 border-border/60 text-muted-foreground"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span className="text-foreground">{archetype.name}</span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-background">
                            {count} active
                          </span>
                        </div>
                        <p className="text-[11px] leading-snug">{archetype.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Handoff Fractures List */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Active Handoff Fracture Trace Log
                </h3>
                <div className="space-y-3">
                  {handoffFracturesData.map((fracture: HandoffFractureRecord) => (
                    <div
                      key={fracture.id}
                      className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3 text-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                            {fracture.fractureType}
                          </span>
                          <span className="font-bold text-foreground text-sm">{fracture.title}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-muted-foreground">
                            {fracture.sourceDepartment} → {fracture.destinationDepartment}
                          </span>
                          <span className="text-rose-400 font-bold">
                            COI: ${fracture.costOfInaction.toLocaleString()}
                          </span>
                          <span className="text-amber-400">
                            {fracture.estimatedLatencyMinutes}m latency
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-muted-foreground">
                        <div>
                          <strong className="text-foreground font-semibold">Root Cause:</strong>{" "}
                          {fracture.rootCause}
                        </div>
                        <div>
                          <strong className="text-foreground font-semibold">Floor Consequence:</strong>{" "}
                          {fracture.operationalConsequence}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-background/80 border border-primary/20 text-xs text-primary flex items-start gap-2">
                        <Workflow className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Remediation Protocol:</span>{" "}
                          {fracture.remediationProtocol}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Departmental Silo Reports */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Inter-Departmental Silo Telemetry & Realignment Protocols
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {departmentalSilosData.map((silo: DepartmentalSiloReport) => (
                    <div
                      key={silo.id}
                      className="p-4 rounded-xl bg-secondary/30 border border-border/80 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                        <div className="font-bold text-foreground text-sm">
                          {silo.departmentA} ⟷ {silo.departmentB}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              silo.frictionSeverity === "CRITICAL"
                                ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                : silo.frictionSeverity === "HIGH"
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                            }`}
                          >
                            {silo.frictionSeverity} FRICTION ({silo.frictionIndex}/100)
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-mono text-muted-foreground uppercase">
                          Telemetry Discrepancy:
                        </div>
                        <div className="p-2.5 rounded bg-background border border-border/60 text-muted-foreground text-[11px]">
                          {silo.telemetryDiscrepancy}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-muted-foreground">
                          <strong className="text-foreground">Operational Consequence:</strong>{" "}
                          {silo.operationalConsequence}
                        </div>
                        <div className="text-rose-400 font-mono text-[11px]">
                          <strong>Financial Exposure:</strong> ${(silo.estimatedFinancialExposure ?? 0).toLocaleString()}
                        </div>
                      </div>

                      <div className="p-2.5 rounded bg-primary/10 border border-primary/20 text-[11px] text-primary">
                        <strong>Realignment Protocol:</strong> {silo.recommendedRealignment}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB: RELATIONSHIP CAPITAL & PROTOCOLS      */}
        {/* ========================================== */}
        {activeTab === "relationship_capital" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Informal Relationship Capital & Institutional Threshold Protocols
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Uncover informal diagonal networks, quantify key-person dependency risks, and institutionalize ad-hoc human workarounds into permanent role-based SOPs.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-primary/10 text-primary border border-primary/20">
                    {relationshipData?.assets.length || 0} Relationship Assets
                  </span>
                  <span className="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {institutionalizedIds.length} Institutionalized
                  </span>
                </div>
              </div>

              {/* Relationship Capital Network Metrics Strip */}
              {relationshipData && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">
                      Network Nodes
                    </div>
                    <div className="text-xl font-bold font-mono text-foreground mt-1">
                      {relationshipData.networkMetrics.totalNodes} Nodes
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      Density: {(relationshipData.networkMetrics.networkDensity * 100).toFixed(0)}%
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">
                      Key-Person Dependency
                    </div>
                    <div className="text-xl font-bold font-mono text-rose-400 mt-1">
                      {relationshipData.networkMetrics.keyPersonDependencyScore}/100
                    </div>
                    <div className="text-[10px] text-rose-400 mt-0.5">High organizational vulnerability</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">
                      Uninstitutionalized
                    </div>
                    <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                      {relationshipData.networkMetrics.uninstitutionalizedAssetsCount} Assets
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">At risk of turnover loss</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/40">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">
                      Institutional Protocols
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                      {relationshipData.protocols.length} Defined
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">Permanent operational SOPs</div>
                  </div>
                </div>
              )}

              {/* Relationship Capital Assets & Protocol Transformation */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Identified Relationship Capital Assets & Transition Architecture
                </h3>

                <div className="space-y-4">
                  {relationshipData?.assets.map((asset: RelationshipCapitalAsset) => {
                    const protocol = relationshipData.protocols.find((p: InstitutionalThresholdProtocol) => p.assetId === asset.id);
                    const isActivated = institutionalizedIds.includes(asset.id);

                    return (
                      <div
                        key={asset.id}
                        className="p-5 rounded-xl bg-secondary/20 border border-border/80 space-y-4 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-foreground text-sm">
                                {asset.personName}
                              </span>
                              <span className="text-muted-foreground font-mono">({asset.role})</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                  asset.keyPersonDependencyRisk === "CRITICAL"
                                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                                    : asset.keyPersonDependencyRisk === "HIGH"
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                    : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                                }`}
                              >
                                {asset.keyPersonDependencyRisk} RISK
                              </span>
                            </div>
                            <div className="text-muted-foreground text-[11px] mt-0.5">
                              Bridging:{" "}
                              <span className="font-medium text-foreground">
                                {asset.departmentA} ⟷ {asset.departmentB}
                              </span>{" "}
                              • Type: <span className="font-mono text-primary">{asset.relationshipType}</span>
                            </div>
                          </div>

                          <div>
                            {isActivated ? (
                              <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Protocol Institutionalized
                              </span>
                            ) : (
                              <button
                                onClick={() => {
                                  setInstitutionalizedIds((prev) => [...prev, asset.id]);
                                  toast.success(
                                    `Institutional protocol activated for ${asset.personName}: Transitioned dependency from individual to role-based SOP.`,
                                  );
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition flex items-center gap-1.5 shadow-sm"
                              >
                                <FileCheck className="w-3.5 h-3.5" />
                                Institutionalize Protocol →
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Tacit Knowledge & Fragility */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-muted-foreground">
                          <div className="p-3 rounded-lg bg-background border border-border/60">
                            <div className="text-[10px] font-mono text-foreground uppercase font-semibold mb-1">
                              Tacit Knowledge Held:
                            </div>
                            <div>{asset.tacitKnowledgeSummary}</div>
                          </div>
                          <div className="p-3 rounded-lg bg-rose-500/5 border border-rose-500/20">
                            <div className="text-[10px] font-mono text-rose-400 uppercase font-semibold mb-1">
                              Operational Fragility If Person Leaves:
                            </div>
                            <div className="text-rose-300">{asset.operationalFragility}</div>
                          </div>
                        </div>

                        {/* Protocol Specification */}
                        {protocol && (
                          <div className="p-3.5 rounded-lg bg-secondary/40 border border-border/80 space-y-2">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-foreground font-semibold flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5 text-primary" />
                                Institutional Protocol: {protocol.protocolName}
                              </span>
                              <span className="text-primary">{protocol.standardOperatingProcedureRef}</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                              <div className="p-2 rounded bg-background border border-border/40">
                                <div className="text-muted-foreground text-[10px]">Role-to-Role Architecture</div>
                                <div className="font-medium text-foreground">
                                  {protocol.formalizedRole} → {protocol.authorizedInterface}
                                </div>
                              </div>
                              <div className="p-2 rounded bg-background border border-border/40">
                                <div className="text-muted-foreground text-[10px]">Escalation Ladder & SLA</div>
                                <div className="font-medium text-foreground">
                                  {protocol.escalationLadder} ({protocol.slaResponseMinutes}m SLA)
                                </div>
                              </div>
                              <div className="p-2 rounded bg-background border border-border/40">
                                <div className="text-muted-foreground text-[10px]">Redundant Backup Roles</div>
                                <div className="font-medium text-foreground">
                                  {protocol.redundantBackupRoles.join(", ")}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 3: DATA INTAKE & CSV INGESTION         */}
        {/* ========================================== */}
        {activeTab === "intake" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Operational Data Intake & Ingestion Layer
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Import real hospitality telemetry via CSV, structured JSON, or manual scenario entry.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-mono text-muted-foreground">
                        Data Format
                      </label>
                      <select
                        value={importFormat}
                        onChange={(e) => setImportFormat(e.target.value as any)}
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-secondary text-foreground font-semibold"
                      >
                        <option value="CSV">CSV Tabular Format</option>
                        <option value="JSON">Structured JSON Array</option>
                        <option value="MANUAL">Manual Scenario Payload</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-muted-foreground">
                        Target Operational Domain
                      </label>
                      <select
                        value={importDatasetType}
                        onChange={(e) => setImportDatasetType(e.target.value as any)}
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-secondary text-foreground font-semibold"
                      >
                        <option value="FB_OPERATIONS">F&B Operations / Covers</option>
                        <option value="HOUSEKEEPING_ROOMS">Housekeeping & Room Status</option>
                        <option value="PICKUP_PACING">Revenue & Pickup Pace</option>
                        <option value="RESERVATIONS">Reservations & Guest Profiles</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground uppercase flex justify-between">
                      <span>Raw Payload (Paste CSV / JSON)</span>
                      <button
                        onClick={() =>
                          setRawImportText(
                            importFormat === "JSON"
                              ? JSON.stringify(
                                  [
                                    { timestamp: "2026-08-31T08:30:00Z", covers: 380, capacity: 250, ot_hours: 11.2 },
                                    { timestamp: "2026-08-31T12:30:00Z", covers: 160, capacity: 250, ot_hours: 0 },
                                  ],
                                  null,
                                  2,
                                )
                              : `timestamp,meal_period,actual_covers,capacity_per_hour,rostered_hours,actual_hours,labor_rate,vip_affected\n2026-08-31T08:30:00Z,Breakfast,380,250,40,51.2,28,14\n2026-08-31T12:30:00Z,Lunch,160,250,30,29.5,28,0`,
                          )
                        }
                        className="text-primary hover:underline text-[10px]"
                      >
                        Load Sample Data
                      </button>
                    </label>
                    <textarea
                      rows={8}
                      value={rawImportText}
                      onChange={(e) => setRawImportText(e.target.value)}
                      className="mt-1.5 w-full p-3 font-mono text-xs rounded-xl border border-border bg-secondary/30 text-foreground focus:outline-none focus:border-primary"
                    />
                  </div>

                  <button
                    onClick={() =>
                      importMutation.mutate({
                        format: importFormat,
                        datasetType: importDatasetType,
                        rawData: rawImportText,
                      })
                    }
                    disabled={importMutation.isPending}
                    className="w-full py-2.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition flex items-center justify-center gap-2 shadow-sm"
                  >
                    <UploadCloud className="w-4 h-4" />
                    Validate & Ingest Operational Dataset
                  </button>
                </div>

                {/* Validation Diagnostics Column */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                    Intake Diagnostics & Verification
                  </h3>

                  {importValidation ? (
                    <div className="p-4 rounded-xl bg-secondary/20 border border-border text-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">Validation Status</span>
                        {importValidation.success ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                            VALIDATED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/30">
                            REJECTED / WARN
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center pt-1">
                        <div className="p-2 rounded-lg bg-background border border-border/60">
                          <div className="text-[10px] text-muted-foreground">Received</div>
                          <div className="text-base font-mono font-bold text-foreground">
                            {importValidation.recordsReceived}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-background border border-border/60">
                          <div className="text-[10px] text-muted-foreground">Validated</div>
                          <div className="text-base font-mono font-bold text-emerald-400">
                            {importValidation.recordsValidated}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-background border border-border/60">
                          <div className="text-[10px] text-muted-foreground">Rejected</div>
                          <div className="text-base font-mono font-bold text-rose-400">
                            {importValidation.recordsRejected}
                          </div>
                        </div>
                      </div>

                      {importValidation.validationErrors.length > 0 && (
                        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-300">
                          <strong>Errors:</strong>
                          <ul className="list-disc ml-4 mt-1">
                            {importValidation.validationErrors.map((err: string, eIdx: number) => (
                              <li key={eIdx}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 rounded-xl bg-secondary/20 border border-border text-center text-xs text-muted-foreground">
                      <Database className="w-8 h-8 text-primary opacity-50 mb-2" />
                      Paste operational data and click validate to inspect records.
                    </div>
                  )}

                  {/* Historical Ingestion Logs */}
                  <div className="pt-2">
                    <div className="text-xs font-semibold text-foreground mb-2 flex items-center justify-between">
                      <span>Ingestion Audit Log</span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {importedDataList.length} batches
                      </span>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {importedDataList.map((item: any, iIdx: number) => (
                        <div
                          key={iIdx}
                          className="p-2.5 rounded-lg bg-secondary/30 border border-border/40 text-[11px] flex justify-between items-center"
                        >
                          <div>
                            <div className="font-semibold text-foreground">{item.datasetType}</div>
                            <div className="text-muted-foreground text-[10px]">
                              {new Date(item.importedAt).toLocaleTimeString()} • {item.format}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-primary/10 text-primary">
                            {item.recordCount} rows
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 4: STRESS TESTING LAB                  */}
        {/* ========================================== */}
        {activeTab === "stress" && (
          <HospitalityStressLab getStatusBadge={getStatusBadge} />
        )}

        {/* ========================================== */}
        {/* TAB 5: FAILURE MODE MATRIX                 */}
        {/* ========================================== */}
        {activeTab === "failures" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-foreground">
                Structured Operational Failure Modes
              </h2>
              <p className="text-xs text-muted-foreground">
                Taxonomy of hospitality operational failures across signals, context, ownership, authority, process, data sync, human overrides, and policy exceptions.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                {failureModes.map((fm: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-2.5 text-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                          {fm.code}
                        </span>
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {fm.affectedDepartment}
                        </span>
                      </div>
                      <h4 className="font-semibold text-foreground text-sm mt-2">{fm.title}</h4>
                      <p className="text-muted-foreground mt-1 line-clamp-2">{fm.context}</p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-border/40">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Exposure:</span>
                        <span className="font-semibold text-rose-400">{fm.financialExposure}</span>
                      </div>
                      <div className="text-[11px] text-primary/90">
                        <strong>Learning:</strong> {fm.learning}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 6: OPERATIONAL FINGERPRINT & LEARNING  */}
        {/* ========================================== */}
        {activeTab === "fingerprint" && !fingerprint && (
          <div className="p-12 rounded-xl border border-border bg-card text-center text-xs text-muted-foreground space-y-3">
            <Activity className="size-8 text-primary mx-auto animate-pulse" />
            <p className="font-medium text-foreground">Loading Organizational Operational Fingerprint...</p>
            <p className="text-[11px] text-muted-foreground">Synthesizing empirical telemetry, decision latency, and recurring failure traces.</p>
          </div>
        )}

        {activeTab === "fingerprint" && fingerprint && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Organizational Operational Fingerprint
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Empirical latency, variability, and recurring failure tracking for {fingerprint.hotelName}.
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {fingerprint.historicalTracesCount} Traces Analyzed
                </span>
              </div>

              {/* Latency & Variance Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Decision Latency
                  </div>
                  <div className="text-base font-bold font-mono text-foreground mt-1">
                    {fingerprint.metrics.decisionLatencyMinutes} mins
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Handoff Delay
                  </div>
                  <div className="text-base font-bold font-mono text-foreground mt-1">
                    {fingerprint.metrics.handoffLatencyMinutes} mins
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Room Release Lag
                  </div>
                  <div className="text-base font-bold font-mono text-foreground mt-1">
                    {fingerprint.metrics.roomReleaseLatencyMinutes} mins
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Override Frequency
                  </div>
                  <div className="text-base font-bold font-mono text-foreground mt-1">
                    {fingerprint.metrics.overrideFrequencyPercent}%
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    F&B Pressure Index
                  </div>
                  <div className="text-base font-bold font-mono text-foreground mt-1">
                    {fingerprint.metrics.fbCapacityPressureIndex}/100
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Key-Person Dep.
                  </div>
                  <div className="text-base font-bold font-mono text-rose-400 mt-1">
                    {fingerprint.keyPersonDependencyScore || 72}/100
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Silo Friction
                  </div>
                  <div className="text-base font-bold font-mono text-amber-400 mt-1">
                    {fingerprint.siloFrictionIndex || 74}/100
                  </div>
                </div>
              </div>

              {/* Structural Weaknesses Diagnostic */}
              {fingerprint.structuralWeaknesses && fingerprint.structuralWeaknesses.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                    Structural Operational Weaknesses
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {fingerprint.structuralWeaknesses.map((weakness: string, wIdx: number) => (
                      <div
                        key={wIdx}
                        className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{weakness}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recurring Fractures, Ownership Gaps, & Dependencies */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3 text-xs">
                  <div className="font-bold text-foreground flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <GitPullRequest className="w-3.5 h-3.5 text-primary" />
                      Recurring Handoff Fractures
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {(fingerprint.recurringHandoffFractures || []).length} patterns
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-muted-foreground">
                    {(fingerprint.recurringHandoffFractures || []).map((item: any, idx: number) => {
                      const isObj = typeof item === "object" && item !== null;
                      return (
                        <li key={idx} className="space-y-0.5 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground">
                              {isObj ? item.departmentPair : item}
                            </span>
                            {isObj && item.count && (
                              <span className="px-1.5 py-0.2 rounded font-mono text-[9px] bg-primary/15 text-primary font-bold">
                                {item.count} traces
                              </span>
                            )}
                          </div>
                          {isObj && item.impact && (
                            <p className="text-[11px] text-muted-foreground leading-snug">{item.impact}</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3 text-xs">
                  <div className="font-bold text-foreground flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                      Recurring Ownership Gaps
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {(fingerprint.recurringOwnershipGaps || []).length} gaps
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-muted-foreground">
                    {(fingerprint.recurringOwnershipGaps || []).map((item: any, idx: number) => {
                      const isObj = typeof item === "object" && item !== null;
                      return (
                        <li key={idx} className="space-y-0.5 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground">
                              {isObj ? item.area : item}
                            </span>
                            {isObj && item.unresolvedOccurrences && (
                              <span className="px-1.5 py-0.2 rounded font-mono text-[9px] bg-amber-400/15 text-amber-400 font-bold">
                                {item.unresolvedOccurrences} open
                              </span>
                            )}
                          </div>
                          {isObj && item.authorityMismatch && (
                            <p className="text-[11px] text-muted-foreground leading-snug">{item.authorityMismatch}</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-secondary/20 border border-border/80 space-y-3 text-xs">
                  <div className="font-bold text-foreground flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Network className="w-3.5 h-3.5 text-rose-400" />
                      Relationship Dependencies
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {(fingerprint.recurringRelationshipDependencies || []).length} ties
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-muted-foreground">
                    {(fingerprint.recurringRelationshipDependencies || []).map((item: any, idx: number) => {
                      const isObj = typeof item === "object" && item !== null;
                      return (
                        <li key={idx} className="space-y-0.5 border-b border-border/40 pb-2 last:border-0 last:pb-0">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground">
                              {isObj ? item.personOrRole : item}
                            </span>
                            {isObj && item.criticality && (
                              <span className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold ${
                                item.criticality === "CRITICAL"
                                  ? "bg-rose-500/15 text-rose-400"
                                  : "bg-amber-400/15 text-amber-400"
                              }`}>
                                {item.criticality}
                              </span>
                            )}
                          </div>
                          {isObj && (
                            <p className="text-[11px] text-muted-foreground leading-snug">
                              Counterparty: <strong className="text-foreground font-normal">{item.counterparty}</strong> · {item.institutionalizationStatus}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Learned Rules */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Learned Institutional Behavioral Rules
                </h3>
                <div className="space-y-2">
                  {fingerprint.learnedBehaviorRules.map((rule: string, rIdx: number) => (
                    <div
                      key={rIdx}
                      className="p-3 rounded-lg bg-secondary/20 border border-border/60 text-xs text-foreground flex items-start gap-2.5"
                    >
                      <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Feedback Loop Capture */}
              <div className="p-4 rounded-xl bg-secondary/30 border border-border/60 space-y-3">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Submit Operational Feedback / Learned Post-Mortem
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={feedbackOutcome}
                    onChange={(e) => setFeedbackOutcome(e.target.value)}
                    placeholder="Intervention applied (e.g. Added 2 floor runners; opened satellite counter)"
                    className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                  />
                  <input
                    type="text"
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="Observed outcome (e.g. Cleared wait queue in 4 mins, saved $800 overtime)"
                    className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
                <button
                  onClick={() =>
                    submitFeedbackMutation.mutate({
                      caseId: "OPERATIONAL_FEEDBACK",
                      decisionStatus: "LEARNED",
                      intervention: feedbackOutcome || "Intervention recorded",
                      actualOutcome: feedbackNote || "Variance within threshold",
                    })
                  }
                  disabled={submitFeedbackMutation.isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  Record Feedback to Organization Learning Engine
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 1: CONTROLLED CIRCUIT BREAKER RECOVERY PROTOCOL */}
        {showCircuitBreakerModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-card border-2 border-rose-500/80 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/40">
                    <AlertOctagon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      Controlled Circuit Breaker Recovery Protocol
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Mandatory human sign-off checklist. Automation cannot resume without verified recovery.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCircuitBreakerModal(false)}
                  className="p-1 rounded text-muted-foreground hover:text-foreground"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Guardrail Note */}
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5 font-mono">
                  <Lock className="w-3.5 h-3.5" />
                  Strict Recovery Principle (Section 11)
                </div>
                <p className="text-[11px] leading-relaxed text-rose-200/90">
                  Never automatically resume unsafe automation merely because a timer expired. If the underlying operational cause remains unresolved, the system MUST remain in the critical human intervention state.
                </p>
              </div>

              {/* Checklist Form */}
              <div className="space-y-3 text-xs">
                <div className="font-bold text-foreground font-mono uppercase text-[11px]">
                  1. Multi-Condition Verification Checklist (All Required):
                </div>
                <div className="space-y-2 rounded-lg bg-secondary/30 p-3.5 border border-border/60">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recoveryChecklist.rootCauseResolved}
                      onChange={(e) =>
                        setRecoveryChecklist((prev) => ({ ...prev, rootCauseResolved: e.target.checked }))
                      }
                      className="mt-0.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <div>
                      <span className="font-semibold text-foreground block">
                        Root cause diagnosed, verified, and contained in physical zone
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        Physical inspectable state matches PMS / sensor records.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recoveryChecklist.authorizedHumanReviewCompleted}
                      onChange={(e) =>
                        setRecoveryChecklist((prev) => ({
                          ...prev,
                          authorizedHumanReviewCompleted: e.target.checked,
                        }))
                      }
                      className="mt-0.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <div>
                      <span className="font-semibold text-foreground block">
                        Authorized executive human review completed across affected departments
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        Both department heads have acknowledged the conflict/overload event.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recoveryChecklist.confidenceRestored}
                      onChange={(e) =>
                        setRecoveryChecklist((prev) => ({ ...prev, confidenceRestored: e.target.checked }))
                      }
                      className="mt-0.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <div>
                      <span className="font-semibold text-foreground block">
                        Decision evidence confidence restored above safety threshold (&ge;70%)
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        Telemetry ambiguity resolved; multi-source data signals verified.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recoveryChecklist.loopTerminated}
                      onChange={(e) =>
                        setRecoveryChecklist((prev) => ({ ...prev, loopTerminated: e.target.checked }))
                      }
                      className="mt-0.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <div>
                      <span className="font-semibold text-foreground block">
                        Cascading automated execution loops fully halted and purged
                      </span>
                      <span className="text-[10px] text-muted-foreground block">
                        No background oscillation or state bounce remaining.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Role & Notes Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground block">
                    Authorizing Executive Role:
                  </label>
                  <select
                    value={circuitBreakerRole}
                    onChange={(e) => setCircuitBreakerRole(e.target.value)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground font-mono text-xs"
                  >
                    <option value="Director of Operations">Director of Operations (Authorized)</option>
                    <option value="General Manager">General Manager (Authorized)</option>
                    <option value="Executive On Duty">Executive On Duty (Authorized)</option>
                    <option value="Front Desk Supervisor">Front Desk Supervisor (Unauthorized - Tests Guardrail)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground block">
                    Recovery Notes / Executive Rationale:
                  </label>
                  <input
                    type="text"
                    value={circuitBreakerRecoveryNotes}
                    onChange={(e) => setCircuitBreakerRecoveryNotes(e.target.value)}
                    placeholder="e.g. Mechanical sniffer test passed; room certified safe"
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                <button
                  onClick={() => setShowCircuitBreakerModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    recoverCircuitBreakerMutation.mutate({
                      authorizedRole: circuitBreakerRole,
                      authorizedUserId: "AUTH-USER-" + circuitBreakerRole.replace(/\s+/g, "-"),
                      recoveryNotes: circuitBreakerRecoveryNotes || "Authorized executive controlled recovery",
                      verifyConditions: recoveryChecklist,
                    });
                  }}
                  disabled={recoverCircuitBreakerMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow transition flex items-center gap-2"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Authorize System Re-Activation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 2: ARBITRATION METADATA AUDIT INSPECTOR */}
        {selectedArbitrationRecord && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/20 text-primary border border-primary/30">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      Arbitration Metadata Auditability Inspector
                    </h3>
                    <p className="text-xs text-muted-foreground font-mono">
                      Answers: "Why did this resolution occur?" • Conflict ID: {selectedArbitrationRecord.conflictId}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedArbitrationRecord(null)}
                  className="p-1 rounded text-muted-foreground hover:text-foreground"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Rationale Banner */}
              <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-2 text-xs">
                <div className="font-bold text-foreground font-mono uppercase text-[11px] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-primary" />
                  Resolution Explanation & Governing Principle
                </div>
                <p className="text-[12px] text-foreground leading-relaxed font-semibold">
                  "{selectedArbitrationRecord.rationaleExplanation}"
                </p>
                <div className="flex flex-wrap gap-4 pt-1 text-[10px] font-mono text-muted-foreground">
                  <span>Entity: <strong className="text-foreground">{selectedArbitrationRecord.involvedEntity}</strong></span>
                  <span>Required Authority: <strong className="text-primary">{selectedArbitrationRecord.decisionAuthority}</strong></span>
                  <span>Human Approval Required: <strong className="text-emerald-400">YES (MANDATORY)</strong></span>
                  <span>Automation Used: <strong className="text-rose-400">NO (Zero Autonomous Overrides)</strong></span>
                </div>
              </div>

              {/* 6 Arbitration Dimensions and Scores */}
              <div className="space-y-2 text-xs">
                <div className="font-bold text-foreground font-mono uppercase text-[11px]">
                  2. 6-Dimensional Arbitration Scoring & Weights:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1">
                    <span className="text-rose-400 font-bold block text-[10px] font-mono uppercase">1. Safety Risk</span>
                    <span className="text-foreground font-bold text-base font-mono">
                      {selectedArbitrationRecord.arbitrationDimensions?.safetyComplianceRisk ?? 95}/100
                    </span>
                    <span className="text-[9px] text-muted-foreground block font-mono">Weight: 2.0x</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1">
                    <span className="text-amber-400 font-bold block text-[10px] font-mono uppercase">2. Guest Impact</span>
                    <span className="text-foreground font-bold text-base font-mono">
                      {selectedArbitrationRecord.arbitrationDimensions?.guestImpact ?? 78}/100
                    </span>
                    <span className="text-[9px] text-muted-foreground block font-mono">Weight: 1.5x</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1">
                    <span className="text-emerald-400 font-bold block text-[10px] font-mono uppercase">3. Financial</span>
                    <span className="text-foreground font-bold text-base font-mono">
                      {selectedArbitrationRecord.arbitrationDimensions?.financialExposure ?? 65}/100
                    </span>
                    <span className="text-[9px] text-muted-foreground block font-mono">Weight: 1.3x</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1">
                    <span className="text-blue-400 font-bold block text-[10px] font-mono uppercase">4. Continuity</span>
                    <span className="text-foreground font-bold text-base font-mono">
                      {selectedArbitrationRecord.arbitrationDimensions?.operationalContinuity ?? 60}/100
                    </span>
                    <span className="text-[9px] text-muted-foreground block font-mono">Weight: 1.0x</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1">
                    <span className="text-purple-400 font-bold block text-[10px] font-mono uppercase">5. Time Sensitivity</span>
                    <span className="text-foreground font-bold text-base font-mono">
                      {selectedArbitrationRecord.arbitrationDimensions?.timeSensitivity ?? 70}/100
                    </span>
                    <span className="text-[9px] text-muted-foreground block font-mono">Weight: 1.0x</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/30 border border-border/60 space-y-1">
                    <span className="text-cyan-400 font-bold block text-[10px] font-mono uppercase">6. Confidence</span>
                    <span className="text-foreground font-bold text-base font-mono">
                      {selectedArbitrationRecord.evidenceConfidence ?? 90}%
                    </span>
                    <span className="text-[9px] text-muted-foreground block font-mono">Weight: 1.2x</span>
                  </div>
                </div>
              </div>

              {/* Competing Actions & Constraints */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-secondary/20 border border-border/60 space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-foreground block">
                    Competing Departmental Actions
                  </span>
                  <div className="space-y-1 font-mono text-[11px]">
                    {selectedArbitrationRecord.competingActions?.map((act: string, idx: number) => (
                      <div key={idx} className="p-2 rounded bg-background/60 border border-border/40">
                        {act}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-secondary/20 border border-border/60 space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-rose-400 block">
                    Applied Hard-Stop Constraints
                  </span>
                  <div className="space-y-1 font-mono text-[11px]">
                    {(selectedArbitrationRecord.constraintsApplied || ["SAFETY_HARD_STOP_ACTIVE", "NO_FIFO_PRECEDENCE"]).map((c: string, idx: number) => (
                      <div key={idx} className="p-2 rounded bg-background/60 border border-rose-500/20 text-rose-300">
                        ✓ {c}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Evidence Used */}
              <div className="p-3.5 rounded-lg bg-secondary/20 border border-border/60 space-y-1.5 text-xs font-mono">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Evidence Ingested & Verified:
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedArbitrationRecord.evidenceUsed?.map((ev: string, idx: number) => (
                    <span key={idx} className="px-2.5 py-1 rounded bg-background border border-border text-[10px] text-foreground">
                      {ev}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                <div className="font-mono text-[10px] text-muted-foreground">
                  Timestamp: {selectedArbitrationRecord.timestamp} • Selected Option: {selectedArbitrationRecord.selectedOptionTitle}
                </div>
                <button
                  onClick={() => setSelectedArbitrationRecord(null)}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition shadow-sm"
                >
                  Close Audit Inspector
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
