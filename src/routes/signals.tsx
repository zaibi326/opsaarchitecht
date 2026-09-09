import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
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
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [selectedSignalId, setSelectedSignalId] = useState<string>(
    DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT[0]?.id || ""
  );

  const signals = DEFAULT_SIGNAL_AUTHORITY_ALIGNMENT;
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
        {/* Metric Overview Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Monitored Signals</span>
              <Activity className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {signals.length} Live Signals
            </div>
            <p className="text-[11px] text-muted-foreground">
              Across Frontline, Departmental, and Executive levels.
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
              <span>Average Response Latency</span>
              <Clock className="size-4 text-signal-warn" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-warn">
              34.8 Hours
            </div>
            <p className="text-[11px] text-muted-foreground">
              Gap between signal trigger and authorized managerial action.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Daily Cost of Latency</span>
              <DollarSign className="size-4 text-signal-bad" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-bad">
              £{totalDailyCostOfDelay.toLocaleString()}/day
            </div>
            <p className="text-[11px] text-muted-foreground">
              Cumulative financial friction caused by approval queues.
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
                      £{selectedItem.costOfDelayPerDay.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="p-3.5 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-signal-bad">Escalation Path & Latency Multipliers</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedItem.escalationPath}
                    </p>
                  </div>

                  <div className="p-3.5 rounded bg-background/40 border border-border space-y-1">
                    <span className="label-eyebrow text-signal-warn">Impact of Delayed Action</span>
                    <p className="text-muted-foreground leading-relaxed">
                      {selectedItem.impactOfDelay}
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-accent/10 border border-accent/25 space-y-2">
                    <div className="flex items-center gap-2 text-accent">
                      <Zap className="size-4" />
                      <span className="label-eyebrow text-accent">Recommended Governance Fix</span>
                    </div>
                    <p className="text-xs text-foreground font-medium leading-relaxed">
                      {selectedItem.governanceFix}
                    </p>
                    <div className="pt-2 flex justify-end">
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
