import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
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
} from "@/lib/api";
import type {
  HospitalityCase,
  DecisionStatus,
  FailureModeCode,
  StressTestScenario,
  OperationMode,
  LiveDecisionInput,
  LiveDecisionOutput,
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
  component: HospitalityPage,
});

export function HospitalityPage() {
  const queryClient = useQueryClient();
  const [operationMode, setOperationMode] = useState<OperationMode>("REAL");
  const [activeTab, setActiveTab] = useState<
    "cases" | "live_workbench" | "intake" | "gate" | "stress" | "failures" | "fingerprint"
  >("cases");

  const [selectedCaseIndex, setSelectedCaseIndex] = useState(0);

  // Queries
  const { data: cases = [], isLoading: loadingCases } = useQuery({
    queryKey: ["hospitalityCases"],
    queryFn: () => getHospitalityCases(),
  });

  const { data: fingerprint } = useQuery({
    queryKey: ["operationalFingerprint"],
    queryFn: () => getOperationalFingerprint(),
  });

  const { data: failureModes = [] } = useQuery({
    queryKey: ["hospitalityFailures"],
    queryFn: () => getHospitalityFailureModes(),
  });

  const { data: importedDataList = [] } = useQuery({
    queryKey: ["hospitalityOperationalData"],
    queryFn: () => getHospitalityOperationalData(),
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

  const getStatusBadge = (status: DecisionStatus) => {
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
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 pb-12">
        {/* Header with Mode Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div>
            <div className="label-eyebrow text-primary font-mono uppercase tracking-wider">
              MODULE 11 — HOSPITALITY INTELLIGENCE
            </div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight mt-1">
              Hospitality Decision Intelligence
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-3xl">
              Real-world operational friction modeling, 4-state human judgment gate, and live mathematical decision calculation.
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
          <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Real Operation Mode Active:</strong> Decisions, confidence scores, and financial exposures are calculated dynamically from live organizational inputs.
              </span>
            </div>
            <button
              onClick={() => setActiveTab("live_workbench")}
              className="text-xs underline font-semibold text-emerald-200 hover:text-white"
            >
              Open Live Decision Workbench →
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("cases")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "cases"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Hospitality Decision Cases ({cases.length})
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
            onClick={() => setActiveTab("intake")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "intake"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Data Intake & CSV Ingestion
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
        {/* TAB 1: HOSPITALITY DECISION CASES          */}
        {/* ========================================== */}
        {activeTab === "cases" && (
          <div className="space-y-6">
            {/* Case Selector Pills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
                        £{currentCase.evaluation.costOfInaction.estimatedCostOfInaction.toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Recovery: £{currentCase.evaluation.costOfInaction.expectedRecoveryAmount.toLocaleString()} in {currentCase.evaluation.costOfInaction.interventionWindowHours}h window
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
                  </select>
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
                          <span className="text-muted-foreground">Current Pickup Pacing Index</span>
                          <span className="font-bold text-foreground">{liveInput.pickupCurrentPaceIndex}%</span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={120}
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
                        <label className="text-[11px] font-mono text-muted-foreground">PMS Status</label>
                        <select
                          value={liveInput.roomPmsStatus}
                          onChange={(e) => setLiveInput({ ...liveInput, roomPmsStatus: e.target.value })}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs"
                        >
                          <option value="VACANT_CLEAN">Vacant Clean (VC)</option>
                          <option value="OCCUPIED">Occupied</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground">Housekeeping Floor Status</label>
                        <select
                          value={liveInput.roomHousekeepingStatus}
                          onChange={(e) => setLiveInput({ ...liveInput, roomHousekeepingStatus: e.target.value as any })}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs"
                        >
                          <option value="CLEAN_VERIFIED">Clean Verified & Inspected</option>
                          <option value="INSPECTION_PENDING">Inspection Incomplete / Pending</option>
                          <option value="DIRTY">Dirty</option>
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
                    </div>
                  )}

                  {liveInput.domain === "RESERVATION_POLICY" && (
                    <div className="space-y-3 bg-secondary/20 p-4 rounded-xl border border-border/60 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={liveInput.resFlightDelayedOrCancelled}
                          onChange={(e) =>
                            setLiveInput({ ...liveInput, resFlightDelayedOrCancelled: e.target.checked })
                          }
                          className="rounded border-border"
                        />
                        <span>Inbound Flight Delay / Severe Weather Disruption Active</span>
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

                      {/* Financial Exposure Math */}
                      <div className="p-3.5 rounded-lg bg-secondary/40 border border-border/80 text-xs space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-foreground">Dynamic Financial Exposure:</span>
                          <span className="font-mono font-bold text-rose-400">
                            {liveResult.financialExposure.calculable
                              ? `£${liveResult.financialExposure.estimatedExposure.toLocaleString()}`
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
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Hospitality Operational Stress Testing Lab
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Vary occupancy, labor availability, pickup pace, and response latency to observe financial erosion and AI gate reactions.
                  </p>
                </div>
                <button
                  onClick={() => runStressMutation.mutate(stressParams)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition flex items-center gap-2"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Execute Stress Simulation
                </button>
              </div>

              {/* Sliders Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-secondary/20 border border-border/60">
                <div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Occupancy</span>
                    <span className="font-bold text-foreground">{stressParams.occupancyPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    value={stressParams.occupancyPercent}
                    onChange={(e) =>
                      setStressParams({
                        ...stressParams,
                        occupancyPercent: Number(e.target.value),
                      })
                    }
                    className="w-full mt-2 accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Demand Velocity</span>
                    <span className="font-bold text-foreground">{stressParams.demandVelocityIndex}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={160}
                    value={stressParams.demandVelocityIndex}
                    onChange={(e) =>
                      setStressParams({
                        ...stressParams,
                        demandVelocityIndex: Number(e.target.value),
                      })
                    }
                    className="w-full mt-2 accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Labor Available</span>
                    <span className="font-bold text-foreground">{stressParams.laborAvailabilityPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    value={stressParams.laborAvailabilityPercent}
                    onChange={(e) =>
                      setStressParams({
                        ...stressParams,
                        laborAvailabilityPercent: Number(e.target.value),
                      })
                    }
                    className="w-full mt-2 accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Response Delay</span>
                    <span className="font-bold text-foreground">{stressParams.responseLatencyMinutes} min</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={90}
                    value={stressParams.responseLatencyMinutes}
                    onChange={(e) =>
                      setStressParams({
                        ...stressParams,
                        responseLatencyMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full mt-2 accent-primary"
                  />
                </div>
              </div>

              {/* Simulation Results Display */}
              {stressResult && (
                <div className="space-y-6 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-card border border-border space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase">
                        AI Gate Status
                      </div>
                      <div className="mt-1">{getStatusBadge(stressResult.decision_status)}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Demand: {stressResult.contextual_interpretation.demandType}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase">
                        Capacity Pressure Ratio
                      </div>
                      <div className="text-xl font-mono font-bold text-foreground">
                        {stressResult.current_signal.capacityPressureRatio}x
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {stressResult.current_signal.projectedDemandCovers} covers projected
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase">
                        Net Operating Margin
                      </div>
                      <div className="text-xl font-mono font-bold text-foreground">
                        £{stressResult.economic_impact.netMargin.toLocaleString()}
                      </div>
                      <div className="text-xs text-rose-400">
                        Overrun: £{stressResult.economic_impact.operationalOverrun.toLocaleString()}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-card border border-border space-y-1">
                      <div className="text-[11px] font-mono text-muted-foreground uppercase">
                        Estimated Cost of Inaction
                      </div>
                      <div className="text-xl font-mono font-bold text-rose-400">
                        £{stressResult.cost_of_inaction.estimatedCostOfInaction.toLocaleString()}
                      </div>
                      <div className="text-xs text-emerald-400">
                        Recovery: £{stressResult.cost_of_inaction.expectedRecoveryAmount.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-2 text-xs">
                    <div className="font-semibold text-foreground">
                      Decision Directive: {stressResult.decision}
                    </div>
                    <div className="text-muted-foreground">
                      <strong>Expected Outcome:</strong> {stressResult.expected_outcome}
                    </div>
                    <div className="text-primary font-mono">
                      <strong>Learned Behavioral Rule:</strong> {stressResult.learning}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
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
                    placeholder="Observed outcome (e.g. Cleared wait queue in 4 mins, saved £800 overtime)"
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
      </div>
    </AppShell>
  );
}
