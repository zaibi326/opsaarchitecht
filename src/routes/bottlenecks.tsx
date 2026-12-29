// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { summarizeLabels } from "@/lib/findings/labels";
import {
  getDbState,
  toggleBottleneckResolved,
  addBottleneck,
  deleteBottleneck,
  saveOperationalFinding,
} from "@/lib/api";
import { toast } from "sonner";
import {
  Clock,
  DollarSign,
  Layers as LayersIcon,
  AlertTriangle,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

const TITLE = "Bottleneck Detection — OpsArchitect AI";
const DESC =
  "Repeated approvals, manual work, duplicate systems, shadow processes and reporting overload with root causes.";

export const Route = createFileRoute("/bottlenecks")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Bottlenecks,
});

const priorityStyle: Record<string, string> = {
  Critical: "text-signal-bad border-signal-bad bg-signal-bad/5",
  High: "text-signal-warn border-signal-warn bg-signal-warn/5",
  Medium: "text-muted-foreground border-border bg-muted/5",
};

const categories = [
  "Repeated approvals",
  "Manual work",
  "Information delays",
  "Duplicate systems",
  "Repeated meetings",
  "Disconnected teams",
  "Shadow processes",
  "Reporting overload",
];

const getBottleneckKpis = (title: string, category: string, priority: string) => {
  const t = title.toLowerCase();
  if (t.includes("redundant approval") || t.includes("pricing") || category.includes("approvals")) {
    return {
      hoursLost: 34,
      financialImpact: 45000,
      departments: ["Sales", "Finance"],
      businessRisk: "High",
      severity: "Critical",
      explanation:
        "Pricing quote review requires duplicate finance checkouts, adding days to commercial cycles.",
    };
  }
  if (t.includes("unowned steps") || t.includes("accountability") || t.includes("raci")) {
    return {
      hoursLost: 50,
      financialImpact: 65000,
      departments: ["Logistics", "Operations"],
      businessRisk: "High",
      severity: "Critical",
      explanation:
        "Process execution gaps live without a single owner, causing manual workarounds.",
    };
  }
  if (
    t.includes("manual re-keying") ||
    t.includes("salesforce") ||
    category.includes("Manual work")
  ) {
    return {
      hoursLost: 61,
      financialImpact: 96000,
      departments: ["Sales", "Operations", "Finance"],
      businessRisk: "Critical",
      severity: "Critical",
      explanation: "9 people copy data between HubSpot, Salesforce and SAP, creating record drift.",
    };
  }
  if (t.includes("delays") || t.includes("dispatch") || category.includes("delays")) {
    return {
      hoursLost: 42,
      financialImpact: 28000,
      departments: ["Operations", "Customer Support"],
      businessRisk: "Medium",
      severity: "High",
      explanation:
        "Dispatch statuses recorded on physical sheets and scanned only at shifts' ends.",
    };
  }
  if (t.includes("duplicate systems") || t.includes("silos") || category.includes("systems")) {
    return {
      hoursLost: 80,
      financialImpact: 75000,
      departments: ["Sales", "Marketing", "Finance"],
      businessRisk: "High",
      severity: "Critical",
      explanation:
        "Dual record entry on HubSpot and Salesforce requires manual reconciliation checks.",
    };
  }
  if (t.includes("meetings") || category.includes("meetings")) {
    return {
      hoursLost: 118,
      financialImpact: 54000,
      departments: ["Leadership"],
      businessRisk: "Medium",
      severity: "Medium",
      explanation: "Leader hours are spent on status reports instead of standard metrics reviews.",
    };
  }
  if (t.includes("disconnected") || t.includes("production") || category.includes("teams")) {
    return {
      hoursLost: 35,
      financialImpact: 38000,
      departments: ["Sales", "Production"],
      businessRisk: "High",
      severity: "High",
      explanation:
        "Commitment dates agreed without capacity visibility, leading to shipping slippage.",
    };
  }
  if (t.includes("shadow") || t.includes("whatsapp") || category.includes("processes")) {
    return {
      hoursLost: 28,
      financialImpact: 32000,
      departments: ["Operations", "Sales"],
      businessRisk: "High",
      severity: "High",
      explanation:
        "Critical orders are rushed using personal chat apps, bypassing tracking standard procedures.",
    };
  }
  if (t.includes("reporting") || category.includes("overload")) {
    return {
      hoursLost: 18,
      financialImpact: 15000,
      departments: ["Finance", "Operations"],
      businessRisk: "Low",
      severity: "Medium",
      explanation: "Dozens of custom spreadsheets updated regularly with low active readership.",
    };
  }
  return {
    hoursLost: priority === "Critical" ? 45 : priority === "High" ? 25 : 12,
    financialImpact: priority === "Critical" ? 50000 : priority === "High" ? 30000 : 10000,
    departments: ["Operations"],
    businessRisk: priority === "Critical" ? "High" : priority === "High" ? "Medium" : "Low",
    severity: priority,
    explanation: "Operations bottleneck identified during diagnostic discovery.",
  };
};

function Bottlenecks() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Form states for custom bottleneck
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [impact, setImpact] = useState("");
  const [priority, setPriority] = useState<"Critical" | "High" | "Medium">("High");
  const [rootCause, setRootCause] = useState("");
  const [recommendation, setRecommendation] = useState("");

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const toggleResolvedMutation = useMutation({
    mutationFn: toggleBottleneckResolved,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Bottleneck status updated.");
    },
    onError: () => {
      toast.error("Failed to update bottleneck status.");
    },
  });

  const addBottleneckMutation = useMutation({
    mutationFn: addBottleneck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      setShowAddForm(false);
      setTitle("");
      setImpact("");
      setRootCause("");
      setRecommendation("");
      toast.success("Custom bottleneck added.");
    },
    onError: () => {
      toast.error("Failed to add bottleneck.");
    },
  });

  const deleteBottleneckMutation = useMutation({
    mutationFn: deleteBottleneck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Bottleneck deleted.");
    },
    onError: () => {
      toast.error("Failed to delete bottleneck.");
    },
  });

  const promoteFindingMutation = useMutation({
    mutationFn: saveOperationalFinding,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      queryClient.invalidateQueries({ queryKey: ["operationalFindings"] });
      toast.success("Bottleneck promoted to Operational Attention Queue!");
    },
    onError: (err: any) => {
      toast.error(`Failed to promote bottleneck: ${err?.message || "Unknown error"}`);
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

  const customList = dbState.custom_bottlenecks || [];

  // --- AUTOMATED DETECTION RULES ---
  const autoBottlenecks: Array<{
    id: string;
    title: string;
    category: string;
    impact: string;
    priority: "Critical" | "High" | "Medium";
    rootCause: string;
    recommendation: string;
    isAuto: boolean;
    resolved: boolean;
  }> = [];

  // Rule 1: Duplicate approvals in workflow nodes
  const duplicateApprovals = dbState.workflow_nodes.filter((n) => n.flag === "duplicate");
  if (duplicateApprovals.length > 0) {
    autoBottlenecks.push({
      id: "auto-dup-approval",
      title: `Redundant approval points in workflow: ${summarizeLabels(duplicateApprovals.map((n) => n.label))}`,
      category: "Repeated approvals",
      impact: "Creates friction in flow time; steps are blocked waiting for duplicate review.",
      priority: "Critical",
      rootCause: "Same scope is re-verified at sequential stages.",
      recommendation: "Consolidate into a single delegated approval with value thresholds.",
      isAuto: true,
      resolved: false,
    });
  }

  // Rule 2: Accountability gaps in RACI matrix
  const unownedSteps = dbState.ownership.filter((o) => o.issue === "no-owner");
  if (unownedSteps.length > 0) {
    autoBottlenecks.push({
      id: "auto-unowned-steps",
      title: `Accountability gaps: ${unownedSteps.length} unowned steps in operating model`,
      category: "Information delays",
      impact: "Process steps stall because no individual or role is accountable for completion.",
      priority: "Critical",
      rootCause: "RACI matrix incomplete; handoff points undefined between functional silos.",
      recommendation: "Assign single accountable owner (A) to every workflow step in Ownership engine.",
      isAuto: true,
      resolved: false,
    });
  }

  // Rule 3: Conflicting roles in RACI matrix
  const conflictingSteps = dbState.ownership.filter((o) => ["conflicting", "multiple", "multiple-accountable"].includes(o.issue));
  if (conflictingSteps.length > 0) {
    autoBottlenecks.push({
      id: "auto-conflicting-steps",
      title: `Role ambiguity: ${conflictingSteps.length} steps with competing or conflicting owners`,
      category: "Disconnected teams",
      impact: "Decision paralysis and duplicate rework from competing departmental directives.",
      priority: "High",
      rootCause: "Multiple roles assigned as accountable or contradictory decision rights.",
      recommendation: "Clarify single-point accountability and convert secondary roles to Consulted.",
      isAuto: true,
      resolved: false,
    });
  }

  // Rule 4: System fragmentation (software sprawl)
  const softwareDiag = dbState.diagnostics.find((d) => d.id === "software");
  if (softwareDiag && softwareDiag.captured.length >= 6) {
    autoBottlenecks.push({
      id: "auto-software-sprawl",
      title: `Tool sprawl: ${softwareDiag.captured.length} disconnected software platforms across departments`,
      category: "Duplicate systems",
      impact: "Data re-entry, record drift, and lack of a single source of operational truth.",
      priority: "High",
      rootCause: "Departmental point solutions adopted without integration architecture.",
      recommendation: "Consolidate core workflows into system of record before introducing AI tools.",
      isAuto: true,
      resolved: false,
    });
  }

  // Rule 3: Information delay in workflow
  const delays = dbState.workflow_nodes.filter((n) => n.flag === "delay");
  if (delays.length > 0) {
    autoBottlenecks.push({
      id: "auto-delays",
      title: `Process delays mapped: ${summarizeLabels(delays.map((n) => n.label))}`,
      category: "Information delays",
      impact: "Process stalls; downstream tasks wait for notifications or document matching.",
      priority: "High",
      rootCause: "Event status captured on paper or manually re-keyed.",
      recommendation: "Digitize logging at the point of origin before automating reports.",
      isAuto: true,
      resolved: false,
    });
  }

  // Merge lists
  const allBottlenecks = [...autoBottlenecks, ...customList.map((b) => ({ ...b, isAuto: false }))];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addBottleneckMutation.mutate({
      title,
      category,
      impact,
      priority,
      rootCause,
      recommendation,
    });
  };

  const handleToggle = (id: string, isAuto: boolean) => {
    if (isAuto) {
      toast.info(
        "Auto-detected bottlenecks must be resolved by fixing process maps or RACI assignments directly.",
      );
      return;
    }
    toggleResolvedMutation.mutate(id);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this custom finding?")) {
      deleteBottleneckMutation.mutate(id);
    }
  };

  const handlePromoteBottleneck = (b: any) => {
    const kpis = getBottleneckKpis(b.title, b.category, b.priority);
    const today = new Date().toISOString().split("T")[0];
    const day30 = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    const day60 = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
    const day90 = new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0];

    promoteFindingMutation.mutate({
      id: `FIND-BOT-${b.id}-${Date.now().toString(36)}`,
      operatingContext: "Enterprise",
      process: b.title,
      signal: `Operational Bottleneck: ${b.title} [${b.priority}]`,
      category: b.category === "Repeated approvals" ? "UNRESOLVED_DECISION" : "OPERATIONAL_RISK",
      severity: b.priority === "Critical" ? "Critical" : b.priority === "High" ? "High" : "Medium",
      sourceEvidence: `Bottleneck Diagnostic: "${b.title}". Category: ${b.category}. Root Cause: ${b.rootCause}. Impact: ${b.impact}. Lost Capacity: ${kpis.hoursLost} hrs/wk. Financial Drag: $${kpis.financialImpact.toLocaleString()}/yr.`,
      businessImpact: `${b.impact} ($${kpis.financialImpact.toLocaleString()}/yr exposure, ${kpis.hoursLost} hrs lost weekly).`,
      owner: kpis.departments[0] || "Operations Lead",
      decisionOwner: "Operations Director",
      decisionRight: `Sanction workflow realignment and remove redundant review gates for "${b.title}".`,
      action: b.recommendation,
      status: "DECISION_REQUIRED",
      targetResolutionDate: day30,
      costOfInactionAnnual: kpis.financialImpact,
      escalationGovernance: {
        isEscalated: b.priority === "Critical",
        escalationThreshold: `Process cycle exceeds SLA by > 48 hours`,
        mandatoryHumanBoundary: `Mandatory operational lead sign-off required for changes affecting ${kpis.departments.join(" and ")}`,
        unresolvedConsequence: `Continued loss of ${kpis.hoursLost} hrs/wk and $${kpis.financialImpact.toLocaleString()} annual drag`,
      },
      targetOutcome: `Eliminate bottleneck friction; restore throughput and recover ${kpis.hoursLost} wasted hours weekly within 60 days.`,
      actualOutcome: "",
      outcomeVariancePercent: 0,
      validationStatus: "BASELINE_CAPTURED",
      learningGenerated: "",
      policyOrRuleUpdate: "",
      auditHistory: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          timestamp: new Date().toISOString(),
          actor: "Bottleneck Engine",
          action: "Bottleneck promoted to Operational Attention Queue",
        },
      ],
      followThroughMilestones: [
        {
          targetDay: 0,
          name: "Baseline",
          dueDate: today,
          status: "COMPLETED",
          evidenceNotes: `Initial baseline: ${kpis.hoursLost} hrs/week lost, $${kpis.financialImpact.toLocaleString()}/yr drag.`,
          metricSnapshot: "Baseline established",
        },
        {
          targetDay: 30,
          name: "Intervention Deployed",
          dueDate: day30,
          status: "PENDING",
          evidenceNotes: `Deploy recommendation: ${b.recommendation}.`,
          metricSnapshot: "Leading indicators underway",
        },
        {
          targetDay: 60,
          name: "Outcome Validation",
          dueDate: day60,
          status: "PENDING",
          evidenceNotes: "Audit queue turnaround and verify friction reduction.",
          metricSnapshot: "Lagging indicator audit",
        },
        {
          targetDay: 90,
          name: "Institutional Learning",
          dueDate: day90,
          status: "PENDING",
          evidenceNotes: "Codify permanent SLA rules into standard procedures.",
          metricSnapshot: "Permanent policy adjustment",
        },
      ],
      financialExposure: kpis.financialImpact,
      sourceBottleneckId: b.id,
    });
  };

  // KPI aggregates calculations
  const unresolvedBottlenecks = allBottlenecks.filter((b) => !b.resolved);
  const totalHoursLost = unresolvedBottlenecks.reduce(
    (sum, b) => sum + getBottleneckKpis(b.title, b.category, b.priority).hoursLost,
    0,
  );
  const totalFinancialImpact = unresolvedBottlenecks.reduce(
    (sum, b) => sum + getBottleneckKpis(b.title, b.category, b.priority).financialImpact,
    0,
  );

  const affectedDeptsSet = new Set<string>();
  unresolvedBottlenecks.forEach((b) => {
    getBottleneckKpis(b.title, b.category, b.priority).departments.forEach((d) =>
      affectedDeptsSet.add(d),
    );
  });

  const criticalCount = unresolvedBottlenecks.filter((b) => b.priority === "Critical").length;
  const highRiskCount = unresolvedBottlenecks.filter(
    (b) => b.priority === "High" || b.priority === "Critical",
  ).length;

  return (
    <AppShell>
      <PageHeader
        module="Module 04 — Bottleneck Detection"
        title="Where the operating model loses time."
        intro="Auto-detected process issues are computed dynamically from your workflow map and RACI mappings. Custom findings can be documented below. Mark findings as resolved to clear them from recommendations."
        actions={
          <div className="flex gap-4 items-center">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="border border-border px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors cursor-pointer text-foreground rounded"
            >
              {showAddForm ? "Cancel" : "+ Add Custom Finding"}
            </button>
          </div>
        }
      />

      <div className="space-y-6 px-6 py-10 md:px-10">
        <p className="text-xs text-muted-foreground">
          Hours and costs here are typical figures for each kind of bottleneck, not measured in your company. Enter your
          own on the <Link to="/cost-of-friction" className="text-accent underline">Cost of Friction</Link> page.
        </p>
        {/* Executive KPI Summary Widgets */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="panel p-5 bg-card flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="label-eyebrow">Hours Lost (typical)</span>
              <Clock className="size-4 opacity-75" />
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-mono text-foreground">{totalHoursLost}</span>
              <span className="text-[10px] text-muted-foreground ml-1">hrs/wk</span>
            </div>
          </div>

          <div className="panel p-5 bg-card flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="label-eyebrow">Cost (typical)</span>
              <DollarSign className="size-4 opacity-75 text-signal-bad" />
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-mono text-signal-bad">
                ${(totalFinancialImpact / 1000).toFixed(0)}k
              </span>
              <span className="text-[10px] text-muted-foreground ml-1">/yr</span>
            </div>
          </div>

          <div className="panel p-5 bg-card flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="label-eyebrow">Depts Affected</span>
              <LayersIcon className="size-4 opacity-75" />
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-mono text-foreground">
                {affectedDeptsSet.size}
              </span>
              <span className="text-[10px] text-muted-foreground ml-1">business lines</span>
            </div>
          </div>

          <div className="panel p-5 bg-card flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="label-eyebrow">Critical Severity</span>
              <AlertTriangle className="size-4 opacity-75 text-signal-bad animate-pulse" />
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-mono text-signal-bad">{criticalCount}</span>
              <span className="text-[10px] text-muted-foreground ml-1">bottlenecks</span>
            </div>
          </div>

          <div className="panel p-5 bg-card flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="label-eyebrow">High Risk Items</span>
              <ArrowUpDown className="size-4 opacity-75 text-signal-warn" />
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-mono text-signal-warn">{highRiskCount}</span>
              <span className="text-[10px] text-muted-foreground ml-1">unremediated</span>
            </div>
          </div>
        </section>

        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="panel p-6 space-y-4 max-w-xl bg-card">
            <div className="font-semibold text-xs uppercase tracking-wider">
              Document Custom Operational Finding
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="btitle" className="label-eyebrow">
                  Title / Symptom
                </label>
                <input
                  id="btitle"
                  placeholder="e.g. Inconsistent month-end invoicing"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
              <div>
                <label htmlFor="bcategory" className="label-eyebrow">
                  Category
                </label>
                <select
                  id="bcategory"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground rounded"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bpriority" className="label-eyebrow">
                  Priority
                </label>
                <select
                  id="bpriority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "Critical" | "High" | "Medium")}
                  className="mt-1.5 w-full border border-input bg-background p-2 text-xs outline-none focus:border-accent text-foreground rounded"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bimpact" className="label-eyebrow">
                  Operational Impact
                </label>
                <input
                  id="bimpact"
                  placeholder="e.g. Leads to 2 days delay and 11% customer drop-off"
                  value={impact}
                  onChange={(e) => setImpact(e.target.value)}
                  className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bcause" className="label-eyebrow">
                  Root Cause
                </label>
                <textarea
                  id="bcause"
                  placeholder="Why does this happen?"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  rows={3}
                  className="mt-1.5 w-full resize-none border border-input bg-background p-3 text-xs outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="brecom" className="label-eyebrow">
                  Remediation Recommendation
                </label>
                <textarea
                  id="brecom"
                  placeholder="What is the non-technical structural fix?"
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                  rows={3}
                  className="mt-1.5 w-full resize-none border border-input bg-background p-3 text-xs outline-none focus:border-accent text-foreground rounded"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={addBottleneckMutation.isPending}
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 hover:opacity-90 transition-opacity cursor-pointer rounded"
            >
              {addBottleneckMutation.isPending ? "Adding..." : "Add Finding"}
            </button>
          </form>
        )}

        {/* Bottleneck interactive list */}
        <div className="space-y-4">
          {allBottlenecks.map((b) => {
            const kpis = getBottleneckKpis(b.title, b.category, b.priority);
            const isExpanded = expandedId === b.id;
            return (
              <article
                key={b.id}
                className={`panel border-l-4 transition-all duration-200 ${
                  b.resolved
                    ? "opacity-50 border-dashed border-l-muted bg-card/25"
                    : b.priority === "Critical"
                      ? "border-l-signal-bad bg-card hover:bg-secondary/10"
                      : b.priority === "High"
                        ? "border-l-signal-warn bg-card hover:bg-secondary/10"
                        : "border-l-muted bg-card hover:bg-secondary/10"
                }`}
              >
                {/* Clickable Header card */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : b.id)}
                  className="p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 cursor-pointer"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="label-eyebrow">{b.category}</span>
                      {b.isAuto && (
                        <span className="font-mono text-[8px] bg-accent/10 border border-accent/20 text-accent px-1.5 py-0.5 rounded tracking-wider">
                          Auto-Detected
                        </span>
                      )}
                    </div>
                    <h3
                      className={`mt-1.5 text-base font-bold text-foreground ${b.resolved ? "line-through" : ""}`}
                    >
                      {b.title}
                    </h3>
                  </div>

                  {/* Compact KPI Badges */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] label-eyebrow">Hours Lost</span>
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {kpis.hoursLost} hrs/wk
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] label-eyebrow">Impact</span>
                      <span className="font-mono text-xs font-semibold text-foreground">
                        ${(kpis.financialImpact / 1000).toFixed(0)}k/yr
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] label-eyebrow">Risk Profile</span>
                      <span className="font-mono text-xs font-bold text-signal-warn">
                        {kpis.businessRisk}
                      </span>
                    </div>
                    <span
                      className={`border px-2 py-0.5 font-mono text-[8px] tracking-widest uppercase rounded font-bold ${priorityStyle[b.priority]}`}
                    >
                      {b.priority}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="size-4" />
                    ) : (
                      <ChevronDown className="size-4" />
                    )}
                  </div>
                </div>

                {/* Expanded Details section */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-border/60 pt-4 bg-secondary/5 space-y-4 animate-slide-in">
                    <div className="grid gap-4 sm:grid-cols-3 text-xs leading-relaxed">
                      <div>
                        <span className="label-eyebrow block">Operational Explanation</span>
                        <p className="mt-1 text-muted-foreground font-medium">{kpis.explanation}</p>
                      </div>
                      <div>
                        <span className="label-eyebrow block">Root Cause Analysis</span>
                        <p className="mt-1 text-muted-foreground font-medium">{b.rootCause}</p>
                      </div>
                      <div>
                        <span className="label-eyebrow block">AI Strategic Recommendation</span>
                        <p className="mt-1 text-foreground font-bold">{b.recommendation}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <span className="label-eyebrow">Affected Lines:</span>
                      {kpis.departments.map((dept) => (
                        <span
                          key={dept}
                          className="font-mono text-[9px] bg-secondary border border-border px-1.5 py-0.5 rounded text-muted-foreground"
                        >
                          {dept}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggle(b.id, b.isAuto);
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-all ${
                            b.resolved
                              ? "bg-signal-good/10 text-signal-good border border-signal-good/20 hover:bg-signal-good/20"
                              : "border border-border hover:bg-secondary text-foreground bg-background"
                          }`}
                        >
                          {b.resolved ? "✓ Resolved" : "Mark Resolved"}
                        </button>

                        {(() => {
                          const existingF = (dbState?.operational_findings || []).find(
                            (f: any) => f.process === b.title || f.sourceBottleneckId === b.id
                          );
                          if (existingF) {
                            return (
                              <Link
                                to="/dashboard"
                                onClick={(e) => e.stopPropagation()}
                                className="px-3 py-1.5 text-xs font-semibold rounded bg-signal-good/15 text-signal-good border border-signal-good/30 hover:bg-signal-good/20 flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="size-3.5" />
                                <span>In Queue ({existingF.status})</span>
                              </Link>
                            );
                          }
                          return (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePromoteBottleneck(b);
                              }}
                              disabled={promoteFindingMutation.isPending}
                              className="bg-accent text-accent-foreground px-3 py-1.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5"
                            >
                              <ShieldAlert className="size-3.5" />
                              <span>
                                {promoteFindingMutation.isPending ? "Promoting..." : "Promote to Attention Queue"}
                              </span>
                            </button>
                          );
                        })()}
                      </div>

                      {!b.isAuto && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(b.id);
                          }}
                          className="text-xs text-destructive/70 hover:text-destructive cursor-pointer hover:underline"
                        >
                          Delete Finding
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
