import React, { useState, useMemo } from "react";
import {
  OperationalFinding,
  FindingStatus,
  AttentionCategory,
  FindingSeverity,
} from "@/lib/findings/types";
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
  Layers,
  Building2,
  Calendar,
  Scale,
  Sparkles,
  Info,
  CheckSquare,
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
  NEW: "border-cyan-500/30 bg-cyan-950/40 text-cyan-300 font-semibold",
  OPEN: "border-rose-500/30 bg-rose-950/40 text-rose-300",
  ASSIGNED: "border-blue-500/30 bg-blue-950/40 text-blue-300",
  DECISION_REQUIRED: "border-amber-500/40 bg-amber-950/50 text-amber-300 font-bold animate-pulse",
  ACTION_IN_PROGRESS: "border-indigo-500/30 bg-indigo-950/40 text-indigo-300",
  AWAITING_OUTCOME: "border-purple-500/30 bg-purple-950/40 text-purple-300",
  OUTCOME_PENDING: "border-purple-500/30 bg-purple-950/40 text-purple-300",
  VALIDATED: "border-emerald-500/40 bg-emerald-950/40 text-emerald-300 font-semibold",
  NEEDS_REASSESSMENT: "border-orange-500/40 bg-orange-950/40 text-orange-300 font-semibold",
  RESOLVED: "border-emerald-600/40 bg-emerald-950/60 text-emerald-200 font-bold",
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
  // Enhanced Multi-Filter States (Requirement 3)
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [selectedOwner, setSelectedOwner] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");
  const [selectedLayer, setSelectedLayer] = useState<string>("ALL");
  const [selectedAge, setSelectedAge] = useState<string>("ALL");
  const [selectedReadinessImpact, setSelectedReadinessImpact] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const [activeFinding, setActiveFinding] = useState<OperationalFinding | null>(null);
  const [isFollowThroughOpen, setIsFollowThroughOpen] = useState(false);
  const [isBeforeAfterOpen, setIsBeforeAfterOpen] = useState(false);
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
  const [newTitle, setNewTitle] = useState("");
  const [newProblem, setNewProblem] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newDecisionOwner, setNewDecisionOwner] = useState("");
  const [newDecisionRight, setNewDecisionRight] = useState("");
  const [newAction, setNewAction] = useState("");
  const [newSeverity, setNewSeverity] = useState<FindingSeverity>("High");
  const [newCategory, setNewCategory] = useState<AttentionCategory>("UNCLEAR_AUTHORITY");

  // Distinct owners for filtering dropdown
  const distinctOwners = useMemo(() => {
    return Array.from(
      new Set(
        findings
          .map((f) => f.owner)
          .filter((o): o is string => Boolean(o && o !== "—"))
      )
    ).sort();
  }, [findings]);

  // Comprehensive Filter Logic
  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      // Role prioritization (filter noise for CEO if low)
      if (activeRole === "CEO" && f.severity === "Low" && selectedSeverity === "ALL") return false;

      // 1. Severity filter
      if (selectedSeverity !== "ALL" && f.severity !== selectedSeverity) return false;

      // 2. Owner filter
      if (selectedOwner !== "ALL" && f.owner !== selectedOwner) return false;

      // 3. Status filter
      if (selectedStatus !== "ALL") {
        if (selectedStatus === "NEW" && f.status !== "NEW" && f.status !== "OPEN") return false;
        else if (selectedStatus === "AWAITING_OUTCOME" && f.status !== "AWAITING_OUTCOME" && f.status !== "OUTCOME_PENDING") return false;
        else if (selectedStatus === "RESOLVED" && f.status !== "RESOLVED" && f.status !== "LEARNED" && f.status !== "VALIDATED") return false;
        else if (selectedStatus === "ACTIVE" && (f.status === "VALIDATED" || f.status === "RESOLVED" || f.status === "LEARNED")) return false;
        else if (selectedStatus !== "NEW" && selectedStatus !== "AWAITING_OUTCOME" && selectedStatus !== "RESOLVED" && selectedStatus !== "ACTIVE" && f.status !== selectedStatus) {
          return false;
        }
      }

      // 4. Domain / Context filter
      if (selectedDomain !== "ALL" && f.operatingContext !== selectedDomain) return false;

      // 5. Layer filter
      if (selectedLayer !== "ALL") {
        const itemLayer = f.layer || (f.id.includes("BOT") ? "Layer 1 — Process Reality" : f.id.includes("OWN") ? "Layer 2 — Decision & Governance" : "Layer 3 — Outcomes & Resilience");
        if (!itemLayer.includes(selectedLayer)) return false;
      }

      // 6. Age filter
      if (selectedAge !== "ALL") {
        const findingDate = new Date(f.createdAt || Date.now());
        const ageDays = (Date.now() - findingDate.getTime()) / (1000 * 3600 * 24);
        if (selectedAge === "<7d" && ageDays >= 7) return false;
        if (selectedAge === "7-30d" && (ageDays < 7 || ageDays > 30)) return false;
        if (selectedAge === ">30d" && ageDays <= 30) return false;
      }

      // 7. Readiness Impact filter
      if (selectedReadinessImpact !== "ALL") {
        const impact = f.readinessImpact || (f.severity === "Critical" ? "BLOCKER" : f.severity === "High" ? "HIGH" : "MODERATE");
        if (impact !== selectedReadinessImpact) return false;
      }

      // 8. Category filter
      if (selectedCategory !== "ALL" && f.category !== selectedCategory) return false;

      return true;
    });
  }, [
    findings,
    activeRole,
    selectedSeverity,
    selectedOwner,
    selectedStatus,
    selectedDomain,
    selectedLayer,
    selectedAge,
    selectedReadinessImpact,
    selectedCategory,
  ]);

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

  const openBeforeAfter = (f: OperationalFinding) => {
    setActiveFinding(f);
    setIsBeforeAfterOpen(true);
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

    // Requirement 9 guardrail: If actual outcome is unknown or empty, do not fabricate learning
    const finalLearning = actualOutcome.trim() ? learningNote : "Insufficient outcome evidence.";

    setIsSubmitting(true);
    try {
      await onRecordOutcome({
        id: activeFinding.id,
        actualOutcome: actualOutcome.trim() ? actualOutcome : "Outcome pending",
        outcomeVariancePercent: Number(outcomeVariance),
        validationStatus,
        learningGenerated: finalLearning,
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
        title: newTitle || `Operational Intervention: ${newProcess}`,
        process: newProcess,
        sourceEvidence: newProblem,
        source: "Operational Diagnostic Engine",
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
      setNewTitle("");
      setNewProblem("");
      setNewAction("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics summary
  const criticalCount = findings.filter(
    (f) => f.severity === "Critical" && f.status !== "VALIDATED" && f.status !== "RESOLVED" && f.status !== "LEARNED"
  ).length;
  const decisionRequiredCount = findings.filter((f) => f.status === "DECISION_REQUIRED").length;
  const validatedCount = findings.filter(
    (f) => f.status === "VALIDATED" || f.status === "RESOLVED" || f.status === "LEARNED"
  ).length;
  const totalCostInaction = findings
    .filter((f) => f.status !== "VALIDATED" && f.status !== "RESOLVED" && f.status !== "LEARNED")
    .reduce((acc, f) => acc + (f.costOfInactionAnnual || 0), 0);

  return (
    <div className="space-y-6">
      {/* SaaS Operational Attention Header */}
      <div className="panel p-6 border-l-4 border-l-primary bg-card shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs uppercase tracking-wider text-primary font-bold">
                Operational Attention Queue
              </span>
              <span className="rounded bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-400 flex items-center gap-1">
                <AlertOctagon className="h-3 w-3" /> {criticalCount} Critical Items Need Decisions
              </span>
              <span className="rounded bg-secondary border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                OpsArchitect Recurring Operating Loop
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              What Needs Operational Follow-Through Now?
            </h2>
            <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
              Moving beyond one-off assessments into an active operational product. Every finding is traceable through:{" "}
              <strong className="text-foreground font-mono">
                EVIDENCE &rarr; OWNER &rarr; DECISION RIGHT &rarr; ACTION &rarr; OUTCOME &rarr; LEARNING
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onRefresh && (
              <button
                type="button"
                onClick={() => onRefresh()}
                className="px-3 py-1.5 rounded-md border border-border bg-secondary/50 text-xs font-mono text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Refresh Attention Queue"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            )}
            {onSaveFinding && (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="px-3.5 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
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
            <div className="text-[10px] text-muted-foreground mt-0.5">Annualized operating drag</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Decisions Required</div>
            <div className="text-xl font-bold font-mono text-amber-400 mt-1">{decisionRequiredCount}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Blocked on authority sign-off</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Validated &amp; Resolved</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{validatedCount}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">Closed-loop institutional outcomes</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
            <div className="text-[11px] font-mono text-muted-foreground uppercase">Queue Display Filter</div>
            <div className="text-sm font-bold text-foreground mt-1 truncate">{activeRole} Perspective</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">{filteredFindings.length} active items displayed</div>
          </div>
        </div>

        {/* Multi-Dimensional Filter Controls (Requirement 3: severity, owner, status, domain, layer, age, readiness impact) */}
        <div className="mt-4 pt-4 border-t border-border/70 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Filter className="h-3.5 w-3.5 text-primary" /> Filter Operational Attention Queue
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-xs">
            {/* 1. Severity */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Severity</label>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* 2. Status */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Lifecycle Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">All Active Items</option>
                <option value="NEW">New</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="DECISION_REQUIRED">Decision Required</option>
                <option value="ACTION_IN_PROGRESS">Action In Progress</option>
                <option value="AWAITING_OUTCOME">Awaiting Outcome</option>
                <option value="VALIDATED">Validated</option>
                <option value="NEEDS_REASSESSMENT">Needs Reassessment</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            {/* 3. Owner */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Assigned Owner</label>
              <select
                value={selectedOwner}
                onChange={(e) => setSelectedOwner(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">All Owners</option>
                {distinctOwners.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Domain Context */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Operating Domain</label>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">All Domains</option>
                <option value="Core Enterprise">Core Enterprise</option>
                <option value="Hospitality">Hospitality</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Custom Industry">Custom Industry</option>
              </select>
            </div>

            {/* 5. Layer */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Architecture Layer</label>
              <select
                value={selectedLayer}
                onChange={(e) => setSelectedLayer(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">All Layers</option>
                <option value="Layer 1">Layer 1 (Process Reality)</option>
                <option value="Layer 2">Layer 2 (Decision &amp; Gov)</option>
                <option value="Layer 3">Layer 3 (Outcomes &amp; Res)</option>
              </select>
            </div>

            {/* 6. Age */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Finding Age</label>
              <select
                value={selectedAge}
                onChange={(e) => setSelectedAge(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">Any Age</option>
                <option value="<7d">&lt; 7 Days</option>
                <option value="7-30d">7 – 30 Days</option>
                <option value=">30d">&gt; 30 Days</option>
              </select>
            </div>

            {/* 7. Readiness Impact */}
            <div>
              <label className="text-[10px] font-mono text-muted-foreground block mb-1">Readiness Impact</label>
              <select
                value={selectedReadinessImpact}
                onChange={(e) => setSelectedReadinessImpact(e.target.value)}
                className="w-full bg-secondary/80 border border-border rounded px-2 py-1 text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="ALL">All Impacts</option>
                <option value="BLOCKER">Gating Blocker</option>
                <option value="HIGH">High Impact</option>
                <option value="MODERATE">Moderate</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Findings Cards List — Explicit 6-Question Structure (Requirement 3) */}
      <div className="space-y-4">
        {filteredFindings.length === 0 ? (
          <div className="panel p-12 text-center text-muted-foreground border-dashed">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3 opacity-80" />
            <h3 className="text-base font-semibold text-foreground">No Operational Findings in this View</h3>
            <p className="text-xs mt-1">
              All prioritized items for the selected criteria have been resolved, or no findings match the filter.
            </p>
          </div>
        ) : (
          filteredFindings.map((finding) => {
            const isEscalated = finding.escalationState?.isEscalated;
            const completedMilestones = (finding.milestones || []).filter((m) => m.status === "COMPLETED").length;
            const displayOutcome = finding.actualOutcome || "Outcome pending";
            const isResolvedOrValidated =
              finding.status === "VALIDATED" || finding.status === "RESOLVED" || finding.status === "LEARNED";

            return (
              <div
                key={finding.id}
                className={`panel p-5 border transition-all hover:border-primary/50 relative bg-card ${
                  finding.severity === "Critical" ? "border-rose-500/30" : "border-border"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-3 flex-1">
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
                      <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${statusBadgeMap[finding.status] || "border-border text-muted-foreground"}`}>
                        {finding.status.replace(/_/g, " ")}
                      </span>
                      {finding.readinessImpact === "BLOCKER" && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-rose-500/15 text-rose-400 border border-rose-500/30">
                          Readiness Blocker
                        </span>
                      )}
                      {isEscalated && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Escalated to {finding.escalationState.escalatedToRole || "Executive"}
                        </span>
                      )}
                    </div>

                    {/* STRUCTURED 6 CORE QUESTIONS (Requirement 3) */}
                    <div className="space-y-2 pt-1 text-xs">
                      {/* 1. WHAT IS THE ISSUE? */}
                      <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 space-y-1">
                        <div className="text-[10px] font-mono uppercase font-bold text-primary flex items-center gap-1.5">
                          <span className="size-4 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[9px]">1</span>
                          WHAT IS THE ISSUE?
                        </div>
                        <h3 className="text-sm font-bold text-foreground">
                          {finding.title || finding.process}: {finding.signal}
                        </h3>
                        <p className="text-muted-foreground leading-relaxed">
                          <strong className="text-foreground">Observed Reality: </strong>
                          {finding.sourceEvidence}
                        </p>
                      </div>

                      {/* 2. WHY DOES IT MATTER? */}
                      <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 space-y-1">
                        <div className="text-[10px] font-mono uppercase font-bold text-rose-400 flex items-center gap-1.5">
                          <span className="size-4 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center text-[9px]">2</span>
                          WHY DOES IT MATTER?
                        </div>
                        <p className="text-foreground font-medium">{finding.businessImpact}</p>
                        {finding.costOfInactionAnnual ? (
                          <div className="text-[11px] font-mono text-rose-400">
                            Quantifiable Inaction Cost: ${finding.costOfInactionAnnual.toLocaleString()}/yr
                          </div>
                        ) : null}
                      </div>

                      {/* 3 & 4. WHO OWNS IT? & WHO HAS DECISION AUTHORITY? */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {/* 3. WHO OWNS IT? */}
                        <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 space-y-1">
                          <div className="text-[10px] font-mono uppercase font-bold text-accent flex items-center gap-1.5">
                            <span className="size-4 rounded-full bg-accent/20 text-accent flex items-center justify-center text-[9px]">3</span>
                            WHO OWNS IT? (PROCESS OWNER)
                          </div>
                          <div className="font-semibold text-foreground text-sm">{finding.owner || "Unassigned"}</div>
                          <div className="text-[10px] text-muted-foreground">Accountable for operational execution &amp; triage</div>
                        </div>

                        {/* 4. WHO HAS DECISION AUTHORITY? */}
                        <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 space-y-1">
                          <div className="text-[10px] font-mono uppercase font-bold text-amber-400 flex items-center gap-1.5">
                            <span className="size-4 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[9px]">4</span>
                            WHO HAS DECISION AUTHORITY?
                          </div>
                          <div className="font-semibold text-foreground text-sm">{finding.decisionOwner || "Executive Lead"}</div>
                          <div className="text-[10px] text-muted-foreground leading-tight" title={finding.decisionRight}>
                            <strong className="text-foreground">Authority Boundary: </strong>{finding.decisionRight}
                          </div>
                        </div>
                      </div>

                      {/* 5 & 6. WHAT ACTION IS REQUIRED? & WHAT IS THE CURRENT STATUS? */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {/* 5. WHAT ACTION IS REQUIRED? */}
                        <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 space-y-1">
                          <div className="text-[10px] font-mono uppercase font-bold text-blue-400 flex items-center gap-1.5">
                            <span className="size-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[9px]">5</span>
                            WHAT ACTION IS REQUIRED?
                          </div>
                          <p className="font-medium text-foreground">{finding.requiredAction}</p>
                          <div className="text-[10px] font-mono text-muted-foreground">
                            Target Resolution: {finding.dueDate || "In 21 days"}
                          </div>
                        </div>

                        {/* 6. WHAT IS THE CURRENT STATUS? */}
                        <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 space-y-1">
                          <div className="text-[10px] font-mono uppercase font-bold text-emerald-400 flex items-center gap-1.5">
                            <span className="size-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[9px]">6</span>
                            WHAT IS THE CURRENT STATUS?
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${statusBadgeMap[finding.status] || "border-border"}`}>
                              {finding.status.replace(/_/g, " ")}
                            </span>
                            <span className="text-[11px] font-mono text-muted-foreground">
                              Outcome: <strong className={finding.actualOutcome ? "text-emerald-400" : "text-amber-400"}>{displayOutcome}</strong>
                            </span>
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            Validation: {finding.validationStatus} ({completedMilestones} of {(finding.milestones || []).length} milestones completed)
                          </div>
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

                    {/* Outcome Validation Display */}
                    {finding.actualOutcome && (
                      <div className="p-3 rounded bg-emerald-950/20 border border-emerald-500/30 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" /> Validated Closed-Loop Outcome
                          </div>
                          {finding.outcomeVariancePercent !== undefined && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 font-bold border border-emerald-500/20">
                              Variance: {finding.outcomeVariancePercent > 0 ? `+${finding.outcomeVariancePercent}%` : `${finding.outcomeVariancePercent}%`}
                            </span>
                          )}
                        </div>
                        <div className="text-foreground">{finding.actualOutcome}</div>
                        <div className="text-muted-foreground text-[11px]">
                          <strong className="text-emerald-300">Institutional Learning: </strong>
                          {finding.learningGenerated || "Insufficient outcome evidence."}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="lg:w-48 shrink-0 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-4 space-y-3">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-muted-foreground">Inaction Cost</div>
                      <div className="text-lg font-bold font-mono text-rose-400">
                        ${((finding.costOfInactionAnnual || 0) / 1000).toFixed(0)}k/year
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        Due: {finding.dueDate || "In 14 days"}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => openFollowThrough(finding)}
                        className="w-full py-2 px-3 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                      >
                        Follow Through <ChevronRight className="h-3.5 w-3.5" />
                      </button>

                      {isResolvedOrValidated && (
                        <button
                          type="button"
                          onClick={() => openBeforeAfter(finding)}
                          className="w-full py-1.5 px-3 rounded-md border border-emerald-500/30 bg-emerald-950/20 hover:bg-emerald-950/40 text-emerald-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <History className="h-3 w-3" /> Before vs After
                        </button>
                      )}
                    </div>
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
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border p-6 shadow-2xl text-foreground">
            <DialogHeader className="border-b border-border pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-primary">{activeFinding.id}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${severityBadgeMap[activeFinding.severity]}`}>
                  {activeFinding.severity}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${statusBadgeMap[activeFinding.status] || "border-border text-muted-foreground"}`}>
                  Current: {activeFinding.status}
                </span>
              </div>
              <DialogTitle className="text-lg font-bold text-foreground mt-1">
                Operational Follow-Through: {activeFinding.title || activeFinding.process}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Advance lifecycle status, record measured outcomes, and codify institutional learning into SOP policy.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 pt-4 text-xs">
              {/* Grounded Evidence Context */}
              <div className="p-3 rounded-lg bg-secondary/30 border border-border/80 text-xs space-y-2">
                <div>
                  <strong className="text-foreground">Source Evidence: </strong>
                  <span className="text-muted-foreground">{activeFinding.sourceEvidence}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div>
                    <span className="text-muted-foreground">Decision Owner (Authority): </span>
                    <span className="text-foreground font-semibold">{activeFinding.decisionOwner}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Process Owner (Action): </span>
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
                      className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary cursor-pointer"
                    >
                      <option value="NEW">NEW</option>
                      <option value="ASSIGNED">ASSIGNED (Owner Appointed)</option>
                      <option value="DECISION_REQUIRED">DECISION_REQUIRED (Awaiting Right)</option>
                      <option value="ACTION_IN_PROGRESS">ACTION_IN_PROGRESS (Workflow Underway)</option>
                      <option value="AWAITING_OUTCOME">AWAITING_OUTCOME (Measuring Results)</option>
                      <option value="VALIDATED">VALIDATED (Variance Confirmed)</option>
                      <option value="NEEDS_REASSESSMENT">NEEDS_REASSESSMENT (Review Cycle)</option>
                      <option value="RESOLVED">RESOLVED (Action Complete &amp; Verified)</option>
                      <option value="ESCALATED">ESCALATED (Above Delegation Limit)</option>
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
                    className="px-3.5 py-1.5 rounded bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? "Saving..." : "Update Lifecycle Status"}
                  </button>
                </div>
              </form>

              {/* Section 2: Outcome Validation & Institutional Learning */}
              <form onSubmit={handleOutcomeSubmit} className="space-y-3 p-4 rounded-lg border border-emerald-500/30 bg-emerald-950/10">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                    <Award className="h-3.5 w-3.5" /> Closed-Loop Outcome Validation &amp; Institutional Learning
                  </h4>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    Evidence Required
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Transform this operational finding into permanent institutional memory. Validate whether the expected outcome occurred based on empirical floor telemetry.
                </p>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">
                    Actual Measured Outcome (Leave blank to keep &quot;Outcome pending&quot;)
                  </label>
                  <textarea
                    value={actualOutcome}
                    onChange={(e) => setActualOutcome(e.target.value)}
                    rows={2}
                    placeholder="e.g. Turnaround latency cut from 4.2 days to 6.5 hours across 140 quotes. Margin compliance reached 99.2%."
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
                      className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary cursor-pointer"
                    >
                      <option value="VALIDATED">VALIDATED (Verified by Data)</option>
                      <option value="PARTIALLY_VALIDATED">PARTIALLY_VALIDATED (Inconclusive)</option>
                      <option value="INSUFFICIENT_EVIDENCE">INSUFFICIENT_EVIDENCE</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-mono text-muted-foreground block">
                      Institutional Learning Note
                    </label>
                    {!actualOutcome.trim() && (
                      <span className="text-[10px] text-amber-400 font-mono">
                        * Will record as &quot;Insufficient outcome evidence.&quot; until outcome is measured
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={learningNote}
                    onChange={(e) => setLearningNote(e.target.value)}
                    placeholder="e.g. Frontline leads require $1,000 threshold to prevent shift bottlenecks."
                    disabled={!actualOutcome.trim()}
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Standard Operating Rule / SOP Codified</label>
                  <input
                    type="text"
                    value={policyUpdate}
                    onChange={(e) => setPolicyUpdate(e.target.value)}
                    placeholder="e.g. SOP-104: Section 4 updated with delegated authority schedule."
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? "Recording..." : "Record Outcome & Save Learning"}
                  </button>
                </div>
              </form>

              {/* Section 3: Immutable Audit Trail */}
              {activeFinding.auditHistory && activeFinding.auditHistory.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5 text-primary" /> Immutable Operational Audit Trail
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {activeFinding.auditHistory.map((a) => (
                      <div
                        key={a.id}
                        className="p-2.5 rounded bg-secondary/30 border border-border/60 text-xs flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-foreground">{a.action}</div>
                          <div className="text-muted-foreground mt-0.5">{a.notes || a.actor}</div>
                          {a.fieldChanged && (
                            <div className="font-mono text-[10px] text-primary mt-0.5">
                              {a.fieldChanged}: {a.previousValue || "none"} &rarr; {a.newValue}
                            </div>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground shrink-0 text-right">
                          <div className="font-semibold text-foreground">{a.actor}</div>
                          <div>{new Date(a.timestamp).toLocaleString()}</div>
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

      {/* Before vs After Reassessment Modal (Requirement 8) */}
      {activeFinding && isBeforeAfterOpen && (
        <Dialog open={isBeforeAfterOpen} onOpenChange={setIsBeforeAfterOpen}>
          <DialogContent className="max-w-xl bg-card border-border p-6 shadow-2xl text-foreground">
            <DialogHeader className="border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary">{activeFinding.id}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                  Reassessment Comparison
                </span>
              </div>
              <DialogTitle className="text-lg font-bold text-foreground mt-1">
                Before vs After: {activeFinding.title || activeFinding.process}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Comparing pre-intervention operational baseline against post-intervention validated results.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                {/* BEFORE */}
                <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-950/15 space-y-2">
                  <span className="label-eyebrow text-rose-400">BEFORE (BASELINE AUDIT)</span>
                  <div className="space-y-1">
                    <strong className="text-foreground block">Original Friction:</strong>
                    <p className="text-muted-foreground">{activeFinding.sourceEvidence}</p>
                  </div>
                  <div className="pt-2 border-t border-border/50 font-mono text-[11px] text-rose-300">
                    Baseline Inaction Cost: ${(activeFinding.costOfInactionAnnual || 0).toLocaleString()}/yr
                  </div>
                </div>

                {/* AFTER */}
                <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-950/15 space-y-2">
                  <span className="label-eyebrow text-emerald-400">AFTER (VALIDATED OUTCOME)</span>
                  <div className="space-y-1">
                    <strong className="text-foreground block">Measured Outcome:</strong>
                    <p className="text-emerald-200 font-medium">
                      {activeFinding.actualOutcome || "Pending validation measurement"}
                    </p>
                  </div>
                  {activeFinding.policyOrRuleUpdate && (
                    <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
                      <strong className="text-emerald-400">Codified SOP: </strong>
                      {activeFinding.policyOrRuleUpdate}
                    </div>
                  )}
                </div>
              </div>

              {/* Institutional Learning */}
              <div className="p-3.5 rounded-lg bg-secondary/40 border border-border space-y-1">
                <span className="label-eyebrow text-primary">Permanent Institutional Learning</span>
                <p className="text-foreground font-medium">
                  {activeFinding.learningGenerated || "Insufficient outcome evidence."}
                </p>
              </div>

              <div className="flex justify-end pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsBeforeAfterOpen(false)}
                  className="px-4 py-1.5 rounded bg-secondary hover:bg-secondary/80 text-foreground font-medium text-xs cursor-pointer"
                >
                  Close Comparison
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Custom Operational Finding Modal */}
      {isCreateOpen && (
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-xl bg-card border-border p-6 shadow-2xl text-foreground">
            <DialogHeader className="border-b border-border pb-3">
              <DialogTitle className="text-lg font-bold text-foreground">
                Promote Evidence to Operational Finding
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Create a persistent follow-through finding with a designated owner, decision right, and 60–90 day milestones.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateFinding} className="space-y-4 pt-4 text-xs">
              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Finding Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Unassigned Authority on Room Inspection Sign-off"
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Process / Workflow Area</label>
                <input
                  type="text"
                  required
                  value={newProcess}
                  onChange={(e) => setNewProcess(e.target.value)}
                  placeholder="e.g. Commercial Quote & Pricing"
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
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary cursor-pointer"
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
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground font-mono focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    <option value="UNCLEAR_AUTHORITY">Unclear Authority</option>
                    <option value="REPEATED_ESCALATION">Repeated Escalation</option>
                    <option value="OWNERSHIP_GAP">Ownership Gap</option>
                    <option value="SINGLE_PERSON_DEPENDENCY">Single-Person Dependency</option>
                    <option value="RECURRING_BOTTLENECK">Recurring Bottleneck</option>
                    <option value="DECISION_CONFLICT">Decision Conflict</option>
                    <option value="HIGH_COST_OF_INACTION">High Cost of Inaction</option>
                    <option value="AUTOMATION_BLOCKED">Automation Blocked</option>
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
                    placeholder="e.g. Sales Ops Lead"
                    className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-muted-foreground block mb-1">Decision Owner (Who Decides)</label>
                  <input
                    type="text"
                    value={newDecisionOwner}
                    onChange={(e) => setNewDecisionOwner(e.target.value)}
                    placeholder="e.g. Operations Director"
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
                  placeholder="e.g. Full authority to discount standard quotes up to 15% without VP sign-off."
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-muted-foreground block mb-1">Required Intervention Action</label>
                <textarea
                  rows={2}
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value)}
                  placeholder="e.g. Eliminate secondary approval layer and publish updated discount charter..."
                  className="w-full bg-secondary border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3 py-1.5 rounded text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 rounded bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Promoting..." : "Create Live Operational Finding"}
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
