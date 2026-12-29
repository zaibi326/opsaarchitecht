// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  getDbState,
  saveOwnershipRow,
  addOwnershipRow,
  deleteOwnershipRow,
  saveOperationalFinding,
} from "@/lib/api";
import { ownershipIssueLabel, type OwnershipRow } from "@/lib/ops-data";
import {
  findResilienceSignalsForRole,
  findResilienceSignalsForProcess,
  getDependencyTypeLabel,
} from "@/lib/outcomes-resilience/engine";
import { LifeBuoy, ArrowRight, ShieldAlert, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const TITLE = "Ownership Engine — OpsArchitect AI";
const DESC =
  "Process, decision, data, KPI and AI ownership for every workflow step, with accountability gaps flagged.";

export const Route = createFileRoute("/ownership")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Ownership,
});

const issueStyle: Record<string, string> = {
  none: "text-signal-good bg-signal-good/5 border-signal-good/20",
  "no-owner": "text-signal-bad bg-signal-bad/5 border-signal-bad/20 font-bold",
  multiple: "text-signal-warn bg-signal-warn/5 border-signal-warn/20",
  "multiple-accountable": "text-signal-bad bg-signal-bad/5 border-signal-bad/20 font-bold",
  conflicting: "text-signal-bad bg-signal-bad/5 border-signal-bad/20",
  "missing-accountability": "text-signal-warn bg-signal-warn/5 border-signal-warn/20",
  "unclear-decision-rights": "text-signal-bad bg-signal-bad/5 border-signal-bad/20",
  "responsibility-without-authority": "text-signal-bad bg-signal-bad/5 border-signal-bad/20 font-semibold",
};

// Fallback roles in case diagnostics are empty
const defaultRoles = [
  "—",
  "COO",
  "Regional Ops Manager",
  "Finance Controller",
  "Sales Director",
  "Plant Lead",
  "Logistics Coord.",
  "Marketing Ops",
  "Finance Ops",
  "Support Agent",
  "Production Analyst",
];

function Ownership() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStep, setNewStep] = useState("");

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const ownershipRows = dbState?.ownership || [];

  // Extract dynamic roles captured in diagnostics Module 1 (Roles section)
  const capturedRoles = dbState?.diagnostics.find((d) => d.id === "roles")?.captured || [];
  const rolesList = capturedRoles.length > 0 ? ["—", ...capturedRoles] : defaultRoles;

  const saveRowMutation = useMutation({
    mutationFn: saveOwnershipRow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("RACI assignment updated.");
    },
    onError: () => {
      toast.error("Failed to update RACI assignment.");
    },
  });

  const addRowMutation = useMutation({
    mutationFn: addOwnershipRow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setShowAddForm(false);
      setNewStep("");
      toast.success("New RACI step added.");
    },
    onError: () => {
      toast.error("Failed to add RACI step.");
    },
  });

  const deleteRowMutation = useMutation({
    mutationFn: deleteOwnershipRow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("RACI step deleted.");
    },
    onError: () => {
      toast.error("Failed to delete RACI step.");
    },
  });

  const promoteFindingMutation = useMutation({
    mutationFn: saveOperationalFinding,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      queryClient.invalidateQueries({ queryKey: ["operationalFindings"] });
      toast.success("RACI conflict promoted to Operational Attention Queue!");
    },
    onError: (err: any) => {
      toast.error(`Failed to promote conflict: ${err?.message || "Unknown error"}`);
    },
  });

  if (isLoading || !dbState) {
    return (
      <AppShell>
        <div className="p-10 space-y-10 animate-pulse">
          <div className="h-20 bg-muted/20 w-1/3 rounded" />
          <div className="h-96 bg-muted/20 rounded" />
        </div>
      </AppShell>
    );
  }

  // Compute issue type dynamically in frontend for snappy UI
  const evaluateIssue = (row: OwnershipRow): OwnershipRow["issue"] => {
    const acct = row.accountable || row.decisionOwner || "—";
    const resp = row.responsible || row.processOwner || "—";

    // 1. No Owner at all
    if ((resp === "—" || !resp) && (acct === "—" || !acct)) {
      return "no-owner";
    }

    // 2. Responsibility without Authority
    if (resp !== "—" && Boolean(resp) && (acct === "—" || !acct)) {
      return "responsibility-without-authority";
    }

    // 3. Unclear Decision Rights
    if (acct === "—" || !acct) {
      return "unclear-decision-rights";
    }

    // 4. Multiple Accountable Owners (enforce ONE clearly accountable owner)
    if (
      acct.includes("/") ||
      acct.includes("&") ||
      acct.includes(",") ||
      acct.toLowerCase().includes(" and ")
    ) {
      return "multiple-accountable";
    }

    // 5. Conflicting Authority
    if (resp !== "—" && acct !== "—" && resp !== acct) {
      if (
        row.step.toLowerCase().includes("quote") ||
        row.step.toLowerCase().includes("pricing") ||
        row.step.toLowerCase().includes("auth") ||
        row.step.toLowerCase().includes("approval")
      ) {
        return "conflicting";
      }
    }

    // 6. Missing Accountability (data or KPI owner missing)
    if (row.dataOwner === "—" || row.kpiOwner === "—") {
      return "missing-accountability";
    }

    return "none";
  };

  const handleCellChange = (row: OwnershipRow, field: keyof OwnershipRow, value: string) => {
    const updatedRow = { ...row, [field]: value };
    // Synchronize aliases
    if (field === "processOwner") updatedRow.responsible = value;
    if (field === "decisionOwner") updatedRow.accountable = value;
    if (field === "dataOwner") updatedRow.consulted = value;
    if (field === "kpiOwner") updatedRow.informed = value;
    if (field === "responsible") updatedRow.processOwner = value;
    if (field === "accountable") updatedRow.decisionOwner = value;

    // Automatically recompute issue status based on changes
    updatedRow.issue = evaluateIssue(updatedRow);

    saveRowMutation.mutate(updatedRow);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStep.trim()) return;

    addRowMutation.mutate({
      step: newStep,
      processOwner: "—",
      decisionOwner: "—",
      dataOwner: "—",
      kpiOwner: "—",
      aiOwner: "—",
      issue: "no-owner",
    });
  };

  const handleDelete = (step: string) => {
    if (confirm(`Are you sure you want to delete "${step}" from the RACI matrix?`)) {
      deleteRowMutation.mutate(step);
    }
  };

  const clean = ownershipRows.filter((r) => evaluateIssue(r) === "none").length;

  const conflictRecommendations: Record<
    string,
    {
      recommendation: string;
      autoResolve: Partial<OwnershipRow>;
      confidence: number;
      workflow: string;
      improvement: string;
    }
  > = {
    "quote preparation": {
      recommendation:
        "Assign single decision authority to Sales Director, keeping Regional Sales Mgr as process lead.",
      autoResolve: { decisionOwner: "Sales Director", processOwner: "Regional Sales Mgr" },
      confidence: 94,
      workflow: "Lead-to-Quote (Sales Flow)",
      improvement: "+4.2 days quote turnaround, 18% less deal slippage",
    },
    "pricing approval": {
      recommendation:
        "Consolidate pricing decision rights to Finance Controller to eliminate duplicate COO approvals.",
      autoResolve: { decisionOwner: "Finance Controller", processOwner: "Finance Controller" },
      confidence: 91,
      workflow: "PO & Credit Approvals",
      improvement: "Eliminates duplicate approval loops; reduces cycle time by 2.4 days",
    },
    "order entry (sap)": {
      recommendation:
        "Assign Logistics Coord. as clear Process Owner and Regional Sales Mgr as Decision Owner.",
      autoResolve: { processOwner: "Logistics Coord.", decisionOwner: "Regional Sales Mgr" },
      confidence: 88,
      workflow: "SAP Order Ingestion",
      improvement: "Reduces transcription error rate by 3.4% and eliminates unowned stage",
    },
    "dispatch confirmation": {
      recommendation:
        "Name Logistics Coord. as KPI Owner to avoid missing accountability at month-end.",
      autoResolve: { kpiOwner: "Logistics Coord." },
      confidence: 85,
      workflow: "Logistics & Dispatch",
      improvement: "Reduces 'where is my order' tickets by 240/month",
    },
  };

  const getRecommendation = (stepName: string, issue: string) => {
    const normalized = stepName.toLowerCase().trim();
    if (conflictRecommendations[normalized]) {
      return conflictRecommendations[normalized];
    }
    if (issue === "multiple-accountable" || issue === "multiple") {
      return {
        recommendation: "Enforce single decision authority. Consolidate to one accountable role to eliminate duplicate approval friction.",
        autoResolve: { decisionOwner: "Regional Ops Manager", accountable: "Regional Ops Manager" },
        confidence: 90,
        workflow: "Decision Authority Consolidation",
        improvement: "Eliminates duplicate approval loop; reduces cycle time by 2.2 days",
      };
    }
    if (issue === "unclear-decision-rights") {
      return {
        recommendation: "Define explicit decision authority boundary. Assign an executive owner with sign-off rights.",
        autoResolve: { decisionOwner: "COO", accountable: "COO" },
        confidence: 86,
        workflow: "Governance & Delegated Authority",
        improvement: "Prevents decision stalling and post-hoc reversals",
      };
    }
    if (issue === "responsibility-without-authority") {
      return {
        recommendation: "The responsible role currently lacks accountable sign-off authority. Assign an accountable decision partner.",
        autoResolve: { decisionOwner: "Regional Ops Manager", accountable: "Regional Ops Manager" },
        confidence: 89,
        workflow: "Accountability Alignment",
        improvement: "Empowers task executor with fast escalation and backing",
      };
    }
    return {
      recommendation: `Assign a single role from diagnostics as the primary owner to resolve this ${issue.replace("-", " ")} issue.`,
      autoResolve: { processOwner: "COO", decisionOwner: "COO", responsible: "COO", accountable: "COO" },
      confidence: 78,
      workflow: "Operational Flow Mapping",
      improvement: "+5% improvement in process stability & decision speed",
    };
  };

  const handleAcceptRecommendation = (row: OwnershipRow, autoResolve: Partial<OwnershipRow>) => {
    const updatedRow = { ...row, ...autoResolve };
    updatedRow.issue = evaluateIssue(updatedRow);
    saveRowMutation.mutate(updatedRow);
  };

  const handleEscalate = (step: string) => {
    toast.info(
      `Conflict for "${step}" escalated to COO desk. Notification sent to operational review team.`,
    );
  };

  const handlePreviewImpact = (
    step: string,
    rec: {
      workflow: string;
      autoResolve: Partial<OwnershipRow>;
      confidence: number;
      improvement: string;
    },
  ) => {
    toast.success(
      `Previewing Resolution Impact for "${step}":\nWorkflow: ${rec.workflow}\nImprovement: ${rec.improvement}\nConfidence: ${rec.confidence}%`,
    );
  };

  const handlePromoteConflict = (r: OwnershipRow, rec: any) => {
    const today = new Date().toISOString().split("T")[0];
    const day30 = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    const day60 = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
    const day90 = new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0];
    const issue = evaluateIssue(r);

    promoteFindingMutation.mutate({
      id: `FIND-OWN-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      operatingContext: "Enterprise",
      process: r.step,
      signal: `RACI Governance Conflict: ${r.step} (${ownershipIssueLabel[issue]})`,
      category: "AUTHORITY_AMBIGUITY",
      severity: issue === "no-owner" || issue === "multiple-accountable" ? "Critical" : "High",
      sourceEvidence: `RACI Matrix Audit: Step "${r.step}" has status "${ownershipIssueLabel[issue]}". Process Owner: ${r.processOwner || "None"}. Decision Owner: ${r.decisionOwner || "None"}. Data: ${r.dataOwner || "None"}. KPI: ${r.kpiOwner || "None"}. AI: ${r.aiOwner || "None"}.`,
      businessImpact: `Unowned or conflicting authority creates manual rework and unmonitored execution. Estimated friction drag: $45,000/yr.`,
      owner: r.processOwner !== "—" && r.processOwner ? r.processOwner : "Operations Lead",
      decisionOwner: r.decisionOwner !== "—" && r.decisionOwner ? r.decisionOwner : "Department Director",
      decisionRight: `Assign single accountable owner (A) with full decision rights. Eliminate overlapping or orphaned authority.`,
      action: rec?.recommendation || `Designate single accountable decision owner and codify authority boundary for "${r.step}".`,
      status: "DECISION_REQUIRED",
      targetResolutionDate: day30,
      escalationGovernance: {
        isEscalated: issue === "no-owner",
        escalationThreshold: "Unowned step active in production workflow",
        mandatoryHumanBoundary: "Manual sign-off required prior to deploying automated handoffs",
        unresolvedConsequence: "Cascading process delays and lack of operational accountability",
      },
      targetOutcome: `Establish single-point accountability for "${r.step}" with zero RACI ambiguity.`,
      actualOutcome: "",
      outcomeVariancePercent: 0,
      validationStatus: "BASELINE_CAPTURED",
      learningGenerated: "",
      policyOrRuleUpdate: "",
      auditHistory: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          timestamp: new Date().toISOString(),
          actor: "RACI Governance Engine",
          action: "Ownership conflict promoted to Operational Attention Queue",
        },
      ],
      followThroughMilestones: [
        {
          targetDay: 0,
          name: "Baseline",
          dueDate: today,
          status: "COMPLETED",
          evidenceNotes: `RACI status: ${ownershipIssueLabel[issue]} flagged in workflow step "${r.step}".`,
          metricSnapshot: "Baseline established",
        },
        {
          targetDay: 30,
          name: "Owner Appointment",
          dueDate: day30,
          status: "PENDING",
          evidenceNotes: "Formalize single accountable owner in RACI matrix and notify team.",
          metricSnapshot: "Leading indicators underway",
        },
        {
          targetDay: 60,
          name: "Outcome Validation",
          dueDate: day60,
          status: "PENDING",
          evidenceNotes: "Audit step execution to ensure single owner sign-off operates without friction.",
          metricSnapshot: "Lagging indicator audit",
        },
        {
          targetDay: 90,
          name: "Institutional Learning",
          dueDate: day90,
          status: "PENDING",
          evidenceNotes: "Update governance register and codify permanent authority boundary.",
          metricSnapshot: "Permanent policy adjustment",
        },
      ],
      financialExposure: 45000,
      sourceOwnershipStep: r.step,
    });
  };

  const activeConflicts = ownershipRows.filter((r) => evaluateIssue(r) !== "none");

  return (
    <AppShell>
      <PageHeader
        module="Module 03 — Ownership Engine"
        title="Every step needs one accountable name."
        intro="Ownership is the single strongest predictor of whether automation will succeed. Where a step has no owner, two owners, or contradictory authority, automation will formalise the ambiguity. Change assignments directly in the table."
        actions={
          <div className="flex gap-4 items-center">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="border border-border px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors cursor-pointer text-foreground"
            >
              {showAddForm ? "Cancel" : "+ Add RACI Row"}
            </button>
            <div className="text-right">
              <div className="label-eyebrow">Clear ownership</div>
              <div className="font-mono text-sm">
                {clean} / {ownershipRows.length} steps
              </div>
            </div>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-10 md:px-10">
        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="panel p-6 space-y-4 max-w-md">
            <div className="font-semibold text-xs uppercase tracking-wider">
              Create New RACI Step
            </div>
            <div>
              <label htmlFor="newStepName" className="label-eyebrow">
                Step Name / Description
              </label>
              <input
                id="newStepName"
                placeholder="e.g. Schedule warehouse pickup"
                value={newStep}
                onChange={(e) => setNewStep(e.target.value)}
                className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                required
              />
            </div>
            <button
              type="submit"
              disabled={addRowMutation.isPending}
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 hover:opacity-90 transition-opacity cursor-pointer rounded"
            >
              {addRowMutation.isPending ? "Adding..." : "Add Step"}
            </button>
          </form>
        )}

        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/5">
                {[
                  "Workflow step",
                  "Process owner (R)",
                  "Decision owner (A)",
                  "Data owner (C)",
                  "KPI owner (I)",
                  "AI owner",
                  "Status",
                  "Action",
                ].map((h) => (
                  <th key={h} className="label-eyebrow px-5 py-4 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ownershipRows.map((r) => {
                const activeIssue = evaluateIssue(r);
                return (
                  <tr
                    key={r.step}
                    className="border-b border-border last:border-0 hover:bg-secondary/10 transition-colors"
                  >
                    <td
                      className="px-5 py-4 font-medium text-foreground max-w-[200px] truncate"
                      title={r.step}
                    >
                      {r.step}
                    </td>
                    {[
                      { key: "processOwner", label: "Process Owner" },
                      { key: "decisionOwner", label: "Decision Owner" },
                      { key: "dataOwner", label: "Data Owner" },
                      { key: "kpiOwner", label: "KPI Owner" },
                      { key: "aiOwner", label: "AI Owner" },
                    ].map((f) => (
                      <td key={f.key} className="px-4 py-2">
                        <select
                          aria-label={`Select ${f.label} for ${r.step}`}
                          value={r[f.key as keyof OwnershipRow] || "—"}
                          onChange={(e) =>
                            handleCellChange(r, f.key as keyof OwnershipRow, e.target.value)
                          }
                          className="bg-transparent border border-transparent hover:border-input focus:border-accent p-1 text-xs rounded outline-none w-full max-w-[150px] text-muted-foreground focus:text-foreground hover:bg-background/50 transition-all"
                        >
                          {rolesList.map((role) => (
                            <option key={role} value={role} className="bg-card text-foreground">
                              {role}
                            </option>
                          ))}
                        </select>
                      </td>
                    ))}
                    <td className="px-5 py-4">
                      <span
                        className={`border px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider rounded ${issueStyle[activeIssue]}`}
                      >
                        {ownershipIssueLabel[activeIssue]}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleDelete(r.step)}
                        className="text-xs text-destructive/75 hover:text-destructive hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Ownership Action Engine */}
        {activeConflicts.length > 0 && (
          <section className="space-y-4 pt-4">
            <div className="label-eyebrow">Accountability Conflict Resolution Engine</div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Active Ownership Recommendations
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {activeConflicts.map((r) => {
                const issue = evaluateIssue(r);
                const rec = getRecommendation(r.step, issue);
                return (
                  <div
                    key={r.step}
                    className="panel p-6 flex flex-col justify-between border-l-4 border-l-signal-bad bg-card/60 relative overflow-hidden"
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-border pb-3">
                        <h3
                          className="font-semibold text-sm text-foreground truncate max-w-[200px]"
                          title={r.step}
                        >
                          {r.step}
                        </h3>
                        <span
                          className={`border px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider rounded ${issueStyle[issue]}`}
                        >
                          {ownershipIssueLabel[issue]}
                        </span>
                      </div>

                      <div className="mt-4 space-y-3 text-xs">
                        <div>
                          <span className="label-eyebrow">Workflow Context</span>
                          <p className="mt-0.5 text-muted-foreground font-medium">{rec.workflow}</p>
                        </div>
                        <div>
                          <span className="label-eyebrow">AI Recommendation</span>
                          <p className="mt-0.5 text-foreground leading-relaxed font-medium">
                            {rec.recommendation}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-3 bg-secondary/20 p-2.5 rounded">
                          <div>
                            <span className="label-eyebrow">Confidence</span>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-border rounded overflow-hidden">
                                <div
                                  className="h-full bg-signal-good"
                                  style={{ width: `${rec.confidence}%` }}
                                />
                              </div>
                              <span className="font-mono text-[10px] font-bold">
                                {rec.confidence}%
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="label-eyebrow">Expected Improvement</span>
                            <p className="mt-0.5 text-[10px] text-signal-good font-bold">
                              {rec.improvement}
                            </p>
                          </div>
                        </div>

                        {/* Cross-Architecture Dependency Lens */}
                        {(() => {
                          const signals = [
                            ...findResilienceSignalsForProcess(r.step),
                            ...findResilienceSignalsForRole(r.decisionOwner),
                          ];
                          if (signals.length === 0) return null;
                          const sig = signals[0];
                          return (
                            <div className="mt-2.5 p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-amber-300 flex items-center gap-1">
                                  <LifeBuoy className="size-3 text-signal-warn" />
                                  <span>Resilience Finding: {getDependencyTypeLabel(sig.dependencyType)}</span>
                                </span>
                                <Link
                                  to="/resilience"
                                  className="text-accent hover:underline flex items-center gap-0.5 font-mono"
                                >
                                  <span>Resilience Lens</span>
                                  <ArrowRight className="size-2.5" />
                                </Link>
                              </div>
                              <p className="text-muted-foreground leading-tight">
                                Authority concentrated in <strong>{sig.keyRoleInvolved}</strong> ({sig.backupOwnershipAssigned ? "Backup: " + sig.backupRole : "No backup ownership"}).
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-border flex flex-wrap gap-2 justify-between items-center">
                      <button
                        onClick={() => handleAcceptRecommendation(r, rec.autoResolve)}
                        className="bg-primary text-primary-foreground px-3 py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity flex-1 cursor-pointer text-center"
                      >
                        ✓ Accept AI Resolution
                      </button>

                      {(() => {
                        const existingF = (dbState?.operational_findings || []).find(
                          (f: any) => f.process === r.step || f.sourceOwnershipStep === r.step
                        );
                        if (existingF) {
                          return (
                            <Link
                              to="/dashboard"
                              className="px-3 py-2 text-xs font-semibold rounded bg-signal-good/15 text-signal-good border border-signal-good/30 hover:bg-signal-good/20 flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="size-3.5" />
                              <span>In Queue ({existingF.status})</span>
                            </Link>
                          );
                        }
                        return (
                          <button
                            onClick={() => handlePromoteConflict(r, rec)}
                            disabled={promoteFindingMutation.isPending}
                            className="bg-accent text-accent-foreground px-3 py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5"
                          >
                            <ShieldAlert className="size-3.5" />
                            <span>
                              {promoteFindingMutation.isPending ? "Promoting..." : "Promote to Queue"}
                            </span>
                          </button>
                        );
                      })()}

                      <button
                        onClick={() => handlePreviewImpact(r.step, rec)}
                        className="border border-border hover:bg-secondary px-3 py-2 text-xs font-medium rounded transition-colors cursor-pointer text-foreground"
                      >
                        Preview Impact
                      </button>
                      <button
                        onClick={() => handleEscalate(r.step)}
                        className="border border-destructive/20 text-destructive/90 hover:bg-destructive/10 px-3 py-2 text-xs font-medium rounded transition-colors cursor-pointer"
                      >
                        Escalate
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="grid gap-4 md:grid-cols-4 pt-4 border-t border-border">
          {(["no-owner", "multiple", "conflicting", "missing-accountability"] as const).map(
            (issue) => (
              <div key={issue} className="panel p-5">
                <div className="label-eyebrow">{ownershipIssueLabel[issue]}</div>
                <div className={`mt-3 font-mono text-3xl ${issueStyle[issue].split(" ")[0]}`}>
                  {ownershipRows.filter((r) => evaluateIssue(r) === issue).length}
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </AppShell>
  );
}
