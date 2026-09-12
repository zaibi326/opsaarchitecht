import React, { useState } from "react";
import { OperationalFinding, FindingStatus, AttentionCategory, FindingSeverity } from "@/lib/findings/types";
import { RoleKey } from "@/lib/scoring";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Shield,
  ArrowRight,
  TrendingUp,
  Filter,
  UserCheck,
  DollarSign,
  History,
  Award,
  ChevronRight,
  Plus,
  HelpCircle,
  FileCheck,
  AlertOctagon,
  RefreshCw,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface OperationalAttentionQueueProps {
  findings: OperationalFinding[];
  activeRole: RoleKey;
  onRoleChange?: (role: RoleKey) => void;
  onUpdateStatus: (id: string, status: FindingStatus, notes?: string, actor?: string) => Promise<void>;
  onRecordOutcome: (data: {
    id: string;
    actualOutcome: string;
    outcomeVariancePercent?: number;
    validationStatus: string;
    learningGenerated: string;
    policyOrRuleUpdate?: string;
  }) => Promise<void>;
  onSaveFinding?: (finding: Partial<OperationalFinding>) => Promise<void>;
  onRefresh?: () => Promise<void>;
}

const severityBadgeMap: Record<FindingSeverity, string> = {
  Critical: "border-rose-500/40 bg-rose-500/15 text-rose-300 font-bold",
  High: "border-amber-500/40 bg-amber-500/15 text-amber-300 font-bold",
  Medium: "border-blue-500/40 bg-blue-500/15 text-blue-300",
  Low: "border-muted/40 bg-secondary text-muted-foreground",
};

const statusBadgeMap: Record<FindingStatus, string> = {
  OPEN: "border-rose-500/30 bg-rose-950/40 text-rose-300",
  ASSIGNED: "border-blue-500/30 bg-blue-950/40 text-blue-300",
  DECISION_REQUIRED: "border-amber-500/40 bg-amber-950/50 text-amber-300 font-bold animate-pulse",
  ACTION_IN_PROGRESS: "border-indigo-500/30 bg-indigo-950/40 text-indigo-300",
  OUTCOME_PENDING: "border-cyan-500/30 bg-cyan-950/40 text-cyan-300",
  VALIDATED: "border-emerald-500/40 bg-emerald-950/40 text-emerald-300 font-semibold",
  LEARNED: "border-violet-500/40 bg-violet-950/40 text-violet-300 font-bold",
  ESCALATED: "border-rose-600/50 bg-rose-950/70 text-rose-200 font-bold",
  BLOCKED: "border-zinc-500/40 bg-zinc-900 text-zinc-400",
  OVERRIDDEN: "border-amber-600/40 bg-amber-950/40 text-amber-200",
  REJECTED: "border-zinc-600/40 bg-zinc-900 text-zinc-500",
};

export function OperationalAttentionQueue({
  findings,
  activeRole,
  onRoleChange,
  onUpdateStatus,
  onRecordOutcome,
  onSaveFinding,
  onRefresh,
}: OperationalAttentionQueueProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [activeFinding, setActiveFinding] = useState<OperationalFinding | null>(null);
  const [isFollowThroughOpen, setIsFollowThroughOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Status transition form state
  const [nextStatus, setNextStatus] = useState<FindingStatus>("ACTION_IN_PROGRESS");
  const [statusNotes, setStatusNotes] = useState("");
  const [actorName, setActorName] = useState(activeRole);

  // Outcome & Learning form state
  const [actualOutcome, setActualOutcome] = useState("");
  const [outcomeVariance, setOutcomeVariance] = useState<number>(0);
  const [validationStatus, setValidationStatus] = useState("VALIDATED");
  const [learningNote, setLearningNote] = useState("");
  const [policyUpdate, setPolicyUpdate] = useState("");

  // New finding state
  const [newProcess, setNewProcess] = useState("");
  const [newProblem, setNewProblem] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newDecisionOwner, setNewDecisionOwner] = useState("");
  const [newDecisionRight, setNewDecisionRight] = useState("");
  const [newAction, setNewAction] = useState("");
  const [newSeverity, setNewSeverity] = useState<FindingSeverity>("High");
  const [newCategory, setNewCategory] = useState<AttentionCategory>("UNCLEAR_AUTHORITY");

  // Filter findings
  const filteredFindings = findings.filter((f) => {
    // Role filter
    if (activeRole === "CEO" && f.severity === "Low") return false;
    if (activeRole === "Department Manager" && f.operatingContext !== "Core Enterprise" && f.operatingContext !== "Hospitality") return true;

    // Category filter
    if (selectedCategory !== "ALL" && f.category !== selectedCategory) return false;

    // Status filter
    if (selectedStatus === "ACTIVE" && (f.status === "VALIDATED" || f.status === "LEARNED")) return false;
    if (selectedStatus === "RESOLVED" && f.status !== "VALIDATED" && f.status !== "LEARNED") return false;
    if (selectedStatus !== "ALL" && selectedStatus !== "ACTIVE" && selectedStatus !== "RESOLVED" && f.status !== selectedStatus) return false;

    return true;
  });

  const openFollowThrough = (f: OperationalFinding) => {
    setActiveFinding(f);
    setNextStatus(f.status);
    setStatusNotes("");
    setActorName(activeRole);
    setActualOutcome(f.actualOutcome || "");
    setOutcomeVariance(f.outcomeVariancePercent || 0);
    setValidationStatus(f.validationStatus === "NOT_STARTED" ? "VALIDATED" : f.validationStatus);
    setLearningNote(f.learningGenerated || "");
    setPolicyUpdate(f.policyOrRuleUpdate || "");
    setIsFollowThroughOpen(true);
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFinding) return;
    setIsSubmitting(true);
    try {
      await onUpdateStatus(activeFinding.id, nextStatus, statusNotes, actorName);
      if (onRefresh) await onRefresh();
      setIsFollowThroughOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOutcomeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFinding) return;
    setIsSubmitting(true);
    try {
      await onRecordOutcome({
        id: activeFinding.id,
        actualOutcome,
        outcomeVariancePercent: Number(outcomeVariance),
        validationStatus,
        learningGenerated: learningNote,
        policyOrRuleUpdate: policyUpdate,
      });
      if (onRefresh) await onRefresh();
      setIsFollowThroughOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateFinding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveFinding) return;
    setIsSubmitting(true);
    try {
      await onSaveFinding({
        process: newProcess,
        sourceEvidence: newProblem,
        owner: newOwner || "Operations Lead",
        decisionOwner: newDecisionOwner || "COO / VP Operations",
        decisionRight: newDecisionRight || "Authority to adjust operational flow within budget",
        requiredAction: newAction,
        severity: newSeverity,
        category: newCategory,
        status: "DECISION_REQUIRED",
        targetOutcome: "Remediate process friction and establish clear owner SLA",
        dueDate: new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString().split("T")[0],
      });
      if (onRefresh) await onRefresh();
      setIsCreateOpen(false);
      setNewProcess("");
      setNewProblem("");
      setNewAction("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics summary
  const criticalCount = findings.filter((f) => f.severity === "Critical" && f.status !== "VALIDATED" && f.status !== "LEARNED").length;
  const decisionRequiredCount = findings.filter((f) => f.status === "DECISION_REQUIRED").length;
  const validatedCount = findings.filter((f) => f.status === "VALIDATED" || f.status === "LEARNED").length;
  const totalCostInaction = findings
    .filter((f) => f.status !== "VALIDATED" && f.status !== "LEARNED")
    .reduce((acc, f) => acc + (f.costOfInactionAnnual || 0), 0);

  return (
    <div className="space-y-6">
      {/* SaaS Operational Attention Header */}
      <div className="panel p-6 border-l-4 border-l-primary bg-card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs uppercase tracking-wider text-primary font-bold">
                Operational Attention Queue
              </span>
              <span className="rounded bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-400 flex items-center gap-1">
                <AlertOctagon className="h-3 w-3" /> {criticalCount} Critical Items Need Decisions
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              What Needs Operational Follow-Through Now?
            </h2>
            <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
              Moving beyond one-off diagnostics into continuous operational execution. Track findings from evidence to designated owner, decision right, real-world action, outcome validation, and institutional learning.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onRefresh && (
              <button
                onClick={() => onRefresh()}
                className="px-3 py-1.5 rounded-md border border-border bg-secondary/50 text-xs font-mono text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
                title="Refresh Attention Queue"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            )}
            {onSaveFinding && (
              <button
                onClick={() => setIsCreateOpen(true)}
                className="px-3.5 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" /> Promote Finding
              </button>
            )}
          </div>
        </div>

        {/* Executive Impact Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-border/80">
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Unresolved Inaction Cost</div>
            <div className="text-xl font-bold font-mono text-rose-400 mt-1">
              ${(totalCostInaction / 1000).toFixed(0)}k/yr
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Recurring enterprise exposure</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Decisions Required</div>
            <div className="text-xl font-bold font-mono text-amber-400 mt-1">{decisionRequiredCount}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Blocked on authority sign-off</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Validated & Learned</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{validatedCount}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Closed-loop institutional wins</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Active Filter Context</div>
            <div className="text-sm font-bold text-foreground mt-1 truncate">{activeRole} Lens</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">{filteredFindings.length} findings displayed</div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-border/60">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-muted-foreground flex items-center gap-1 mr-1">
              <Filter className="h-3 w-3" /> Status:
            </span>
            {["ALL", "ACTIVE", "DECISION_REQUIRED", "ACTION_IN_PROGRESS", "RESOLVED"].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                  selectedStatus === st
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {st.replace(/_/g, " ")}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-secondary/70 border border-border rounded px-2.5 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary font-mono"
            >
              <option value="ALL">All Operational Categories</option>
              <option value="UNCLEAR_AUTHORITY">Unclear Authority</option>
              <option value="REPEATED_ESCALATION">Repeated Escalation</option>
              <option value="OWNERSHIP_GAP">Ownership Gap</option>
              <option value="RECURRING_BOTTLENECK">Recurring Bottleneck</option>
              <option value="DECISION_CONFLICT">Decision Conflict</option>
              <option value="HIGH_COST_OF_INACTION">High Cost of Inaction</option>
            </select>
          </div>
        </div>
      </div>

      {/* Findings Cards List */}
      <div className="space-y-4">
        {filteredFindings.length === 0 ? (
          <div className="panel p-12 text-center text-muted-foreground border-dashed">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3 opacity-80" />
            <h3 className="text-base font-semibold text-foreground">No Operational Findings in this View</h3>
            <p className="text-xs mt-1">All prioritized items for this filter have been addressed or follow-through is up to date.</p>
          </div>
        ) : (
          filteredFindings.map((finding) => {
            const isEscalated = finding.escalationState?.isEscalated;
            const completedMilestones = (finding.milestones || []).filter((m) => m.status === "COMPLETED").length;

            return (
              <div
                key={finding.id}
                className={`panel p-5 border transition-all hover:border-primary/50 relative ${
                  finding.severity === "Critical" ? "border-rose-500/30 bg-card" : "border-border bg-card"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    {/* Header Badges */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-primary">{finding.id}</span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${severityBadgeMap[finding.severity]}`}>
                        {finding.severity} Severity
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-secondary border border-border text-muted-foreground">
                        {finding.category.replace(/_/g, " ")}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-primary/10 border border-primary/20 text-primary">
                        {finding.operatingContext}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${statusBadgeMap[finding.status]}`}>
                        {finding.status.replace(/_/g, " ")}
                      </span>
                      {isEscalated && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Escalated to {finding.escalationState.escalatedToRole || "Executive"}
                        </span>
                      )}
                    </div>

                    {/* Process & Signal */}
                    <div>
                      <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                        {finding.process}
                        <span className="text-xs font-normal text-muted-foreground font-mono">
                          &bull; Signal: {finding.signal}
                        </span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        <strong className="text-foreground">Underlying Reality: </strong>
                        {finding.sourceEvidence}
                      </p>
                    </div>

                    {/* Governance Grid: Owner vs Decision Right vs Action */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs bg-secondary/20 p-3 rounded-lg border border-border/60">
                      <div>
                        <div className="text-[10px] font-mono uppercase text-muted-foreground font-semibold flex items-center gap-1">
                          <UserCheck className="h-3 w-3 text-primary" /> Process Owner (Who Acts)
                        </div>
                        <div className="text-foreground font-medium mt-0.5 truncate">{finding.owner}</div>
                        <div className="text-[10px] text-muted-foreground">Responsible for execution</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono uppercase text-muted-foreground font-semibold flex items-center gap-1">
                          <Shield className="h-3 w-3 text-amber-400" /> Decision Owner (Who Decides)
                        </div>
                        <div className="text-foreground font-medium mt-0.5 truncate">{finding.decisionOwner}</div>
                        <div className="text-[10px] text-muted-foreground truncate" title={finding.decisionRight}>
                          Right: {finding.decisionRight}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono uppercase text-muted-foreground font-semibold flex items-center gap-1">
                          <Clock className="h-3 w-3 text-blue-400" /> Target Outcome / Action
                        </div>
                        <div className="text-foreground font-medium mt-0.5 line-clamp-1">{finding.requiredAction}</div>
                        <div className="text-[10px] text-muted-foreground truncate" title={finding.targetOutcome}>
                          Target: {finding.targetOutcome}
                        </div>
                      </div>
                    </div>

                    {/* 60-90 Day Milestones Progress */}
                    {finding.milestones && finding.milestones.length > 0 && (
                      <div className="pt-2">
                        <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground mb-1.5">
                          <span>60–90 Day Follow-Through Journey:</span>
                          <span>{completedMilestones} of {finding.milestones.length} Milestones Achieved</span>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {finding.milestones.map((m, idx) => (
                            <div
                              key={idx}
                              className={`p-2 rounded border text-center ${
                                m.status === "COMPLETED"
                                  ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-300"
                                  : m.status === "ON_TRACK"
                                  ? "border-blue-500/30 bg-blue-950/20 text-blue-300"
                                  : "border-border/60 bg-secondary/30 text-muted-foreground"
                              }`}
                            >
                              <div className="text-[10px] font-mono font-bold">Day {m.targetDay}</div>
                              <div className="text-[11px] font-medium truncate">{m.name}</div>
                              <div className="text-[9px] font-mono opacity-80 mt-0.5">{m.status}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Outcome Validation if Learned/Validated */}
                    {finding.validationStatus === "VALIDATED" && finding.actualOutcome && (
                      <div className="p-3 rounded bg-emerald-950/20 border border-emerald-500/30 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Validated Closed-Loop Outcome
                        </div>
                        <div className="text-foreground mt-1">{finding.actualOutcome}</div>
                        {finding.learningGenerated && (
                          <div className="text-muted-foreground mt-1 text-[11px]">
                            <strong className="text-emerald-300">Institutional Learning:</strong> {finding.learningGenerated}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions & Cost Column */}
                  <div className="lg:w-48 shrink-0 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-4 space-y-3">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-muted-foreground">Inaction Cost</div>
                      <div className="text-lg font-bold font-mono text-rose-400">
                        ${((finding.costOfInactionAnnual || 0) / 1000).toFixed(0)}k/year
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">Due: {finding.dueDate || "In 14 days"}</div>
                    </div>

                    <button
                      onClick={() => openFollowThrough(finding)}
                      className="w-full py-2 px-3 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      Follow Through <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Follow-Through Interactive Drawer / Dialog */}
      {activeFinding && (
        <Dialog open={isFollowThroughOpen} onOpenChange={setIsFollowThroughOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border p-6 shadow-2xl">
            <DialogHeader className="border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary">{activeFinding.id}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${severityBadgeMap[activeFinding.severity]}`}>
                  {activeFinding.severity}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${statusBadgeMap[activeFinding.status]}`}>
                  Current: {activeFinding.status}
                </span>
              </div>
              <DialogTitle className="text-lg font-bold text-foreground mt-1">
                Operational Follow-Through: {activeFinding.process}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Update operational status, record outcome metrics, and document institutional learning.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 pt-4">
              {/* Evidence & Decision Right Context */}
              <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 text-xs space-y-2">
                <div>
                  <strong className="text-foreground">Grounded Evidence: </strong>
                  <span className="text-muted-foreground">{activeFinding.sourceEvidence}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div>
                    <span className="text-muted-foreground">Accountable Owner: </span>
                    <span className="text-foreground font-semibold">{activeFinding.decisionOwner}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Responsible: </span>
                    <span className="text-foreground font-semibold">{activeFinding.owner}</span>
                  </div>
                </div>
              </div>

              {/* Section 1: Lifecycle Status Transition */}
              <form onSubmit={handleStatusSubmit} className="space-y-3 p-4 rounded-lg border border-border bg-card">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <RefreshCw className="h-3.5 w-3.5 text-primary" /> Advance Operational Lifecycle Status
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground block mb-1">Target Status</label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as FindingStatus)}
                      className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="ASSIGNED">ASSIGNED (Owner Appointed)</option>
                      <option value="DECISION_REQUIRED">DECISION_REQUIRED (Awaiting Right)</option>
                      <option value="ACTION_IN_PROGRESS">ACTION_IN_PROGRESS (Workflow Underway)</option>
                      <option value="OUTCOME_PENDING">OUTCOME_PENDING (Measuring Results)</option>
                      <option value="VALIDATED">VALIDATED (Variance Confirmed)</option>
                      <option value="LEARNED">LEARNED (Rule / SOP Codified)</option>
                      <option value="ESCALATED">ESCALATED (Above Threshold)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground block mb-1">Actor Performing Action</label>
                    <input
                      type="text"
                      value={actorName}
                      onChange={(e) => setActorName(e.target.value as typeof activeRole)}
                      placeholder="e.g. Head of Operations"
                      className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Action Notes / Decisions Taken</label>
                  <textarea
                    value={statusNotes}
                    onChange={(e) => setStatusNotes(e.target.value)}
                    rows={2}
                    placeholder="Document operational decisions taken, who agreed, and next milestone..."
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-3.5 py-1.5 rounded bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? "Saving..." : "Update Lifecycle Status"}
                  </button>
                </div>
              </form>

              {/* Section 2: Outcome Validation & Institutional Learning */}
              <form onSubmit={handleOutcomeSubmit} className="space-y-3 p-4 rounded-lg border border-emerald-500/30 bg-emerald-950/10">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                  <Award className="h-3.5 w-3.5" /> Closed-Loop Outcome Validation & Institutional Learning
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Transform this finding from a task into permanent organizational memory. Validate whether the expected outcome occurred and update policy or rules.
                </p>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Actual Measured Outcome</label>
                  <textarea
                    value={actualOutcome}
                    onChange={(e) => setActualOutcome(e.target.value)}
                    rows={2}
                    required
                    placeholder="e.g. Cycle time reduced by 42% over 30 days. Weekly inventory write-offs dropped from $4,800 to $650."
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground block mb-1">Outcome Variance % (vs Target)</label>
                    <input
                      type="number"
                      value={outcomeVariance}
                      onChange={(e) => setOutcomeVariance(Number(e.target.value))}
                      placeholder="e.g. +15 or -10"
                      className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-muted-foreground block mb-1">Validation Status</label>
                    <select
                      value={validationStatus}
                      onChange={(e) => setValidationStatus(e.target.value)}
                      className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary"
                    >
                      <option value="VALIDATED">VALIDATED (Verified by Data)</option>
                      <option value="PARTIALLY_VALIDATED">PARTIALLY_VALIDATED (Inconclusive)</option>
                      <option value="INSUFFICIENT_EVIDENCE">INSUFFICIENT_EVIDENCE</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Institutional Learning Note</label>
                  <input
                    type="text"
                    value={learningNote}
                    onChange={(e) => setLearningNote(e.target.value)}
                    placeholder="e.g. Shift leads make better triage calls when delegated $500 authority without GM sign-off."
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Standard Operating Rule / Policy Codified</label>
                  <input
                    type="text"
                    value={policyUpdate}
                    onChange={(e) => setPolicyUpdate(e.target.value)}
                    placeholder="e.g. SOP-88: Frontline shift authority codified in handbook and POS limits adjusted."
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting || !actualOutcome}
                    className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? "Validating..." : "Record Outcome & Save Learning"}
                  </button>
                </div>
              </form>

              {/* Section 3: Audit Trail */}
              {activeFinding.auditHistory && activeFinding.auditHistory.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" /> Immutable Operational Audit Trail
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {activeFinding.auditHistory.map((a) => (
                      <div key={a.id} className="p-2.5 rounded bg-secondary/30 border border-border/60 text-xs flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-foreground">{a.action}</div>
                          <div className="text-muted-foreground mt-0.5">{a.notes || a.actor}</div>
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground shrink-0 text-right">
                          <div>{a.actor}</div>
                          <div>{new Date(a.timestamp).toLocaleDateString()}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Custom Operational Finding Modal */}
      {isCreateOpen && (
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-xl bg-card border-border p-6 shadow-2xl">
            <DialogHeader className="border-b border-border pb-3">
              <DialogTitle className="text-lg font-bold text-foreground">
                Promote Evidence to Operational Finding
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Create a persistent follow-through finding with a designated owner, decision right, and 60–90 day milestones.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateFinding} className="space-y-4 pt-4">
              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Process / Workflow Name</label>
                <input
                  type="text"
                  required
                  value={newProcess}
                  onChange={(e) => setNewProcess(e.target.value)}
                  placeholder="e.g. End of Month Inventory Reconciliation"
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Source Evidence / Problem Statement</label>
                <textarea
                  required
                  rows={2}
                  value={newProblem}
                  onChange={(e) => setNewProblem(e.target.value)}
                  placeholder="Document the exact diagnostic friction, metric gap, or RACI ambiguity..."
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Severity</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as FindingSeverity)}
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Attention Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as AttentionCategory)}
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary"
                  >
                    <option value="UNCLEAR_AUTHORITY">Unclear Authority</option>
                    <option value="REPEATED_ESCALATION">Repeated Escalation</option>
                    <option value="OWNERSHIP_GAP">Ownership Gap</option>
                    <option value="RECURRING_BOTTLENECK">Recurring Bottleneck</option>
                    <option value="DECISION_CONFLICT">Decision Conflict</option>
                    <option value="HIGH_COST_OF_INACTION">High Cost of Inaction</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Process Owner (Who Acts)</label>
                  <input
                    type="text"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    placeholder="e.g. Operations Manager"
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Decision Owner (Who Decides)</label>
                  <input
                    type="text"
                    value={newDecisionOwner}
                    onChange={(e) => setNewDecisionOwner(e.target.value)}
                    placeholder="e.g. VP Operations / COO"
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Delegated Decision Right Boundary</label>
                <input
                  type="text"
                  value={newDecisionRight}
                  onChange={(e) => setNewDecisionRight(e.target.value)}
                  placeholder="e.g. Authority to adjust staffing roster and sign off deviations under $2,500"
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Required Operational Action</label>
                <input
                  type="text"
                  required
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value)}
                  placeholder="e.g. Codify standard threshold and mandate 48h resolution SLA"
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3.5 py-1.5 rounded bg-secondary hover:bg-secondary/80 text-xs text-muted-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold"
                >
                  {isSubmitting ? "Creating..." : "Save Finding"}
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
