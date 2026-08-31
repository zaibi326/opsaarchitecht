import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  getHospitalityCases,
  runHospitalityStressTest,
  getOperationalFingerprint,
  evaluateHospitalityDecision,
  recordHospitalityFeedback,
  getHospitalityFailureModes,
} from "@/lib/api";
import type {
  HospitalityCase,
  DecisionStatus,
  FailureModeCode,
  StressTestScenario,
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
  FileSpreadsheet,
  Clock,
  Coffee,
  BedDouble,
  RotateCcw,
  Send,
  HelpCircle,
  Info,
} from "lucide-react";
import { toast } from "sonner";

const TITLE = "Hospitality Decision Intelligence — OpsArchitect AI";
const DESC =
  "Charles Tan's Real-World Hospitality Operational Friction Scenarios, 4-State Human Judgment Gate, Failure Mode Matrix, and Dynamic Stress Testing Lab.";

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
  const [activeTab, setActiveTab] = useState<
    "cases" | "gate" | "stress" | "failures" | "fingerprint"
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
      toast.success("Stress test executed successfully");
    },
    onError: (err: any) => {
      toast.error("Failed to run stress test: " + err.message);
    },
  });

  // Judgment Gate Interactive Sandbox State
  const [gateInput, setGateInput] = useState({
    occupancyPercent: 94,
    demandRate: 380,
    capacityPerHour: 250,
    laborVariancePercent: 28,
    pmsStatus: "VACANT_CLEAN",
    housekeepingStatus: "INSPECTION_PENDING",
    maintenanceStatus: "OPEN_LOCKOUT",
    isVipImpacted: true,
    contractualException: false,
    missingContext: false,
    conflictingSignals: false,
  });

  const [gateEvaluation, setGateEvaluation] = useState<any>(null);

  const evaluateGateMutation = useMutation({
    mutationFn: (input: any) => evaluateHospitalityDecision(input),
    onSuccess: (res) => {
      setGateEvaluation(res);
      toast.success("Decision Gate Evaluated");
    },
  });

  // Post-Feedback State
  const [feedbackNote, setFeedbackNote] = useState("");
  const [feedbackOutcome, setFeedbackOutcome] = useState("");

  const submitFeedbackMutation = useMutation({
    mutationFn: (data: any) => recordHospitalityFeedback(data),
    onSuccess: () => {
      toast.success("Operational feedback captured. System learned behavioral adjustment.");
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
        <PageHeader
          title="Hospitality Decision Intelligence"
          subtitle="Real-world operational friction modeling, 4-state human judgment gate, and stress-testing for Charles Tan's hospitality operations."
          eyebrow="MODULE 11 — HOSPITALITY INTELLIGENCE"
        />

        {/* Executive Banner */}
        <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-secondary/10 p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-primary text-primary-foreground font-bold">
                  CORE PHILOSOPHY
                </span>
                <h2 className="text-base font-semibold text-foreground">
                  Occupancy Success ≠ Operational Success (Don't Automate Chaos)
                </h2>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-3xl">
                Real floor reality defies clean spreadsheet assumptions. OpsArchitect AI enforces a strict 4-way decision gate to prevent blind automation when physical readiness, room status, F&B throughput, or guest relationships conflict.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setActiveTab("stress");
                  runStressMutation.mutate(stressParams);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm flex items-center gap-2"
              >
                <Zap className="w-3.5 h-3.5" />
                Launch Stress Lab
              </button>
            </div>
          </div>
        </div>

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
            Charles Tan Cases ({cases.length})
          </button>
          <button
            onClick={() => {
              setActiveTab("gate");
              if (!gateEvaluation) evaluateGateMutation.mutate(gateInput);
            }}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === "gate"
                ? "bg-primary/15 text-primary border border-primary/30"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Human Judgment Gate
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
            Operational Fingerprint & Traces
          </button>
        </div>

        {/* ========================================== */}
        {/* TAB 1: CHARLES TAN CASES & DECISION TRACE  */}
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
                        {/* Dot indicator */}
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

                {/* Financial Exposure & Cost Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                    <h3 className="text-sm font-bold text-foreground">
                      Cost of Inaction & Margin Exposure
                    </h3>
                    <div className="space-y-2.5">
                      {currentCase.evaluation.costOfInaction.calculationBreakdown.map((item, bIdx) => (
                        <div
                          key={bIdx}
                          className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 text-xs border border-border/40"
                        >
                          <div>
                            <div className="font-medium text-foreground">{item.factor}</div>
                            <div className="text-[11px] text-muted-foreground">{item.formula}</div>
                          </div>
                          <span className="font-mono font-semibold text-rose-400">{item.amount}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Learning Loop & Feedback Capture */}
                  <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                    <h3 className="text-sm font-bold text-foreground">
                      Continuous Operational Learning Loop
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Record post-incident actual outcome to reinforce organization-specific decision rules.
                    </p>

                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground uppercase">
                          Intervention Applied
                        </label>
                        <input
                          type="text"
                          value={feedbackOutcome}
                          onChange={(e) => setFeedbackOutcome(e.target.value)}
                          placeholder="e.g. Reassigned 3 banquet stewards; launched satellite coffee counter"
                          className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-mono text-muted-foreground uppercase">
                          Observed Outcome & Learning
                        </label>
                        <textarea
                          rows={2}
                          value={feedbackNote}
                          onChange={(e) => setFeedbackNote(e.target.value)}
                          placeholder="e.g. Wait times dropped to 5 mins; total OT saved £1,200."
                          className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                      <button
                        onClick={() =>
                          submitFeedbackMutation.mutate({
                            caseId: currentCase.id,
                            decisionStatus: currentCase.evaluation.gateResult.decision_status,
                            intervention: feedbackOutcome || "Default intervention applied",
                            actualOutcome: feedbackNote || "Variance captured within threshold",
                          })
                        }
                        disabled={submitFeedbackMutation.isPending}
                        className="w-full py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition flex items-center justify-center gap-2"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Capture Operational Feedback
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 2: HUMAN JUDGMENT GATE WORKBENCH       */}
        {/* ========================================== */}
        {activeTab === "gate" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-bold text-foreground">
                Human Judgment Gate Workbench
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                Test the AI's stoppage threshold in real-time. The system evaluates whether signals conflict, context is missing, contractual exceptions exist, or physical verification is unconfirmed.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
                {/* Inputs & Conflict Toggles */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                    Operational Telemetry & Signal States
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-mono text-muted-foreground">
                        PMS Status
                      </label>
                      <select
                        value={gateInput.pmsStatus}
                        onChange={(e) =>
                          setGateInput({ ...gateInput, pmsStatus: e.target.value })
                        }
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                      >
                        <option value="VACANT_CLEAN">Vacant Clean (VC)</option>
                        <option value="VACANT_DIRTY">Vacant Dirty (VD)</option>
                        <option value="OCCUPIED">Occupied</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-muted-foreground">
                        Housekeeping Floor State
                      </label>
                      <select
                        value={gateInput.housekeepingStatus}
                        onChange={(e) =>
                          setGateInput({
                            ...gateInput,
                            housekeepingStatus: e.target.value as any,
                          })
                        }
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                      >
                        <option value="CLEAN_VERIFIED">Clean & Inspected</option>
                        <option value="INSPECTION_PENDING">Inspection Pending</option>
                        <option value="DEEP_CLEAN_REQUIRED">Deep Clean Required</option>
                        <option value="DIRTY">Dirty</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-muted-foreground">
                        Maintenance CMMS Status
                      </label>
                      <select
                        value={gateInput.maintenanceStatus}
                        onChange={(e) =>
                          setGateInput({
                            ...gateInput,
                            maintenanceStatus: e.target.value as any,
                          })
                        }
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                      >
                        <option value="CLEAR">Clear / Resolved</option>
                        <option value="OPEN_LOCKOUT">Open Lockout Ticket</option>
                        <option value="IN_PROGRESS">In Progress</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-muted-foreground">
                        F&B Demand vs Capacity
                      </label>
                      <select
                        value={gateInput.demandRate > gateInput.capacityPerHour ? "over" : "normal"}
                        onChange={(e) =>
                          setGateInput({
                            ...gateInput,
                            demandRate: e.target.value === "over" ? 380 : 220,
                          })
                        }
                        className="mt-1 w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                      >
                        <option value="normal">Normal (220 covers/hr)</option>
                        <option value="over">Surge Squeeze (380 covers/hr)</option>
                      </select>
                    </div>
                  </div>

                  {/* Checkbox Exception Toggles */}
                  <div className="space-y-2 pt-3 border-t border-border/60">
                    <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={gateInput.isVipImpacted}
                        onChange={(e) =>
                          setGateInput({ ...gateInput, isVipImpacted: e.target.checked })
                        }
                        className="rounded border-border"
                      />
                      <span>VIP or Long-Stay Guest is in the queue</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={gateInput.contractualException}
                        onChange={(e) =>
                          setGateInput({
                            ...gateInput,
                            contractualException: e.target.checked,
                          })
                        }
                        className="rounded border-border"
                      />
                      <span>Contractual MSA / Severe Weather Exception clause active</span>
                    </label>

                    <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={gateInput.conflictingSignals}
                        onChange={(e) =>
                          setGateInput({
                            ...gateInput,
                            conflictingSignals: e.target.checked,
                          })
                        }
                        className="rounded border-border"
                      />
                      <span>Simulate Corrupt or Contradictory Sensor Signals</span>
                    </label>
                  </div>

                  <button
                    onClick={() => evaluateGateMutation.mutate(gateInput)}
                    className="w-full py-2.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Evaluate Decision Gate Output
                  </button>
                </div>

                {/* Gate Evaluation Output */}
                <div className="p-5 rounded-xl bg-secondary/30 border border-border flex flex-col justify-between space-y-4">
                  {gateEvaluation ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono uppercase text-muted-foreground">
                          Decision Status
                        </span>
                        {getStatusBadge(gateEvaluation.decision_status)}
                      </div>

                      <div>
                        <div className="text-xs font-mono text-muted-foreground">
                          Confidence Rating
                        </div>
                        <div className="text-2xl font-mono font-bold text-foreground">
                          {gateEvaluation.confidence_score}%
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-background border border-border/80 text-xs">
                        <div className="font-semibold text-foreground mb-1">
                          Evaluated Rationale:
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                          {gateEvaluation.reason}
                        </p>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-foreground mb-1.5">
                          Evidence Considered:
                        </div>
                        <ul className="space-y-1">
                          {gateEvaluation.evidence.map((ev: string, idx: number) => (
                            <li
                              key={idx}
                              className="text-xs text-muted-foreground flex items-start gap-1.5"
                            >
                              <span className="text-primary">•</span> {ev}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border/40">
                        <div>
                          <span className="text-muted-foreground">Decision Owner:</span>
                          <div className="font-semibold text-foreground">
                            {gateEvaluation.decision_owner}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Authority Required:</span>
                          <div className="font-semibold text-foreground">
                            {gateEvaluation.authority_owner}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground text-xs">
                      <ShieldAlert className="w-8 h-8 text-primary mb-2 opacity-50" />
                      Adjust telemetry and click "Evaluate Decision Gate" to view real-time governance output.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* TAB 3: STRESS TESTING LAB                  */}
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
                      <div className="mt-1">
                        {getStatusBadge(stressResult.decision_status)}
                      </div>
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
        {/* TAB 4: FAILURE MODE MATRIX                 */}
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
                      <h4 className="font-semibold text-foreground text-sm mt-2">
                        {fm.title}
                      </h4>
                      <p className="text-muted-foreground mt-1 line-clamp-2">
                        {fm.context}
                      </p>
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
        {/* TAB 5: OPERATIONAL FINGERPRINT & TRACES   */}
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
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
