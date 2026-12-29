import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SaveStatus } from "@/components/save-status";
import { useOrgDocument } from "@/hooks/use-org-document";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  HEALTHCARE_VALUE_CHAIN_HANDOFFS,
  SAMPLE_LOS_SCENARIOS,
  SAMPLE_REVENUE_CYCLE_PREEMPTIONS,
} from "@/lib/healthcare/cases";
import {
  getHealthcareValueChainMetrics,
  getLOSScenarios,
  getRevenueCyclePreemptions,
  getPatientToCashCases,
  getRevenueCycleExposureSummary,
  executeRevenueCycleIntervention,
  recordPatientToCashOutcome,
  getExecutiveRoiReport,
  parseCasesFromCsv,
  exportCasesToCsv,
  validateEvidenceIntegrity,
  resolveCaseFinancials,
  getLeadingVsLaggingBridge,
  getHealthcareFinancialLineage,
  evaluateHealthcareCasePermission,
  type HealthcareFinancialLineage,
} from "@/lib/healthcare/engine";
import type {
  PatientToCashCase,
  RevenueCycleRiskCategory,
  PreventableDenialValidationStatus,
  SignalUrgency,
  PatientToCashStage,
} from "@/lib/healthcare/types";
import {
  HeartPulse,
  Activity,
  ShieldAlert,
  Clock,
  DollarSign,
  Users,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  Building2,
  Stethoscope,
  FileSpreadsheet,
  Workflow,
  Sparkles,
  Search,
  Receipt,
  FileText,
  ShieldCheck,
  AlertCircle,
  CalendarClock,
  ArrowUpRight,
  Filter,
  Upload,
  Download,
  Plus,
  RotateCcw,
  FileCheck,
  Layers,
  X,
  ExternalLink,
} from "lucide-react";

const TITLE = "Healthcare Decision Intelligence — OpsArchitect AI";
const DESC =
  "Healthcare Operational Decision Intelligence: 11-step value chain handoffs, Length of Stay (LOS) closed-loop barrier removal, and Revenue Cycle denial pre-emption.";

export const Route = createFileRoute("/healthcare")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: HealthcarePage,
});

function HealthcarePage() {
  const [activeTab, setActiveTab] = useState<
    | "patient-to-cash"
    | "value-chain"
    | "los-scenarios"
    | "revenue-cycle"
    | "decision-matrix"
  >("patient-to-cash");
  const [selectedHandoffId, setSelectedHandoffId] = useState<string>("hc-2"); // Default to Authorization
  const [selectedLOSPatientId, setSelectedLOSPatientId] = useState<string>("PT-8042");

  // Patient-to-Claim-to-Cash Revenue Cycle Intelligence State
  const {
    value: p2cCases,
    save: saveCases,
    status: saveStatus,
    reload: reloadCases,
  } = useOrgDocument<PatientToCashCase[]>("healthcare_cases", getPatientToCashCases);
  const [selectedP2CCaseId, setSelectedP2CCaseId] = useState<string>("P2C-CAR-01");
  const [p2cSubView, setP2cSubView] = useState<
    "risk-queue" | "risk-exposure" | "roi-report" | "leading-lagging-bridge"
  >("risk-queue");
  const [riskFilter, setRiskFilter] = useState<RevenueCycleRiskCategory | "ALL">("ALL");
  const [validationFilter, setValidationFilter] = useState<PreventableDenialValidationStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [customInterventionNotes, setCustomInterventionNotes] = useState<string>("");
  const [feedbackBanner, setFeedbackBanner] = useState<{
    message: string;
    type: "success" | "info" | "warn";
  } | null>(null);

  // Modals state
  const [isNewCaseModalOpen, setIsNewCaseModalOpen] = useState(false);
  const [isCsvImportModalOpen, setIsCsvImportModalOpen] = useState(false);
  const [isOutcomeModalOpen, setIsOutcomeModalOpen] = useState(false);

  // Form states
  const [newCaseData, setNewCaseData] = useState({
    patientIdentifier: "",
    serviceLine: "Cardiology",
    riskCategory: "DOCUMENTATION_GAP" as RevenueCycleRiskCategory,
    operationalCause: "",
    claimAmount: 45000,
    developingFinancialExposure: 28000,
    owner: "Clinical Documentation Specialist",
    decisionAuthority: "Utilization Review Director",
    requiredAction: "",
    stage: "Clinical Documentation" as PatientToCashStage,
    urgency: "HIGH_PRIORITY" as SignalUrgency,
  });

  const [outcomeFormData, setOutcomeFormData] = useState({
    caseId: "",
    beforeValue: "",
    afterValue: "",
    outcome: "",
    evidence: "",
    proposedStatus: "VALIDATED" as PreventableDenialValidationStatus,
    observedImpact: 0,
    daysInArSaved: 14,
  });

  const [csvInputText, setCsvInputText] = useState("");
  const [csvError, setCsvError] = useState<string | null>(null);

  const valueChain = getHealthcareValueChainMetrics();
  const losData = getLOSScenarios();
  const revCycle = getRevenueCyclePreemptions();

  const p2cExposureSummary = getRevenueCycleExposureSummary(p2cCases);
  const roiReport = getExecutiveRoiReport(p2cCases);
  const leadingVsLaggingItems = getLeadingVsLaggingBridge();

  const filteredP2CCases = p2cCases.filter((c) => {
    if (riskFilter !== "ALL" && c.riskCategory !== riskFilter) return false;
    if (validationFilter !== "ALL") {
      const { effectiveStatus } = resolveCaseFinancials(c);
      if (effectiveStatus !== validationFilter) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = c.id.toLowerCase().includes(q);
      const matchRef = (c.patientCaseReference || c.patientIdentifier).toLowerCase().includes(q);
      const matchLine = (c.serviceLine || "").toLowerCase().includes(q);
      const matchCause = (c.operationalCause || c.operationalCondition || "").toLowerCase().includes(q);
      const matchOwner = (c.owner || c.decisionOwnerRole || "").toLowerCase().includes(q);
      const matchAuth = (c.decisionAuthority || c.decisionAuthorityRole || "").toLowerCase().includes(q);
      if (!matchId && !matchRef && !matchLine && !matchCause && !matchOwner && !matchAuth) return false;
    }
    return true;
  });

  const selectedP2CCase =
    p2cCases.find((c) => c.id === selectedP2CCaseId) || p2cCases[0];

  const [selectedCaseLineage, setSelectedCaseLineage] = useState<HealthcareFinancialLineage | null>(null);
  const [isLineageModalOpen, setIsLineageModalOpen] = useState(false);
  const [selectedPermissionResult, setSelectedPermissionResult] = useState<import("@/lib/governance/intervention-permission").InterventionPermissionResult | null>(null);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);

  const handleOpenLineageModal = (caseId: string) => {
    const lineage = getHealthcareFinancialLineage(caseId, p2cCases);
    setSelectedCaseLineage(lineage);
    setIsLineageModalOpen(true);
  };

  const handleOpenPermissionModal = (caseItem: PatientToCashCase) => {
    const perm = evaluateHealthcareCasePermission(caseItem);
    setSelectedPermissionResult(perm);
    setIsPermissionModalOpen(true);
  };

  const handleExecuteIntervention = async (caseId: string) => {
    const targetCase = p2cCases.find((c) => c.id === caseId);
    if (!targetCase) return;
    const authRole = targetCase.decisionAuthority || targetCase.decisionAuthorityRole;
    const result = executeRevenueCycleIntervention(
      caseId,
      authRole,
      customInterventionNotes || undefined,
      p2cCases
    );
    if (result.success) {
      if (!(await saveCases(result.updatedCases))) return;
      setFeedbackBanner({
        message: `Operational intervention authorized by ${authRole}. $${result.netLossPrevented.toLocaleString()} in developing loss protected and ${targetCase.financialConsequenceDeveloping.potentialDaysInArIncrease} days in A/R saved!`,
        type: "success",
      });
      setCustomInterventionNotes("");
      setTimeout(() => setFeedbackBanner(null), 7000);
    } else {
      setFeedbackBanner({
        message: result.rejectionReason || "Intervention blocked: governance permission evaluation requirements not yet met.",
        type: "warn",
      });
      setTimeout(() => setFeedbackBanner(null), 7000);
    }
  };

  const handleOpenOutcomeModal = (caseItem: PatientToCashCase) => {
    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(caseItem);
    setOutcomeFormData({
      caseId: caseItem.id,
      beforeValue: caseItem.beforeValue || `$${(caseItem.developingFinancialExposure || caseItem.financialConsequenceDeveloping.developingLossExposure).toLocaleString()} developing loss`,
      afterValue: caseItem.afterValue || "Payer approval secured prior to billing submission",
      outcome: caseItem.outcome || caseItem.interventionOutcome.outcomeSummary || "Operational intervention confirmed; denial pre-empted.",
      evidence: caseItem.evidence || "Payer auth #AUTH- confirmed on provider portal",
      proposedStatus: effectiveStatus === "OPEN" || effectiveStatus === "INTERVENTION ACTIVE" ? "VALIDATED" : effectiveStatus,
      observedImpact: caseItem.observedImpact || caseItem.financialConsequenceDeveloping.preventableLossAmount,
      daysInArSaved: caseItem.potentialDaysInArSaved || caseItem.financialConsequenceDeveloping.potentialDaysInArIncrease || 14,
    });
    setIsOutcomeModalOpen(true);
  };

  const handleSaveOutcome = async () => {
    const result = recordPatientToCashOutcome(
      outcomeFormData.caseId,
      {
        beforeValue: outcomeFormData.beforeValue,
        afterValue: outcomeFormData.afterValue,
        outcome: outcomeFormData.outcome,
        evidence: outcomeFormData.evidence,
        proposedValidationStatus: outcomeFormData.proposedStatus,
        observedImpact: Number(outcomeFormData.observedImpact) || 0,
        potentialDaysInArSaved: Number(outcomeFormData.daysInArSaved) || 0,
      },
      p2cCases
    );

    if (result.success) {
      if (!(await saveCases(result.updatedCases))) return;
      setIsOutcomeModalOpen(false);

      if (result.validationCheck.effectiveStatus === "INSUFFICIENT EVIDENCE") {
        setFeedbackBanner({
          message: `Case ${outcomeFormData.caseId} recorded with INSUFFICIENT EVIDENCE: ${result.validationCheck.reason}. Validated impact held at $0.00 to prevent rubber-stamping.`,
          type: "warn",
        });
      } else {
        setFeedbackBanner({
          message: `Case ${outcomeFormData.caseId} outcome recorded as ${result.validationCheck.effectiveStatus}. Validated savings of $${result.updatedCase?.validatedImpact?.toLocaleString()} confirmed by audit standard.`,
          type: "success",
        });
      }
      setTimeout(() => setFeedbackBanner(null), 8000);
    }
  };

  const handleCreateCase = async () => {
    if (!newCaseData.patientIdentifier || !newCaseData.operationalCause) {
      alert("Please provide both Patient Reference and Operational Cause.");
      return;
    }
    if (!(Number(newCaseData.claimAmount) > 0) || !(Number(newCaseData.developingFinancialExposure) > 0)) {
      alert("Please enter the claim amount and the exposure.");
      return;
    }

    const newId = `P2C-${newCaseData.serviceLine.slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    const now = new Date().toISOString();
    const createdCase: PatientToCashCase = {
      id: newId,
      patientIdentifier: newCaseData.patientIdentifier,
      patientCaseReference: newCaseData.patientIdentifier,
      serviceLine: newCaseData.serviceLine,
      stage: newCaseData.stage,
      riskCategory: newCaseData.riskCategory,
      urgency: newCaseData.urgency,
      operationalCondition: newCaseData.operationalCause,
      operationalCause: newCaseData.operationalCause,
      workflowBreakdownLocation: `${newCaseData.stage} Handoff Friction Point`,
      decisionOwnerRole: newCaseData.owner,
      decisionAuthorityRole: newCaseData.decisionAuthority,
      evidenceAvailable: ["Frontline clinical telemetry alert", "Registration discrepancy flag"],
      recommendedIntervention: newCaseData.requiredAction || "Conduct authority review and resolve upstream documentation discrepancy.",
      financialConsequenceDeveloping: {
        estimatedGrossClaim: Number(newCaseData.claimAmount) || 30000,
        developingLossExposure: Number(newCaseData.developingFinancialExposure) || 20000,
        preventableLossAmount: Number(newCaseData.developingFinancialExposure) || 20000,
        potentialDaysInArIncrease: 21,
        description: `Developing loss of $${(Number(newCaseData.developingFinancialExposure) || 20000).toLocaleString()} across ${newCaseData.serviceLine}.`,
      },
      downstreamImpact: {
        patientImpact: "Potential billing hold and coverage dispute.",
        operationalImpact: "Claim submission delay in unbilled inventory.",
      },
      leadingSignals: [
        {
          signalId: `SIG-${newId}`,
          signalName: "Pre-Bill Operational Friction",
          operationalCondition: newCaseData.operationalCause,
          detectionTimestamp: "Just now",
          actionTimeframeRemainingHours: 36,
          evidenceData: ["Early warning pre-bill trigger"],
          isActionable: true,
          metricCurrentValue: "Actionable alert active",
          metricSafetyThreshold: "<24h SLA",
        },
      ],
      laggingIndicatorsIfUnresolved: [
        {
          indicatorId: `LAG-${newId}`,
          indicatorName: "Post-Bill Denial Claim Write-Off",
          financialImpactAmount: Number(newCaseData.developingFinancialExposure) || 20000,
          operationalConsequence: "Claim rejected post-billing submission.",
          downstreamPatientImpact: "Potential uncompensated care debt.",
          daysInArImpact: 28,
        },
      ],
      interventionOutcome: {
        status: "PENDING_INTERVENTION",
        outcomeSummary: "Pending decision authority review.",
      },
      claimAmount: Number(newCaseData.claimAmount) || 30000,
      developingFinancialExposure: Number(newCaseData.developingFinancialExposure) || 20000,
      owner: newCaseData.owner,
      decisionAuthority: newCaseData.decisionAuthority,
      requiredAction: newCaseData.requiredAction || "Conduct authority review and resolve upstream documentation discrepancy.",
      interventionDeadline: new Date(Date.now() + 36 * 3600 * 1000).toISOString(),
      status: "OPEN",
      validationStatus: "OPEN",
      beforeValue: `$${(Number(newCaseData.developingFinancialExposure) || 20000).toLocaleString()} exposure`,
      afterValue: "Pending",
      outcome: "Open case awaiting operational intervention",
      evidence: "",
      observedImpact: 0,
      validatedImpact: 0,
      createdAt: now,
      updatedAt: now,
      isDemoData: false,
    };

    if (!(await saveCases([createdCase, ...p2cCases]))) return;
    setSelectedP2CCaseId(newId);
    setIsNewCaseModalOpen(false);
    setFeedbackBanner({
      message: `New case ${newId} created successfully for ${newCaseData.patientIdentifier}!`,
      type: "success",
    });
    setTimeout(() => setFeedbackBanner(null), 6000);
  };

  const handleExportCsv = () => {
    const csvContent = exportCasesToCsv(p2cCases);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `opsarchitect-preventable-denials-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setFeedbackBanner({
      message: `Exported ${p2cCases.length} preventable denial cases to CSV.`,
      type: "info",
    });
    setTimeout(() => setFeedbackBanner(null), 5000);
  };

  const handleImportCsv = async () => {
    if (!csvInputText.trim()) {
      setCsvError("Please paste valid CSV content.");
      return;
    }

    const parseResult = parseCasesFromCsv(csvInputText);
    if (!parseResult.success || parseResult.cases.length === 0) {
      setCsvError(parseResult.errors.join("; ") || "Failed to parse cases from CSV.");
      return;
    }

    const seen = new Set(p2cCases.map((c) => c.id));
    const newCases = parseResult.cases.filter((c) => !seen.has(c.id) && seen.add(c.id));
    if (newCases.length === 0) {
      setCsvError("Every case ID in this file is already in the queue.");
      return;
    }
    const skipped = parseResult.cases.length - newCases.length;
    if (!(await saveCases([...newCases, ...p2cCases]))) return;
    setSelectedP2CCaseId(newCases[0].id);
    setIsCsvImportModalOpen(false);
    setCsvInputText("");
    setCsvError(null);
    setFeedbackBanner({
      message: `Imported ${newCases.length} cases.${skipped ? ` Skipped ${skipped} with a case ID already in use.` : ""}${parseResult.errors.length ? ` ${parseResult.errors.join(" ")}` : ""}`,
      type: "success",
    });
    setTimeout(() => setFeedbackBanner(null), 6000);
  };

  const handleResetDemoCases = async () => {
    if (!confirm("Delete every case in this queue and bring back the 6 samples?")) return;
    const reset = getPatientToCashCases();
    if (!(await saveCases(reset))) return;
    setSelectedP2CCaseId(reset[0].id);
    setFeedbackBanner({
      message: "Reset cases to standard 6 demo scenarios.",
      type: "info",
    });
    setTimeout(() => setFeedbackBanner(null), 5000);
  };

  const selectedHandoff =
    HEALTHCARE_VALUE_CHAIN_HANDOFFS.find((h) => h.id === selectedHandoffId) ||
    HEALTHCARE_VALUE_CHAIN_HANDOFFS[1];

  const selectedLOSScenario =
    SAMPLE_LOS_SCENARIOS.find((s) => s.patientId === selectedLOSPatientId) ||
    SAMPLE_LOS_SCENARIOS[0];

  return (
    <AppShell>
      <PageHeader
        module="Domain Intelligence Pack · Sits on Top of 3 Core Layers"
        title="Healthcare Decision Intelligence"
        intro="STRATEGY → OPERATIONAL SIGNAL → DECISION AUTHORITY → ACTION → MEASURABLE OUTCOME. Mapped by critical handoffs and decision rights rather than department silos."
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
              <HeartPulse className="size-3.5 text-rose-500" />
              <span className="text-muted-foreground">Framework:</span>
              <span className="font-semibold text-foreground">Healthcare Decision Model</span>
            </div>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* 3-Layer Architecture Mapping for Healthcare */}
        <div className="p-4 rounded-xl border border-border bg-card/60 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="label-eyebrow text-accent">Healthcare Domain Alignment Across 3 Core Layers</span>
            <span className="text-[10px] font-mono text-muted-foreground">Contextual Pack Architecture</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-accent block font-bold">Layer 1: Operational Signals</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                11-step clinical & administrative handoffs, discharge barrier velocity, prior-authorization intake latency, telemetry alerts, and unassigned bed delays.
              </p>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-foreground block font-bold">Layer 2: Decision Governance</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Clinical vs administrative decision rights, case manager discharge escalation boundaries, utilization review SLAs, physician override protocols.
              </p>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border space-y-1">
              <span className="text-[10px] uppercase font-mono text-signal-good block font-bold">Layer 3: Outcomes & Resilience</span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Avoidable bed days averted, claim denial pre-emption ROI, single-specialist dependency stress, and retrospective clinical pathway learning loops.
              </p>
            </div>
          </div>
        </div>
        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Value Chain Handoffs</span>
              <Workflow className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{valueChain.totalHandoffs} Decision Points</div>
            <p className="text-[11px] text-muted-foreground">
              {valueChain.activeBottlenecksCount} active friction handoffs requiring authority alignment.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Avoidable Days (LOS)</span>
              <Clock className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">{losData.totalAvoidableDays} Avoidable Days</div>
            <p className="text-[11px] text-muted-foreground">
              ${losData.totalAvoidableCost.toLocaleString()} est. excess inpatient stay cost.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Revenue Cycle at Risk</span>
              <DollarSign className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              ${(revCycle.totalFinancialExposure / 1000).toFixed(1)}k Claim Exposure
            </div>
            <p className="text-[11px] text-muted-foreground">
              {revCycle.criticalCount} procedures with missing authorizations within 48h.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Decision Authority Parity</span>
              <ShieldAlert className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">Leading &gt; Lagging</div>
            <p className="text-[11px] text-muted-foreground">
              Surface tomorrow&apos;s denial while operational decisions remain actionable.
            </p>
          </div>
        </section>

        {/* Tangible Staffing & Capacity Decision Flow */}
        <section className="panel p-6 bg-card border-l-4 border-l-rose-500 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="label-eyebrow text-rose-500 font-mono uppercase">
                  Staffing &amp; Inpatient Capacity Decision Intelligence
                </span>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                  DEMO / ILLUSTRATIVE
                </span>
              </div>
              <h2 className="text-xl font-bold text-foreground mt-0.5">
                Staffing &amp; Capacity Decision Flow: Demand Origin to Measurable Outcome
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Operational sequence mapping how frontline nursing and bed placement handoffs directly impact avoidable days and net financial exposure.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-secondary text-foreground border border-border">
                Telemetry &amp; Inpatient Census
              </span>
            </div>
          </div>

          {/* 8-Stage Tangible Pipeline: Staffing Demand Origin → Decision Rights → Handoffs → Delays → Capacity → LOS → Cost → Outcome */}
          <div className="space-y-3">
            <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold block">
              Operational Decision Pipeline:
            </span>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 text-xs font-mono">
              {/* Step 1 */}
              <div className="p-3 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="text-[9px] text-accent uppercase font-bold block">1. DEMAND ORIGIN</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">ED &amp; Census Spikes</p>
                <p className="text-[10px] text-muted-foreground font-sans">14 ED boarders awaiting telemetry beds; floor nurse call-off puts ratio at 1:5 vs 1:4 mandate.</p>
              </div>

              {/* Step 2 */}
              <div className="p-3 rounded-lg bg-background/60 border border-accent/40 space-y-1">
                <span className="text-[9px] text-accent uppercase font-bold block">2. DECISION RIGHTS</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">Nurse Executive Authority</p>
                <p className="text-[10px] text-muted-foreground font-sans">Bed Board Duty Manager holds immediate agency nurse call-in authority up to $15k/shift without counter-sign.</p>
              </div>

              {/* Step 3 */}
              <div className="p-3 rounded-lg bg-background/60 border border-border space-y-1">
                <span className="text-[9px] text-accent uppercase font-bold block">3. HANDOFFS</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">ED Charge &rarr; Staffing</p>
                <p className="text-[10px] text-muted-foreground font-sans">Acuity roster handoff from ED triage charge nurse to central inpatient staffing coordinator.</p>
              </div>

              {/* Step 4 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-warn/40 space-y-1">
                <span className="text-[9px] text-signal-warn uppercase font-bold block">4. DELAYS</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">140m Approval Latency</p>
                <p className="text-[10px] text-muted-foreground font-sans">Manual PO generation and multi-manager sign-off creates 2.3-hour lag before agency nurse dispatch.</p>
              </div>

              {/* Step 5 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-bad/40 space-y-1">
                <span className="text-[9px] text-signal-bad uppercase font-bold block">5. CAPACITY</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">12 Unstaffed Beds Blocked</p>
                <p className="text-[10px] text-muted-foreground font-sans">Physical rooms clean and ready, but blocked due to unstaffed nursing ratio; ED boarding backs up.</p>
              </div>

              {/* Step 6 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-bad/40 space-y-1">
                <span className="text-[9px] text-signal-bad uppercase font-bold block">6. LOS EXPANSION</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">+1.4 Avoidable Days</p>
                <p className="text-[10px] text-muted-foreground font-sans">Delayed morning discharge cascading into hallway boarding expands inpatient stay from 4.2d to 5.6d.</p>
              </div>

              {/* Step 7 */}
              <div className="p-3 rounded-lg bg-background/60 border border-signal-bad/40 space-y-1">
                <span className="text-[9px] text-signal-bad uppercase font-bold block">7. COST EXPOSURE</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">$2,100 / Day Avoidable Cost</p>
                <p className="text-[10px] text-muted-foreground font-sans">$680,400 annualized loss across 324 excess patient days + $4,200 emergency shift overtime premiums.</p>
              </div>

              {/* Step 8 */}
              <div className="p-3 rounded-lg bg-signal-good/10 border border-signal-good/30 space-y-1">
                <span className="text-[9px] text-signal-good uppercase font-bold block">8. OUTCOME</span>
                <p className="font-semibold text-foreground text-[11px] font-sans">$486,000 Recovered</p>
                <p className="text-[10px] text-muted-foreground font-sans">Delegated nurse override cut unstaffed bed hours by 74%, cut ED boarding to 1.8h, recovered 240 bed-days.</p>
              </div>
            </div>
          </div>

          {/* 6 Executive Staffing & Capacity Inquiries */}
          <div className="space-y-3 pt-2 border-t border-border">
            <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold block">
              Executive Staffing &amp; Capacity Inquiries:
            </span>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-accent uppercase font-bold block">
                  Where is staffing demand originating?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Demand originates at the confluence of acute ED volume surges (unpredictable ambulance arrivals) and floor nurse-to-patient ratio call-offs. Telemetry acuity spikes push nurse ratios past safe clinical thresholds.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-accent uppercase font-bold block">
                  Who decides whether supplemental staffing is required?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Historically dispersed across Unit Charge Nurse, Central HR, and On-Call Administrator. OpsArchitect establishes single-threaded decision rights for the Bed Board Duty Manager with pre-authorized surge budget.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-signal-warn uppercase font-bold block">
                  What handoff delays create artificial bed block?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  A 140-minute verification gap between environmental services discharge turnaround sign-off and central staffing nurse dispatch. Physically clean beds sit empty because staffing verification has not closed.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">
                  How does delayed discharge expand length of stay?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Late attending rounds and pending outpatient pharmacy approval delay departure past 11:00 AM. Admitted ED patients are held in triage bays until 7:00 PM, expanding inpatient hospital stay by +1.4 avoidable days.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-border space-y-1.5">
                <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">
                  What is the daily and annualized cost of avoidable days?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Direct avoidable inpatient cost averages <strong className="text-foreground">$2,100 per patient per day</strong>. Across 324 excess patient days annually, this produces <strong className="text-signal-bad">$680,400 in uncompensated care</strong> and capacity loss.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/50 border border-signal-good/40 space-y-1.5">
                <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">
                  What measurable outcome occurred after establishing authority?
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Vesting single-threaded override authority in the Bed Board Duty Manager compressed nurse dispatch from 140m to 18m, eliminated 74% of artificial bed blocks, and recovered <strong className="text-signal-good">$486,000/yr</strong> in avoidable stay costs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setActiveTab("patient-to-cash")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-2 ${
              activeTab === "patient-to-cash"
                ? "bg-accent text-accent-foreground shadow-sm font-bold"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            <Sparkles className="size-3.5 text-amber-400" />
            <span>5. Patient-to-Claim-to-Cash (Preventable Denial Early-Warning &amp; Intervention)</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-signal-good/20 text-signal-good font-bold">
              Commercial MVP
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-signal-bad/20 text-signal-bad font-bold">
              ${Math.round(p2cExposureSummary.totalDevelopingLossExposure / 1000)}k Risk
            </span>
          </button>
          <button
            onClick={() => setActiveTab("value-chain")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "value-chain"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            1. 11-Step Value Chain Handoffs
          </button>
          <button
            onClick={() => setActiveTab("los-scenarios")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "los-scenarios"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            2. Length of Stay (LOS) Scenario
          </button>
          <button
            onClick={() => setActiveTab("revenue-cycle")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "revenue-cycle"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            3. Patient Flow &amp; Revenue Cycle
          </button>
          <button
            onClick={() => setActiveTab("decision-matrix")}
            className={`px-4 py-2 text-xs font-semibold rounded cursor-pointer transition-all ${
              activeTab === "decision-matrix"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            4. Leading vs Lagging Signals Matrix
          </button>
        </div>

        {/* TAB 1: 11-Step Value Chain Explorer */}
        {activeTab === "value-chain" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-foreground">
                      Healthcare Operational Value Chain Handoff Explorer
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Select a handoff point to inspect decision rights, required clinical/billing info, and downstream risk consequences.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="size-2.5 rounded-full bg-signal-bad animate-pulse" />
                  <span className="text-muted-foreground">Red pulse indicates active bottleneck handoff</span>
                </div>
              </div>

              {/* Step Sequence Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1">
                {HEALTHCARE_VALUE_CHAIN_HANDOFFS.map((step) => {
                  const isSelected = step.id === selectedHandoffId;
                  return (
                    <button
                      key={step.id}
                      onClick={() => setSelectedHandoffId(step.id)}
                      className={`shrink-0 px-3.5 py-2.5 rounded border text-xs font-medium transition-all flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? "border-accent bg-accent/15 text-accent font-bold shadow-md scale-105"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-70">0{step.sequenceOrder}</span>
                      <span>{step.stepName}</span>
                      {step.isBottleneckActive && (
                        <span className="size-2 rounded-full bg-signal-bad" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Detailed Selected Handoff Inspection */}
              <div className="mt-4 rounded-xl border border-border bg-background/50 p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-accent/20 text-accent uppercase">
                        Handoff Point #{selectedHandoff.sequenceOrder}
                      </span>
                      <h4 className="text-lg font-bold text-foreground">
                        {selectedHandoff.stepName} Step Analysis
                      </h4>
                      {selectedHandoff.isBottleneckActive && (
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-signal-bad/20 text-signal-bad uppercase">
                          Active Friction Point
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Trigger Signal: <strong className="text-foreground">{selectedHandoff.triggerSignal}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">
                      Estimated Financial Exposure
                    </span>
                    <span className="text-2xl font-bold font-mono text-signal-bad">
                      ${selectedHandoff.downstreamFinancialImpact.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* 10 Captured Dimensions for Handoff */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 text-xs">
                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-accent">1. Who Owns the Decision?</span>
                    <div className="font-semibold text-foreground">{selectedHandoff.decisionOwnerRole}</div>
                    <span className="label-eyebrow text-muted-foreground block pt-2">Authority to Act</span>
                    <div className="font-mono text-muted-foreground">{selectedHandoff.decisionAuthorityRole}</div>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-foreground">2. Required Information</span>
                    <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                      {selectedHandoff.requiredInformation.map((info, i) => (
                        <li key={i}>{info}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-signal-good">3. Expected Outcome</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.expectedOutcome}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-signal-bad">4. Wrong Decision Impact</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.wrongDecisionImpact}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-signal-warn">5. Delayed Decision Impact</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.delayedDecisionImpact}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-card border border-border space-y-2">
                    <span className="label-eyebrow text-rose-400">6. Downstream Patient Impact</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedHandoff.downstreamPatientImpact}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 pt-2 border-t border-border text-xs">
                  <div className="p-3 rounded bg-accent/5 border border-accent/20 space-y-1">
                    <span className="label-eyebrow text-accent">Leading Signals (Early Warning)</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedHandoff.leadingIndicators.map((lead, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-background border border-border text-[11px] font-mono text-foreground">
                          {lead}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded bg-secondary/30 border border-border space-y-1">
                    <span className="label-eyebrow text-muted-foreground">Lagging Indicators (Historical)</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedHandoff.laggingIndicators.map((lag, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-background border border-border text-[11px] font-mono text-muted-foreground">
                          {lag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Length of Stay (LOS) Scenario */}
        {activeTab === "los-scenarios" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-rose-500 font-mono text-xs font-semibold uppercase">
                    <Stethoscope className="size-4" />
                    <span>Sample Scenario — Length of Stay (LOS) Optimization</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mt-1">
                    Patient Case: {selectedLOSScenario.patientId} — {selectedLOSScenario.unit}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Attending: <strong className="text-foreground">{selectedLOSScenario.attendingPhysician}</strong> · Primary Barrier: <strong className="text-signal-bad">{selectedLOSScenario.primaryBarrierCategory}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-6 text-right font-mono">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase block">Actual vs Target LOS</span>
                    <span className="text-xl font-bold text-signal-bad">
                      {selectedLOSScenario.currentDayOfStay} Days <span className="text-xs text-muted-foreground">/ {selectedLOSScenario.expectedDischargeDay} Target</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase block">Avoidable Days Cost</span>
                    <span className="text-xl font-bold text-signal-bad">
                      ${(selectedLOSScenario.avoidableDaysCount * selectedLOSScenario.costPerAvoidableDay).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Barrier Breakdown Callout */}
              <div className="p-4 rounded-lg bg-signal-bad/10 border border-signal-bad/30 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-signal-bad font-semibold">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>Primary Operating Model Barrier</span>
                </div>
                <p className="text-foreground leading-relaxed">
                  {selectedLOSScenario.barrierDetails}
                </p>
              </div>

              {/* Role Alignment Matrix: Why each role made a locally reasonable decision */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                    <Users className="size-4 text-accent" />
                    <span>Multi-Role Decision Rights &amp; Local Priority Misalignment</span>
                  </h4>
                  <span className="text-xs text-muted-foreground font-mono">
                    6 Key Stakeholder Perspectives
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {selectedLOSScenario.roleDecisions.map((rd, i) => (
                    <div key={i} className="p-4 rounded bg-background/60 border border-border space-y-3 text-xs flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-border/70 pb-2">
                          <span className="font-bold text-foreground text-sm">{rd.role}</span>
                          <span className="px-2 py-0.5 rounded font-mono text-[9px] bg-secondary text-muted-foreground">
                            {rd.decisionAuthority}
                          </span>
                        </div>
                        <div>
                          <strong className="text-accent text-[11px] block">Local Priority:</strong>
                          <p className="text-muted-foreground mt-0.5">{rd.localPriority}</p>
                        </div>
                        <div>
                          <strong className="text-foreground text-[11px] block">Perceived Constraint:</strong>
                          <p className="text-muted-foreground mt-0.5">{rd.perceivedConstraint}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-border space-y-1">
                        <span className="text-[10px] text-signal-warn font-mono block uppercase">Barrier Contribution:</span>
                        <p className="text-muted-foreground text-[11px]">{rd.barrierContribution}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Closed-Loop Review & Learning */}
              <div className="p-5 rounded-xl border border-signal-good/30 bg-signal-good/5 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-signal-good font-bold text-sm">
                  <CheckCircle2 className="size-4" />
                  <span>Closed-Loop Review: Did the Decision Remove the Barrier?</span>
                </div>
                <div className="grid gap-4 md:grid-cols-3 pt-1">
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Action Authorized</span>
                    <p className="font-semibold text-foreground mt-1">{selectedLOSScenario.closedLoopReview.decisionMade}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Discharge Outcome</span>
                    <p className="font-semibold text-signal-good mt-1">{selectedLOSScenario.closedLoopReview.actualDischargeOutcome || selectedLOSScenario.closedLoopReview.laggingLOSImpact}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Policy Codified</span>
                    <p className="text-muted-foreground mt-1 text-[11px]">{selectedLOSScenario.closedLoopReview.systemicImprovement || (selectedLOSScenario.closedLoopReview.barrierRemoved ? "Barrier Remediated · SOP Escalation Protocol Codified" : "Action Pending Operational Review")}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Patient Flow + Revenue Cycle Pre-emption */}
        {activeTab === "revenue-cycle" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-signal-warn font-mono text-xs font-semibold uppercase">
                    <DollarSign className="size-4" />
                    <span>Denial Pre-Emption &amp; Patient Flow Early Warning</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mt-1">
                    Active High-Risk Clinical Cases (Pre-Service Gate)
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Surface tomorrow&apos;s financial problem while the operational decision is still actionable.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {SAMPLE_REVENUE_CYCLE_PREEMPTIONS.map((c) => (
                  <div key={c.caseId} className="p-5 rounded-xl border border-border bg-background/60 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-foreground text-sm">{c.caseId}</span>
                          <span className="text-muted-foreground font-medium">· {c.patientName}</span>
                          <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                            c.operationalHandoffBreakdown.claimRiskRating === "CRITICAL"
                              ? "bg-signal-bad/20 text-signal-bad"
                              : "bg-signal-warn/20 text-signal-warn"
                          }`}>
                            {c.operationalHandoffBreakdown.claimRiskRating} Risk
                          </span>
                        </div>
                        <p className="text-muted-foreground mt-1">
                          Scheduled: <strong className="text-foreground">{c.serviceScheduled}</strong> ({c.serviceDate})
                        </p>
                      </div>

                      <div className="text-right font-mono">
                        <span className="text-[10px] text-muted-foreground uppercase block">Potential Claim Loss</span>
                        <span className="text-xl font-bold text-signal-bad">
                          ${c.estimatedClaimValue.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-muted-foreground">Authorization State</span>
                        <div className="font-semibold text-signal-bad">{c.operationalHandoffBreakdown.authorizationStatus}</div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Potential Denial: {c.operationalHandoffBreakdown.potentialDenialReason}
                        </p>
                      </div>

                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-muted-foreground">Operating Room Capacity Impact</span>
                        <p className="text-muted-foreground text-[11px] leading-relaxed">
                          {c.operationalHandoffBreakdown.schedulingCapacityImpact}
                        </p>
                      </div>

                      <div className="p-3 rounded bg-card border border-border space-y-1">
                        <span className="label-eyebrow text-accent">Pre-Emptive Action Required</span>
                        <p className="font-medium text-foreground text-[11px] leading-relaxed">
                          {c.operationalHandoffBreakdown.preEmptiveActionRequired}
                        </p>
                        <span className="text-[10px] font-mono text-signal-bad block pt-1">
                          Deadline: {c.operationalHandoffBreakdown.actionDeadlineHoursBeforeService}h before procedure
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Leading vs Lagging Signals Matrix */}
        {activeTab === "decision-matrix" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-6">
              <div className="border-b border-border pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-foreground">
                      Leading vs Lagging Healthcare Operational Indicators
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      DEMO / ILLUSTRATIVE
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Leading operational signals improve before the lagging financial and length-of-stay KPIs move.
                  </p>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2 text-xs">
                <div className="p-5 rounded-xl border border-accent/30 bg-accent/5 space-y-4">
                  <div className="flex items-center gap-2 text-accent font-bold text-sm">
                    <Sparkles className="size-4" />
                    <span>Leading Operational Signals (Intervene Here)</span>
                  </div>
                  <ul className="space-y-2.5 text-foreground">
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <strong>Unresolved Barriers at 48h Prior to Target LOS:</strong>
                        <span className="text-muted-foreground block text-[11px]">Identifies placement or consult delays before avoidable days accumulate.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <strong>Pending Prior-Authorization Queue for Inpatient Surgeries:</strong>
                        <span className="text-muted-foreground block text-[11px]">Enables peer-to-peer review before day-of-service OR cancellation.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <strong>Escalation Latency on Special Placement Holds:</strong>
                        <span className="text-muted-foreground block text-[11px]">Measures how long a patient sits waiting for decision authority intervention.</span>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="p-5 rounded-xl border border-border bg-secondary/30 space-y-4">
                  <div className="flex items-center gap-2 text-muted-foreground font-bold text-sm">
                    <Clock className="size-4" />
                    <span>Lagging Operational Indicators (Outcome Measurement)</span>
                  </div>
                  <ul className="space-y-2.5 text-muted-foreground">
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <TrendingDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Average Length of Stay (ALOS) by Unit:</strong>
                        <span className="block text-[11px]">Calculated post-discharge; cannot rescue the specific patient stay.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <TrendingDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Final Payer Denial Write-Off Amount:</strong>
                        <span className="block text-[11px]">Surfaced 60-90 days after service delivery when revenue is unrecoverable.</span>
                      </div>
                    </li>
                    <li className="p-2.5 rounded bg-background border border-border flex items-start gap-2">
                      <TrendingDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-foreground">Discharged Not Final Billed (DNFB) Days:</strong>
                        <span className="block text-[11px]">Measures post-discharge chart accumulation across coding and billing.</span>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Patient-to-Claim-to-Cash Revenue Cycle Intelligence (Preventable Denial Early-Warning & Intervention) */}
        {activeTab === "patient-to-cash" && (
          <div className="space-y-6">
            {/* Feedback Alert Banner */}
            {feedbackBanner && (
              <div
                className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-4 animate-in fade-in duration-300 ${
                  feedbackBanner.type === "warn"
                    ? "border-signal-warn/40 bg-signal-warn/10 text-signal-warn"
                    : feedbackBanner.type === "info"
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : "border-signal-good/40 bg-signal-good/10 text-signal-good"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {feedbackBanner.type === "warn" ? (
                    <AlertTriangle className="size-5 shrink-0 text-signal-warn" />
                  ) : (
                    <ShieldCheck className="size-5 shrink-0 text-signal-good" />
                  )}
                  <span className="font-semibold text-foreground">{feedbackBanner.message}</span>
                </div>
                <button
                  onClick={() => setFeedbackBanner(null)}
                  className="px-2 py-0.5 rounded text-[10px] text-muted-foreground hover:text-foreground border border-border cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Top Commercial Header & Action Bar */}
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent/20 text-accent border border-accent/40">
                      Commercial MVP · Embedded Use Case
                    </span>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      {p2cCases.some((c) => c.isDemoData !== false) ? "INCLUDES SAMPLE CASES" : "YOUR CASES"}
                    </span>
                    <SaveStatus status={saveStatus} onRetry={reloadCases} />
                  </div>
                  <h2 className="text-xl font-bold text-foreground">
                    Preventable Denial Early-Warning &amp; Operational Intervention
                  </h2>
                  <p className="text-xs text-muted-foreground max-w-3xl leading-relaxed">
                    Surface financial exposure <strong className="text-foreground">BEFORE</strong> a claim converts into a denial. Connect developing loss directly to operational causes, assign single-threaded authority, intervene pre-emptively, and measure audit-verified outcome savings with zero rubber-stamping.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    disabled={saveStatus !== "saved" && saveStatus !== "demo"}
                    onClick={() => setIsNewCaseModalOpen(true)}
                    className="px-3 py-1.5 rounded bg-accent text-accent-foreground font-bold text-xs hover:bg-accent/90 cursor-pointer shadow flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="size-3.5" />
                    <span>New Case</span>
                  </button>
                  <button
                    disabled={saveStatus !== "saved" && saveStatus !== "demo"}
                    onClick={() => setIsCsvImportModalOpen(true)}
                    className="px-3 py-1.5 rounded bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80 border border-border cursor-pointer flex items-center gap-1.5 transition-all"
                  >
                    <Upload className="size-3.5" />
                    <span>Import CSV</span>
                  </button>
                  <button
                    onClick={handleExportCsv}
                    className="px-3 py-1.5 rounded bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80 border border-border cursor-pointer flex items-center gap-1.5 transition-all"
                  >
                    <Download className="size-3.5" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    disabled={saveStatus !== "saved" && saveStatus !== "demo"}
                    onClick={handleResetDemoCases}
                    title="Reset to 6 standard demo scenarios"
                    className="px-2.5 py-1.5 rounded bg-secondary text-muted-foreground hover:text-foreground border border-border cursor-pointer transition-all"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                </div>
              </div>

              {/* 5 Exposure Metric Cards: Estimated vs Observed vs Validated + Audit Gap */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 pt-1">
                {/* 1. Gross Claims */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Gross Claims Monitored</span>
                    <Receipt className="size-3.5 text-accent" />
                  </div>
                  <div className="text-xl font-bold font-mono text-foreground">
                    ${(p2cExposureSummary.totalGrossClaimExposure / 1000).toFixed(1)}k
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {p2cCases.length} in-flight hospital cases.
                  </p>
                </div>

                {/* 2. Estimated Exposure */}
                <div className="p-4 rounded-lg bg-background/50 border border-signal-bad/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-semibold text-signal-bad">ESTIMATED EXPOSURE</span>
                    <AlertCircle className="size-3.5 text-signal-bad" />
                  </div>
                  <div className="text-xl font-bold font-mono text-signal-bad">
                    ${(p2cExposureSummary.totalEstimatedExposure / 1000).toFixed(1)}k
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {p2cExposureSummary.openCasesCount} open · {p2cExposureSummary.criticalCasesCount} critical risk.
                  </p>
                </div>

                {/* 3. Observed Impact */}
                <div className="p-4 rounded-lg bg-background/50 border border-signal-warn/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-semibold text-signal-warn">OBSERVED IMPACT</span>
                    <Activity className="size-3.5 text-signal-warn" />
                  </div>
                  <div className="text-xl font-bold font-mono text-signal-warn">
                    ${(p2cExposureSummary.totalObservedImpact / 1000).toFixed(1)}k
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Potential intervention savings.
                  </p>
                </div>

                {/* 4. Validated Impact */}
                <div className="p-4 rounded-lg bg-background/50 border border-signal-good/50 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-semibold text-signal-good">VALIDATED IMPACT</span>
                    <ShieldCheck className="size-3.5 text-signal-good" />
                  </div>
                  <div className="text-xl font-bold font-mono text-signal-good">
                    ${(p2cExposureSummary.totalValidatedImpact / 1000).toFixed(1)}k
                  </div>
                  <p className="text-[10px] text-signal-good font-semibold">
                    {p2cExposureSummary.validatedCount} full · {p2cExposureSummary.partiallyValidatedCount} partial audit-verified.
                  </p>
                </div>

                {/* 5. Audit Gap Guard */}
                <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">AUDIT GAP GUARD</span>
                    <FileCheck className="size-3.5 text-muted-foreground" />
                  </div>
                  <div className="text-xl font-bold font-mono text-foreground">
                    ${(p2cExposureSummary.unverifiedExposureGap / 1000).toFixed(1)}k
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {p2cExposureSummary.insufficientEvidenceCount} cases unverified ($0 credit).
                  </p>
                </div>
              </div>
            </div>

            {/* Sub-View Navigation Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setP2cSubView("risk-queue")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-1.5 ${
                    p2cSubView === "risk-queue"
                      ? "bg-accent text-accent-foreground font-bold shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  <Receipt className="size-3.5" />
                  <span>1. Risk Queue &amp; Case Detail (The 8 Operational Inquiries)</span>
                </button>
                <button
                  onClick={() => setP2cSubView("risk-exposure")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all ${
                    p2cSubView === "risk-exposure"
                      ? "bg-accent text-accent-foreground font-bold shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  2. Risk &amp; Financial Exposure Matrix
                </button>
                <button
                  onClick={() => setP2cSubView("roi-report")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-1.5 ${
                    p2cSubView === "roi-report"
                      ? "bg-accent text-accent-foreground font-bold shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  <Sparkles className="size-3.5 text-amber-400" />
                  <span>3. Executive ROI &amp; Evidence Audit Report</span>
                </button>
                <button
                  onClick={() => setP2cSubView("leading-lagging-bridge")}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all ${
                    p2cSubView === "leading-lagging-bridge"
                      ? "bg-accent text-accent-foreground font-bold shadow-sm"
                      : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                  }`}
                >
                  4. Leading vs Lagging Signals Bridge
                </button>
              </div>

              <div className="text-xs text-muted-foreground font-mono">
                Model: <span className="text-foreground font-semibold">Pre-Service → Mid-Service → Post-Service Cash Acceleration</span>
              </div>
            </div>

            {/* SUB-VIEW 1: RISK QUEUE & CASE DETAIL (THE 8 OPERATIONAL INQUIRIES) */}
            {p2cSubView === "risk-queue" && (
              <div className="space-y-6">
                {/* Risk Queue Table Card */}
                <div className="panel p-5 bg-card border border-border space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        Operational Risk Queue ({filteredP2CCases.length} Cases)
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Select a case to inspect the 8 Operational Inquiries, trigger pre-emptive intervention, and audit outcomes.
                      </p>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <div className="relative">
                        <Search className="size-3 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search cases, service lines, causes..."
                          className="bg-background border border-border rounded pl-8 pr-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent w-48 lg:w-60"
                        />
                      </div>

                      <select
                        value={riskFilter}
                        onChange={(e) => setRiskFilter(e.target.value as any)}
                        className="bg-background border border-border rounded px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      >
                        <option value="ALL">All Risks</option>
                        <option value="DOCUMENTATION_GAP">Documentation Gap</option>
                        <option value="AUTHORIZATION_DELAY">Authorization Delay</option>
                        <option value="ELIGIBILITY_REGISTRATION">Eligibility &amp; Reg</option>
                        <option value="BILLING_DELAY">Billing Delay</option>
                        <option value="CLAIM_DENIAL_RISK">Denial Risk / Medical Necessity</option>
                        <option value="CODING_PROBLEM">Coding Problem</option>
                      </select>

                      <select
                        value={validationFilter}
                        onChange={(e) => setValidationFilter(e.target.value as any)}
                        className="bg-background border border-border rounded px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      >
                        <option value="ALL">All Validations</option>
                        <option value="OPEN">Open</option>
                        <option value="INTERVENTION ACTIVE">Intervention Active</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="VALIDATED">Validated (100%)</option>
                        <option value="PARTIALLY VALIDATED">Partially Validated (50%)</option>
                        <option value="INSUFFICIENT EVIDENCE">Insufficient Evidence ($0)</option>
                      </select>
                    </div>
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto border border-border rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-secondary/50 text-[11px] font-mono uppercase text-muted-foreground border-b border-border">
                        <tr>
                          <th className="p-2.5">Case ID</th>
                          <th className="p-2.5">Patient Ref</th>
                          <th className="p-2.5">Service Line</th>
                          <th className="p-2.5">Risk Category</th>
                          <th className="p-2.5">Operational Cause</th>
                          <th className="p-2.5 text-right">Claim ($)</th>
                          <th className="p-2.5 text-right">Exposure ($)</th>
                          <th className="p-2.5">Owner</th>
                          <th className="p-2.5">Decision Authority</th>
                          <th className="p-2.5">Validation Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredP2CCases.map((c) => {
                          const isSelected = c.id === selectedP2CCaseId;
                          const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);
                          const claimVal = c.claimAmount || c.financialConsequenceDeveloping.estimatedGrossClaim;
                          const expVal = c.developingFinancialExposure || c.financialConsequenceDeveloping.developingLossExposure;

                          return (
                            <tr
                              key={c.id}
                              onClick={() => setSelectedP2CCaseId(c.id)}
                              className={`cursor-pointer transition-colors ${
                                isSelected
                                  ? "bg-accent/15 hover:bg-accent/20"
                                  : "hover:bg-secondary/30"
                              }`}
                            >
                              <td className="p-2.5 font-mono font-bold text-accent whitespace-nowrap">
                                {c.id}
                              </td>
                              <td className="p-2.5 font-medium text-foreground whitespace-nowrap">
                                {c.patientCaseReference || c.patientIdentifier.split(" - ")[0]}
                              </td>
                              <td className="p-2.5 text-muted-foreground whitespace-nowrap">
                                {c.serviceLine}
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-secondary text-foreground">
                                  {c.riskCategory.replace("_", " ")}
                                </span>
                              </td>
                              <td className="p-2.5 text-muted-foreground truncate max-w-[200px]" title={c.operationalCause || c.operationalCondition}>
                                {c.operationalCause || c.operationalCondition}
                              </td>
                              <td className="p-2.5 font-mono text-right text-muted-foreground whitespace-nowrap">
                                ${claimVal.toLocaleString()}
                              </td>
                              <td className="p-2.5 font-mono text-right font-bold text-signal-bad whitespace-nowrap">
                                ${expVal.toLocaleString()}
                              </td>
                              <td className="p-2.5 text-muted-foreground whitespace-nowrap">
                                {c.owner || c.decisionOwnerRole}
                              </td>
                              <td className="p-2.5 font-mono text-foreground whitespace-nowrap">
                                {c.decisionAuthority || c.decisionAuthorityRole}
                              </td>
                              <td className="p-2.5 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                    effectiveStatus === "VALIDATED"
                                      ? "bg-signal-good/20 text-signal-good border border-signal-good/40"
                                      : effectiveStatus === "PARTIALLY VALIDATED"
                                      ? "bg-sky-500/20 text-sky-400 border border-sky-500/40"
                                      : effectiveStatus === "INSUFFICIENT EVIDENCE"
                                      ? "bg-signal-bad/20 text-signal-bad border border-signal-bad/40"
                                      : effectiveStatus === "INTERVENTION ACTIVE"
                                      ? "bg-signal-warn/20 text-signal-warn border border-signal-warn/40"
                                      : "bg-purple-500/20 text-purple-400 border border-purple-500/40"
                                  }`}
                                >
                                  {effectiveStatus} {effectiveValidatedImpact > 0 ? `($${effectiveValidatedImpact.toLocaleString()})` : "($0)"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Selected Case Inspection Card: The 8 Operational Inquiries */}
                <div className="panel p-6 bg-card border border-border space-y-6">
                  {/* Case Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-accent/20 text-accent uppercase">
                          {selectedP2CCase.stage}
                        </span>
                        <h4 className="text-lg font-bold text-foreground">
                          {selectedP2CCase.patientCaseReference || selectedP2CCase.patientIdentifier}
                        </h4>
                        <span className="text-xs font-mono text-muted-foreground">({selectedP2CCase.id})</span>
                        <span
                          className={`px-2.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                            selectedP2CCase.status === "RESOLVED" || selectedP2CCase.interventionOutcome.status === "INTERVENTION_EXECUTED"
                              ? "bg-signal-good/20 text-signal-good border border-signal-good/30"
                              : selectedP2CCase.status === "INTERVENTION ACTIVE"
                              ? "bg-signal-warn/20 text-signal-warn border border-signal-warn/30"
                              : "bg-signal-bad/20 text-signal-bad border border-signal-bad/30"
                          }`}
                        >
                          {selectedP2CCase.status || (selectedP2CCase.interventionOutcome.status === "INTERVENTION_EXECUTED" ? "RESOLVED" : "OPEN")}
                        </span>
                        {selectedP2CCase.isDemoData && (
                          <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                            DEMO CASE
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Service Line: <strong className="text-foreground">{selectedP2CCase.serviceLine}</strong> · Risk Category: <strong className="text-foreground">{selectedP2CCase.riskCategory.replace("_", " ")}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-right font-mono">
                      <div>
                        <span className="text-[10px] text-muted-foreground uppercase block">
                          Developing Exposure
                        </span>
                        <span className="text-2xl font-bold text-signal-bad">
                          ${(selectedP2CCase.developingFinancialExposure || selectedP2CCase.financialConsequenceDeveloping.developingLossExposure).toLocaleString()}
                        </span>
                      </div>
                      <div className="border-l border-border pl-4">
                        <span className="text-[10px] text-muted-foreground uppercase block">
                          Validated Impact
                        </span>
                        <span className="text-2xl font-bold text-signal-good">
                          ${resolveCaseFinancials(selectedP2CCase).effectiveValidatedImpact.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Developing Financial Consequence Alert Banner */}
                  <div className="p-4 rounded-lg bg-signal-warn/10 border border-signal-warn/30 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-signal-warn font-semibold">
                        <DollarSign className="size-4" />
                        <span>Developing Financial Consequence &amp; Days in A/R Risk</span>
                      </div>
                      <span className="font-mono text-signal-warn font-bold">
                        +{selectedP2CCase.financialConsequenceDeveloping.potentialDaysInArIncrease} Days A/R Inflation
                      </span>
                    </div>
                    <p className="text-foreground leading-relaxed">
                      {selectedP2CCase.financialConsequenceDeveloping.description}
                    </p>
                  </div>

                  {/* THE 8 OPERATIONAL INQUIRIES */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">
                        The 8 Operational Inquiries (Core Commercial Framework)
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        Signal &rarr; Cause &rarr; Owner &rarr; Authority &rarr; Action &rarr; Consequence &rarr; Outcome &rarr; Evidence
                      </span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 text-xs">
                      {/* Inquiry 1: What is at risk? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-accent block">
                          1. What is at risk?
                        </span>
                        <div className="space-y-1">
                          <p className="font-bold text-foreground text-[13px]">
                            {selectedP2CCase.patientCaseReference || selectedP2CCase.patientIdentifier}
                          </p>
                          <p className="text-muted-foreground text-[11px]">
                            Service: <strong className="text-foreground">{selectedP2CCase.serviceLine}</strong>
                          </p>
                          <p className="text-muted-foreground text-[11px]">
                            Gross Claim: <strong className="text-foreground font-mono">${(selectedP2CCase.claimAmount || selectedP2CCase.financialConsequenceDeveloping.estimatedGrossClaim).toLocaleString()}</strong>
                          </p>
                          <p className="text-signal-bad text-[11px] font-semibold">
                            Developing Loss: <strong className="font-mono">${(selectedP2CCase.developingFinancialExposure || selectedP2CCase.financialConsequenceDeveloping.developingLossExposure).toLocaleString()}</strong>
                          </p>
                        </div>
                      </div>

                      {/* Inquiry 2: Why is it at risk? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-signal-bad/40 space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-signal-bad block">
                          2. Why is it at risk?
                        </span>
                        <p className="text-foreground font-medium leading-snug text-[11px]">
                          {selectedP2CCase.operationalCause || selectedP2CCase.operationalCondition}
                        </p>
                        <div className="pt-1 border-t border-border text-[10px] text-muted-foreground">
                          Friction: <strong className="text-foreground">{selectedP2CCase.workflowBreakdownLocation}</strong>
                        </div>
                      </div>

                      {/* Inquiry 3: Who owns it? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-muted-foreground block">
                          3. Who owns it?
                        </span>
                        <p className="text-foreground font-bold text-[12px]">
                          {selectedP2CCase.owner || selectedP2CCase.decisionOwnerRole}
                        </p>
                        <p className="text-muted-foreground text-[11px]">
                          Frontline owner responsible for initial documentation and telemetry trigger verification.
                        </p>
                      </div>

                      {/* Inquiry 4: Who can act? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-signal-good/40 space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-signal-good block">
                          4. Who can act?
                        </span>
                        <p className="text-signal-good font-bold font-mono text-[12px]">
                          {selectedP2CCase.decisionAuthority || selectedP2CCase.decisionAuthorityRole}
                        </p>
                        <p className="text-muted-foreground text-[11px]">
                          Single-threaded decision authority with institutional sign-off right to resolve barrier.
                        </p>
                      </div>

                      {/* Inquiry 5: What should they do now? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-accent/40 space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-accent block">
                          5. What should they do now?
                        </span>
                        <p className="text-foreground font-medium text-[11px] leading-snug">
                          {selectedP2CCase.requiredAction || selectedP2CCase.recommendedIntervention}
                        </p>
                        <div className="pt-1 border-t border-border text-[10px] text-muted-foreground font-mono">
                          Window: <strong className="text-accent">{selectedP2CCase.leadingSignals[0]?.actionTimeframeRemainingHours || 24}h remaining</strong>
                        </div>
                      </div>

                      {/* Inquiry 6: What happens if they don't? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-signal-warn/40 space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-signal-warn block">
                          6. What happens if they don&apos;t?
                        </span>
                        <p className="text-foreground text-[11px] leading-snug">
                          {selectedP2CCase.laggingIndicatorsIfUnresolved[0]?.operationalConsequence || "Hard post-billing denial write-off."}
                        </p>
                        <div className="pt-1 border-t border-border text-[10px] font-mono text-signal-bad">
                          +{selectedP2CCase.financialConsequenceDeveloping.potentialDaysInArIncrease} Days in A/R · Denial Code: {selectedP2CCase.laggingIndicatorsIfUnresolved[0]?.denialCodeReference || "CO-50"}
                        </div>
                      </div>

                      {/* Inquiry 7: Did intervention change outcome? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-foreground block">
                          7. Did intervention change outcome?
                        </span>
                        <div className="space-y-1 text-[11px]">
                          <p className="text-muted-foreground">
                            Before: <strong className="text-foreground">{selectedP2CCase.beforeValue || `$${(selectedP2CCase.developingFinancialExposure || selectedP2CCase.financialConsequenceDeveloping.developingLossExposure).toLocaleString()} at risk`}</strong>
                          </p>
                          <p className="text-muted-foreground">
                            After: <strong className="text-foreground">{selectedP2CCase.afterValue || "Pending"}</strong>
                          </p>
                          <p className="text-signal-good font-medium">
                            {selectedP2CCase.outcome || selectedP2CCase.interventionOutcome.outcomeSummary || "Awaiting execution."}
                          </p>
                        </div>
                      </div>

                      {/* Inquiry 8: What evidence proves it? */}
                      <div className="p-4 rounded-lg bg-background/60 border border-border space-y-2">
                        <span className="font-mono text-[10px] uppercase font-bold text-signal-good block">
                          8. What evidence proves it?
                        </span>
                        <p className="text-foreground font-mono text-[11px] leading-snug break-words">
                          {selectedP2CCase.evidence || "No formal evidence artifact attached yet."}
                        </p>
                        <div className="pt-1 border-t border-border">
                          {(() => {
                            const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(selectedP2CCase);
                            return (
                              <div className="space-y-1">
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase inline-block ${
                                    effectiveStatus === "VALIDATED"
                                      ? "bg-signal-good/20 text-signal-good"
                                      : effectiveStatus === "PARTIALLY VALIDATED"
                                      ? "bg-sky-500/20 text-sky-400"
                                      : effectiveStatus === "INSUFFICIENT EVIDENCE"
                                      ? "bg-signal-bad/20 text-signal-bad"
                                      : "bg-secondary text-muted-foreground"
                                  }`}
                                >
                                  {effectiveStatus}
                                </span>
                                <span className="font-mono text-[10px] text-signal-good block font-bold">
                                  Validated Impact: ${effectiveValidatedImpact.toLocaleString()}
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Anti-Rubber-Stamping Rule Enforcement Alert if INSUFFICIENT EVIDENCE */}
                    {resolveCaseFinancials(selectedP2CCase).effectiveStatus === "INSUFFICIENT EVIDENCE" && (
                      <div className="p-3.5 rounded-lg bg-signal-bad/10 border border-signal-bad/30 text-xs flex items-center gap-3">
                        <AlertTriangle className="size-5 shrink-0 text-signal-bad" />
                        <div>
                          <strong className="text-signal-bad uppercase font-mono block text-[11px]">
                            Anti-Rubber-Stamping Rule Enforced
                          </strong>
                          <span className="text-foreground text-[11px]">
                            Evidence attached contains unverified or verbal call notes only. Validated savings are strictly held at <strong>$0.00</strong> to prevent fraudulent claims of ROI.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Leading Signals vs Lagging Indicators Details */}
                  <div className="grid gap-4 md:grid-cols-2 pt-2 border-t border-border text-xs">
                    <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="label-eyebrow text-accent font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="size-3.5 text-accent" />
                          Leading Signals (Actionable Early Warning)
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-accent/20 text-accent font-bold">
                          {selectedP2CCase.leadingSignals[0]?.actionTimeframeRemainingHours || 24}h Left to Intervene
                        </span>
                      </div>
                      <div className="space-y-2">
                        {selectedP2CCase.leadingSignals.map((ls) => (
                          <div key={ls.signalId} className="p-2.5 rounded bg-background border border-border space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-foreground">{ls.signalName}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                                ls.isActionable ? "bg-signal-warn/20 text-signal-warn" : "bg-signal-good/20 text-signal-good"
                              }`}>
                                {ls.isActionable ? "ACTIONABLE NOW" : "RESOLVED"}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-[11px]">{ls.operationalCondition}</p>
                            <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground pt-1">
                              <span>Value: <strong className="text-foreground">{ls.metricCurrentValue}</strong></span>
                              <span>Threshold: <strong className="text-foreground">{ls.metricSafetyThreshold}</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="label-eyebrow text-muted-foreground font-bold flex items-center gap-1.5">
                          <Clock className="size-3.5 text-muted-foreground" />
                          Lagging Indicators (If Left Unresolved)
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-signal-bad/10 text-signal-bad font-bold">
                          Post-Billing Damage
                        </span>
                      </div>
                      <div className="space-y-2">
                        {selectedP2CCase.laggingIndicatorsIfUnresolved.map((li) => (
                          <div key={li.indicatorId} className="p-2.5 rounded bg-background border border-border space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-foreground">{li.indicatorName}</span>
                              <span className="font-mono text-signal-bad font-bold">
                                -${li.financialImpactAmount.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-[11px]">{li.operationalConsequence}</p>
                            <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground pt-1">
                              {li.denialCodeReference && (
                                <span>Denial Code: <strong className="text-signal-bad">{li.denialCodeReference}</strong></span>
                              )}
                              <span>A/R Impact: <strong className="text-foreground">+{li.daysInArImpact} Days</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Decision Authority Action Console */}
                  <div className="p-5 rounded-xl border border-border bg-card/80 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-3">
                      <div>
                        <span className="label-eyebrow text-signal-good font-bold flex items-center gap-1.5">
                          <ShieldCheck className="size-4 text-signal-good" />
                          Decision Authority Console &amp; Outcome Verification
                        </span>
                        <h5 className="font-bold text-sm text-foreground mt-0.5">
                          Authority to Act: {selectedP2CCase.decisionAuthority || selectedP2CCase.decisionAuthorityRole}
                        </h5>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const perm = evaluateHealthcareCasePermission(selectedP2CCase);
                          return (
                            <button
                              type="button"
                              onClick={() => handleOpenPermissionModal(selectedP2CCase)}
                              className={`px-2.5 py-1.5 rounded font-mono text-[11px] font-bold uppercase cursor-pointer border flex items-center gap-1.5 transition-all ${
                                perm.isPermissible
                                  ? "bg-signal-good/15 text-signal-good border-signal-good/30 hover:bg-signal-good/25"
                                  : "bg-signal-warn/15 text-signal-warn border-signal-warn/30 hover:bg-signal-warn/25"
                              }`}
                            >
                              <ShieldCheck className="size-3.5" />
                              <span>{perm.verdict}</span>
                            </button>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={() => handleOpenLineageModal(selectedP2CCase.id)}
                          className="px-3 py-1.5 rounded bg-accent/15 text-accent hover:bg-accent/25 border border-accent/40 font-mono text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                        >
                          <Layers className="size-3.5 text-accent" />
                          <span>7-Stage Lineage</span>
                        </button>

                        <button
                          onClick={() => handleOpenOutcomeModal(selectedP2CCase)}
                          className="px-3 py-1.5 rounded bg-secondary text-foreground hover:bg-secondary/80 border border-border font-medium text-xs cursor-pointer flex items-center gap-1.5"
                        >
                          <FileCheck className="size-3.5 text-accent" />
                          <span>Record Outcome</span>
                        </button>
                      </div>
                    </div>

                    {selectedP2CCase.status === "OPEN" && selectedP2CCase.interventionOutcome.status === "PENDING_INTERVENTION" ? (
                      <div className="space-y-3">
                        <div className="p-3 rounded bg-background/60 border border-border space-y-2">
                          <label className="text-[11px] font-medium text-foreground block">
                            Intervention Authorization Instructions / Clinical Orders (Optional):
                          </label>
                          <input
                            type="text"
                            value={customInterventionNotes}
                            onChange={(e) => setCustomInterventionNotes(e.target.value)}
                            placeholder={`e.g., Authorized by ${selectedP2CCase.decisionAuthority || selectedP2CCase.decisionAuthorityRole}: execute emergency peer-to-peer or gold-card authorization bypass...`}
                            className="w-full bg-background border border-border rounded p-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-muted-foreground">
                            Early intervention prevents billing hold, pre-empts payer denial, and protects cash velocity.
                          </span>
                          <button
                            onClick={() => handleExecuteIntervention(selectedP2CCase.id)}
                            className="px-4 py-2.5 rounded bg-accent text-accent-foreground font-bold text-xs hover:bg-accent/90 cursor-pointer shadow flex items-center gap-2"
                          >
                            <ShieldCheck className="size-4" />
                            <span>Authorize &amp; Execute Pre-Emptive Operational Intervention</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-lg bg-signal-good/10 border border-signal-good/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-signal-good font-bold">
                            <CheckCircle2 className="size-4" />
                            <span>Operational Intervention Executed Under Authority</span>
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            Executed At: {new Date(selectedP2CCase.interventionOutcome.executedAt || "").toLocaleTimeString()}
                          </span>
                        </div>

                        <div className="grid gap-3 md:grid-cols-3 text-[11px] pt-1">
                          <div>
                            <span className="text-[10px] text-muted-foreground uppercase font-mono block">Authorized By</span>
                            <span className="font-semibold text-foreground">{selectedP2CCase.interventionOutcome.authorizedBy || selectedP2CCase.decisionAuthority}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground uppercase font-mono block">Action Executed</span>
                            <span className="text-muted-foreground">{selectedP2CCase.interventionOutcome.actionTaken || selectedP2CCase.requiredAction}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-muted-foreground uppercase font-mono block">Measurable Net Outcome</span>
                            <span className="font-mono font-bold text-signal-good">
                              +${(selectedP2CCase.interventionOutcome.netLossPrevented || selectedP2CCase.validatedImpact || 0).toLocaleString()} Loss Prevented · {selectedP2CCase.interventionOutcome.actualDaysInArSaved || 14} Days A/R Saved
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] text-foreground font-medium pt-1 border-t border-signal-good/20">
                          {selectedP2CCase.interventionOutcome.outcomeSummary || selectedP2CCase.outcome}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-VIEW 2: REVENUE CYCLE RISK & FINANCIAL EXPOSURE MATRIX */}
            {p2cSubView === "risk-exposure" && (
              <div className="panel p-6 bg-card border border-border space-y-6">
                <div className="border-b border-border pb-4">
                  <h3 className="text-base font-bold text-foreground">
                    Revenue Cycle Operational Risk &amp; Financial Exposure Matrix
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Connecting upstream operational breakdown categories directly to developing financial exposure ($) and preventable savings.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {p2cExposureSummary.riskCategoryBreakdown.map((rb) => (
                    <div
                      key={rb.category}
                      onClick={() => {
                        setRiskFilter(rb.category);
                        setP2cSubView("risk-queue");
                      }}
                      className="p-4 rounded-xl border border-border bg-background/50 space-y-3 text-xs hover:border-accent/40 cursor-pointer transition-all"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="font-bold text-foreground truncate">{rb.category.replace("_", " ")}</span>
                        <span className="px-1.5 py-0.2 rounded font-mono text-[9px] bg-secondary text-muted-foreground">
                          {rb.caseCount} Case{rb.caseCount > 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="space-y-1 font-mono">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Developing Exposure:</span>
                          <span className="font-bold text-signal-bad">${rb.financialExposure.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Preventable Loss:</span>
                          <span className="font-bold text-signal-good">${rb.preventableLoss.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Validated Impact:</span>
                          <span className="font-bold text-accent">${(rb.validatedImpact || 0).toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-accent flex items-center justify-between pt-1">
                        <span>Filter in Risk Queue</span>
                        <ArrowUpRight className="size-3" />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Stage Breakdown Waterfall */}
                <div className="p-5 rounded-xl border border-border bg-background/40 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="font-bold text-foreground">Financial Exposure Across 9 Patient-to-Cash Stages</span>
                    <span className="text-[10px] font-mono text-muted-foreground">Value Stream Allocation</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {p2cExposureSummary.stageBreakdown.map((sb) => (
                      <div key={sb.stage} className="p-3 rounded bg-card border border-border flex items-center justify-between">
                        <div>
                          <strong className="text-foreground block">{sb.stage}</strong>
                          <span className="text-[10px] text-muted-foreground">{sb.caseCount} In-Flight Case</span>
                        </div>
                        <div className="font-mono text-right">
                          <span className="text-signal-bad font-bold block">${sb.financialExposure.toLocaleString()}</span>
                          <span className="text-[10px] text-muted-foreground">At Risk</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-VIEW 3: EXECUTIVE COMMERCIAL ROI & EVIDENCE AUDIT REPORT */}
            {p2cSubView === "roi-report" && (
              <div className="panel p-6 bg-card border border-border space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <span className="label-eyebrow text-accent font-mono uppercase font-bold">
                      Institutional Value Verification
                    </span>
                    <h3 className="text-lg font-bold text-foreground mt-0.5">
                      Executive Commercial ROI &amp; Evidence Audit Report
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Audit-grade ledger quantifying net preventable denial ROI, leadership authority performance, and verifiable evidence artifacts.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleExportCsv}
                      className="px-3 py-1.5 rounded bg-secondary text-foreground hover:bg-secondary/80 border border-border font-semibold text-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <Download className="size-3.5" />
                      <span>Export Full Audit Trail</span>
                    </button>
                  </div>
                </div>

                {/* KPI Metrics Summary */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                  <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono">Net Validated ROI</span>
                    <div className="text-2xl font-bold font-mono text-accent">
                      {roiReport.netValidatedRoiRatio}x
                    </div>
                    <p className="text-[10px] text-muted-foreground">Ratio of verified savings to exposure.</p>
                  </div>

                  <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono">Denial Avoidance Rate</span>
                    <div className="text-2xl font-bold font-mono text-signal-good">
                      {roiReport.preventableDenialAvoidanceRate}%
                    </div>
                    <p className="text-[10px] text-muted-foreground">Proportion of high-risk claims averted.</p>
                  </div>

                  <div className="p-4 rounded-lg bg-background/50 border border-signal-good/40 space-y-1">
                    <span className="text-[10px] text-signal-good uppercase font-mono font-bold">Total Validated Savings</span>
                    <div className="text-2xl font-bold font-mono text-signal-good">
                      ${roiReport.totalValidatedImpact.toLocaleString()}
                    </div>
                    <p className="text-[10px] text-muted-foreground">Direct cash protected from write-off.</p>
                  </div>

                  <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono">A/R Days Protected</span>
                    <div className="text-2xl font-bold font-mono text-foreground">
                      {roiReport.totalAvoidedDaysInAr} Days
                    </div>
                    <p className="text-[10px] text-muted-foreground">Gross acceleration of cash collection.</p>
                  </div>

                  <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono">Audit Gap Guard</span>
                    <div className="text-2xl font-bold font-mono text-signal-warn">
                      ${roiReport.unverifiedExposureGap.toLocaleString()}
                    </div>
                    <p className="text-[10px] text-muted-foreground">Held uncredited until proof attached.</p>
                  </div>
                </div>

                {/* Top Operational Causes */}
                <div className="space-y-3">
                  <h4 className="text-xs font-mono uppercase font-bold text-foreground">
                    Top Operational Causes of Developing Denial Exposure
                  </h4>
                  <div className="overflow-x-auto border border-border rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-secondary/50 font-mono text-[11px] uppercase text-muted-foreground border-b border-border">
                        <tr>
                          <th className="p-2.5">Operational Cause / Condition</th>
                          <th className="p-2.5 text-center">Cases</th>
                          <th className="p-2.5 text-right">Developing Exposure</th>
                          <th className="p-2.5 text-right">Validated Savings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {roiReport.topOperationalCauses.map((causeItem, idx) => (
                          <tr key={idx} className="hover:bg-secondary/20">
                            <td className="p-2.5 font-medium text-foreground">{causeItem.cause}</td>
                            <td className="p-2.5 text-center font-mono">{causeItem.caseCount}</td>
                            <td className="p-2.5 text-right font-mono text-signal-bad">${causeItem.financialExposure.toLocaleString()}</td>
                            <td className="p-2.5 text-right font-mono text-signal-good font-bold">${causeItem.preventedImpact.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Authority Performance Table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-mono uppercase font-bold text-foreground">
                    Decision Authority Accountability &amp; Pre-Emption Performance
                  </h4>
                  <div className="overflow-x-auto border border-border rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-secondary/50 font-mono text-[11px] uppercase text-muted-foreground border-b border-border">
                        <tr>
                          <th className="p-2.5">Decision Authority Role</th>
                          <th className="p-2.5 text-center">Cases Assigned</th>
                          <th className="p-2.5 text-center">Interventions Completed</th>
                          <th className="p-2.5 text-right">Validated Savings Delivered</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {roiReport.authorityPerformance.map((auth, idx) => (
                          <tr key={idx} className="hover:bg-secondary/20">
                            <td className="p-2.5 font-bold text-foreground">{auth.authority}</td>
                            <td className="p-2.5 text-center font-mono">{auth.casesAssigned}</td>
                            <td className="p-2.5 text-center font-mono">{auth.interventionsCompleted}</td>
                            <td className="p-2.5 text-right font-mono text-signal-good font-bold">${auth.validatedSavings.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Audited Evidence Trail */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-mono uppercase font-bold text-foreground">
                      Audited Evidence Trail (Anti-Rubber-Stamping Ledger)
                    </h4>
                    <span className="text-[10px] text-muted-foreground font-mono">Zero Fake Savings Enforced</span>
                  </div>
                  <div className="overflow-x-auto border border-border rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-secondary/50 font-mono text-[11px] uppercase text-muted-foreground border-b border-border">
                        <tr>
                          <th className="p-2.5">Case ID</th>
                          <th className="p-2.5">Patient Reference</th>
                          <th className="p-2.5">Service Line</th>
                          <th className="p-2.5">Evidence Artifact</th>
                          <th className="p-2.5">Validation Status</th>
                          <th className="p-2.5 text-right">Validated Impact</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {roiReport.auditedEvidenceTrail.map((item) => (
                          <tr key={item.caseId} className="hover:bg-secondary/20">
                            <td className="p-2.5 font-mono font-bold text-accent whitespace-nowrap">{item.caseId}</td>
                            <td className="p-2.5 text-foreground whitespace-nowrap">{item.patientCaseReference}</td>
                            <td className="p-2.5 text-muted-foreground whitespace-nowrap">{item.serviceLine}</td>
                            <td className="p-2.5 text-muted-foreground font-mono text-[11px] max-w-md truncate" title={item.evidence}>
                              {item.evidence}
                            </td>
                            <td className="p-2.5 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                  item.validationStatus === "VALIDATED"
                                    ? "bg-signal-good/20 text-signal-good"
                                    : item.validationStatus === "PARTIALLY VALIDATED"
                                    ? "bg-sky-500/20 text-sky-400"
                                    : item.validationStatus === "INSUFFICIENT EVIDENCE"
                                    ? "bg-signal-bad/20 text-signal-bad"
                                    : "bg-secondary text-muted-foreground"
                                }`}
                              >
                                {item.validationStatus}
                              </span>
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-signal-good whitespace-nowrap">
                              ${item.validatedImpact.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-VIEW 4: LEADING SIGNALS VS LAGGING INDICATORS BRIDGE */}
            {p2cSubView === "leading-lagging-bridge" && (
              <div className="panel p-6 bg-card border border-border space-y-6">
                <div className="border-b border-border pb-4">
                  <h3 className="text-base font-bold text-foreground">
                    Leading Signals vs. Lagging Indicators Architecture
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    OpsArchitect surfaces the early operational condition while there is still time to intervene, preventing it from hardening into a retrospective financial write-off.
                  </p>
                </div>

                <div className="space-y-4">
                  {leadingVsLaggingItems.map((item) => (
                    <div key={item.riskCategory} className="p-5 rounded-xl border border-border bg-background/50 space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
                        <div className="space-y-0.5">
                          <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-accent/20 text-accent uppercase">
                            {item.riskCategory.replace("_", " ")}
                          </span>
                          <h4 className="font-bold text-sm text-foreground mt-1">{item.categoryLabel}</h4>
                          <p className="text-muted-foreground text-[11px]">
                            Operational Condition: <strong className="text-foreground">{item.operationalCondition}</strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-muted-foreground uppercase font-mono block">Decision Authority</span>
                          <span className="font-mono text-accent font-semibold">{item.decisionAuthority}</span>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        {/* Leading Signal Column */}
                        <div className="p-3.5 rounded-lg bg-accent/5 border border-accent/20 space-y-2">
                          <div className="flex items-center gap-2 text-accent font-bold">
                            <Sparkles className="size-4" />
                            <span>LEADING SIGNAL (Early Warning &amp; Actionable)</span>
                          </div>
                          <div>
                            <strong className="text-foreground block text-[11px]">{item.leadingSignal.signal}</strong>
                            <span className="text-muted-foreground block text-[10px] font-mono mt-0.5">
                              Action Window: <strong className="text-accent">{item.leadingSignal.actionWindow}</strong>
                            </span>
                          </div>
                          <p className="text-muted-foreground text-[11px] pt-1">
                            {item.leadingSignal.actionableTrigger}
                          </p>
                        </div>

                        {/* Lagging Indicator Column */}
                        <div className="p-3.5 rounded-lg bg-secondary/30 border border-border space-y-2">
                          <div className="flex items-center gap-2 text-muted-foreground font-bold">
                            <Clock className="size-4" />
                            <span>LAGGING INDICATOR (Historical Problem Post-Event)</span>
                          </div>
                          <div>
                            <strong className="text-foreground block text-[11px]">{item.laggingIndicator.metric}</strong>
                            <span className="text-muted-foreground block text-[10px] font-mono mt-0.5">
                              Visibility: <strong className="text-foreground">{item.laggingIndicator.postEventVisibility}</strong>
                            </span>
                          </div>
                          <p className="text-signal-bad text-[11px] pt-1 font-medium">
                            Damage: {item.laggingIndicator.financialDamage}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 rounded bg-signal-good/5 border border-signal-good/20 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-signal-good">
                          Why Early Intervention Matters:
                        </span>
                        <span className="text-foreground">{item.interventionAdvantage}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MODAL 1: NEW CASE MODAL */}
            {isNewCaseModalOpen && (
              <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="panel p-6 bg-card border border-border rounded-xl shadow-2xl max-w-xl w-full space-y-4 text-xs max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div>
                      <h3 className="text-base font-bold text-foreground">Create Preventable Denial Case</h3>
                      <p className="text-xs text-muted-foreground">Add an in-flight case to the early-warning queue.</p>
                    </div>
                    <button
                      onClick={() => setIsNewCaseModalOpen(false)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    Use a reference code. Do not enter patient names, dates of birth or contact details.
                  </p>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-medium text-foreground block mb-1">
                        Patient / Case Reference:
                      </label>
                      <input
                        type="text"
                        value={newCaseData.patientIdentifier}
                        onChange={(e) => setNewCaseData({ ...newCaseData, patientIdentifier: e.target.value })}
                        placeholder="e.g. PT-9901 - Cardiology Inpatient"
                        className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Service Line:</label>
                        <select
                          value={newCaseData.serviceLine}
                          onChange={(e) => setNewCaseData({ ...newCaseData, serviceLine: e.target.value })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        >
                          <option value="Cardiology">Cardiology</option>
                          <option value="Orthopedic Surgery">Orthopedic Surgery</option>
                          <option value="Medical Oncology">Medical Oncology</option>
                          <option value="Obstetrics & Gynecology">Obstetrics &amp; Gynecology</option>
                          <option value="Neurology & Emergency">Neurology &amp; Emergency</option>
                          <option value="General Surgery">General Surgery</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Risk Category:</label>
                        <select
                          value={newCaseData.riskCategory}
                          onChange={(e) => setNewCaseData({ ...newCaseData, riskCategory: e.target.value as any })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        >
                          <option value="DOCUMENTATION_GAP">Documentation Gap</option>
                          <option value="AUTHORIZATION_DELAY">Authorization Delay</option>
                          <option value="ELIGIBILITY_REGISTRATION">Eligibility &amp; Reg</option>
                          <option value="BILLING_DELAY">Billing Delay</option>
                          <option value="CLAIM_DENIAL_RISK">Denial Risk / Medical Necessity</option>
                          <option value="CODING_PROBLEM">Coding Problem</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-foreground block mb-1">
                        Operational Cause &amp; Condition:
                      </label>
                      <input
                        type="text"
                        value={newCaseData.operationalCause}
                        onChange={(e) => setNewCaseData({ ...newCaseData, operationalCause: e.target.value })}
                        placeholder="e.g. Missing signed clinical necessity note prior to pre-bill release..."
                        className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Estimated Gross Claim ($):</label>
                        <input
                          type="number"
                          value={newCaseData.claimAmount}
                          onChange={(e) => setNewCaseData({ ...newCaseData, claimAmount: Number(e.target.value) })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Developing Loss Exposure ($):</label>
                        <input
                          type="number"
                          value={newCaseData.developingFinancialExposure}
                          onChange={(e) => setNewCaseData({ ...newCaseData, developingFinancialExposure: Number(e.target.value) })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Accountable Owner:</label>
                        <input
                          type="text"
                          value={newCaseData.owner}
                          onChange={(e) => setNewCaseData({ ...newCaseData, owner: e.target.value })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Decision Authority to Act:</label>
                        <input
                          type="text"
                          value={newCaseData.decisionAuthority}
                          onChange={(e) => setNewCaseData({ ...newCaseData, decisionAuthority: e.target.value })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-foreground block mb-1">Required Intervention Action:</label>
                      <input
                        type="text"
                        value={newCaseData.requiredAction}
                        onChange={(e) => setNewCaseData({ ...newCaseData, requiredAction: e.target.value })}
                        placeholder="e.g. Expedite peer-to-peer clinical review before procedure drop"
                        className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                    <button
                      onClick={() => setIsNewCaseModalOpen(false)}
                      className="px-3 py-1.5 rounded bg-secondary text-foreground hover:bg-secondary/80 border border-border font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={saveStatus === "saving"}
                      onClick={handleCreateCase}
                      className="px-4 py-1.5 rounded bg-accent text-accent-foreground font-bold hover:bg-accent/90 cursor-pointer shadow"
                    >
                      Create Case
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL 2: CSV IMPORT MODAL */}
            {isCsvImportModalOpen && (
              <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="panel p-6 bg-card border border-border rounded-xl shadow-2xl max-w-xl w-full space-y-4 text-xs animate-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div>
                      <h3 className="text-base font-bold text-foreground">Import Cases via CSV</h3>
                      <p className="text-xs text-muted-foreground">Paste comma-separated early warning claim rows.</p>
                    </div>
                    <button
                      onClick={() => setIsCsvImportModalOpen(false)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {csvError && (
                    <div className="p-3 rounded bg-signal-bad/15 border border-signal-bad/30 text-signal-bad text-xs">
                      {csvError}
                    </div>
                  )}

                  <p className="text-[11px] text-muted-foreground">
                    Use a reference code. Do not enter patient names, dates of birth or contact details.
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Expected Headers:</span>
                      <button
                        onClick={() => {
                          setCsvInputText(
                            `Case ID,Patient Reference,Service Line,Risk Category,Operational Cause,Claim Amount,Developing Exposure,Owner,Decision Authority,Required Action,Status,Validation Status,Evidence,Observed Impact\nP2C-IMP-01,PT-8801 - Inpatient Surgery,Orthopedic Surgery,AUTHORIZATION_DELAY,Pending prior-auth for implant,62000,41000,Pre-Access Coordinator,Utilization Review Director,Conduct expedited peer review,OPEN,VALIDATED,"Payer auth #AUTH-991 confirmed on portal",41000`
                          );
                        }}
                        className="text-accent underline cursor-pointer"
                      >
                        Load Sample CSV
                      </button>
                    </div>
                    <textarea
                      rows={8}
                      value={csvInputText}
                      onChange={(e) => setCsvInputText(e.target.value)}
                      placeholder="Case ID,Patient Reference,Service Line,Risk Category,Operational Cause,Claim Amount,Developing Exposure,Owner,Decision Authority,Required Action..."
                      className="w-full bg-background border border-border rounded p-3 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                    <button
                      onClick={() => setIsCsvImportModalOpen(false)}
                      className="px-3 py-1.5 rounded bg-secondary text-foreground hover:bg-secondary/80 border border-border font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={saveStatus === "saving"}
                      onClick={handleImportCsv}
                      className="px-4 py-1.5 rounded bg-accent text-accent-foreground font-bold hover:bg-accent/90 cursor-pointer shadow"
                    >
                      Parse &amp; Ingest Cases
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL 3: RECORD OUTCOME & VALIDATE EVIDENCE MODAL */}
            {isOutcomeModalOpen && (
              <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="panel p-6 bg-card border border-border rounded-xl shadow-2xl max-w-xl w-full space-y-4 text-xs max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div>
                      <h3 className="text-base font-bold text-foreground">
                        Record Closed-Loop Outcome &amp; Evidence ({outcomeFormData.caseId})
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Audit standards enforce that only verified payer artifacts produce validated ROI.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsOutcomeModalOpen(false)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {/* Real-time Validation Check Feedback */}
                  {(() => {
                    const check = validateEvidenceIntegrity(outcomeFormData.evidence, outcomeFormData.proposedStatus);
                    return (
                      <div
                        className={`p-3 rounded-lg border text-xs flex items-center gap-2.5 ${
                          check.effectiveStatus === "VALIDATED"
                            ? "bg-signal-good/10 border-signal-good/30 text-signal-good"
                            : check.effectiveStatus === "PARTIALLY VALIDATED"
                            ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                            : check.effectiveStatus === "INSUFFICIENT EVIDENCE"
                            ? "bg-signal-bad/10 border-signal-bad/30 text-signal-bad"
                            : "bg-secondary/40 border-border text-foreground"
                        }`}
                      >
                        {check.effectiveStatus === "VALIDATED" || check.effectiveStatus === "PARTIALLY VALIDATED" ? (
                          <CheckCircle2 className="size-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="size-4 shrink-0" />
                        )}
                        <div>
                          <strong className="block uppercase font-mono text-[10px]">
                            Live Audit Status: {check.effectiveStatus}
                          </strong>
                          <span className="text-[11px]">{check.reason}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Before Value:</label>
                        <input
                          type="text"
                          value={outcomeFormData.beforeValue}
                          onChange={(e) => setOutcomeFormData({ ...outcomeFormData, beforeValue: e.target.value })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">After Value:</label>
                        <input
                          type="text"
                          value={outcomeFormData.afterValue}
                          onChange={(e) => setOutcomeFormData({ ...outcomeFormData, afterValue: e.target.value })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-foreground block mb-1">Measurable Operational Outcome:</label>
                      <input
                        type="text"
                        value={outcomeFormData.outcome}
                        onChange={(e) => setOutcomeFormData({ ...outcomeFormData, outcome: e.target.value })}
                        placeholder="e.g. Attending signed addendum within 4 hours; claim clean drop."
                        className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-medium text-foreground block">
                          Audited Evidence Artifact:
                        </label>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          Requires Auth #, ERA 835, Remittance, or signed order
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={outcomeFormData.evidence}
                        onChange={(e) => setOutcomeFormData({ ...outcomeFormData, evidence: e.target.value })}
                        placeholder="e.g. Payer authorization confirmation Auth #994812 confirmed on portal..."
                        className="w-full bg-background border border-border rounded p-2.5 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Proposed Status:</label>
                        <select
                          value={outcomeFormData.proposedStatus}
                          onChange={(e) => setOutcomeFormData({ ...outcomeFormData, proposedStatus: e.target.value as any })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                        >
                          <option value="VALIDATED">VALIDATED (100%)</option>
                          <option value="PARTIALLY VALIDATED">PARTIALLY VALIDATED (50%)</option>
                          <option value="INSUFFICIENT EVIDENCE">INSUFFICIENT EVIDENCE ($0)</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Observed Impact ($):</label>
                        <input
                          type="number"
                          value={outcomeFormData.observedImpact}
                          onChange={(e) => setOutcomeFormData({ ...outcomeFormData, observedImpact: Number(e.target.value) })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-foreground block mb-1">Days in A/R Saved:</label>
                        <input
                          type="number"
                          value={outcomeFormData.daysInArSaved}
                          onChange={(e) => setOutcomeFormData({ ...outcomeFormData, daysInArSaved: Number(e.target.value) })}
                          className="w-full bg-background border border-border rounded p-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-accent font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                    <button
                      onClick={() => setIsOutcomeModalOpen(false)}
                      className="px-3 py-1.5 rounded bg-secondary text-foreground hover:bg-secondary/80 border border-border font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={saveStatus === "saving"}
                      onClick={handleSaveOutcome}
                      className="px-4 py-1.5 rounded bg-accent text-accent-foreground font-bold hover:bg-accent/90 cursor-pointer shadow"
                    >
                      Save &amp; Audit Validate
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL 1: Governance Intervention Permission Evaluation */}
            {isPermissionModalOpen && selectedPermissionResult && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
                <div className="bg-card border border-border rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
                  <div className="flex items-start justify-between border-b border-border pb-4">
                    <div>
                      <span className="label-eyebrow text-accent font-mono">12-Dimension Governance Gate</span>
                      <h3 className="text-lg font-bold text-foreground mt-0.5">
                        Intervention Permission Evaluation
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Strictly distinguishes &quot;Risk detected&quot; from &quot;Action permissible&quot; under formal hospital governance.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsPermissionModalOpen(false)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-5" />
                    </button>
                  </div>

                  {/* Summary Callout */}
                  <div
                    className={`p-4 rounded-lg border text-xs space-y-2 ${
                      selectedPermissionResult.isPermissible
                        ? "bg-signal-good/10 border-signal-good/40 text-signal-good"
                        : "bg-signal-warn/10 border-signal-warn/40 text-signal-warn"
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono font-bold uppercase text-[11px]">
                      <span>{selectedPermissionResult.verdict}</span>
                      <span>Evaluated: {new Date(selectedPermissionResult.evaluatedAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-foreground text-xs leading-relaxed font-medium">
                      {selectedPermissionResult.headline}
                    </p>
                    <p className="text-muted-foreground text-[11px]">
                      {selectedPermissionResult.riskDetectedVsActionPermissible.governanceGateSummary}
                    </p>
                  </div>

                  {/* Missing & Satisfied Conditions */}
                  <div className="grid gap-4 sm:grid-cols-2 text-xs">
                    <div className="p-3.5 rounded-lg bg-background/50 border border-signal-good/30 space-y-2">
                      <strong className="text-signal-good text-[11px] uppercase font-mono block">
                        Satisfied Conditions ({selectedPermissionResult.satisfiedConditions.length})
                      </strong>
                      <ul className="space-y-1 text-muted-foreground text-[11px]">
                        {selectedPermissionResult.satisfiedConditions.map((cond, i) => (
                          <li key={i} className="flex items-center gap-1.5 text-foreground">
                            <CheckCircle2 className="size-3 text-signal-good shrink-0" />
                            <span>{cond}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-lg bg-background/50 border border-signal-warn/30 space-y-2">
                      <strong className="text-signal-warn text-[11px] uppercase font-mono block">
                        Missing Conditions ({selectedPermissionResult.missingConditions.length})
                      </strong>
                      {selectedPermissionResult.missingConditions.length === 0 ? (
                        <p className="text-signal-good text-[11px]">All governance preconditions satisfied.</p>
                      ) : (
                        <ul className="space-y-1 text-muted-foreground text-[11px]">
                          {selectedPermissionResult.missingConditions.map((cond, i) => (
                            <li key={i} className="flex items-center gap-1.5 text-signal-warn">
                              <AlertTriangle className="size-3 text-signal-warn shrink-0" />
                              <span>{cond}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* 12-Dimension Evaluation Table */}
                  <div className="space-y-2">
                    <span className="label-eyebrow text-muted-foreground font-mono">
                      Dimension Audit Checklist (12 Gates)
                    </span>
                    <div className="border border-border rounded-lg overflow-hidden divide-y divide-border text-xs">
                      {selectedPermissionResult.dimensions.map((dim, i) => (
                        <div key={i} className="p-2.5 flex items-start justify-between gap-3 bg-card hover:bg-secondary/30">
                          <div className="space-y-0.5">
                            <span className="font-semibold text-foreground">{dim.dimension}</span>
                            <p className="text-muted-foreground text-[11px]">{dim.rationale}</p>
                            {dim.prerequisiteRemediation && (
                              <span className="text-amber-400 text-[10px] block">
                                Remediation: {dim.prerequisiteRemediation}
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase shrink-0 ${
                              dim.status === "PASS"
                                ? "bg-signal-good/20 text-signal-good"
                                : dim.status === "WARN"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-signal-bad/20 text-signal-bad"
                            }`}
                          >
                            {dim.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-3 border-t border-border">
                    <button
                      onClick={() => setIsPermissionModalOpen(false)}
                      className="px-4 py-2 rounded bg-primary text-primary-foreground font-semibold text-xs cursor-pointer hover:opacity-90"
                    >
                      Close Evaluation
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL 2: 7-Stage Financial Lineage Inspection Drawer */}
            {isLineageModalOpen && selectedCaseLineage && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
                <div className="bg-card border border-border rounded-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
                  <div className="flex items-start justify-between border-b border-border pb-4">
                    <div>
                      <span className="label-eyebrow text-accent font-mono">End-to-End Financial Provenance</span>
                      <h3 className="text-lg font-bold text-foreground mt-0.5">
                        Healthcare Financial Lineage: {selectedCaseLineage.caseId}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Traces an operational event through risk detection, exposure math, intervention, and empirical evidence verification.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsLineageModalOpen(false)}
                      className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-5" />
                    </button>
                  </div>

                  {/* Demo Disclaimer */}
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 flex items-center gap-2">
                    <AlertTriangle className="size-4 shrink-0" />
                    <span className="font-mono text-[11px]">{selectedCaseLineage.disclaimer}</span>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6 font-mono text-xs text-center">
                    <div className="p-2.5 rounded bg-background/60 border border-border">
                      <span className="text-muted-foreground text-[9px] uppercase block">Gross Claim</span>
                      <span className="font-bold text-foreground text-sm mt-0.5 block">
                        ${selectedCaseLineage.summary.claimAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-background/60 border border-signal-bad/30">
                      <span className="text-signal-bad text-[9px] uppercase block">Developing Exposure</span>
                      <span className="font-bold text-signal-bad text-sm mt-0.5 block">
                        ${selectedCaseLineage.summary.estimatedExposure.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-background/60 border border-border">
                      <span className="text-muted-foreground text-[9px] uppercase block">Preventable Target</span>
                      <span className="font-bold text-foreground text-sm mt-0.5 block">
                        ${selectedCaseLineage.summary.preventableLoss.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-background/60 border border-border">
                      <span className="text-muted-foreground text-[9px] uppercase block">Observed Impact</span>
                      <span className="font-bold text-foreground text-sm mt-0.5 block">
                        ${selectedCaseLineage.summary.observedImpact.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-background/60 border border-signal-good/30">
                      <span className="text-signal-good text-[9px] uppercase block">Validated Impact</span>
                      <span className="font-bold text-signal-good text-sm mt-0.5 block">
                        ${selectedCaseLineage.summary.validatedImpact.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded bg-background/60 border border-signal-warn/30">
                      <span className="text-signal-warn text-[9px] uppercase block">Unverified Gap</span>
                      <span className="font-bold text-signal-warn text-sm mt-0.5 block">
                        ${selectedCaseLineage.summary.unverifiedGap.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* 7-Stage Flow Cards */}
                  <div className="space-y-3">
                    <span className="label-eyebrow text-muted-foreground font-mono">
                      The 7-Stage Calculation Chain
                    </span>
                    <div className="space-y-2.5">
                      {selectedCaseLineage.nodes.map((node, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-lg border border-border bg-background/50 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
                        >
                          <div className="flex items-start gap-3">
                            <span className="size-6 rounded-full bg-accent/20 text-accent font-mono text-xs font-bold flex items-center justify-center shrink-0">
                              {i + 1}
                            </span>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] text-muted-foreground uppercase">
                                  {node.stage}
                                </span>
                                <span className="font-bold text-foreground text-xs">{node.name}</span>
                              </div>
                              <p className="text-muted-foreground text-xs leading-relaxed">{node.details}</p>
                              {node.evidence && (
                                <p className="text-[11px] font-mono text-accent/90">
                                  Evidence: {node.evidence}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="sm:text-right shrink-0 font-mono space-y-1">
                            <span className="font-bold text-foreground text-sm block">{node.value}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-block ${
                                node.status === "VALIDATED"
                                  ? "bg-signal-good/20 text-signal-good"
                                  : node.status === "CONFIRMED"
                                  ? "bg-sky-500/20 text-sky-400"
                                  : node.status === "ESTIMATED"
                                  ? "bg-amber-500/20 text-amber-400"
                                  : "bg-secondary text-muted-foreground"
                              }`}
                            >
                              {node.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                    <a
                      href="/decision-intelligence?tab=ledger"
                      className="text-accent hover:underline font-medium inline-flex items-center gap-1 font-mono"
                    >
                      <ExternalLink className="size-3.5" />
                      <span>Open Decision Ledger (26-Field Audit Log) &rarr;</span>
                    </a>
                    <button
                      onClick={() => setIsLineageModalOpen(false)}
                      className="px-4 py-2 rounded bg-primary text-primary-foreground font-semibold text-xs cursor-pointer hover:opacity-90"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
