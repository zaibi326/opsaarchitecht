import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { SampleNotice } from "@/components/sample-notice";
import { RecordActions, RecordEditor, type RecordField } from "@/components/record-editor";
import { useOrgDocument } from "@/hooks/use-org-document";
import { getDbState, saveOperationalFinding } from "@/lib/api";
import { toast } from "sonner";
import {
  toResilienceItem,
  type OwnDependency,
  getResilienceAnalysis,
  type DependencyResilienceItem,
  type ResilienceSeverity,
} from "@/lib/outcomes-resilience/engine";
import {
  ShieldAlert,
  AlertTriangle,
  Users,
  ShieldCheck,
  FileText,
  UserX,
  UserCheck,
  DollarSign,
  ArrowRight,
  LifeBuoy,
  Building2,
  CheckCircle2,
  HelpCircle,
  TrendingUp,
} from "lucide-react";

const TITLE = "Dependency & Resilience — Layer 3 Outcomes, Learning & Resilience";
const DESC =
  "Distinguishing between Real Organisational Capability and Capability Rescued by Individuals: Single-person dependencies, single approval points, undocumented knowledge, and backup ownership gaps.";

export const Route = createFileRoute("/resilience")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: ResiliencePage,
});

const FIELDS: RecordField<OwnDependency>[] = [
  { key: "title", label: "Which work depends on one person?", required: true, placeholder: "Pricing roof estimates" },
  { key: "keyRoleInvolved", label: "Who does it today?", required: true },
  { key: "backupRole", label: "Who can cover for them? (leave empty if nobody)" },
  { key: "department", label: "Team or department" },
  { key: "severity", label: "How serious is it if they are away?", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
  { key: "costOfRescueAnnually", label: "Extra cost per year ($, if known)", type: "number" },
  { key: "sopDocumented", label: "The steps are written down", type: "checkbox" },
  { key: "riskIfPersonUnavailable", label: "What stops when they are away?", type: "textarea", required: true },
  { key: "rescuePattern", label: "What do they do to keep it running?", type: "textarea" },
  { key: "underlyingProcessDefect", label: "Why does it depend on them?", type: "textarea" },
  { key: "recommendedRemediation", label: "What would fix it?", type: "textarea" },
];

const NOT_FILLED = "Not filled in yet.";

export function ResiliencePage() {
  const queryClient = useQueryClient();
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedItemId, setSelectedItemId] = useState<string>("res-1");

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const { value: own, save, status, reload } = useOrgDocument<OwnDependency[]>("resilience", () => []);
  const [editing, setEditing] = useState<OwnDependency | null>(null);
  const isExample = own.length === 0;
  const analysis = getResilienceAnalysis(isExample ? undefined : own.map(toResilienceItem));

  const store = async (next: OwnDependency[]) => {
    const saved = await save(next);
    // Ownership and Workflow show these too, so refresh what they read.
    if (saved) await queryClient.invalidateQueries({ queryKey: ["dbState"] });
    return saved;
  };
  const items = analysis.items;

  const filteredItems = items.filter((item) => {
    if (selectedSeverity !== "ALL" && item.severity !== selectedSeverity) return false;
    if (selectedStatus !== "ALL" && item.capabilityStatus !== selectedStatus) return false;
    return true;
  });

  const selectedItem = items.find((i) => i.id === selectedItemId) || items[0];

  const promoteMutation = useMutation({
    mutationFn: saveOperationalFinding,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      queryClient.invalidateQueries({ queryKey: ["operationalFindings"] });
      toast.success("Resilience finding promoted to Operational Attention Queue!");
    },
    onError: (err: any) => {
      toast.error(`Failed to promote finding: ${err?.message || "Unknown error"}`);
    },
  });

  const existingFinding = (dbState?.operational_findings || []).find(
    (f: any) => f.signal?.startsWith(`Fragility Alert: ${selectedItem.title} (`)
  );

  const handlePromoteToQueue = (item: DependencyResilienceItem) => {
    const today = new Date().toISOString().split("T")[0];
    const day30 = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    const day60 = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
    const day90 = new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0];

    const milestoneList = [
      {
        targetDay: 0,
        name: "Baseline",
        dueDate: today,
        status: "COMPLETED" as const,
        evidenceNotes: `Initial baseline: $${item.costOfRescueAnnually.toLocaleString()}/yr rescue cost. Tribal knowledge dependency in ${item.keyRoleInvolved}.`,
        metricSnapshot: "Baseline established",
      },
      {
        targetDay: 30,
        name: "SOP & Backup Appointment",
        dueDate: day30,
        status: "PENDING" as const,
        evidenceNotes: `Document standard operating procedure and designate named backup role for ${item.keyRoleInvolved}.`,
        metricSnapshot: "Leading indicators underway",
      },
      {
        targetDay: 60,
        name: "Outcome Validation",
        dueDate: day60,
        status: "PENDING" as const,
        evidenceNotes: `Verify process execution without heroics intervention; audit handoff latency.`,
        metricSnapshot: "Lagging indicator audit",
      },
      {
        targetDay: 90,
        name: "Learning / Reassessment",
        dueDate: day90,
        status: "PENDING" as const,
        evidenceNotes: "Institutionalize learning into permanent policy and automated system governance.",
        metricSnapshot: "Permanent policy adjustment",
      },
    ];

    const escalationData = {
      isEscalated: item.severity === "CRITICAL",
      escalationThreshold: "Critical hero dependency with single point of failure and zero documented SOP",
      mandatoryHumanBoundary: "Manual managerial sign-off required for all handovers exceeding standard capacity",
      unresolvedConsequence: item.riskIfPersonUnavailable,
    };

    promoteMutation.mutate({
      id: `FIND-RES-${item.id}-${Date.now().toString(36)}`,
      title: `Single-Person Dependency: ${item.title}`,
      source: "Resilience Engine",
      layer: "Layer 3: Resilience",
      operatingContext: "Enterprise",
      process: item.title,
      signal: `Fragility Alert: ${item.title} (${item.capabilityStatus === "RESCUED_BY_INDIVIDUAL" ? "Rescued by People" : "Fragile Process Dependency"})`,
      category: item.capabilityStatus === "RESCUED_BY_INDIVIDUAL" ? "SINGLE_PERSON_DEPENDENCY" : "OPERATIONAL_RISK",
      severity: item.severity === "CRITICAL" ? "Critical" : item.severity === "HIGH" ? "High" : "Medium",
      sourceEvidence: `${isExample ? "Example dependency" : "Dependency"}: "${item.rescuePattern || NOT_FILLED}" Cause: "${item.underlyingProcessDefect || NOT_FILLED}" Risk If Absent: "${item.riskIfPersonUnavailable}". Annual Cost of Rescue: $${item.costOfRescueAnnually.toLocaleString()}/yr.`,
      businessImpact: `Annual operational friction $${item.costOfRescueAnnually.toLocaleString()}/yr. ${item.riskIfPersonUnavailable}`,
      owner: item.keyRoleInvolved,
      decisionOwner: item.backupRole || "Operations Director",
      decisionRight: `Formalize institutional handover and codify standard operating procedure. Sanction designated backup decision authority for ${item.backupRole || "alternate operational lead"}.`,
      requiredAction: item.recommendedRemediation,
      action: item.recommendedRemediation,
      status: "DECISION_REQUIRED",
      dueDate: day30,
      targetResolutionDate: day30,
      escalationState: escalationData,
      escalationGovernance: escalationData,
      readinessImpact: item.severity === "CRITICAL" ? -12 : item.severity === "HIGH" ? -8 : -4,
      targetOutcome: `Eliminate personal heroics dependency; codify process in SOP with trained backup role in place within 60 days.`,
      actualOutcome: "",
      outcomeVariancePercent: 0,
      validationStatus: "BASELINE_CAPTURED",
      learningGenerated: "",
      policyOrRuleUpdate: "",
      auditHistory: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          timestamp: new Date().toISOString(),
          actor: "Resilience Engine",
          action: "Promoted to Operational Attention Queue from Fragility Audit",
        },
      ],
      milestones: milestoneList,
      followThroughMilestones: milestoneList,
      costOfInactionAnnual: item.costOfRescueAnnually,
      financialExposure: item.costOfRescueAnnually,
    });
  };

  const getSeverityBadge = (sev: ResilienceSeverity) => {
    switch (sev) {
      case "CRITICAL":
        return (
          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-signal-bad/20 text-signal-bad border border-signal-bad/30">
            CRITICAL
          </span>
        );
      case "HIGH":
        return (
          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-signal-warn/20 text-signal-warn border border-signal-warn/30">
            HIGH
          </span>
        );
      case "MEDIUM":
        return (
          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
            MEDIUM
          </span>
        );
      case "LOW":
        return (
          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-signal-good/15 text-signal-good border border-signal-good/30">
            LOW
          </span>
        );
    }
  };

  return (
    <AppShell>
      <PageHeader
        module="Layer 3 — Outcomes, Learning & Resilience"
        title="Operational Resilience & Dependency Engine"
        intro="Distinguish between REAL ORGANISATIONAL CAPABILITY and CAPABILITY BEING RESCUED BY INDIVIDUALS. Identifies fragile single-person dependencies, single approval points, undocumented knowledge, and lack of backup ownership."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <LifeBuoy className="size-3.5 text-signal-warn" />
            <span className="text-muted-foreground">Framework:</span>
            <span className="font-semibold text-foreground">Operational Fragility Audit</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {isExample && (
          <SampleNotice>
            These dependencies show how the page works. Add your first one and your own list replaces them.
          </SampleNotice>
        )}
        <RecordEditor
          noun="dependency"
          fields={FIELDS}
          records={own}
          editing={editing}
          onDone={() => setEditing(null)}
          onSave={store}
          onSaved={(d) => {
            setSelectedSeverity("ALL");
            setSelectedStatus("ALL");
            setSelectedItemId(d.id);
          }}
          status={status}
          onReload={reload}
        />
        {/* Core Differentiation Callout */}
        <section className="panel p-6 bg-card border-l-4 border-l-signal-warn space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="label-eyebrow text-signal-warn">CRITICAL GOVERNANCE DISTINCTION</span>
              <h2 className="text-lg font-bold text-foreground mt-0.5">
                Real Organizational Capability vs. Capability Rescued by Individuals
              </h2>
            </div>
            <span className="px-3 py-1 rounded text-xs font-mono font-bold bg-signal-bad/15 text-signal-bad">
              {analysis.rescuedRatioPercent}% of Audited Capability is Rescued by People
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-4xl">
            When a process appears to function smoothly, leaders often assume the operating model is sound.
            In reality, processes are frequently broken and are only surviving because dedicated individuals work overtime,
            use undocumented personal workarounds, or maintain informal relationship favors.
            <strong> Automation applied to a rescued process will fail immediately.</strong>
          </p>
        </section>

        {/* Top Summary Banner */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Resilience Health Score</span>
              <ShieldCheck className="size-4 text-accent" />
            </div>
            <div className="text-3xl font-bold font-mono text-foreground">
              {analysis.resilienceScore}/100
            </div>
            <p className="text-[11px] text-muted-foreground">
              Calculated exposure based on key-person dependencies.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-bad/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Rescued Process Points</span>
              <LifeBuoy className="size-4 text-signal-bad" />
            </div>
            <div className="text-3xl font-bold font-mono text-signal-bad">
              {analysis.rescuedCount}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Individual heroes compensating for broken workflows.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-bad/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Backup Ownership Gaps</span>
              <UserX className="size-4 text-signal-bad" />
            </div>
            <div className="text-3xl font-bold font-mono text-signal-bad">
              {analysis.unassignedBackupCount}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Zero designated backup role if primary person is absent.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Annual Cost of Rescue</span>
              <DollarSign className="size-4 text-signal-warn" />
            </div>
            <div className="text-3xl font-bold font-mono text-signal-warn">
              ${analysis.totalRescueCost.toLocaleString()} / yr
            </div>
            <p className="text-[11px] text-muted-foreground">
              Overtime, emergency expedites, and rework to save broken workflows.
            </p>
          </div>
        </section>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between border-b border-border pb-3 gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted-foreground">Severity:</span>
            {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => (
              <button
                key={sev}
                onClick={() => setSelectedSeverity(sev)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  selectedSeverity === sev
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-card border border-border text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-muted-foreground">Capability:</span>
            <button
              onClick={() => setSelectedStatus("ALL")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedStatus === "ALL"
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setSelectedStatus("RESCUED_BY_INDIVIDUAL")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedStatus === "RESCUED_BY_INDIVIDUAL"
                  ? "bg-signal-bad/20 text-signal-bad font-semibold border border-signal-bad/30"
                  : "text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              Rescued by People ({analysis.rescuedCount})
            </button>
            <button
              onClick={() => setSelectedStatus("REAL_ORGANISATIONAL_CAPABILITY")}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedStatus === "REAL_ORGANISATIONAL_CAPABILITY"
                  ? "bg-signal-good/20 text-signal-good font-semibold border border-signal-good/30"
                  : "text-muted-foreground hover:bg-secondary/40"
              }`}
            >
              Real Capability ({analysis.realCapabilityCount})
            </button>
          </div>
        </div>

        {/* Master Detail Section */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* List */}
          <div className="lg:col-span-5 space-y-3">
            {filteredItems.map((item) => {
              const isSelected = item.id === selectedItem.id;
              const isRescued = item.capabilityStatus === "RESCUED_BY_INDIVIDUAL";
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItemId(item.id)}
                  className={`p-4 rounded-lg border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? "bg-card border-accent shadow-sm ring-1 ring-accent"
                      : "bg-card/40 border-border hover:bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {[item.department, item.keyRoleInvolved].filter(Boolean).join(" · ")}
                    </span>
                    {getSeverityBadge(item.severity)}
                  </div>
                  <h4 className="font-bold text-foreground text-sm leading-snug">
                    {item.title}
                  </h4>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span
                      className={`font-semibold flex items-center gap-1 ${
                        isRescued ? "text-signal-bad" : "text-signal-good"
                      }`}
                    >
                      {isRescued ? <LifeBuoy className="size-3" /> : <ShieldCheck className="size-3" />}
                      <span>{isRescued ? "Rescued by Person" : "Real Capability"}</span>
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {item.backupOwnershipAssigned ? "Backup Named" : "No Backup"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Card */}
          <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="label-eyebrow text-accent">Dependency &amp; Fragility Audit</span>
                <h3 className="text-xl font-bold text-foreground mt-1">
                  {selectedItem.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Department: <strong className="text-foreground">{selectedItem.department || "Not set"}</strong> · Key Role: <strong className="text-foreground">{selectedItem.keyRoleInvolved}</strong>
                </p>
              </div>
              {getSeverityBadge(selectedItem.severity)}
            </div>

            {!isExample && (
              <RecordActions
                name={selectedItem.title}
                onEdit={() => setEditing(own.find((d) => d.id === selectedItem.id) ?? null)}
                onRemove={() => store(own.filter((d) => d.id !== selectedItem.id))}
              />
            )}

            <div className="space-y-4 text-xs">
              {/* Capability Classification */}
              <div
                className={`p-4 rounded border space-y-1 ${
                  selectedItem.capabilityStatus === "RESCUED_BY_INDIVIDUAL"
                    ? "bg-signal-bad/10 border-signal-bad/30"
                    : "bg-signal-good/10 border-signal-good/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="label-eyebrow font-bold">
                    CAPABILITY CLASSIFICATION
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold uppercase ${
                      selectedItem.capabilityStatus === "RESCUED_BY_INDIVIDUAL"
                        ? "text-signal-bad"
                        : "text-signal-good"
                    }`}
                  >
                    {selectedItem.capabilityStatus.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="text-foreground font-medium pt-1">
                  {selectedItem.rescuePattern || NOT_FILLED}
                </p>
              </div>

              {/* Underlying Process Defect */}
              <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-signal-bad">UNDERLYING PROCESS DEFECT</span>
                <p className="text-muted-foreground leading-relaxed">
                  {selectedItem.underlyingProcessDefect || NOT_FILLED}
                </p>
              </div>

              {/* Risk If Person Unavailable */}
              <div className="p-3.5 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-signal-warn">RISK IF KEY PERSON IS UNAVAILABLE / SICK</span>
                <p className="text-muted-foreground leading-relaxed">
                  {selectedItem.riskIfPersonUnavailable}
                </p>
              </div>

              {/* Governance & Documentation Checks */}
              <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[9px]">ANNUAL RESCUE COST</span>
                  <span className="text-lg font-bold text-signal-warn mt-1 block">
                    ${selectedItem.costOfRescueAnnually.toLocaleString()}/yr
                  </span>
                </div>
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[9px]">SOP DOCUMENTED</span>
                  <span
                    className={`text-lg font-bold mt-1 block ${
                      selectedItem.sopDocumented ? "text-signal-good" : "text-signal-bad"
                    }`}
                  >
                    {selectedItem.sopDocumented ? "YES" : "NO"}
                  </span>
                </div>
                <div className="p-3 rounded bg-background/60 border border-border">
                  <span className="text-muted-foreground block text-[9px]">BACKUP ROLE ASSIGNED</span>
                  <span
                    className={`text-lg font-bold mt-1 block ${
                      selectedItem.backupOwnershipAssigned ? "text-signal-good" : "text-signal-bad"
                    }`}
                  >
                    {selectedItem.backupRole || (selectedItem.backupOwnershipAssigned ? "ASSIGNED" : "NONE")}
                  </span>
                </div>
              </div>

              {/* Recommended Remediation */}
              <div className="p-4 rounded-lg bg-accent/10 border border-accent/25 space-y-1.5">
                <span className="label-eyebrow text-accent">RECOMMENDED STRUCTURAL REMEDIATION</span>
                <p className="text-foreground font-medium leading-relaxed">
                  {selectedItem.recommendedRemediation}
                </p>
              </div>

              {/* Operational Follow-Through Bridge */}
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                {existingFinding ? (
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded bg-signal-good/15 text-signal-good font-mono text-xs font-semibold flex items-center gap-1.5 border border-signal-good/30">
                      <CheckCircle2 className="size-3.5" />
                      <span>Active in Operational Attention Queue ({existingFinding.status})</span>
                    </span>
                    <Link
                      to="/dashboard"
                      className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
                    >
                      <span>View in Queue</span>
                      <ArrowRight className="size-3" />
                    </Link>
                  </div>
                ) : (
                  <button
                    onClick={() => handlePromoteToQueue(selectedItem)}
                    disabled={promoteMutation.isPending}
                    className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <LifeBuoy className="size-3.5" />
                    <span>
                      {promoteMutation.isPending
                        ? "Promoting to Queue..."
                        : "Promote Risk to Operational Attention Queue"}
                    </span>
                  </button>
                )}

                <Link
                  to="/ownership"
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Assign Named Backup in RACI Matrix</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
