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
  DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT,
  DEFAULT_DECISION_OBJECTS,
} from "@/lib/decision-intelligence/engine";
import {
  Radio,
  AlertTriangle,
  Clock,
  DollarSign,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Filter,
  Zap,
  Activity,
  Layers,
} from "lucide-react";
import type { SignalAuthorityAlignmentItem } from "@/lib/enterprise/types";

type OwnSignal = Omit<SignalAuthorityAlignmentItem, "latencyGapHours">;

const FIELDS: RecordField<OwnSignal>[] = [
  { key: "signalName", label: "What is the warning sign?", required: true, placeholder: "Estimate not sent within 24 hours" },
  { key: "signalOwnerRole", label: "Who notices it?", required: true },
  { key: "decisionOwnerRole", label: "Who can decide?", required: true },
  { key: "authorityLevel", label: "Level of that decision", type: "select", options: ["Frontline", "Department Lead", "Director", "Executive / C-Suite"] },
  { key: "expectedResponseTimeHours", label: "Expected response (hours)", type: "number", required: true },
  { key: "actualResponseTimeHours", label: "Actual response (hours)", type: "number", required: true },
  { key: "costOfDelayPerDay", label: "Cost of delay per day ($, if known)", type: "number" },
  { key: "hasDirectAuthority", label: "The person who notices it can also act on it", type: "checkbox" },
  { key: "escalationPath", label: "Who it passes through", type: "textarea" },
  { key: "impactOfDelay", label: "What happens when it is late?", type: "textarea" },
  { key: "governanceFix", label: "What would fix it?", type: "textarea" },
];

const NOT_FILLED = "Not filled in yet.";

const TITLE = "Signal Intelligence — Layer 1 Operational Reality";
const DESC =
  "Operational Signals, detection latency, leading vs lagging indicators, and signal-to-authority alignment diagnostics.";

export const Route = createFileRoute("/signals")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: SignalIntelligencePage,
});

export function SignalIntelligencePage() {
  const queryClient = useQueryClient();
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [selectedSignalId, setSelectedSignalId] = useState<string>(
    DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT[0]?.id || ""
  );

  const { data: dbState } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const { value: own, save, status, reload } = useOrgDocument<OwnSignal[]>("signals", () => []);
  const [editing, setEditing] = useState<OwnSignal | null>(null);
  const isExample = own.length === 0;
  const signals: SignalAuthorityAlignmentItem[] = isExample
    ? DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT
    : own.map((s) => ({
        ...s,
        latencyGapHours: Math.max(0, Math.round((s.actualResponseTimeHours - s.expectedResponseTimeHours) * 10) / 10),
      }));
  const averageGap = signals.reduce((sum, s) => sum + s.latencyGapHours, 0) / signals.length;
  const filteredSignals = signals.filter((s) => {
    if (selectedSeverity === "DISCONNECTED") return !s.hasDirectAuthority;
    if (selectedSeverity === "CONNECTED") return s.hasDirectAuthority;
    return true;
  });

  const selectedItem =
    signals.find((s) => s.id === selectedSignalId) || signals[0];

  const totalDisconnects = signals.filter((s) => !s.hasDirectAuthority).length;
  const totalDailyCostOfDelay = signals
    .filter((s) => !s.hasDirectAuthority)
    .reduce((acc, curr) => acc + curr.costOfDelayPerDay, 0);

  const promoteMutation = useMutation({
    mutationFn: saveOperationalFinding,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      queryClient.invalidateQueries({ queryKey: ["operationalFindings"] });
      toast.success("Operational signal promoted to Attention Queue!");
    },
    onError: (err: any) => {
      toast.error(`Failed to promote signal: ${err?.message || "Unknown error"}`);
    },
  });

  const existingFinding = (dbState?.operational_findings || []).find(
    (f: any) => f.signal?.includes(selectedItem?.signalName) || f.process?.includes(selectedItem?.signalName)
  );

  const handlePromoteSignal = (sig: typeof selectedItem) => {
    if (!sig) return;
    const today = new Date().toISOString().split("T")[0];
    const day30 = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    const day60 = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
    const day90 = new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0];

    promoteMutation.mutate({
      id: `FIND-SIG-${sig.id}-${Date.now().toString(36)}`,
      operatingContext: "Enterprise",
      process: sig.signalName,
      signal: `Signal Disconnect: ${sig.signalName} (${sig.hasDirectAuthority ? "Aligned" : "Authority Mismatch"})`,
      category: sig.hasDirectAuthority ? "OPERATIONAL_RISK" : "AUTHORITY_AMBIGUITY",
      severity: sig.latencyGapHours > 24 ? "Critical" : "High",
      sourceEvidence: `${isExample ? "Example signal" : "Signal"}: Detected by "${sig.signalOwnerRole}" with ${sig.actualResponseTimeHours}h actual response time vs ${sig.expectedResponseTimeHours}h expected (+${sig.latencyGapHours}h latency). Escalation: ${sig.escalationPath}. Daily Cost of Delay: $${sig.costOfDelayPerDay.toLocaleString()}/day.`,
      businessImpact: `${sig.impactOfDelay || "Impact not described yet"}. Monthly latency friction: $${(sig.costOfDelayPerDay * 30).toLocaleString()}/month.`,
      owner: sig.signalOwnerRole,
      decisionOwner: sig.decisionOwnerRole,
      decisionRight: `Sanction direct decision right to ${sig.signalOwnerRole} to eliminate ${sig.latencyGapHours}h delay loop. Escalation boundary: ${sig.authorityLevel}.`,
      action: sig.governanceFix || "Agree who can act on this signal.",
      status: "DECISION_REQUIRED",
      targetResolutionDate: day30,
      escalationGovernance: {
        isEscalated: !sig.hasDirectAuthority && sig.latencyGapHours > 24,
        escalationThreshold: `SLA delay exceeding ${sig.expectedResponseTimeHours} hours`,
        mandatoryHumanBoundary: `Mandatory managerial approval required if impact exceeds $${(sig.costOfDelayPerDay * 7).toLocaleString()}`,
        unresolvedConsequence: sig.impactOfDelay,
      },
      targetOutcome: `Reduce signal-to-decision response latency from ${sig.actualResponseTimeHours} hrs to under ${sig.expectedResponseTimeHours} hrs.`,
      actualOutcome: "",
      outcomeVariancePercent: 0,
      validationStatus: "BASELINE_CAPTURED",
      learningGenerated: "",
      policyOrRuleUpdate: "",
      auditHistory: [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          timestamp: new Date().toISOString(),
          actor: "Signal Intelligence Engine",
          action: "Signal promoted to Operational Attention Queue",
        },
      ],
      followThroughMilestones: [
        {
          targetDay: 0,
          name: "Baseline",
          dueDate: today,
          status: "COMPLETED",
          evidenceNotes: `Baseline latency gap: ${sig.latencyGapHours} hours. Daily friction: $${sig.costOfDelayPerDay.toLocaleString()}/day.`,
          metricSnapshot: "Baseline established",
        },
        {
          targetDay: 30,
          name: "Governance Realignment",
          dueDate: day30,
          status: "PENDING",
          evidenceNotes: `Authorize ${sig.signalOwnerRole} with bounded decision rights to act directly upon detection.`,
          metricSnapshot: "Leading indicators underway",
        },
        {
          targetDay: 60,
          name: "Outcome Validation",
          dueDate: day60,
          status: "PENDING",
          evidenceNotes: `Measure real-world cycle latency; confirm reduction toward target ${sig.expectedResponseTimeHours} hrs.`,
          metricSnapshot: "Lagging indicator audit",
        },
        {
          targetDay: 90,
          name: "Institutional Learning",
          dueDate: day90,
          status: "PENDING",
          evidenceNotes: "Formalize SOP threshold and auto-escalation boundaries in system configuration.",
          metricSnapshot: "Permanent policy adjustment",
        },
      ],
      financialExposure: sig.costOfDelayPerDay * 365,
    });
  };

  return (
    <AppShell>
      <PageHeader
        module="Layer 1 — Operational Reality"
        title="Signal Intelligence & Detection Latency"
        intro="Understand what is actually happening before automating. Identifies leading operational signals, signal-to-authority disconnects, response latency gaps, and the cost of delayed action."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Radio className="size-3.5 text-accent animate-pulse" />
            <span className="text-muted-foreground">Stream:</span>
            <span className="font-semibold text-foreground">Operational Signal Feed</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {isExample && (
          <SampleNotice>
            These signals show how the page works. Add your first signal and your own list replaces them.
          </SampleNotice>
        )}
        <RecordEditor
          noun="signal"
          fields={FIELDS}
          records={own}
          editing={editing}
          onDone={() => setEditing(null)}
          onSave={save}
          onSaved={(s) => {
            setSelectedSeverity("ALL");
            setSelectedSignalId(s.id);
          }}
          status={status}
          onReload={reload}
        />
        {/* Metric Overview Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Monitored Signals</span>
              <Activity className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {signals.length} {isExample ? "Example " : ""}Signals
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isExample ? "Example list." : "Entered by your team."}
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-bad/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Signal–Authority Mismatches</span>
              <ShieldAlert className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              {totalDisconnects} Disconnects
            </div>
            <p className="text-[11px] text-muted-foreground">
              Frontline detects problem but lacks decision authority to act.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Average Delay</span>
              <Clock className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              {averageGap.toFixed(1)} Hours
            </div>
            <p className="text-[11px] text-muted-foreground">
              Actual response time beyond what you expect.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Daily Cost of Latency</span>
              <DollarSign className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              ${totalDailyCostOfDelay.toLocaleString()}/day
            </div>
            <p className="text-[11px] text-muted-foreground">
              For signals whose finder cannot act on them.
            </p>
          </div>
        </section>

        {/* Filter Controls */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Filter className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-mono font-medium text-muted-foreground">Filter by Authority Status:</span>
            <div className="flex items-center gap-1.5 ml-2">
              <button
                onClick={() => setSelectedSeverity("ALL")}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  selectedSeverity === "ALL"
                    ? "bg-accent/15 text-accent font-semibold"
                    : "text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                All Signals ({signals.length})
              </button>
              <button
                onClick={() => setSelectedSeverity("DISCONNECTED")}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  selectedSeverity === "DISCONNECTED"
                    ? "bg-signal-bad/15 text-signal-bad font-semibold"
                    : "text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                Lacks Direct Authority ({totalDisconnects})
              </button>
              <button
                onClick={() => setSelectedSeverity("CONNECTED")}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  selectedSeverity === "CONNECTED"
                    ? "bg-signal-good/15 text-signal-good font-semibold"
                    : "text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                Direct Authority Aligned ({signals.length - totalDisconnects})
              </button>
            </div>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground">
            Showing {filteredSignals.length} items
          </span>
        </div>

        {/* Main Master-Detail Layout */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Signal Feed List */}
          <div className="lg:col-span-5 space-y-3">
            {filteredSignals.map((item) => {
              const isSelected = item.id === selectedItem?.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedSignalId(item.id)}
                  className={`p-4 rounded-lg border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? "bg-card border-accent shadow-sm ring-1 ring-accent"
                      : "bg-card/40 border-border hover:bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                        item.hasDirectAuthority
                          ? "bg-signal-good/15 text-signal-good"
                          : "bg-signal-bad/15 text-signal-bad"
                      }`}
                    >
                      {item.hasDirectAuthority ? "Direct Authority" : "Authority Mismatch"}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Latency: +{item.latencyGapHours}h gap
                    </span>
                  </div>

                  <h4 className="font-semibold text-foreground text-sm leading-snug">
                    {item.signalName}
                  </h4>

                  <div className="mt-2.5 pt-2 border-t border-border/70 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-muted-foreground block text-[9px]">Signal Detector:</span>
                      <strong className="text-foreground">{item.signalOwnerRole}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[9px]">Decision Authority:</span>
                      <strong className="text-accent">{item.decisionOwnerRole}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Signal-Authority Breakdown */}
          <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
            {selectedItem ? (
              <>
                <div className="flex items-start justify-between border-b border-border pb-4">
                  <div>
                    <span className="label-eyebrow text-accent">Signal Inspection</span>
                    <h3 className="text-lg font-bold text-foreground mt-1">
                      {selectedItem.signalName}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Detected by <strong className="text-foreground">{selectedItem.signalOwnerRole}</strong> · Authority Level: <strong className="text-foreground">{selectedItem.authorityLevel}</strong>
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-mono font-bold uppercase ${
                      selectedItem.hasDirectAuthority
                        ? "bg-signal-good/15 text-signal-good"
                        : "bg-signal-bad/15 text-signal-bad"
                    }`}
                  >
                    {selectedItem.hasDirectAuthority ? "Direct Authority" : "Signal Without Authority"}
                  </span>
                </div>

                {!isExample && (
                  <RecordActions
                    name={selectedItem.signalName}
                    onEdit={() => {
                      setEditing(own.find((s) => s.id === selectedItem.id) ?? null);
                    }}
                    onRemove={() => save(own.filter((s) => s.id !== selectedItem.id))}
                  />
                )}

                <div className="grid gap-4 sm:grid-cols-3 text-xs font-mono">
                  <div className="p-3 rounded bg-background/60 border border-border">
                    <span className="text-muted-foreground block text-[10px]">EXPECTED RESPONSE</span>
                    <span className="text-xl font-bold text-foreground mt-1 block">
                      {selectedItem.expectedResponseTimeHours} hrs
                    </span>
                  </div>
                  <div className="p-3 rounded bg-background/60 border border-border">
                    <span className="text-muted-foreground block text-[10px]">ACTUAL RESPONSE</span>
                    <span className="text-xl font-bold text-signal-bad mt-1 block">
                      {selectedItem.actualResponseTimeHours} hrs
                    </span>
                  </div>
                  <div className="p-3 rounded bg-background/60 border border-border">
                    <span className="text-muted-foreground block text-[10px]">COST OF DELAY / DAY</span>
                    <span className="text-xl font-bold text-signal-bad mt-1 block">
                      ${selectedItem.costOfDelayPerDay.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="p-3.5 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-signal-bad">Escalation Path & Latency Multipliers</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedItem.escalationPath || NOT_FILLED}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-signal-warn">Impact of Delayed Action</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedItem.impactOfDelay || NOT_FILLED}
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-accent/10 border border-accent/25 space-y-2">
                    <div className="flex items-center gap-2 text-accent">
                      <Zap className="size-4" />
                      <span className="label-eyebrow text-accent">Recommended Governance Fix</span>
                    </div>
                    <p className="text-xs text-foreground font-medium leading-relaxed">
                      {selectedItem.governanceFix || NOT_FILLED}
                    </p>
                    <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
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
                          onClick={() => handlePromoteSignal(selectedItem)}
                          disabled={promoteMutation.isPending}
                          className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-2 cursor-pointer shadow-sm"
                        >
                          <Radio className="size-3.5" />
                          <span>
                            {promoteMutation.isPending
                              ? "Promoting to Queue..."
                              : "Promote Signal to Operational Attention Queue"}
                          </span>
                        </button>
                      )}

                      <Link
                        to="/decision-intelligence"
                        className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>Open Governed Decision Object</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
