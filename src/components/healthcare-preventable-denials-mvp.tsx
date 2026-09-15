import React, { useState, useMemo } from "react";
import type {
  PreventableDenialCase,
  PreventableDenialValidationStatus,
  PreventableDenialCaseStatus,
} from "@/lib/healthcare/preventable-denials-types";
import {
  computeExposureSummary,
  computeExecutiveRoiReport,
  executeCaseIntervention,
  recordCaseOutcome,
  parseCasesFromCsv,
  exportCasesToCsv,
  resolveCaseFinancials,
  validateEvidenceIntegrity,
} from "@/lib/healthcare/preventable-denials-engine";
import { DEMO_PREVENTABLE_DENIAL_CASES } from "@/lib/healthcare/preventable-denials-demo-data";
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Clock,
  DollarSign,
  Users,
  FileText,
  Filter,
  Search,
  Plus,
  Upload,
  Download,
  RefreshCw,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  X,
  ChevronRight,
  TrendingUp,
  BarChart3,
  Activity,
  Sparkles,
  Eye,
  Check,
  Calendar,
  Lock,
} from "lucide-react";

export function HealthcarePreventableDenialsMVP() {
  // Master cases state
  const [cases, setCases] = useState<PreventableDenialCase[]>(() => DEMO_PREVENTABLE_DENIAL_CASES);
  
  // Selected case for deep-dive
  const [selectedCaseId, setSelectedCaseId] = useState<string>("PD-2026-001");
  
  // Active sub-tab / view inside commercial MVP
  const [activeSubView, setActiveSubView] = useState<"queue" | "roi-report">("queue");

  // Filters
  const [serviceLineFilter, setServiceLineFilter] = useState<string>("ALL");
  const [riskCategoryFilter, setRiskCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [validationFilter, setValidationFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals
  const [isNewCaseModalOpen, setIsNewCaseModalOpen] = useState<boolean>(false);
  const [isCsvImportModalOpen, setIsCsvImportModalOpen] = useState<boolean>(false);
  const [isInterventionModalOpen, setIsInterventionModalOpen] = useState<boolean>(false);
  const [isOutcomeModalOpen, setIsOutcomeModalOpen] = useState<boolean>(false);

  // Intervention modal state
  const [interventionAction, setInterventionAction] = useState<string>("");
  const [interventionAuthority, setInterventionAuthority] = useState<string>("");
  const [interventionOwner, setInterventionOwner] = useState<string>("");

  // Outcome modal state
  const [outcomeBeforeValue, setOutcomeBeforeValue] = useState<string>("");
  const [outcomeAfterValue, setOutcomeAfterValue] = useState<string>("");
  const [outcomeDescription, setOutcomeDescription] = useState<string>("");
  const [outcomeEvidence, setOutcomeEvidence] = useState<string>("");
  const [outcomeValidationStatus, setOutcomeValidationStatus] = useState<PreventableDenialValidationStatus>("VALIDATED");
  const [outcomeObservedAmount, setOutcomeObservedAmount] = useState<number>(0);
  const [outcomeDaysSaved, setOutcomeDaysSaved] = useState<number>(14);

  // CSV Import modal state
  const [csvInputText, setCsvInputText] = useState<string>("");
  const [csvError, setCsvError] = useState<string | null>(null);

  // New Case form state
  const [newCaseForm, setNewCaseForm] = useState<Partial<PreventableDenialCase>>({
    serviceLine: "Cardiovascular Surgery",
    riskCategory: "Prior-Authorization Gap",
    claimAmount: 35000,
    developingFinancialExposure: 30000,
    owner: "Dr. Rachel Green (Attending Surgeon)",
    decisionAuthority: "Director of Utilization Review",
    requiredAction: "Review peer-to-peer documentation and submit retro-authorization addendum.",
    interventionDeadline: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    status: "OPEN",
    beforeValue: "Prior-authorization pending secondary approval",
    afterValue: "Pending intervention",
    outcome: "Active developing exposure; awaiting decision authority execution.",
    evidence: "",
    validationStatus: "OPEN",
  });

  // Notification / feedback banner
  const [feedbackBanner, setFeedbackBanner] = useState<{ message: string; type: "success" | "warn" | "info" } | null>(null);

  // Recalculate summary metrics dynamically whenever cases mutate
  const exposureSummary = useMemo(() => computeExposureSummary(cases), [cases]);
  const roiReport = useMemo(() => computeExecutiveRoiReport(cases), [cases]);

  // Selected case
  const selectedCase = useMemo(() => {
    return cases.find((c) => c.id === selectedCaseId) || cases[0] || null;
  }, [cases, selectedCaseId]);

  // Filtered cases
  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      if (serviceLineFilter !== "ALL" && c.serviceLine !== serviceLineFilter) return false;
      if (riskCategoryFilter !== "ALL" && c.riskCategory !== riskCategoryFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (validationFilter !== "ALL" && c.validationStatus !== validationFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          c.id.toLowerCase().includes(q) ||
          c.patientCaseReference.toLowerCase().includes(q) ||
          c.serviceLine.toLowerCase().includes(q) ||
          c.owner.toLowerCase().includes(q) ||
          c.decisionAuthority.toLowerCase().includes(q) ||
          c.operationalCause.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [cases, serviceLineFilter, riskCategoryFilter, statusFilter, validationFilter, searchQuery]);

  // Unique filter lists
  const serviceLines = useMemo(() => Array.from(new Set(cases.map((c) => c.serviceLine))), [cases]);
  const riskCategories = useMemo(() => Array.from(new Set(cases.map((c) => c.riskCategory))), [cases]);

  // Action: Open Intervention Modal
  const handleOpenIntervention = (caseItem: PreventableDenialCase) => {
    setSelectedCaseId(caseItem.id);
    setInterventionAction(caseItem.requiredAction || "");
    setInterventionAuthority(caseItem.decisionAuthority || "");
    setInterventionOwner(caseItem.owner || "");
    setIsInterventionModalOpen(true);
  };

  // Action: Execute Intervention
  const handleExecuteIntervention = () => {
    if (!selectedCase) return;
    const result = executeCaseIntervention(
      selectedCase.id,
      {
        actionTaken: interventionAction,
        decisionAuthority: interventionAuthority,
        owner: interventionOwner,
      },
      cases
    );
    if (result.success) {
      setCases(result.updatedCases);
      setIsInterventionModalOpen(false);
      setFeedbackBanner({
        message: `Intervention active on Case ${selectedCase.id}. Decision Authority: ${interventionAuthority || selectedCase.decisionAuthority}.`,
        type: "success",
      });
      setTimeout(() => setFeedbackBanner(null), 6000);
    }
  };

  // Action: Open Outcome Modal
  const handleOpenOutcome = (caseItem: PreventableDenialCase) => {
    setSelectedCaseId(caseItem.id);
    setOutcomeBeforeValue(caseItem.beforeValue || `${caseItem.developingFinancialExposure.toLocaleString()} at risk`);
    setOutcomeAfterValue(caseItem.afterValue || "Clinical justification documented and approved");
    setOutcomeDescription(caseItem.outcome || "Early intervention executed prior to claim drop.");
    setOutcomeEvidence(caseItem.evidence || "");
    setOutcomeValidationStatus(caseItem.validationStatus === "OPEN" ? "VALIDATED" : caseItem.validationStatus);
    setOutcomeObservedAmount(caseItem.observedImpact || caseItem.developingFinancialExposure);
    setOutcomeDaysSaved(caseItem.potentialDaysInArSaved || 14);
    setIsOutcomeModalOpen(true);
  };

  // Action: Submit Outcome & Evidence
  const handleSubmitOutcome = () => {
    if (!selectedCase) return;
    const result = recordCaseOutcome(
      selectedCase.id,
      {
        beforeValue: outcomeBeforeValue,
        afterValue: outcomeAfterValue,
        outcome: outcomeDescription,
        evidence: outcomeEvidence,
        proposedValidationStatus: outcomeValidationStatus,
        observedImpact: outcomeObservedAmount,
        potentialDaysInArSaved: outcomeDaysSaved,
      },
      cases
    );

    if (result.success) {
      setCases(result.updatedCases);
      setIsOutcomeModalOpen(false);
      if (!result.validationCheck.isValid) {
        setFeedbackBanner({
          message: `Anti-Rubber-Stamping Gate Alert: ${result.validationCheck.reason} Status coerced to INSUFFICIENT EVIDENCE ($0 validated impact).`,
          type: "warn",
        });
      } else {
        setFeedbackBanner({
          message: `Outcome verified! Case ${selectedCase.id} validated with $${(result.updatedCase?.validatedImpact || 0).toLocaleString()} auditable savings.`,
          type: "success",
        });
      }
      setTimeout(() => setFeedbackBanner(null), 8000);
    }
  };

  // Action: Create Manual Case
  const handleCreateManualCase = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `PD-2026-${String(cases.length + 1).padStart(3, "0")}`;
    const claimAmt = Number(newCaseForm.claimAmount) || 25000;
    const devExposure = Number(newCaseForm.developingFinancialExposure) || Math.round(claimAmt * 0.85);

    const created: PreventableDenialCase = {
      id: newId,
      patientCaseReference: newCaseForm.patientCaseReference || `PT-${Math.floor(1000 + Math.random() * 9000)} / ACCT-${Math.floor(10000 + Math.random() * 90000)}`,
      serviceLine: newCaseForm.serviceLine || "Cardiovascular Surgery",
      riskCategory: newCaseForm.riskCategory || "Prior-Authorization Gap",
      operationalCause: newCaseForm.operationalCause || "Operational handoff delay across scheduling and pre-clearance.",
      claimAmount: claimAmt,
      developingFinancialExposure: devExposure,
      owner: newCaseForm.owner || "Operational Intake Specialist",
      decisionAuthority: newCaseForm.decisionAuthority || "Director of Utilization Review",
      requiredAction: newCaseForm.requiredAction || "Obtain urgent pre-clearance sign-off.",
      interventionDeadline: newCaseForm.interventionDeadline || new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      status: "OPEN",
      beforeValue: newCaseForm.beforeValue || `$${devExposure.toLocaleString()} at risk`,
      afterValue: "Pending action",
      outcome: "Active early-warning case created.",
      evidence: "",
      validationStatus: "OPEN",
      observedImpact: 0,
      validatedImpact: 0,
      potentialDaysInArSaved: 14,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDemoData: false,
    };

    setCases((prev) => [created, ...prev]);
    setSelectedCaseId(created.id);
    setIsNewCaseModalOpen(false);
    setFeedbackBanner({
      message: `Case ${created.id} created successfully. $${created.developingFinancialExposure.toLocaleString()} developing exposure logged.`,
      type: "success",
    });
    setTimeout(() => setFeedbackBanner(null), 6000);
  };

  // Action: CSV Import
  const handleImportCsv = () => {
    setCsvError(null);
    if (!csvInputText.trim()) {
      setCsvError("Please paste CSV data or download the sample template.");
      return;
    }
    const parsed = parseCasesFromCsv(csvInputText);
    if (!parsed.success) {
      setCsvError(parsed.errors.join("; "));
      return;
    }
    setCases((prev) => [...parsed.cases, ...prev]);
    setIsCsvImportModalOpen(false);
    setCsvInputText("");
    setFeedbackBanner({
      message: `Imported ${parsed.cases.length} cases from CSV. Exposure and ROI reports updated.`,
      type: "success",
    });
    setTimeout(() => setFeedbackBanner(null), 6000);
  };

  // Action: Download CSV
  const handleExportCsv = () => {
    const csvContent = exportCasesToCsv(cases);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `OpsArchitect_Preventable_Denials_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Action: Reset Demo Data
  const handleResetDemoData = () => {
    setCases(DEMO_PREVENTABLE_DENIAL_CASES);
    setSelectedCaseId("PD-2026-001");
    setFeedbackBanner({
      message: "Reset to verified high-fidelity demo cases.",
      type: "info",
    });
    setTimeout(() => setFeedbackBanner(null), 5000);
  };

  // Format currency
  const fmt = (n: number) => `$${Math.round(n).toLocaleString()}`;

  return (
    <div className="space-y-6">
      {/* Top Commercial Banner & Action Bar */}
      <div className="panel p-6 bg-card border-l-4 border-l-accent space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-accent/20 text-accent border border-accent/40 flex items-center gap-1">
                <Sparkles className="size-3 text-accent" />
                COMMERCIAL MVP · HEALTHCARE DECISION INTELLIGENCE
              </span>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                DEMO DATA ENABLED
              </span>
            </div>
            <h2 className="text-xl font-bold text-foreground mt-1">
              Preventable Denial Early-Warning &amp; Intervention
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Identify financial exposure <strong>BEFORE</strong> a claim becomes an unrecoverable denial. Connect operational friction to accountable owners, empower single-threaded decision authorities, and strictly validate outcomes with audit evidence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsNewCaseModalOpen(true)}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="size-3.5" />
              <span>New Case</span>
            </button>
            <button
              onClick={() => setIsCsvImportModalOpen(true)}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer flex items-center gap-1.5 transition-all"
            >
              <Upload className="size-3.5 text-muted-foreground" />
              <span>Import CSV</span>
            </button>
            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer flex items-center gap-1.5 transition-all"
            >
              <Download className="size-3.5 text-muted-foreground" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleResetDemoData}
              title="Reset to default demo cases"
              className="p-1.5 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-secondary border border-border cursor-pointer transition-all"
            >
              <RefreshCw className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Operational Flow Strip: Case → Risk → Operational Cause → Owner → Authority → Intervention → Exposure → Outcome → Evidence/ROI */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold block">
            End-to-End Decision Flow:
          </span>
          <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
            {[
              "Case/Claim",
              "Risk Detection",
              "Operational Cause",
              "Owner",
              "Decision Authority",
              "Intervention",
              "Financial Exposure",
              "Outcome",
              "Evidence/ROI",
            ].map((step, idx, arr) => (
              <React.Fragment key={step}>
                <span className="px-2 py-0.5 rounded bg-background/80 border border-border text-foreground font-semibold">
                  {step}
                </span>
                {idx < arr.length - 1 && (
                  <ChevronRight className="size-3 text-muted-foreground" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackBanner && (
          <div
            className={`p-3 rounded-lg text-xs font-medium border flex items-center justify-between gap-3 ${
              feedbackBanner.type === "success"
                ? "bg-signal-good/15 border-signal-good/40 text-signal-good"
                : feedbackBanner.type === "warn"
                ? "bg-signal-bad/15 border-signal-bad/40 text-signal-bad"
                : "bg-accent/15 border-accent/40 text-accent"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackBanner.type === "success" ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <AlertTriangle className="size-4 shrink-0" />
              )}
              <span>{feedbackBanner.message}</span>
            </div>
            <button
              onClick={() => setFeedbackBanner(null)}
              className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Financial Exposure & Impact Summary (Strict Separation: ESTIMATED vs OBSERVED vs VALIDATED) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: ESTIMATED EXPOSURE */}
        <div className="panel p-5 bg-card border border-signal-bad/40 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono uppercase font-bold text-signal-bad">1. Estimated Exposure</span>
            <AlertCircle className="size-4 text-signal-bad" />
          </div>
          <div className="text-2xl font-bold font-mono text-signal-bad">
            {fmt(exposureSummary.totalEstimatedExposure)}
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            Developing financial loss across {exposureSummary.totalClaimsCount} high-risk claims prior to unrecoverable denial drop.
          </p>
          <div className="pt-2 border-t border-border flex items-center justify-between text-[10px] font-mono text-muted-foreground">
            <span>Gross Claims: {fmt(exposureSummary.totalGrossClaimValue)}</span>
            <span className="text-signal-warn font-semibold">{exposureSummary.openCasesCount} Open Risks</span>
          </div>
        </div>

        {/* Card 2: OBSERVED IMPACT */}
        <div className="panel p-5 bg-card border border-signal-warn/40 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono uppercase font-bold text-signal-warn">2. Observed Impact</span>
            <Clock className="size-4 text-signal-warn" />
          </div>
          <div className="text-2xl font-bold font-mono text-signal-warn">
            {fmt(exposureSummary.totalObservedImpact)}
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            Self-reported operational recovery claimed across {exposureSummary.resolvedCount + exposureSummary.activeInterventionsCount} intervened cases.
          </p>
          <div className="pt-2 border-t border-border flex items-center justify-between text-[10px] font-mono text-muted-foreground">
            <span>Active Interventions: {exposureSummary.activeInterventionsCount}</span>
            <span className="text-foreground font-semibold">{exposureSummary.resolvedCount} Resolved</span>
          </div>
        </div>

        {/* Card 3: VALIDATED IMPACT */}
        <div className="panel p-5 bg-card border border-signal-good/50 bg-signal-good/5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono uppercase font-bold text-signal-good flex items-center gap-1">
              <ShieldCheck className="size-3.5 text-signal-good" />
              3. Validated Impact
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-signal-good/20 text-signal-good">
              AUDIT GRADE
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-signal-good">
            {fmt(exposureSummary.totalValidatedImpact)}
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            Evidence-backed verified savings backed by ERA 835 remittance vouchers, formal payer authorizations, and clinical orders.
          </p>
          <div className="pt-2 border-t border-border flex items-center justify-between text-[10px] font-mono text-signal-good font-semibold">
            <span>{exposureSummary.validatedCount} Fully Validated</span>
            <span>{exposureSummary.partiallyValidatedCount} Partial</span>
          </div>
        </div>

        {/* Card 4: UNVERIFIED EXPOSURE GAP (ANTI-RUBBER-STAMPING) */}
        <div className="panel p-5 bg-card border border-border space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono uppercase font-bold text-muted-foreground">Audit Gap Guard</span>
            <Lock className="size-4 text-accent" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {fmt(exposureSummary.unverifiedExposureGap)}
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            {exposureSummary.unverifiedExposureGap > 0
              ? `${exposureSummary.insufficientEvidenceCount} cases flagged with insufficient or unverified evidence. Strictly $0 validated impact.`
              : "All resolved claims reconciled with auditable transaction artifacts. Zero fake savings."}
          </p>
          <div className="pt-2 border-t border-border flex items-center justify-between text-[10px] font-mono text-muted-foreground">
            <span>Validation Rate: {roiReport.exposureValidationRate}%</span>
            <span className="text-accent font-semibold">{roiReport.totalAvoidedDaysInAr} A/R Days Saved</span>
          </div>
        </div>
      </section>

      {/* Sub-view switcher: Risk Queue vs Executive ROI Report */}
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubView("queue")}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-1.5 ${
              activeSubView === "queue"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            <Activity className="size-3.5" />
            <span>1. Risk Queue &amp; Case Detail ({filteredCases.length})</span>
          </button>
          <button
            onClick={() => setActiveSubView("roi-report")}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all flex items-center gap-1.5 ${
              activeSubView === "roi-report"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            }`}
          >
            <BarChart3 className="size-3.5" />
            <span>2. Executive ROI &amp; Evidence Audit Report</span>
          </button>
        </div>
        <span className="text-[11px] font-mono text-muted-foreground">
          OpsArchitect Decision Rights &amp; Outcome Engine
        </span>
      </div>

      {/* ========================================================================= */}
      {/* SUBVIEW 1: RISK QUEUE & CASE DETAIL (8 OPERATIONAL QUESTIONS) */}
      {/* ========================================================================= */}
      {activeSubView === "queue" && (
        <div className="space-y-6">
          {/* Filter Toolbar */}
          <div className="p-4 rounded-xl border border-border bg-card/60 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 min-w-[220px]">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by Case ID, patient ref, owner, or root cause..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                />
              </div>

              {/* Service Line Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-mono">Service:</span>
                <select
                  value={serviceLineFilter}
                  onChange={(e) => setServiceLineFilter(e.target.value)}
                  className="px-2 py-1.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                >
                  <option value="ALL">All Service Lines</option>
                  {serviceLines.map((sl) => (
                    <option key={sl} value={sl}>
                      {sl}
                    </option>
                  ))}
                </select>
              </div>

              {/* Risk Category Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-mono">Risk:</span>
                <select
                  value={riskCategoryFilter}
                  onChange={(e) => setRiskCategoryFilter(e.target.value)}
                  className="px-2 py-1.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                >
                  <option value="ALL">All Risk Types</option>
                  {riskCategories.map((rc) => (
                    <option key={rc} value={rc}>
                      {rc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-mono">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2 py-1.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="OPEN">OPEN</option>
                  <option value="INTERVENTION ACTIVE">INTERVENTION ACTIVE</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
              </div>

              {/* Validation Status Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground font-mono">Validation:</span>
                <select
                  value={validationFilter}
                  onChange={(e) => setValidationFilter(e.target.value)}
                  className="px-2 py-1.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                >
                  <option value="ALL">All Validations</option>
                  <option value="VALIDATED">VALIDATED</option>
                  <option value="PARTIALLY VALIDATED">PARTIALLY VALIDATED</option>
                  <option value="INSUFFICIENT EVIDENCE">INSUFFICIENT EVIDENCE</option>
                  <option value="RESOLVED">RESOLVED (Unvalidated)</option>
                  <option value="INTERVENTION ACTIVE">INTERVENTION ACTIVE</option>
                  <option value="OPEN">OPEN</option>
                </select>
              </div>
            </div>
          </div>

          {/* Risk Queue Table */}
          <div className="panel overflow-hidden border border-border bg-card">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <ShieldAlert className="size-4 text-signal-bad" />
                <h3 className="font-bold text-sm text-foreground">
                  Preventable Denial Risk Queue
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-background border border-border text-muted-foreground font-semibold">
                  {filteredCases.length} claims in view
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Click any row to inspect the 8 Operational Inquiries
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/30 font-mono text-[10px] text-muted-foreground uppercase">
                    <th className="p-3">Case ID &amp; Ref</th>
                    <th className="p-3">Service Line</th>
                    <th className="p-3">Risk Category</th>
                    <th className="p-3">Developing Exposure</th>
                    <th className="p-3">Accountable Owner</th>
                    <th className="p-3">Decision Authority</th>
                    <th className="p-3">Deadline</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Validation Gate</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCases.map((c) => {
                    const isSelected = selectedCase?.id === c.id;
                    const { effectiveStatus, effectiveValidatedImpact } = resolveCaseFinancials(c);
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedCaseId(c.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-accent/10 border-l-2 border-l-accent"
                            : "hover:bg-muted/30"
                        }`}
                      >
                        <td className="p-3 font-mono">
                          <span className="font-bold text-foreground block">{c.id}</span>
                          <span className="text-[10px] text-muted-foreground">{c.patientCaseReference}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-foreground block">{c.serviceLine}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">Claim: {fmt(c.claimAmount)}</span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-secondary text-foreground border border-border inline-block">
                            {c.riskCategory}
                          </span>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-bold text-signal-bad block">
                            {fmt(c.developingFinancialExposure)}
                          </span>
                          {effectiveValidatedImpact > 0 && (
                            <span className="text-[10px] text-signal-good font-semibold">
                              Saved: {fmt(effectiveValidatedImpact)}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-[11px] text-foreground max-w-[150px] truncate" title={c.owner}>
                          {c.owner}
                        </td>
                        <td className="p-3 text-[11px] text-accent font-semibold max-w-[160px] truncate" title={c.decisionAuthority}>
                          {c.decisionAuthority}
                        </td>
                        <td className="p-3 text-[10px] font-mono text-muted-foreground">
                          {c.interventionDeadline.includes("T") ? c.interventionDeadline.split("T")[0] : c.interventionDeadline}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase inline-block ${
                              c.status === "RESOLVED"
                                ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                                : c.status === "INTERVENTION ACTIVE"
                                ? "bg-signal-warn/15 text-signal-warn border border-signal-warn/30"
                                : "bg-signal-bad/15 text-signal-bad border border-signal-bad/30"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1 ${
                              effectiveStatus === "VALIDATED"
                                ? "bg-signal-good/20 text-signal-good border border-signal-good/40"
                                : effectiveStatus === "PARTIALLY VALIDATED"
                                ? "bg-accent/20 text-accent border border-accent/40"
                                : effectiveStatus === "INSUFFICIENT EVIDENCE"
                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                                : "bg-muted text-muted-foreground border border-border"
                            }`}
                          >
                            {effectiveStatus === "VALIDATED" && <ShieldCheck className="size-3" />}
                            {effectiveStatus === "INSUFFICIENT EVIDENCE" && <Lock className="size-3" />}
                            {effectiveStatus}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {c.status === "OPEN" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenIntervention(c);
                                }}
                                className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer"
                              >
                                Intervene
                              </button>
                            )}
                            {c.status === "INTERVENTION ACTIVE" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenOutcome(c);
                                }}
                                className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-signal-warn/20 text-signal-warn hover:bg-signal-warn/30 border border-signal-warn/40 cursor-pointer"
                              >
                                Record Outcome
                              </button>
                            )}
                            {c.status === "RESOLVED" && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenOutcome(c);
                                }}
                                className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer"
                              >
                                Audit Evidence
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ======================================================================= */}
          {/* CASE DETAIL: THE 8 OPERATIONAL INQUIRIES */}
          {/* ======================================================================= */}
          {selectedCase && (
            <div className="panel p-6 bg-card border-l-4 border-l-signal-good space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase font-bold text-muted-foreground">
                      Case Inspection · Single-Threaded Authority
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        selectedCase.status === "RESOLVED"
                          ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                          : selectedCase.status === "INTERVENTION ACTIVE"
                          ? "bg-signal-warn/15 text-signal-warn border border-signal-warn/30"
                          : "bg-signal-bad/15 text-signal-bad border border-signal-bad/30"
                      }`}
                    >
                      {selectedCase.status}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase flex items-center gap-1 ${
                        selectedCase.validationStatus === "VALIDATED"
                          ? "bg-signal-good/20 text-signal-good border border-signal-good/40"
                          : selectedCase.validationStatus === "PARTIALLY VALIDATED"
                          ? "bg-accent/20 text-accent border border-accent/40"
                          : selectedCase.validationStatus === "INSUFFICIENT EVIDENCE"
                          ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      GATE: {selectedCase.validationStatus}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-foreground mt-1">
                    {selectedCase.id}: {selectedCase.patientCaseReference} · {selectedCase.serviceLine}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenIntervention(selectedCase)}
                    className="px-3 py-1.5 rounded text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Update Intervention</span>
                  </button>
                  <button
                    onClick={() => handleOpenOutcome(selectedCase)}
                    className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Record Outcome / Evidence</span>
                  </button>
                </div>
              </div>

              {/* The 8 Operational Inquiries Grid */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold block">
                  The 8 Operational Inquiries (Core Commercial Governance):
                </span>

                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 text-xs">
                  {/* Q1: What is at risk? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-signal-bad/30 space-y-1.5">
                    <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">
                      1. What is at risk?
                    </span>
                    <div className="text-base font-bold font-mono text-signal-bad">
                      {fmt(selectedCase.developingFinancialExposure)}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      Gross claim: <strong>{fmt(selectedCase.claimAmount)}</strong> in {selectedCase.serviceLine}.
                    </p>
                  </div>

                  {/* Q2: Why is it at risk? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5">
                    <span className="font-mono text-[10px] text-accent uppercase font-bold block">
                      2. Why is it at risk?
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-secondary text-foreground border border-border inline-block">
                      {selectedCase.riskCategory}
                    </span>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      {selectedCase.operationalCause}
                    </p>
                  </div>

                  {/* Q3: Who owns it? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5">
                    <span className="font-mono text-[10px] text-muted-foreground uppercase font-bold block">
                      3. Who owns it?
                    </span>
                    <p className="font-semibold text-foreground text-[11px]">
                      {selectedCase.owner}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Accountable for operational / clinical documentation workflow execution.
                    </p>
                  </div>

                  {/* Q4: Who can act? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-accent/40 space-y-1.5">
                    <span className="font-mono text-[10px] text-accent uppercase font-bold block">
                      4. Who can act?
                    </span>
                    <p className="font-semibold text-accent text-[11px]">
                      {selectedCase.decisionAuthority}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Single-threaded decision authority empowered to order overrides or submit appeals.
                    </p>
                  </div>

                  {/* Q5: What should they do now? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-border space-y-1.5">
                    <span className="font-mono text-[10px] text-foreground uppercase font-bold block">
                      5. What should they do now?
                    </span>
                    <p className="text-[11px] text-foreground leading-snug">
                      {selectedCase.requiredAction}
                    </p>
                    <span className="text-[10px] font-mono text-signal-warn block font-semibold">
                      Deadline: {selectedCase.interventionDeadline.replace("T", " ").replace(".000Z", " UTC")}
                    </span>
                  </div>

                  {/* Q6: What happens if they don't? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-signal-bad/20 space-y-1.5">
                    <span className="font-mono text-[10px] text-signal-bad uppercase font-bold block">
                      6. What happens if they don't?
                    </span>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      Claim denied upon clearinghouse scrub. Unrecoverable {fmt(selectedCase.developingFinancialExposure)} write-off + {selectedCase.potentialDaysInArSaved || 20} days added to A/R cycle.
                    </p>
                  </div>

                  {/* Q7: Did the intervention change the outcome? */}
                  <div className="p-3.5 rounded-lg bg-background/60 border border-signal-good/30 space-y-1.5">
                    <span className="font-mono text-[10px] text-signal-good uppercase font-bold block">
                      7. Did intervention change outcome?
                    </span>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      <span className="text-signal-bad block">Before: {selectedCase.beforeValue}</span>
                      <span className="text-signal-good block">After: {selectedCase.afterValue}</span>
                    </div>
                    <p className="text-[11px] text-foreground font-medium leading-snug">
                      {selectedCase.outcome}
                    </p>
                  </div>

                  {/* Q8: What evidence proves it? */}
                  <div className="p-3.5 rounded-lg bg-signal-good/10 border border-signal-good/40 space-y-1.5">
                    <span className="font-mono text-[10px] text-signal-good uppercase font-bold flex items-center justify-between">
                      <span>8. What evidence proves it?</span>
                      <span className="text-[9px] font-mono px-1 rounded bg-signal-good/20">
                        {selectedCase.validationStatus}
                      </span>
                    </span>
                    <p className="text-[11px] text-foreground font-mono leading-snug break-words">
                      {selectedCase.evidence || "No evidence recorded yet (Validated Impact: $0.00)"}
                    </p>
                    <div className="pt-1 border-t border-signal-good/20 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-muted-foreground">Verified Impact:</span>
                      <span className="font-bold text-signal-good">
                        {fmt(resolveCaseFinancials(selectedCase).effectiveValidatedImpact)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBVIEW 2: EXECUTIVE ROI REPORT & AUDITED EVIDENCE TRAIL */}
      {/* ========================================================================= */}
      {activeSubView === "roi-report" && (
        <div className="space-y-6">
          {/* Executive Summary Cards */}
          <div className="panel p-6 bg-card border border-border space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-signal-good/20 text-signal-good border border-signal-good/30">
                    EXECUTIVE COMMERCIAL ROI REPORT
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    Generated: {roiReport.generatedAt.slice(0, 19).replace("T", " ")} UTC
                  </span>
                </div>
                <h3 className="text-xl font-bold text-foreground mt-1">
                  Revenue Integrity &amp; Preventable Denial Avoidance Audit
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportCsv}
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="size-3.5" />
                  <span>Download Full Audit Dataset</span>
                </button>
              </div>
            </div>

            {/* Core ROI KPI Tiles */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs font-mono">
              <div className="p-4 rounded-lg bg-background/50 border border-border space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase block font-bold">
                  Total Claims Evaluated
                </span>
                <div className="text-2xl font-bold text-foreground font-mono">
                  {roiReport.totalCasesEvaluated}
                </div>
                <span className="text-[10px] text-muted-foreground block">
                  Gross Value: {fmt(roiReport.totalGrossClaimValue)}
                </span>
              </div>

              <div className="p-4 rounded-lg bg-background/50 border border-signal-bad/30 space-y-1">
                <span className="text-[10px] text-signal-bad uppercase block font-bold">
                  Developing Exposure Intercepted
                </span>
                <div className="text-2xl font-bold text-signal-bad font-mono">
                  {fmt(roiReport.totalEstimatedExposure)}
                </div>
                <span className="text-[10px] text-muted-foreground block">
                  Identified prior to claim drop
                </span>
              </div>

              <div className="p-4 rounded-lg bg-background/50 border border-signal-good/40 bg-signal-good/5 space-y-1">
                <span className="text-[10px] text-signal-good uppercase block font-bold">
                  Net Validated Impact
                </span>
                <div className="text-2xl font-bold text-signal-good font-mono">
                  {fmt(roiReport.totalValidatedImpact)}
                </div>
                <span className="text-[10px] text-signal-good font-semibold block">
                  {roiReport.exposureValidationRate}% Evidence Verification Rate
                </span>
              </div>

              <div className="p-4 rounded-lg bg-background/50 border border-accent/40 space-y-1">
                <span className="text-[10px] text-accent uppercase block font-bold">
                  Avoided Days in A/R
                </span>
                <div className="text-2xl font-bold text-accent font-mono">
                  {roiReport.totalAvoidedDaysInAr} Days
                </div>
                <span className="text-[10px] text-muted-foreground block">
                  Cash acceleration across verified cases
                </span>
              </div>
            </div>
          </div>

          {/* Top Operational Causes & Authority Performance */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Top Operational Causes */}
            <div className="panel p-5 bg-card border border-border space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <AlertTriangle className="size-4 text-signal-warn" />
                  Top Root Operational Causes
                </h4>
                <span className="text-[10px] font-mono text-muted-foreground">Ranked by Exposure</span>
              </div>
              <div className="space-y-2 text-xs">
                {roiReport.topOperationalCauses.map((item, idx) => (
                  <div
                    key={item.cause}
                    className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <span className="font-mono text-[10px] text-accent font-bold block">
                        #{idx + 1} · {item.caseCount} Claims
                      </span>
                      <p className="text-[11px] text-foreground truncate" title={item.cause}>
                        {item.cause}
                      </p>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <span className="font-bold text-signal-bad block">
                        {fmt(item.financialExposure)}
                      </span>
                      {item.preventedImpact > 0 && (
                        <span className="text-[10px] text-signal-good block">
                          Verified: {fmt(item.preventedImpact)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Authority Scorecard */}
            <div className="panel p-5 bg-card border border-border space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Users className="size-4 text-accent" />
                  Decision Authority Scorecard
                </h4>
                <span className="text-[10px] font-mono text-muted-foreground">Accountability Parity</span>
              </div>
              <div className="space-y-2 text-xs">
                {roiReport.authorityPerformance.map((item) => (
                  <div
                    key={item.authority}
                    className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <span className="font-semibold text-foreground text-[11px] block truncate" title={item.authority}>
                        {item.authority}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {item.casesAssigned} Assigned · {item.interventionsCompleted} Interventions Completed
                      </span>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <span className="font-bold text-signal-good block">
                        {fmt(item.validatedSavings)}
                      </span>
                      <span className="text-[9px] text-muted-foreground block uppercase">
                        Verified Savings
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Audited Evidence Trail Table */}
          <div className="panel overflow-hidden border border-border bg-card">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-signal-good" />
                <h4 className="font-bold text-sm text-foreground">
                  Audited Evidence &amp; Verification Trail
                </h4>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono bg-signal-good/15 text-signal-good border border-signal-good/30 font-bold">
                  ZERO FAKE SAVINGS COMPLIANCE
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono">
                Payer Remittance · Auth Codes · Signed Orders
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/30 font-mono text-[10px] text-muted-foreground uppercase">
                    <th className="p-3">Case ID</th>
                    <th className="p-3">Service Line</th>
                    <th className="p-3">Audit Evidence Artifact</th>
                    <th className="p-3">Validation Status</th>
                    <th className="p-3 text-right">Validated Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono text-[11px]">
                  {roiReport.auditedEvidenceTrail.map((row) => (
                    <tr key={row.caseId} className="hover:bg-muted/30">
                      <td className="p-3">
                        <span className="font-bold text-foreground block">{row.caseId}</span>
                        <span className="text-[10px] text-muted-foreground">{row.patientCaseReference}</span>
                      </td>
                      <td className="p-3 font-sans text-foreground">
                        {row.serviceLine}
                      </td>
                      <td className="p-3 font-mono text-[10px] max-w-[320px] break-words text-muted-foreground">
                        {row.evidence}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase inline-flex items-center gap-1 ${
                            row.validationStatus === "VALIDATED"
                              ? "bg-signal-good/20 text-signal-good border border-signal-good/40"
                              : row.validationStatus === "PARTIALLY VALIDATED"
                              ? "bg-accent/20 text-accent border border-accent/40"
                              : row.validationStatus === "INSUFFICIENT EVIDENCE"
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                              : "bg-muted text-muted-foreground border border-border"
                          }`}
                        >
                          {row.validationStatus}
                        </span>
                      </td>
                      <td className="p-3 text-right font-bold text-signal-good">
                        {fmt(row.validatedImpact)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: INTERVENTION TRACKER */}
      {/* ========================================================================= */}
      {isInterventionModalOpen && selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <Activity className="size-4 text-accent" />
                <h3 className="font-bold text-sm text-foreground">
                  Execute Intervention: {selectedCase.id}
                </h3>
              </div>
              <button
                onClick={() => setIsInterventionModalOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded bg-background/60 border border-signal-bad/30 space-y-1">
                <span className="font-mono text-[10px] text-signal-bad font-bold block uppercase">
                  Exposure at Risk: {fmt(selectedCase.developingFinancialExposure)}
                </span>
                <p className="text-[11px] text-foreground font-medium">
                  {selectedCase.operationalCause}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                  Action Required / Taken:
                </label>
                <textarea
                  rows={3}
                  value={interventionAction}
                  onChange={(e) => setInterventionAction(e.target.value)}
                  className="w-full p-2.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                  placeholder="Describe operational intervention protocol..."
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    Decision Authority:
                  </label>
                  <input
                    type="text"
                    value={interventionAuthority}
                    onChange={(e) => setInterventionAuthority(e.target.value)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    Operational Owner:
                  </label>
                  <input
                    type="text"
                    value={interventionOwner}
                    onChange={(e) => setInterventionOwner(e.target.value)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-border flex items-center justify-end gap-2 bg-muted/10">
              <button
                onClick={() => setIsInterventionModalOpen(false)}
                className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteIntervention}
                className="px-4 py-1.5 rounded text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer shadow-sm"
              >
                Confirm &amp; Transition to ACTIVE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: BEFORE/AFTER OUTCOME & EVIDENCE VALIDATION GATE */}
      {/* ========================================================================= */}
      {isOutcomeModalOpen && selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-signal-good" />
                <h3 className="font-bold text-sm text-foreground">
                  Record Outcome &amp; Evidence Validation: {selectedCase.id}
                </h3>
              </div>
              <button
                onClick={() => setIsOutcomeModalOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <div className="p-3 rounded bg-signal-good/10 border border-signal-good/30 space-y-1">
                <span className="font-mono text-[10px] text-signal-good font-bold block uppercase flex items-center gap-1">
                  <ShieldCheck className="size-3 text-signal-good" />
                  Anti-Rubber-Stamping Evidence Gate
                </span>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  Validated savings require concrete auditable proof (e.g. Payer Auth #, Clearinghouse ERA 835 voucher, or co-signed physician order). Claims without verified artifacts will yield <strong>$0.00 validated impact</strong>.
                </p>
              </div>

              {/* Before vs After inputs */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-signal-bad font-bold block">
                    Before Value (Pre-Intervention Baseline):
                  </label>
                  <input
                    type="text"
                    value={outcomeBeforeValue}
                    onChange={(e) => setOutcomeBeforeValue(e.target.value)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    placeholder="e.g. Missing auth; $38k unbilled exposure"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-signal-good font-bold block">
                    After Value (Post-Intervention Metric):
                  </label>
                  <input
                    type="text"
                    value={outcomeAfterValue}
                    onChange={(e) => setOutcomeAfterValue(e.target.value)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    placeholder="e.g. Retro-auth approved; $0 unbilled exposure"
                  />
                </div>
              </div>

              {/* Outcome Description */}
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                  Outcome Summary:
                </label>
                <textarea
                  rows={2}
                  value={outcomeDescription}
                  onChange={(e) => setOutcomeDescription(e.target.value)}
                  className="w-full p-2.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                  placeholder="Describe measurable outcome achieved..."
                />
              </div>

              {/* Evidence Artifact Reference */}
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase text-signal-good font-bold block flex items-center justify-between">
                  <span>Evidence Artifact Proof (Required for Validation):</span>
                  <span className="text-muted-foreground font-mono text-[9px]">ERA 835 / Auth # / Portal Remittance</span>
                </label>
                <textarea
                  rows={2}
                  value={outcomeEvidence}
                  onChange={(e) => setOutcomeEvidence(e.target.value)}
                  className="w-full p-2.5 rounded bg-background border border-border text-foreground text-xs font-mono focus:outline-none focus:border-accent"
                  placeholder="e.g. Commercial Payer Auth #AUTH-88219-B + ERA 835 voucher #ERA-99410"
                />
              </div>

              {/* Validation Status & Impact */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    Validation Status:
                  </label>
                  <select
                    value={outcomeValidationStatus}
                    onChange={(e) => setOutcomeValidationStatus(e.target.value as PreventableDenialValidationStatus)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent font-semibold"
                  >
                    <option value="VALIDATED">VALIDATED (100%)</option>
                    <option value="PARTIALLY VALIDATED">PARTIALLY VALIDATED (50%)</option>
                    <option value="INSUFFICIENT EVIDENCE">INSUFFICIENT EVIDENCE ($0)</option>
                    <option value="RESOLVED">RESOLVED (Awaiting Proof)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    Observed Impact ($):
                  </label>
                  <input
                    type="number"
                    value={outcomeObservedAmount}
                    onChange={(e) => setOutcomeObservedAmount(Number(e.target.value) || 0)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    A/R Days Saved:
                  </label>
                  <input
                    type="number"
                    value={outcomeDaysSaved}
                    onChange={(e) => setOutcomeDaysSaved(Number(e.target.value) || 0)}
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-border flex items-center justify-end gap-2 bg-muted/10">
              <button
                onClick={() => setIsOutcomeModalOpen(false)}
                className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitOutcome}
                className="px-4 py-1.5 rounded text-xs font-semibold bg-signal-good text-white hover:bg-signal-good/90 cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <Check className="size-3.5" />
                <span>Verify &amp; Resolve Case</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: MANUAL NEW CASE CREATION */}
      {/* ========================================================================= */}
      {isNewCaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <Plus className="size-4 text-accent" />
                <h3 className="font-bold text-sm text-foreground">
                  Create Preventable Denial Risk Case
                </h3>
              </div>
              <button
                onClick={() => setIsNewCaseModalOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManualCase}>
              <div className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                      Patient / Case Reference:
                    </label>
                    <input
                      type="text"
                      required
                      value={newCaseForm.patientCaseReference || ""}
                      onChange={(e) => setNewCaseForm({ ...newCaseForm, patientCaseReference: e.target.value })}
                      placeholder="e.g. PT-9410 / ACCT-55102"
                      className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                      Service Line:
                    </label>
                    <select
                      value={newCaseForm.serviceLine}
                      onChange={(e) => setNewCaseForm({ ...newCaseForm, serviceLine: e.target.value })}
                      className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    >
                      <option value="Cardiovascular Surgery">Cardiovascular Surgery</option>
                      <option value="Orthopedic Spine">Orthopedic Spine</option>
                      <option value="Oncology Infusion">Oncology Infusion</option>
                      <option value="Emergency / Inpatient">Emergency / Inpatient</option>
                      <option value="Neurology">Neurology</option>
                      <option value="General Surgery">General Surgery</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                      Risk Category:
                    </label>
                    <select
                      value={newCaseForm.riskCategory}
                      onChange={(e) => setNewCaseForm({ ...newCaseForm, riskCategory: e.target.value })}
                      className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    >
                      <option value="Prior-Authorization Gap">Prior-Authorization Gap</option>
                      <option value="Clinical Documentation Deficit">Clinical Documentation Deficit</option>
                      <option value="Medical Necessity / Level of Care">Medical Necessity / Level of Care</option>
                      <option value="Registration / Ineligible Payer">Registration / Ineligible Payer</option>
                      <option value="Coding Specificity / Unbundling">Coding Specificity / Unbundling</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                      Developing Exposure ($):
                    </label>
                    <input
                      type="number"
                      required
                      value={newCaseForm.developingFinancialExposure || ""}
                      onChange={(e) => setNewCaseForm({ ...newCaseForm, developingFinancialExposure: Number(e.target.value) })}
                      placeholder="e.g. 30000"
                      className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    Operational Cause (Why is it at risk?):
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newCaseForm.operationalCause || ""}
                    onChange={(e) => setNewCaseForm({ ...newCaseForm, operationalCause: e.target.value })}
                    placeholder="Describe specific handoff breakdown or clinical documentation delay..."
                    className="w-full p-2.5 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                      Accountable Process Owner:
                    </label>
                    <input
                      type="text"
                      required
                      value={newCaseForm.owner || ""}
                      onChange={(e) => setNewCaseForm({ ...newCaseForm, owner: e.target.value })}
                      placeholder="e.g. Dr. Jane Smith (Attending)"
                      className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                      Decision Authority (Who can act?):
                    </label>
                    <input
                      type="text"
                      required
                      value={newCaseForm.decisionAuthority || ""}
                      onChange={(e) => setNewCaseForm({ ...newCaseForm, decisionAuthority: e.target.value })}
                      placeholder="e.g. Director of Utilization Review"
                      className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold block">
                    Required Action (What should they do now?):
                  </label>
                  <input
                    type="text"
                    required
                    value={newCaseForm.requiredAction || ""}
                    onChange={(e) => setNewCaseForm({ ...newCaseForm, requiredAction: e.target.value })}
                    placeholder="e.g. Submit urgent peer-to-peer retro-authorization addendum within 24h."
                    className="w-full p-2 rounded bg-background border border-border text-foreground text-xs focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="p-4 border-t border-border flex items-center justify-end gap-2 bg-muted/10">
                <button
                  type="button"
                  onClick={() => setIsNewCaseModalOpen(false)}
                  className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer shadow-sm"
                >
                  Create Case &amp; Ingest into Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: CSV IMPORT */}
      {/* ========================================================================= */}
      {isCsvImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-accent" />
                <h3 className="font-bold text-sm text-foreground">
                  Import Preventable Denial Claims from CSV
                </h3>
              </div>
              <button
                onClick={() => setIsCsvImportModalOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-muted-foreground">
                Paste raw CSV text below. The parser automatically detects headers: <code>Case ID, Patient Reference, Service Line, Risk Category, Operational Cause, Claim Amount, Developing Exposure, Owner, Decision Authority, Required Action</code>.
              </p>

              {csvError && (
                <div className="p-2.5 rounded bg-signal-bad/15 border border-signal-bad/40 text-signal-bad text-xs">
                  {csvError}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[10px] uppercase text-muted-foreground font-bold">
                    CSV Content:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const sample = `Case ID,Patient Reference,Service Line,Risk Category,Operational Cause,Claim Amount,Developing Exposure,Owner,Decision Authority,Required Action,Intervention Deadline,Status,Before Value,After Value,Outcome,Evidence,Validation Status,Observed Impact,Validated Impact
PD-CSV-001,PT-8891 / ACCT-77192,Cardiovascular Surgery,Prior-Authorization Gap,Cardiac catheterization secondary stent placement missing pre-clearance,48000,41000,Dr. John Dorian,Director of Utilization Review,Submit urgent retro-authorization with angioscopy imaging,2026-09-18T14:00:00.000Z,RESOLVED,0/2 docs,$0 unbilled exposure,Payer retro-auth granted,Commercial Payer Auth #AUTH-44192-X confirmed on portal,VALIDATED,41000,41000
PD-CSV-002,PT-4421 / ACCT-90112,Orthopedic Spine,Coding Specificity / Unbundling,Vertebroplasty billed without medical necessity osteoporosis fracture link,28000,24000,HIM Coding Specialist,Revenue Integrity Director,Re-sequence primary diagnosis codes to osteoporosis compression fracture,2026-09-17T12:00:00.000Z,OPEN,$24k exposure,Pending,Active risk detected,,OPEN,0,0`;
                      setCsvInputText(sample);
                    }}
                    className="text-[10px] font-mono text-accent hover:underline cursor-pointer"
                  >
                    Paste Sample CSV
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={csvInputText}
                  onChange={(e) => setCsvInputText(e.target.value)}
                  className="w-full p-2.5 rounded bg-background border border-border text-foreground font-mono text-[11px] focus:outline-none focus:border-accent"
                  placeholder="Paste CSV rows here..."
                />
              </div>
            </div>

            <div className="p-4 border-t border-border flex items-center justify-end gap-2 bg-muted/10">
              <button
                type="button"
                onClick={() => setIsCsvImportModalOpen(false)}
                className="px-3 py-1.5 rounded text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 border border-border cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportCsv}
                className="px-4 py-1.5 rounded text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent/90 cursor-pointer shadow-sm"
              >
                Parse &amp; Ingest Claims
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
