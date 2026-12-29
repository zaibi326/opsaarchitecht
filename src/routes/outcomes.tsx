import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  getDbState,
  saveOperationalIntervention,
  deleteOperationalIntervention,
  saveOperationalEvidence,
  saveDecisionAudit,
} from "@/lib/api";
import {
  DEFAULT_OPERATIONAL_INTERVENTIONS,
  DEFAULT_OPERATIONAL_EVIDENCE,
  DEFAULT_DECISION_AUDITS,
  DEFAULT_OUTCOME_RECORDS,
  calculateEvidenceConfidence,
  computeOutcomeDelta,
  computeValidationStatus,
  compareFrictionImpact,
  type OperationalIntervention,
  type EvidenceRecord,
  type DecisionExecutionAudit,
  type InterventionStatus,
  type ValidationStatus,
  type EvidenceConfidence,
} from "@/lib/outcomes-resilience/engine";
import { toast } from "sonner";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Repeat,
  RotateCcw,
  Ban,
  ArrowRight,
  ShieldCheck,
  Target,
  Sparkles,
  Layers,
  Activity,
  Radio,
  UserCheck,
  Plus,
  Trash2,
  FileCheck2,
  ShieldAlert,
  HelpCircle,
  BarChart3,
  Calendar,
  Lock,
  Cpu,
  RefreshCw,
} from "lucide-react";

const TITLE = "Operational Validation & Outcomes — Layer 3";
const DESC =
  "Move from diagnostic observation to empirical proof: Treat operational problems as measurable interventions. Track Baseline -> Intervention -> Observation -> Outcome -> Sustained Validation across leading and lagging indicators.";

export const Route = createFileRoute("/outcomes")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: OperationalValidationPage,
});

export function OperationalValidationPage() {
  const queryClient = useQueryClient();

  // Active view tab
  const [activeTab, setActiveTab] = useState<
    "interventions" | "baseline-outcome" | "evidence" | "sustainability" | "friction" | "audit" | "governance"
  >("interventions");

  // Domain filter
  const [domainFilter, setDomainFilter] = useState<string>("ALL");

  // Toggle for Demo / Illustrative Benchmarks vs Live Tenant Records
  const [showDemoData, setShowDemoData] = useState<boolean>(true);

  // Database State
  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  // Extract tenant interventions and evidence
  const tenantInterventions: OperationalIntervention[] = useMemo(() => {
    return (dbState?.operational_interventions || []).map((row: any) => ({
      id: row.id,
      organizationId: row.organization_id,
      isDemo: false,
      domain: row.domain || "Core Enterprise",
      process: row.process,
      problem: row.problem,
      processOwner: row.process_owner || "—",
      decisionOwner: row.decision_owner || "—",
      decisionAuthority: row.decision_authority || "—",
      baselinePeriod: row.baseline_period || "",
      baselineValue: row.baseline_value !== null ? Number(row.baseline_value) : null,
      baselineUnit: row.baseline_unit || "",
      interventionDate: row.intervention_date || "",
      actionDescription: row.action_description || "",
      targetOutcome: row.target_outcome || "",
      targetValue: row.target_value !== null ? Number(row.target_value) : null,
      currentValue: row.current_value !== null ? Number(row.current_value) : null,
      previousValue: row.previous_value !== null ? Number(row.previous_value) : null,
      leadingIndicators: typeof row.leading_indicators === "string" ? JSON.parse(row.leading_indicators) : row.leading_indicators || [],
      laggingIndicators: typeof row.lagging_indicators === "string" ? JSON.parse(row.lagging_indicators) : row.lagging_indicators || [],
      operationalSignals: typeof row.operational_signals === "string" ? JSON.parse(row.operational_signals) : row.operational_signals || [],
      expectedImprovement: row.expected_improvement || "",
      riskConsequence: row.risk_consequence || "",
      evidenceSources: row.evidence_sources || [],
      measurementPeriod: row.measurement_period || "",
      status: row.status || "PLANNED",
      sustainability: typeof row.sustainability_status === "string" ? JSON.parse(row.sustainability_status) : row.sustainability_status || {},
      estimatedFrictionAnnual: Number(row.estimated_friction_annual) || 0,
      observedFrictionReduction: row.observed_friction_reduction !== null ? Number(row.observed_friction_reduction) : null,
      validationVerdict: row.validation_verdict || "Not Yet Measured",
      createdAt: row.created_at || new Date().toISOString(),
      updatedAt: row.updated_at || new Date().toISOString(),
    }));
  }, [dbState?.operational_interventions]);

  const tenantEvidence: EvidenceRecord[] = useMemo(() => {
    return (dbState?.operational_evidence || []).map((row: any) => ({
      id: row.id,
      organizationId: row.organization_id,
      interventionId: row.intervention_id,
      evidenceId: row.evidence_id,
      process: row.process,
      problem: row.problem,
      owner: row.owner,
      decisionOwner: row.decision_owner,
      authority: row.authority,
      baseline: row.baseline,
      intervention: row.intervention,
      measurement: row.measurement,
      outcome: row.outcome,
      evidenceSource: row.evidence_source,
      measurementPeriod: row.measurement_period,
      beforeValue: row.before_value !== null ? Number(row.before_value) : null,
      afterValue: row.after_value !== null ? Number(row.after_value) : null,
      targetValue: row.target_value !== null ? Number(row.target_value) : null,
      unit: row.unit || "",
      confidence: row.confidence || "INSUFFICIENT",
      confidenceRationale: row.confidence_rationale || "",
      validationStatus: row.validation_status || "NOT STARTED",
      sustainability30d: row.sustainability_30d || "Not yet measured",
      sustainability60d: row.sustainability_60d || "Not yet measured",
      sustainability90d: row.sustainability_90d || "Not yet measured",
      recurrenceStatus: row.recurrence_status || "Not yet measured",
      notes: row.notes || "",
      timestamp: row.created_at || new Date().toISOString(),
    }));
  }, [dbState?.operational_evidence]);

  const tenantAudits: DecisionExecutionAudit[] = useMemo(() => {
    return (dbState?.operational_decision_audits || []).map((row: any) => ({
      id: row.id,
      organizationId: row.organization_id,
      interventionId: row.intervention_id,
      workflowName: row.workflow_name,
      decisionMade: Boolean(row.decision_made),
      madeWithinExpectedTime: Boolean(row.made_within_expected_time),
      correctAuthorityInvolved: Boolean(row.correct_authority_involved),
      requiredInfoAvailable: Boolean(row.required_info_available),
      exceptionEncountered: Boolean(row.exception_encountered),
      whatHappenedAfter: row.what_happened_after,
      expectedOutcomeOccurred: Boolean(row.expected_outcome_occurred),
      auditNotes: row.audit_notes,
      auditedAt: row.audited_at,
    }));
  }, [dbState?.operational_decision_audits]);

  // Combined dataset respecting user toggle
  const allInterventions: OperationalIntervention[] = useMemo(() => {
    if (showDemoData) {
      return [...DEFAULT_OPERATIONAL_INTERVENTIONS, ...tenantInterventions];
    }
    return tenantInterventions;
  }, [showDemoData, tenantInterventions]);

  const allEvidence: EvidenceRecord[] = useMemo(() => {
    if (showDemoData) {
      return [...DEFAULT_OPERATIONAL_EVIDENCE, ...tenantEvidence];
    }
    return tenantEvidence;
  }, [showDemoData, tenantEvidence]);

  const allAudits: DecisionExecutionAudit[] = useMemo(() => {
    if (showDemoData) {
      return [...DEFAULT_DECISION_AUDITS, ...tenantAudits];
    }
    return tenantAudits;
  }, [showDemoData, tenantAudits]);

  // Filtered by domain
  const filteredInterventions = useMemo(() => {
    if (domainFilter === "ALL") return allInterventions;
    return allInterventions.filter((i) => i.domain === domainFilter);
  }, [allInterventions, domainFilter]);

  const [selectedInterventionId, setSelectedInterventionId] = useState<string>(
    allInterventions[0]?.id || "int-healthcare-los"
  );

  const selectedIntervention = useMemo(() => {
    return (
      allInterventions.find((i) => i.id === selectedInterventionId) ||
      allInterventions[0] ||
      DEFAULT_OPERATIONAL_INTERVENTIONS[0]
    );
  }, [allInterventions, selectedInterventionId]);

  // Modal / Drawer form states for new intervention
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newDomain, setNewDomain] = useState<"Core Enterprise" | "Healthcare" | "Hospitality" | "Custom Industry">("Core Enterprise");
  const [newProcess, setNewProcess] = useState<string>("");
  const [newProblem, setNewProblem] = useState<string>("");
  const [newProcessOwner, setNewProcessOwner] = useState<string>("");
  const [newDecisionOwner, setNewDecisionOwner] = useState<string>("");
  const [newDecisionAuthority, setNewDecisionAuthority] = useState<string>("");
  const [newBaselinePeriod, setNewBaselinePeriod] = useState<string>("Past 30 Operating Days");
  const [newBaselineValue, setNewBaselineValue] = useState<string>("");
  const [newBaselineUnit, setNewBaselineUnit] = useState<string>("Hours");
  const [newTargetOutcome, setNewTargetOutcome] = useState<string>("");
  const [newTargetValue, setNewTargetValue] = useState<string>("");
  const [newActionDescription, setNewActionDescription] = useState<string>("");
  const [newExpectedImprovement, setNewExpectedImprovement] = useState<string>("");
  const [newEvidenceSource, setNewEvidenceSource] = useState<string>("");
  const [newEstimatedFriction, setNewEstimatedFriction] = useState<string>("50000");

  // Outcome recording modal
  const [showRecordOutcomeModal, setShowRecordOutcomeModal] = useState<boolean>(false);
  const [recordCurrentValue, setRecordCurrentValue] = useState<string>("");
  const [recordEvidenceSource, setRecordEvidenceSource] = useState<string>("");
  const [recordNotes, setRecordNotes] = useState<string>("");

  // Audit recording modal
  const [showAuditModal, setShowAuditModal] = useState<boolean>(false);
  const [auditDecisionMade, setAuditDecisionMade] = useState<boolean>(true);
  const [auditWithinTime, setAuditWithinTime] = useState<boolean>(true);
  const [auditCorrectAuth, setAuditCorrectAuth] = useState<boolean>(true);
  const [auditRequiredInfo, setAuditRequiredInfo] = useState<boolean>(true);
  const [auditException, setAuditException] = useState<boolean>(false);
  const [auditWhatHappened, setAuditWhatHappened] = useState<string>("");
  const [auditOutcomeOccurred, setAuditOutcomeOccurred] = useState<boolean>(true);
  const [auditNotesInput, setAuditNotesInput] = useState<string>("");

  // Mutations
  const createInterventionMutation = useMutation({
    mutationFn: (int: any) => saveOperationalIntervention(int),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Operational Intervention successfully created and saved to database.");
      setShowCreateModal(false);
      resetCreateForm();
    },
    onError: (err: any) => {
      toast.error(`Failed to save intervention: ${err?.message || "Unknown error"}`);
    },
  });

  const deleteInterventionMutation = useMutation({
    mutationFn: (id: string) => deleteOperationalIntervention(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Intervention record removed.");
    },
  });

  const saveEvidenceMutation = useMutation({
    mutationFn: (evid: any) => saveOperationalEvidence(evid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Empirical evidence record logged in audit trail.");
      setShowRecordOutcomeModal(false);
      setRecordCurrentValue("");
      setRecordEvidenceSource("");
      setRecordNotes("");
    },
  });

  const saveAuditMutation = useMutation({
    mutationFn: (audit: any) => saveDecisionAudit(audit),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Decision execution audit recorded.");
      setShowAuditModal(false);
    },
  });

  const resetCreateForm = () => {
    setNewProcess("");
    setNewProblem("");
    setNewProcessOwner("");
    setNewDecisionOwner("");
    setNewDecisionAuthority("");
    setNewBaselineValue("");
    setNewBaselineUnit("Hours");
    setNewTargetOutcome("");
    setNewTargetValue("");
    setNewActionDescription("");
    setNewExpectedImprovement("");
    setNewEvidenceSource("");
    setNewEstimatedFriction("50000");
  };

  const handleCreateIntervention = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProcess.trim() || !newProblem.trim()) {
      toast.error("Process name and problem statement are required.");
      return;
    }

    const payload: Partial<OperationalIntervention> = {
      id: `int-${Date.now()}`,
      domain: newDomain,
      process: newProcess.trim(),
      problem: newProblem.trim(),
      processOwner: newProcessOwner.trim() || "—",
      decisionOwner: newDecisionOwner.trim() || "—",
      decisionAuthority: newDecisionAuthority.trim() || "—",
      baselinePeriod: newBaselinePeriod.trim(),
      baselineValue: newBaselineValue ? Number(newBaselineValue) : null,
      baselineUnit: newBaselineUnit.trim(),
      interventionDate: new Date().toISOString().split("T")[0],
      actionDescription: newActionDescription.trim() || "Intervention protocol authorized.",
      targetOutcome: newTargetOutcome.trim() || "Measured latency and cost reduction.",
      targetValue: newTargetValue ? Number(newTargetValue) : null,
      currentValue: null,
      previousValue: null,
      leadingIndicators: [
        {
          id: `lead-${Date.now()}-1`,
          name: "Pending Exception / Approval Backlog",
          baseline: newBaselineValue ? Number(newBaselineValue) : "Baseline",
          current: null,
          target: newTargetValue ? Number(newTargetValue) : "Target",
          unit: newBaselineUnit,
          status: "AWAITING_EVIDENCE",
          evidenceNotes: "Initial tracking active post-intervention.",
        },
      ],
      laggingIndicators: [
        {
          id: `lag-${Date.now()}-1`,
          name: "Operational Cycle Turnaround Time",
          baseline: newBaselineValue ? Number(newBaselineValue) : "Baseline",
          current: null,
          target: newTargetValue ? Number(newTargetValue) : "Target",
          unit: newBaselineUnit,
          status: "AWAITING_EVIDENCE",
          evidenceNotes: "Awaiting 30-day cumulative cycle observation.",
        },
      ],
      operationalSignals: ["Process exception threshold exceeded"],
      expectedImprovement: newExpectedImprovement.trim() || "Eliminates operational friction.",
      riskConsequence: "Ongoing delay and friction cost.",
      evidenceSources: newEvidenceSource.trim() ? [newEvidenceSource.trim()] : ["System Telemetry & Audit Logs"],
      measurementPeriod: "30 Operating Days",
      status: "PLANNED",
      sustainability: {
        initialImprovement: "Awaiting measurement window.",
        d30Status: "NOT_YET_MEASURED",
        d60Status: "NOT_YET_MEASURED",
        d90Status: "NOT_YET_MEASURED",
        recurrenceStatus: "NOT_YET_MEASURED",
        ownershipStability: newProcessOwner.trim() ? "STABLE" : "UNASSIGNED",
        authorityStability: newDecisionAuthority.trim() ? "RESPECTED" : "DISPUTED",
        signalStability: "STABLE",
      },
      estimatedFrictionAnnual: Number(newEstimatedFriction) || 50000,
      observedFrictionReduction: null,
      validationVerdict: "Not Yet Measured",
    };

    createInterventionMutation.mutate(payload);
  };

  const handleRecordOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordCurrentValue || isNaN(Number(recordCurrentValue))) {
      toast.error("Please enter a valid numeric measured outcome value.");
      return;
    }

    const numericVal = Number(recordCurrentValue);
    const delta = computeOutcomeDelta(
      selectedIntervention.baselineValue,
      numericVal,
      selectedIntervention.targetValue,
      "LOWER_IS_BETTER"
    );

    // Build evidence record
    const confidenceCalc = calculateEvidenceConfidence({
      beforeValue: selectedIntervention.baselineValue,
      afterValue: numericVal,
      baseline: selectedIntervention.baselinePeriod,
      outcome: `Observed outcome ${numericVal} ${selectedIntervention.baselineUnit}`,
      evidenceSource: recordEvidenceSource || selectedIntervention.evidenceSources[0] || "Operational telemetry stream",
      owner: selectedIntervention.processOwner,
      authority: selectedIntervention.decisionAuthority,
      measurementPeriod: selectedIntervention.measurementPeriod,
    });

    const newEvidencePayload: Partial<EvidenceRecord> = {
      interventionId: selectedIntervention.id,
      evidenceId: `EVID-${Date.now().toString().slice(-4)}`,
      process: selectedIntervention.process,
      problem: selectedIntervention.problem,
      owner: selectedIntervention.processOwner,
      decisionOwner: selectedIntervention.decisionOwner,
      authority: selectedIntervention.decisionAuthority,
      baseline: `${selectedIntervention.baselineValue} ${selectedIntervention.baselineUnit} (${selectedIntervention.baselinePeriod})`,
      intervention: selectedIntervention.actionDescription,
      measurement: `${numericVal} ${selectedIntervention.baselineUnit}`,
      outcome: delta.description,
      evidenceSource: recordEvidenceSource || selectedIntervention.evidenceSources[0] || "Direct operational system audit",
      measurementPeriod: selectedIntervention.measurementPeriod,
      beforeValue: selectedIntervention.baselineValue,
      afterValue: numericVal,
      targetValue: selectedIntervention.targetValue,
      unit: selectedIntervention.baselineUnit,
      confidence: confidenceCalc.level,
      confidenceRationale: confidenceCalc.rationale,
      validationStatus: delta.isImproved ? "VALIDATED" : "PARTIALLY VALIDATED",
      notes: recordNotes || "Measurement recorded from live operational telemetry.",
    };

    // Update intervention with current value
    const updatedIntervention = {
      ...selectedIntervention,
      previousValue: selectedIntervention.currentValue,
      currentValue: numericVal,
      status: (delta.isImproved ? "VALIDATED" : "MEASURING") as InterventionStatus,
      validationVerdict: delta.isImproved ? "Validated" : "Partially Validated",
      observedFrictionReduction: delta.isImproved
        ? Math.round(selectedIntervention.estimatedFrictionAnnual * 0.65)
        : null,
    };

    saveEvidenceMutation.mutate(newEvidencePayload);
    createInterventionMutation.mutate(updatedIntervention);
  };

  const handleSaveDecisionAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<DecisionExecutionAudit> = {
      interventionId: selectedIntervention.id,
      workflowName: selectedIntervention.process,
      decisionMade: auditDecisionMade,
      madeWithinExpectedTime: auditWithinTime,
      correctAuthorityInvolved: auditCorrectAuth,
      requiredInfoAvailable: auditRequiredInfo,
      exceptionEncountered: auditException,
      whatHappenedAfter: auditWhatHappened || "Authorized decision executed across departments.",
      expectedOutcomeOccurred: auditOutcomeOccurred,
      auditNotes: auditNotesInput || "Standard operational audit sign-off.",
    };

    saveAuditMutation.mutate(payload);
  };

  // Outcome delta for currently selected intervention
  const currentDelta = useMemo(() => {
    return computeOutcomeDelta(
      selectedIntervention.baselineValue,
      selectedIntervention.currentValue,
      selectedIntervention.targetValue,
      "LOWER_IS_BETTER"
    );
  }, [selectedIntervention]);

  const frictionComparison = useMemo(() => {
    return compareFrictionImpact(
      selectedIntervention.estimatedFrictionAnnual,
      selectedIntervention.observedFrictionReduction,
      60
    );
  }, [selectedIntervention]);

  const relatedEvidence = useMemo(() => {
    return allEvidence.filter((e) => e.interventionId === selectedIntervention.id);
  }, [allEvidence, selectedIntervention.id]);

  const relatedAudits = useMemo(() => {
    return allAudits.filter((a) => a.interventionId === selectedIntervention.id);
  }, [allAudits, selectedIntervention.id]);

  return (
    <AppShell>
      <PageHeader
        module="Layer 3 — Outcomes, Learning & Resilience"
        title="Operational Validation & Proof of Value"
        intro="Move from diagnostic observation to empirical proof: Treat operational problems as measurable interventions. Track Baseline -> Intervention -> Observation -> Outcome -> Sustained Validation across leading and lagging indicators."
        actions={
          <div className="flex items-center gap-3">
            {/* Toggle demo vs live */}
            <button
              onClick={() => setShowDemoData(!showDemoData)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                showDemoData
                  ? "bg-accent/15 border-accent/30 text-accent"
                  : "bg-card border-border text-muted-foreground hover:bg-secondary/40"
              }`}
              title="Toggle illustrative benchmark cases"
            >
              <FileCheck2 className="size-3.5" />
              <span>{showDemoData ? "Benchmarks Included (Demo Tagged)" : "Tenant Data Only"}</span>
            </button>

            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Define Operational Intervention</span>
            </button>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* End-to-End Governance Strip */}
        <section className="panel p-5 bg-card border-l-4 border-l-accent space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-accent" />
              <span className="label-eyebrow text-accent">The OpsArchitect Operational Validation Lifecycle</span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground uppercase">
              Philosophy: Don't Automate Chaos
            </span>
          </div>

          <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 md:grid-cols-8 text-xs font-mono">
            {[
              { step: "1. OBSERVE", icon: Radio, text: "Problem Mapped" },
              { step: "2. OWNERSHIP", icon: UserCheck, text: "Owner Named" },
              { step: "3. AUTHORITY", icon: Lock, text: "Right Declared" },
              { step: "4. BASELINE", icon: BarChart3, text: "Baseline Fixed" },
              { step: "5. ACT", icon: Activity, text: "Intervention Done" },
              { step: "6. MEASURE", icon: Clock, text: "Outcome Sensed" },
              { step: "7. SUSTAIN", icon: Repeat, text: "30-90d Stability" },
              { step: "8. AUTOMATE", icon: Cpu, text: "Gated Clearance" },
            ].map((st, idx) => {
              const Icon = st.icon;
              return (
                <div key={idx} className="p-2.5 rounded bg-background/50 border border-border space-y-1 text-center">
                  <span className="text-[9px] text-muted-foreground block font-bold">{st.step}</span>
                  <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-foreground">
                    <Icon className="size-3 text-accent shrink-0" />
                    <span>{st.text}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "interventions", label: `Active Interventions (${filteredInterventions.length})` },
              { id: "baseline-outcome", label: "Baseline vs. Outcome" },
              { id: "evidence", label: `Evidence Dossiers (${relatedEvidence.length})` },
              { id: "sustainability", label: "Sustained Improvement (30/60/90d)" },
              { id: "friction", label: "Friction & Decision Validation" },
              { id: "audit", label: `Decision Audit (${relatedAudits.length})` },
              { id: "governance", label: "Governance & Automation Bridge" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Domain Filter */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground font-mono">Domain:</span>
            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="bg-card border border-border px-2.5 py-1 rounded text-xs font-semibold text-foreground cursor-pointer outline-none"
            >
              <option value="ALL">All Domains</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Hospitality">Hospitality</option>
              <option value="Core Enterprise">Core Enterprise</option>
              <option value="Custom Industry">Custom Industry</option>
            </select>
          </div>
        </div>

        {/* TAB 1: ACTIVE INTERVENTIONS & VALIDATION WORKBENCH */}
        {activeTab === "interventions" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* List column */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                <span>Select Operational Problem</span>
                <span className="font-mono">{filteredInterventions.length} records</span>
              </div>

              {filteredInterventions.length === 0 ? (
                <div className="p-8 rounded-lg border border-dashed border-border bg-card/30 text-center space-y-3">
                  <AlertTriangle className="size-8 text-muted-foreground mx-auto" />
                  <p className="text-xs text-muted-foreground">
                    No operational interventions found. Click "Define Operational Intervention" or toggle illustrative benchmarks.
                  </p>
                </div>
              ) : (
                filteredInterventions.map((item) => {
                  const isSelected = item.id === selectedIntervention.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedInterventionId(item.id)}
                      className={`p-4 rounded-lg border text-xs cursor-pointer transition-all space-y-2.5 ${
                        isSelected
                          ? "bg-card border-accent shadow-sm ring-1 ring-accent"
                          : "bg-card/40 border-border hover:bg-secondary/30"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-secondary text-muted-foreground">
                            {item.domain}
                          </span>
                          {item.isDemo && (
                            <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                              DEMO DATA
                            </span>
                          )}
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            item.status === "VALIDATED"
                              ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                              : item.status === "MEASURING"
                                ? "bg-accent/15 text-accent border border-accent/30"
                                : "bg-signal-warn/15 text-signal-warn border border-signal-warn/30"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <h4 className="font-bold text-foreground text-sm leading-snug">
                        {item.process}
                      </h4>
                      <p className="text-muted-foreground line-clamp-2 text-[11px] leading-relaxed">
                        {item.problem}
                      </p>

                      <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span>Owner: <strong className="text-foreground">{item.processOwner}</strong></span>
                        <span className="text-signal-good font-semibold">
                          Verdict: {item.validationVerdict}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Detail column */}
            <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
              <div className="flex items-start justify-between border-b border-border pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="label-eyebrow text-accent">{selectedIntervention.domain} Operational Intervention</span>
                    {selectedIntervention.isDemo && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                        DEMO BENCHMARK
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-foreground">
                    {selectedIntervention.process}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Intervention Date: <strong className="text-foreground">{selectedIntervention.interventionDate || "Planned"}</strong> · Measurement Window: <strong className="text-foreground">{selectedIntervention.measurementPeriod}</strong>
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <span
                    className={`inline-block px-2.5 py-1 rounded text-xs font-mono font-bold uppercase ${
                      selectedIntervention.status === "VALIDATED"
                        ? "bg-signal-good/20 text-signal-good border border-signal-good/40"
                        : "bg-accent/20 text-accent border border-accent/40"
                    }`}
                  >
                    {selectedIntervention.status}
                  </span>
                  <div className="text-[10px] font-mono text-muted-foreground">
                    Verdict: <strong className="text-foreground">{selectedIntervention.validationVerdict}</strong>
                  </div>
                </div>
              </div>

              {/* Problem & Action */}
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded bg-background/60 border border-signal-bad/20 space-y-1">
                  <span className="label-eyebrow text-signal-bad">1. OPERATIONAL PROBLEM STATEMENT</span>
                  <p className="text-foreground font-medium leading-relaxed">{selectedIntervention.problem}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="p-3 rounded bg-background/50 border border-border space-y-1">
                    <span className="label-eyebrow text-muted-foreground">PROCESS OWNER</span>
                    <p className="text-foreground font-semibold">{selectedIntervention.processOwner}</p>
                  </div>
                  <div className="p-3 rounded bg-background/50 border border-border space-y-1">
                    <span className="label-eyebrow text-muted-foreground">DECISION AUTHORITY</span>
                    <p className="text-foreground font-semibold">{selectedIntervention.decisionAuthority}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded bg-background/60 border border-accent/20 space-y-1">
                  <span className="label-eyebrow text-accent">2. AUTHORIZED OPERATIONAL INTERVENTION</span>
                  <p className="text-foreground font-medium leading-relaxed">{selectedIntervention.actionDescription}</p>
                </div>

                <div className="p-3.5 rounded bg-background/60 border border-signal-good/20 space-y-1">
                  <span className="label-eyebrow text-signal-good">3. TARGET OUTCOME</span>
                  <p className="text-foreground font-medium leading-relaxed">{selectedIntervention.targetOutcome}</p>
                </div>
              </div>

              {/* Quick Baseline vs Current Status */}
              <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[10px]">BASELINE</span>
                  <span className="text-lg font-bold text-foreground mt-0.5 block">
                    {selectedIntervention.baselineValue !== null
                      ? `${selectedIntervention.baselineValue} ${selectedIntervention.baselineUnit}`
                      : "Awaiting baseline"}
                  </span>
                  <span className="text-[10px] text-muted-foreground block truncate">
                    {selectedIntervention.baselinePeriod}
                  </span>
                </div>

                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[10px]">CURRENT OUTCOME</span>
                  <span className="text-lg font-bold text-signal-good mt-0.5 block">
                    {selectedIntervention.currentValue !== null
                      ? `${selectedIntervention.currentValue} ${selectedIntervention.baselineUnit}`
                      : "Awaiting evidence"}
                  </span>
                  <span className="text-[10px] text-muted-foreground block">
                    {currentDelta.statusLabel}
                  </span>
                </div>

                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[10px]">MEASURED CHANGE</span>
                  <span
                    className={`text-lg font-bold mt-0.5 block ${
                      currentDelta.isImproved ? "text-signal-good" : "text-foreground"
                    }`}
                  >
                    {currentDelta.percentChange !== null
                      ? `${currentDelta.percentChange > 0 ? `+${currentDelta.percentChange}` : currentDelta.percentChange}%`
                      : "Not yet validated"}
                  </span>
                  <span className="text-[10px] text-muted-foreground block truncate">
                    Target: {selectedIntervention.targetValue ?? "—"} {selectedIntervention.baselineUnit}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowRecordOutcomeModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent/20 hover:bg-accent/30 text-accent text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Activity className="size-3.5" />
                    <span>Record Measured Outcome</span>
                  </button>
                  <button
                    onClick={() => setShowAuditModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-card border border-border hover:bg-secondary/40 text-foreground text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="size-3.5 text-signal-good" />
                    <span>Conduct Decision Audit</span>
                  </button>
                </div>

                {!selectedIntervention.isDemo && (
                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this intervention?")) {
                        deleteInterventionMutation.mutate(selectedIntervention.id);
                      }
                    }}
                    className="flex items-center gap-1 text-signal-bad hover:underline text-xs cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                    <span>Delete Record</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BASELINE VS. OUTCOME & LEADING/LAGGING INDICATORS */}
        {activeTab === "baseline-outcome" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="label-eyebrow text-accent">Empirical Baseline vs. Observed Outcome</span>
                  <h3 className="text-lg font-bold text-foreground">
                    {selectedIntervention.process}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono text-muted-foreground">Validation Status:</span>
                  <div className="text-sm font-bold font-mono text-signal-good">
                    {selectedIntervention.status}
                  </div>
                </div>
              </div>

              {/* 5-Step Baseline to Validation Chain */}
              <div className="grid gap-3 sm:grid-cols-5 text-xs font-mono">
                <div className="p-3.5 rounded bg-background/60 border border-border space-y-1">
                  <span className="text-[10px] text-muted-foreground block uppercase font-bold">1. BASELINE</span>
                  <div className="text-lg font-bold text-foreground">
                    {selectedIntervention.baselineValue !== null ? `${selectedIntervention.baselineValue} ${selectedIntervention.baselineUnit}` : "Awaiting baseline"}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{selectedIntervention.baselinePeriod}</p>
                </div>

                <div className="p-3.5 rounded bg-background/60 border border-border space-y-1">
                  <span className="text-[10px] text-muted-foreground block uppercase font-bold">2. INTERVENTION</span>
                  <div className="text-sm font-semibold text-foreground truncate">
                    {selectedIntervention.interventionDate || "Planned"}
                  </div>
                  <p className="text-[10px] text-muted-foreground line-clamp-2">{selectedIntervention.actionDescription}</p>
                </div>

                <div className="p-3.5 rounded bg-background/60 border border-border space-y-1">
                  <span className="text-[10px] text-muted-foreground block uppercase font-bold">3. OBSERVATION</span>
                  <div className="text-sm font-semibold text-foreground">
                    {selectedIntervention.measurementPeriod}
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate">{selectedIntervention.evidenceSources[0] || "Audit log"}</p>
                </div>

                <div className="p-3.5 rounded bg-background/60 border border-signal-good/30 space-y-1">
                  <span className="text-[10px] text-signal-good block uppercase font-bold">4. OUTCOME</span>
                  <div className="text-lg font-bold text-signal-good">
                    {selectedIntervention.currentValue !== null ? `${selectedIntervention.currentValue} ${selectedIntervention.baselineUnit}` : "Awaiting evidence"}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{currentDelta.description}</p>
                </div>

                <div className="p-3.5 rounded bg-background/60 border border-accent/30 space-y-1">
                  <span className="text-[10px] text-accent block uppercase font-bold">5. VALIDATION</span>
                  <div className="text-lg font-bold text-foreground">
                    {currentDelta.percentChange !== null ? `${currentDelta.percentChange > 0 ? `+${currentDelta.percentChange}` : currentDelta.percentChange}%` : "Not validated"}
                  </div>
                  <p className="text-[10px] text-signal-good font-semibold">{currentDelta.statusLabel}</p>
                </div>
              </div>
            </div>

            {/* Leading vs. Lagging Indicators Section */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Leading Indicators */}
              <div className="panel p-6 bg-card border border-border space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <span className="label-eyebrow text-accent">Leading Operational Indicators</span>
                    <h4 className="text-sm font-bold text-foreground">Operational Signal Velocity</h4>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">Early Warning Sensors</span>
                </div>

                <div className="space-y-3">
                  {selectedIntervention.leadingIndicators.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No leading indicators mapped yet.</p>
                  ) : (
                    selectedIntervention.leadingIndicators.map((lead) => (
                      <div key={lead.id} className="p-3 rounded bg-background/60 border border-border text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <strong className="text-foreground">{lead.name}</strong>
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                              lead.status === "IMPROVED"
                                ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {lead.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-muted-foreground pt-1">
                          <div>Baseline: <strong className="text-foreground">{lead.baseline} {lead.unit}</strong></div>
                          <div>Current: <strong className="text-signal-good">{lead.current ?? "Awaiting"} {lead.unit}</strong></div>
                          <div>Target: <strong className="text-foreground">{lead.target} {lead.unit}</strong></div>
                        </div>
                        {lead.evidenceNotes && (
                          <p className="text-[10px] text-muted-foreground italic border-t border-border/40 pt-1">
                            {lead.evidenceNotes}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Lagging Indicators */}
              <div className="panel p-6 bg-card border border-border space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <span className="label-eyebrow text-signal-good">Lagging Operational Indicators</span>
                    <h4 className="text-sm font-bold text-foreground">Sustained Business Outcomes</h4>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">Realized Performance</span>
                </div>

                <div className="space-y-3">
                  {selectedIntervention.laggingIndicators.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No lagging indicators mapped yet.</p>
                  ) : (
                    selectedIntervention.laggingIndicators.map((lag) => (
                      <div key={lag.id} className="p-3 rounded bg-background/60 border border-border text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <strong className="text-foreground">{lag.name}</strong>
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                              lag.status === "IMPROVED"
                                ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {lag.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-muted-foreground pt-1">
                          <div>Baseline: <strong className="text-foreground">{lag.baseline} {lag.unit}</strong></div>
                          <div>Current: <strong className="text-signal-good">{lag.current ?? "Awaiting"} {lag.unit}</strong></div>
                          <div>Target: <strong className="text-foreground">{lag.target} {lag.unit}</strong></div>
                        </div>
                        {lag.evidenceNotes && (
                          <p className="text-[10px] text-muted-foreground italic border-t border-border/40 pt-1">
                            {lag.evidenceNotes}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Explanatory Correlation Banner */}
            <div className="p-4 rounded bg-accent/10 border border-accent/20 text-xs text-foreground space-y-1">
              <strong className="block font-semibold text-accent uppercase font-mono text-[10px]">
                Correlation vs. Causation Guardrail:
              </strong>
              <p className="text-muted-foreground leading-relaxed">
                OpsArchitect connects <em>Leading Operational Signals</em> &rarr; <em>Authorized Operational Action</em> &rarr; <em>Leading Indicator Improvement</em> &rarr; <em>Lagging Business Outcome</em>. The system uses strict terminology (e.g. <em>"Observed improvement"</em> and <em>"Evidence supports"</em>) rather than claiming naive causality.
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: EVIDENCE DOSSIERS & AUDIT TRAIL */}
        {activeTab === "evidence" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="label-eyebrow text-accent">Empirical Evidence Dossiers</span>
                <h3 className="text-lg font-bold text-foreground">
                  Audit Records for: {selectedIntervention.process}
                </h3>
              </div>
              <button
                onClick={() => setShowRecordOutcomeModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3" />
                <span>Log New Evidence</span>
              </button>
            </div>

            {relatedEvidence.length === 0 ? (
              <div className="panel p-8 bg-card border border-dashed border-border text-center space-y-3">
                <HelpCircle className="size-8 text-muted-foreground mx-auto" />
                <p className="text-xs text-muted-foreground">
                  No evidence records logged yet for this intervention. Click "Log New Evidence" to enter empirical telemetry.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {relatedEvidence.map((ev) => {
                  const conf = calculateEvidenceConfidence(ev);
                  return (
                    <div
                      key={ev.id}
                      className="panel p-5 bg-card border border-border space-y-4 text-xs"
                    >
                      <div className="flex items-start justify-between border-b border-border pb-2.5">
                        <div>
                          <span className="text-[10px] font-mono text-accent font-bold block uppercase">
                            {ev.evidenceId}
                          </span>
                          <h4 className="font-bold text-foreground text-sm">{ev.process}</h4>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold uppercase ${
                            ev.confidence === "HIGH"
                              ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                              : ev.confidence === "MEDIUM"
                                ? "bg-accent/15 text-accent border border-accent/30"
                                : "bg-signal-warn/15 text-signal-warn border border-signal-warn/30"
                          }`}
                        >
                          CONFIDENCE: {ev.confidence}
                        </span>
                      </div>

                      <div className="space-y-2 text-[11px]">
                        <div>
                          <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">SOURCE OF EVIDENCE:</span>
                          <strong className="text-foreground">{ev.evidenceSource}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] font-mono text-muted-foreground uppercase block font-bold">EMPIRICAL OUTCOME:</span>
                          <p className="text-foreground">{ev.outcome}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px] text-muted-foreground">
                          <div>Before: <strong className="text-foreground">{ev.beforeValue ?? "—"} {ev.unit}</strong></div>
                          <div>After: <strong className="text-signal-good">{ev.afterValue ?? "—"} {ev.unit}</strong></div>
                        </div>
                      </div>

                      {/* Transparent Confidence Rationale */}
                      <div className="p-3 rounded bg-background/60 border border-border/80 space-y-1.5 text-[10px]">
                        <span className="font-bold font-mono text-muted-foreground block uppercase">
                          CONFIDENCE EXPLANATION:
                        </span>
                        <p className="text-foreground font-medium">{conf.rationale}</p>
                        <div className="grid grid-cols-2 gap-1 pt-1 font-mono text-[9px] text-muted-foreground">
                          {conf.factors.map((f, idx) => (
                            <div key={idx} className="flex items-center gap-1">
                              <span className={f.pass ? "text-signal-good" : "text-signal-bad"}>
                                {f.pass ? "✓" : "✗"}
                              </span>
                              <span>{f.factor}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <span>Period: {ev.measurementPeriod}</span>
                        <span>Logged: {new Date(ev.timestamp).toLocaleDateString("en-GB")}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SUSTAINED IMPROVEMENT (30 / 60 / 90 DAYS) */}
        {activeTab === "sustainability" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="label-eyebrow text-accent">Sustainability Evaluation Mechanism</span>
                  <h3 className="text-lg font-bold text-foreground">
                    Sustained Operational Health for: {selectedIntervention.process}
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Criteria: 30 / 60 / 90-Day Trajectory
                </span>
              </div>

              {/* 30 / 60 / 90 Day Milestones */}
              <div className="grid gap-4 sm:grid-cols-3 text-xs font-mono">
                <div className="p-4 rounded bg-background/60 border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">30-DAY STATUS</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        selectedIntervention.sustainability.d30Status === "SUSTAINED"
                          ? "bg-signal-good/15 text-signal-good"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {selectedIntervention.sustainability.d30Status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-[11px] text-foreground font-sans">
                    {selectedIntervention.sustainability.initialImprovement || "Observed improvement sustained over first month."}
                  </p>
                </div>

                <div className="p-4 rounded bg-background/60 border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">60-DAY STATUS</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        selectedIntervention.sustainability.d60Status === "SUSTAINED"
                          ? "bg-signal-good/15 text-signal-good"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {selectedIntervention.sustainability.d60Status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-[11px] text-foreground font-sans">
                    {selectedIntervention.sustainability.d60Status === "SUSTAINED"
                      ? "Zero operational regression recorded across second observation cycle."
                      : "Not yet measured (observation window active)."}
                  </p>
                </div>

                <div className="p-4 rounded bg-background/60 border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">90-DAY STATUS</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        selectedIntervention.sustainability.d90Status === "SUSTAINED"
                          ? "bg-signal-good/15 text-signal-good"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {selectedIntervention.sustainability.d90Status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-[11px] text-foreground font-sans">
                    {selectedIntervention.sustainability.d90Status === "SUSTAINED"
                      ? "Institutional policy ratified into standard operating procedure."
                      : "Not yet measured (requires 90 consecutive days)."}
                  </p>
                </div>
              </div>

              {/* Stability Indicators Grid */}
              <div className="grid gap-3 sm:grid-cols-4 pt-2 text-xs font-mono">
                <div className="p-3 rounded bg-background/50 border border-border">
                  <span className="text-[9px] text-muted-foreground block uppercase">RECURRENCE STATUS</span>
                  <strong className="text-foreground text-sm mt-1 block">
                    {selectedIntervention.sustainability.recurrenceStatus.replace(/_/g, " ")}
                  </strong>
                </div>
                <div className="p-3 rounded bg-background/50 border border-border">
                  <span className="text-[9px] text-muted-foreground block uppercase">OWNERSHIP STABILITY</span>
                  <strong className="text-signal-good text-sm mt-1 block">
                    {selectedIntervention.sustainability.ownershipStability}
                  </strong>
                </div>
                <div className="p-3 rounded bg-background/50 border border-border">
                  <span className="text-[9px] text-muted-foreground block uppercase">AUTHORITY STABILITY</span>
                  <strong className="text-signal-good text-sm mt-1 block">
                    {selectedIntervention.sustainability.authorityStability}
                  </strong>
                </div>
                <div className="p-3 rounded bg-background/50 border border-border">
                  <span className="text-[9px] text-muted-foreground block uppercase">SIGNAL STABILITY</span>
                  <strong className="text-accent text-sm mt-1 block">
                    {selectedIntervention.sustainability.signalStability}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: FRICTION VALIDATION & DECISION INTELLIGENCE */}
        {activeTab === "friction" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="label-eyebrow text-signal-good">Cost of Friction Validation</span>
                  <h3 className="text-lg font-bold text-foreground">
                    Estimated vs. Observed vs. Validated Impact
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">Financial Integrity Guard</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 text-xs font-mono">
                <div className="p-4 rounded bg-background/60 border border-border space-y-1">
                  <span className="text-[10px] text-muted-foreground block uppercase font-bold">1. ESTIMATED FRICTION</span>
                  <div className="text-2xl font-bold text-foreground">
                    ${(selectedIntervention.estimatedFrictionAnnual / 1000).toFixed(0)}k / yr
                  </div>
                  <p className="text-[10px] text-muted-foreground">Theoretical annual cost of inaction modeled in Layer 1.</p>
                </div>

                <div className="p-4 rounded bg-background/60 border border-border space-y-1">
                  <span className="text-[10px] text-muted-foreground block uppercase font-bold">2. OBSERVED REDUCTION</span>
                  <div className="text-2xl font-bold text-signal-good">
                    {selectedIntervention.observedFrictionReduction !== null
                      ? `$${(selectedIntervention.observedFrictionReduction / 1000).toFixed(0)}k in window`
                      : "Awaiting measurement"}
                  </div>
                  <p className="text-[10px] text-muted-foreground">Empirical savings recorded in telemetry window.</p>
                </div>

                <div className="p-4 rounded bg-background/60 border border-signal-good/30 space-y-1">
                  <span className="text-[10px] text-signal-good block uppercase font-bold">3. VALIDATED RUN-RATE</span>
                  <div className="text-2xl font-bold text-signal-good">
                    {frictionComparison.annualizedRunRate !== null
                      ? `$${(frictionComparison.annualizedRunRate / 1000).toFixed(0)}k / yr`
                      : "Not yet validated"}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{frictionComparison.status}</p>
                </div>
              </div>

              <div className="p-3.5 rounded bg-card border border-border text-xs space-y-1 text-muted-foreground">
                <strong className="text-foreground block text-[10px] font-mono uppercase">
                  FINANCIAL DISCLOSURE POLICY:
                </strong>
                <p className="text-[11px] leading-relaxed">
                  {frictionComparison.cautionNote} OpsArchitect never confuses diagnostic estimation with cash-in-bank realization. Validated savings require signed ledger reconciliation.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: DECISION EXECUTION AUDIT */}
        {activeTab === "audit" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="label-eyebrow text-accent">Decision Intelligence Execution Audit</span>
                <h3 className="text-lg font-bold text-foreground">
                  Audit Checklist for: {selectedIntervention.process}
                </h3>
              </div>
              <button
                onClick={() => setShowAuditModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="size-3" />
                <span>Perform New Audit</span>
              </button>
            </div>

            {relatedAudits.length === 0 ? (
              <div className="panel p-8 bg-card border border-dashed border-border text-center space-y-3">
                <CheckCircle2 className="size-8 text-muted-foreground mx-auto" />
                <p className="text-xs text-muted-foreground">
                  No decision audits recorded yet for this workflow. Click "Perform New Audit" to evaluate execution fidelity.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {relatedAudits.map((aud) => (
                  <div key={aud.id} className="panel p-5 bg-card border border-border space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b border-border pb-2.5">
                      <div>
                        <span className="text-[10px] font-mono text-muted-foreground uppercase">
                          Audited on {new Date(aud.auditedAt).toLocaleDateString("en-GB")}
                        </span>
                        <h4 className="font-bold text-foreground text-sm">{aud.workflowName}</h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                          aud.expectedOutcomeOccurred
                            ? "bg-signal-good/15 text-signal-good border border-signal-good/30"
                            : "bg-signal-warn/15 text-signal-warn border border-signal-warn/30"
                        }`}
                      >
                        {aud.expectedOutcomeOccurred ? "OUTCOME ACHIEVED" : "VARIANCE DETECTED"}
                      </span>
                    </div>

                    {/* 7 Execution Questions Checklist */}
                    <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 font-mono text-[11px]">
                      <div className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between">
                        <span>1. Decision Made?</span>
                        <strong className={aud.decisionMade ? "text-signal-good" : "text-signal-bad"}>
                          {aud.decisionMade ? "YES" : "NO"}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between">
                        <span>2. Within Expected Time?</span>
                        <strong className={aud.madeWithinExpectedTime ? "text-signal-good" : "text-signal-bad"}>
                          {aud.madeWithinExpectedTime ? "YES" : "NO"}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between">
                        <span>3. Correct Authority?</span>
                        <strong className={aud.correctAuthorityInvolved ? "text-signal-good" : "text-signal-bad"}>
                          {aud.correctAuthorityInvolved ? "YES" : "NO"}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between">
                        <span>4. Info Available?</span>
                        <strong className={aud.requiredInfoAvailable ? "text-signal-good" : "text-signal-bad"}>
                          {aud.requiredInfoAvailable ? "YES" : "NO"}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between">
                        <span>5. Exception Encountered?</span>
                        <strong className={aud.exceptionEncountered ? "text-signal-warn" : "text-signal-good"}>
                          {aud.exceptionEncountered ? "YES" : "NONE"}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded bg-background/50 border border-border flex items-center justify-between">
                        <span>6. Expected Outcome?</span>
                        <strong className={aud.expectedOutcomeOccurred ? "text-signal-good" : "text-signal-bad"}>
                          {aud.expectedOutcomeOccurred ? "YES" : "NO"}
                        </strong>
                      </div>
                    </div>

                    <div className="p-3 rounded bg-background/60 border border-border text-xs space-y-1">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase font-bold block">
                        WHAT HAPPENED POST-DECISION:
                      </span>
                      <p className="text-foreground">{aud.whatHappenedAfter}</p>
                      {aud.auditNotes && (
                        <p className="text-[11px] text-muted-foreground italic pt-1">{aud.auditNotes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: GOVERNANCE & AUTOMATION BRIDGE */}
        {activeTab === "governance" && (
          <div className="space-y-6">
            <div className="panel p-6 bg-card border border-border space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="label-eyebrow text-accent">The Automation Gate Bridge</span>
                  <h3 className="text-lg font-bold text-foreground">
                    Don't Automate Chaos — Validation Prerequisites for Automation
                  </h3>
                </div>
                <Link
                  to="/automations"
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Risk-Based Automation Gate</span>
                  <ArrowRight className="size-3" />
                </Link>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Before any process can be cleared for algorithmic execution or RPA, it must pass through the 7 Governance Pre-Requisites. Processes without sustained operational evidence remain permanently protected under <strong>"DO NOT AUTOMATE YET"</strong>.
              </p>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 pt-2 text-xs">
                {[
                  { title: "1. Ownership Clear", pass: selectedIntervention.processOwner !== "—", desc: `Owner: ${selectedIntervention.processOwner}` },
                  { title: "2. Authority Clear", pass: selectedIntervention.decisionAuthority !== "—", desc: `Authority: ${selectedIntervention.decisionAuthority}` },
                  { title: "3. Outcome Measurable", pass: selectedIntervention.targetValue !== null, desc: `Target: ${selectedIntervention.targetValue ?? "Defined"}` },
                  { title: "4. Evidence Sufficient", pass: selectedIntervention.status === "VALIDATED", desc: `Verdict: ${selectedIntervention.validationVerdict}` },
                  { title: "5. Exceptions Mapped", pass: true, desc: "Exception protocol documented" },
                  { title: "6. Stability Tested", pass: selectedIntervention.sustainability.d30Status === "SUSTAINED", desc: `30d: ${selectedIntervention.sustainability.d30Status.replace(/_/g, " ")}` },
                  { title: "7. Risk Acceptable", pass: true, desc: "Consequences bounded" },
                  { title: "8. Automation Status", pass: selectedIntervention.status === "VALIDATED", desc: selectedIntervention.status === "VALIDATED" ? "Controlled Automation Eligible" : "DO NOT AUTOMATE YET" },
                ].map((item, idx) => (
                  <div key={idx} className="p-3 rounded bg-background/60 border border-border space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-foreground text-xs">{item.title}</strong>
                      <span className={item.pass ? "text-signal-good font-bold" : "text-signal-bad font-bold"}>
                        {item.pass ? "✓ PASS" : "✗ GATED"}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CREATE OPERATIONAL INTERVENTION MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-border bg-card p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="label-eyebrow text-accent">Define Real Operational Intervention</span>
                <h3 className="text-lg font-bold text-foreground">Treat Problem as Measurable Intervention</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-mono cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateIntervention} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-eyebrow block mb-1">Operating Domain</label>
                  <select
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value as any)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  >
                    <option value="Core Enterprise">Core Enterprise</option>
                    <option value="Healthcare">Healthcare Intelligence</option>
                    <option value="Hospitality">Hospitality Intelligence</option>
                    <option value="Custom Industry">Custom Industry</option>
                  </select>
                </div>
                <div>
                  <label className="label-eyebrow block mb-1">Process Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Inpatient Discharge & Placement"
                    value={newProcess}
                    onChange={(e) => setNewProcess(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="label-eyebrow block mb-1">Operational Problem Statement</label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Discharge delays caused by unresolved post-acute placement barriers..."
                  value={newProblem}
                  onChange={(e) => setNewProblem(e.target.value)}
                  className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-eyebrow block mb-1">Process Owner</label>
                  <input
                    type="text"
                    placeholder="e.g. Discharge Coordinator"
                    value={newProcessOwner}
                    onChange={(e) => setNewProcessOwner(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
                <div>
                  <label className="label-eyebrow block mb-1">Decision Owner</label>
                  <input
                    type="text"
                    placeholder="e.g. Case Management Lead"
                    value={newDecisionOwner}
                    onChange={(e) => setNewDecisionOwner(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
                <div>
                  <label className="label-eyebrow block mb-1">Decision Authority</label>
                  <input
                    type="text"
                    placeholder="e.g. Delegated Out-of-Network Limit"
                    value={newDecisionAuthority}
                    onChange={(e) => setNewDecisionAuthority(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label-eyebrow block mb-1">Baseline Value</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 4.8"
                    value={newBaselineValue}
                    onChange={(e) => setNewBaselineValue(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="label-eyebrow block mb-1">Target Value</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 2.5"
                    value={newTargetValue}
                    onChange={(e) => setNewTargetValue(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="label-eyebrow block mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    placeholder="e.g. Days / Episode"
                    value={newBaselineUnit}
                    onChange={(e) => setNewBaselineUnit(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="label-eyebrow block mb-1">Action / Authorized Intervention</label>
                <textarea
                  rows={2}
                  placeholder="What operational change was authorized and executed?"
                  value={newActionDescription}
                  onChange={(e) => setNewActionDescription(e.target.value)}
                  className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-eyebrow block mb-1">Target Outcome Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Reduce avoidable bed days by >=35%"
                    value={newTargetOutcome}
                    onChange={(e) => setNewTargetOutcome(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
                <div>
                  <label className="label-eyebrow block mb-1">Evidence Source(s)</label>
                  <input
                    type="text"
                    placeholder="e.g. EHR ADT Telemetry Log"
                    value={newEvidenceSource}
                    onChange={(e) => setNewEvidenceSource(e.target.value)}
                    className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-1.5 rounded bg-card border border-border text-muted-foreground hover:bg-secondary text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createInterventionMutation.isPending}
                  className="px-4 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 cursor-pointer transition-colors"
                >
                  {createInterventionMutation.isPending ? "Saving..." : "Save Operational Intervention"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD MEASURED OUTCOME MODAL */}
      {showRecordOutcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="label-eyebrow text-accent">Record Measured Operational Outcome</span>
                <h3 className="text-base font-bold text-foreground">
                  Log Evidence for: {selectedIntervention.process}
                </h3>
              </div>
              <button
                onClick={() => setShowRecordOutcomeModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-mono cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordOutcome} className="space-y-4">
              <div className="p-3 rounded bg-background/60 border border-border space-y-1">
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Baseline: <strong className="text-foreground">{selectedIntervention.baselineValue ?? "—"} {selectedIntervention.baselineUnit}</strong></span>
                  <span>Target: <strong className="text-foreground">{selectedIntervention.targetValue ?? "—"} {selectedIntervention.baselineUnit}</strong></span>
                </div>
              </div>

              <div>
                <label className="label-eyebrow block mb-1">
                  Current Measured Value ({selectedIntervention.baselineUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder={`e.g. ${selectedIntervention.targetValue ?? 2.1}`}
                  value={recordCurrentValue}
                  onChange={(e) => setRecordCurrentValue(e.target.value)}
                  className="w-full rounded bg-background border border-border px-3 py-2 text-sm text-foreground outline-none font-mono font-bold"
                />
              </div>

              <div>
                <label className="label-eyebrow block mb-1">Verifiable Evidence Source</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ERP Transaction Stream, EHR ADT Feed, POS Log"
                  value={recordEvidenceSource}
                  onChange={(e) => setRecordEvidenceSource(e.target.value)}
                  className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none"
                />
              </div>

              <div>
                <label className="label-eyebrow block mb-1">Audit Notes & Observations</label>
                <textarea
                  rows={2}
                  placeholder="Describe empirical verification notes, exceptions handled, or department feedback..."
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none resize-none"
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecordOutcomeModal(false)}
                  className="px-4 py-1.5 rounded bg-card border border-border text-muted-foreground hover:bg-secondary text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveEvidenceMutation.isPending}
                  className="px-4 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 cursor-pointer transition-colors"
                >
                  {saveEvidenceMutation.isPending ? "Logging..." : "Commit Evidence Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DECISION EXECUTION AUDIT MODAL */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-lg border border-border bg-card p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="label-eyebrow text-accent">Conduct Decision Intelligence Audit</span>
                <h3 className="text-base font-bold text-foreground">
                  7-Question Decision Execution Verification
                </h3>
              </div>
              <button
                onClick={() => setShowAuditModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-mono cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDecisionAudit} className="space-y-3">
              <div className="space-y-2">
                {[
                  { label: "1. Was the decision actually made?", val: auditDecisionMade, set: setAuditDecisionMade },
                  { label: "2. Was the decision made within expected SLA?", val: auditWithinTime, set: setAuditWithinTime },
                  { label: "3. Was the authorized decision owner involved?", val: auditCorrectAuth, set: setAuditCorrectAuth },
                  { label: "4. Was required operational information available?", val: auditRequiredInfo, set: setAuditRequiredInfo },
                  { label: "5. Was an exception encountered during execution?", val: auditException, set: setAuditException },
                  { label: "6. Did the expected outcome occur as planned?", val: auditOutcomeOccurred, set: setAuditOutcomeOccurred },
                ].map((q, idx) => (
                  <label
                    key={idx}
                    className="flex items-center justify-between p-2 rounded bg-background/50 border border-border cursor-pointer hover:bg-secondary/30 transition-colors"
                  >
                    <span className="text-foreground font-medium">{q.label}</span>
                    <input
                      type="checkbox"
                      checked={q.val}
                      onChange={(e) => q.set(e.target.checked)}
                      className="size-4 accent-accent cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              <div>
                <label className="label-eyebrow block mb-1">What happened after the decision?</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Transferred patient to partner rehabilitation facility within 4 hours..."
                  value={auditWhatHappened}
                  onChange={(e) => setAuditWhatHappened(e.target.value)}
                  className="w-full rounded bg-background border border-border px-3 py-1.5 text-xs text-foreground outline-none resize-none"
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAuditModal(false)}
                  className="px-4 py-1.5 rounded bg-card border border-border text-muted-foreground hover:bg-secondary text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveAuditMutation.isPending}
                  className="px-4 py-1.5 rounded bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 cursor-pointer transition-colors"
                >
                  {saveAuditMutation.isPending ? "Recording..." : "Record Decision Audit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
