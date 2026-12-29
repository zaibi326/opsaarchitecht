import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import {
  DEFAULT_CUSTOM_INDUSTRY_CONFIG,
  type CustomIndustryConfig,
} from "@/lib/outcomes-resilience/engine";
import {
  Building2,
  Cpu,
  Layers,
  Sparkles,
  Target,
  Workflow,
  Radio,
  Scale,
  Activity,
  Plus,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

const TITLE = "Custom Industry Model — Domain Intelligence Pack";
const DESC =
  "Configurable Domain Intelligence Pack: Adapt the 3-Layer operating intelligence architecture to any custom industry model with bespoke signals, processes, decision rules, and outcome metrics.";

export const Route = createFileRoute("/custom-industry")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: CustomIndustryPage,
});

const STORAGE_KEY = "custom_industry_config";

type ListKey = "operationalSignals" | "coreProcesses" | "decisionRules" | "outcomeMetrics";

const TAB_FORMS: Record<string, { key: ListKey; label: string; fields: Array<[string, string]>; defaults?: object }> = {
  signals: {
    key: "operationalSignals",
    label: "signal",
    fields: [["name", "Signal name"], ["threshold", "Threshold"], ["ownerRole", "Owner role"], ["frequency", "How often it is checked"]],
    defaults: { severity: "HIGH" },
  },
  processes: {
    key: "coreProcesses",
    label: "handoff",
    fields: [["name", "Process name"], ["ownerRole", "Process owner"], ["authorityRole", "Who can approve"], ["latencyTarget", "Time target"]],
  },
  rules: {
    key: "decisionRules",
    label: "rule",
    fields: [["condition", "When this happens"], ["authority", "Who can decide"], ["escalationTrigger", "When to escalate"]],
  },
  metrics: {
    key: "outcomeMetrics",
    label: "metric",
    fields: [["name", "Metric name"], ["target", "Target"]],
    defaults: { unit: "" },
  },
};

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={`Remove ${label}`}
      className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
    >
      Remove
    </button>
  );
}

export function CustomIndustryPage() {
  const [config, setConfig] = useState<CustomIndustryConfig>(
    DEFAULT_CUSTOM_INDUSTRY_CONFIG
  );
  const [activeTab, setActiveTab] = useState<
    "signals" | "processes" | "rules" | "metrics"
  >("signals");

  const [industryName, setIndustryName] = useState(config.industryName);

  const [draft, setDraft] = useState<Record<string, string>>({});
  const form = TAB_FORMS[activeTab];
  const openTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setDraft({});
  };

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved?.industryName) {
        setConfig({ ...DEFAULT_CUSTOM_INDUSTRY_CONFIG, ...saved });
        setIndustryName(saved.industryName);
      }
    } catch {
      // Ignore an unreadable saved model and keep the example.
    }
  }, []);

  const save = (next: CustomIndustryConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      toast.error("This browser could not save the model.");
    }
  };

  const handleSaveConfig = () => {
    const name = industryName.trim();
    if (!name) {
      toast.error("Enter an industry name.");
      return;
    }
    save({ ...config, industryName: name });
    localStorage.setItem("operating_context", "custom");
    window.dispatchEvent(new Event("operating_context_changed"));
    toast.success(`${name} saved in this browser.`);
  };

  const startBlank = () => {
    save({
      industryName: industryName.trim() || "New industry",
      operationalSignals: [],
      coreProcesses: [],
      decisionRules: [],
      outcomeMetrics: [],
    });
  };

  const loadExample = () => {
    save(DEFAULT_CUSTOM_INDUSTRY_CONFIG);
    setIndustryName(DEFAULT_CUSTOM_INDUSTRY_CONFIG.industryName);
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const item = { id: `custom-${Date.now()}`, ...form.defaults, ...draft };
    save({ ...config, [form.key]: [...(config[form.key] as any[]), item] } as CustomIndustryConfig);
    setDraft({});
  };

  const removeItem = (key: ListKey, id: string) =>
    save({ ...config, [key]: (config[key] as any[]).filter((x) => x.id !== id) } as CustomIndustryConfig);

  return (
    <AppShell>
      <PageHeader
        module="Domain Intelligence Pack"
        title="Custom Industry Model"
        intro="Apply the universal 3-Layer architecture to any enterprise industry. Configure custom operational signals, workflow handoffs, decision authority matrices, and measurable outcome metrics without modifying the core operating model engine."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Building2 className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Domain Pack:</span>
            <span className="font-semibold text-foreground">Configurable Architecture</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {/* Industry Model Setup Banner */}
        <section className="panel p-6 bg-card border border-border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="label-eyebrow text-accent">Active Domain Pack Configuration</span>
              <h2 className="text-xl font-bold text-foreground mt-0.5">
                {industryName}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={industryName}
                onChange={(e) => setIndustryName(e.target.value)}
                className="rounded border border-input bg-background px-3 py-1.5 text-xs text-foreground font-medium outline-none focus:border-accent w-64"
                placeholder="Industry / Domain Name..."
              />
              <button
                onClick={handleSaveConfig}
                className="bg-primary text-primary-foreground px-4 py-1.5 text-xs font-semibold rounded hover:opacity-90 transition-opacity cursor-pointer"
              >
                Save model
              </button>
              <button onClick={startBlank} className="text-xs text-muted-foreground hover:text-foreground cursor-pointer">
                Start blank
              </button>
              <button onClick={loadExample} className="text-xs text-muted-foreground hover:text-foreground cursor-pointer">
                Load example
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono">
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">Domain Signals</span>
              <span className="text-lg font-bold text-foreground mt-1 block">
                {config.operationalSignals.length} Configured
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">Core Processes</span>
              <span className="text-lg font-bold text-foreground mt-1 block">
                {config.coreProcesses.length} Mapped
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">Decision Rules</span>
              <span className="text-lg font-bold text-foreground mt-1 block">
                {config.decisionRules.length} Defined
              </span>
            </div>
            <div className="p-3 rounded bg-background/50 border border-border">
              <span className="text-muted-foreground block text-[9px] uppercase">Outcome Metrics</span>
              <span className="text-lg font-bold text-foreground mt-1 block">
                {config.outcomeMetrics.length} Tracked
              </span>
            </div>
          </div>
        </section>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
          <button
            onClick={() => openTab("signals")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "signals"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Radio className="size-3.5" />
            Operational Signals ({config.operationalSignals.length})
          </button>
          <button
            onClick={() => openTab("processes")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "processes"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Workflow className="size-3.5" />
            Core Workflow Handoffs ({config.coreProcesses.length})
          </button>
          <button
            onClick={() => openTab("rules")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "rules"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Scale className="size-3.5" />
            Decision Authority Rules ({config.decisionRules.length})
          </button>
          <button
            onClick={() => openTab("metrics")}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === "metrics"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
            }`}
          >
            <Activity className="size-3.5" />
            Measurable Outcome Metrics ({config.outcomeMetrics.length})
          </button>
        </div>

        <form onSubmit={addItem} className="panel p-4 bg-card border border-border flex flex-wrap items-end gap-3">
          {form.fields.map(([field, label]) => (
            <label key={field} className="flex-1 min-w-[150px] text-[10px] text-muted-foreground">
              {label}
              <input
                required
                value={draft[field] ?? ""}
                onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                className="mt-1 w-full rounded border border-input bg-background px-2 py-1.5 text-xs text-foreground outline-none focus:border-accent"
              />
            </label>
          ))}
          <button
            type="submit"
            className="bg-accent text-accent-foreground px-3 py-1.5 text-xs font-semibold rounded hover:opacity-90 cursor-pointer flex items-center gap-1"
          >
            <Plus className="size-3.5" /> Add {form.label}
          </button>
        </form>

        {/* Tab Content */}
        {activeTab === "signals" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground">Domain-Specific Operational Signals</span>
              <span className="text-xs text-muted-foreground">Feeds into Layer 1 Operational Reality</span>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {config.operationalSignals.map((sig) => (
                <div key={sig.id} className="panel p-5 bg-card border border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-accent/15 text-accent">
                      {sig.severity} Severity
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">{sig.frequency}</span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-foreground text-sm">{sig.name}</h4>
                    <RemoveButton label={sig.name} onClick={() => removeItem("operationalSignals", sig.id)} />
                  </div>
                  <div className="pt-2 border-t border-border/70 space-y-1 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Threshold:</span>
                      <span className="font-mono text-foreground">{sig.threshold}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Signal Owner:</span>
                      <span className="text-accent font-semibold">{sig.ownerRole}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "processes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground">Core Industry Process Handoffs</span>
              <span className="text-xs text-muted-foreground">Feeds into Layer 1 Workflow &amp; Layer 2 Ownership</span>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {config.coreProcesses.map((proc) => (
                <div key={proc.id} className="panel p-5 bg-card border border-border space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-foreground text-sm">{proc.name}</h4>
                    <RemoveButton label={proc.name} onClick={() => removeItem("coreProcesses", proc.id)} />
                  </div>
                  <div className="pt-2 border-t border-border/70 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Process Owner:</span>
                      <span className="text-foreground font-semibold">{proc.ownerRole}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Authority Role:</span>
                      <span className="text-accent font-semibold">{proc.authorityRole}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Latency Target:</span>
                      <span className="font-mono text-signal-good font-semibold">{proc.latencyTarget}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "rules" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground">Decision Authority &amp; Escalation Thresholds</span>
              <span className="text-xs text-muted-foreground">Feeds into Layer 2 Decision Governance</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {config.decisionRules.map((rule) => (
                <div key={rule.id} className="panel p-5 bg-card border border-border space-y-3">
                  <span className="label-eyebrow text-accent">Trigger Condition</span>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-foreground text-sm">{rule.condition}</h4>
                    <RemoveButton label={rule.condition} onClick={() => removeItem("decisionRules", rule.id)} />
                  </div>
                  <div className="pt-2 border-t border-border/70 space-y-2 text-xs">
                    <div className="p-2.5 rounded bg-background/50 border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono block">Direct Authority:</span>
                      <span className="text-foreground font-medium">{rule.authority}</span>
                    </div>
                    <div className="p-2.5 rounded bg-signal-warn/10 border border-signal-warn/25">
                      <span className="text-[10px] text-signal-warn uppercase font-mono block">Escalation Trigger:</span>
                      <span className="text-foreground font-medium">{rule.escalationTrigger}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "metrics" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="label-eyebrow text-muted-foreground">Domain Measurable Outcome Metrics</span>
              <span className="text-xs text-muted-foreground">Feeds into Layer 3 Outcome Validation</span>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {config.outcomeMetrics.map((met) => (
                <div key={met.id} className="panel p-5 bg-card border border-border space-y-2">
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">Target Performance</span>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-foreground text-sm">{met.name}</h4>
                    <RemoveButton label={met.name} onClick={() => removeItem("outcomeMetrics", met.id)} />
                  </div>
                  <div className="pt-2 border-t border-border/70 flex justify-between items-baseline font-mono">
                    <span className="text-xs text-muted-foreground">Objective:</span>
                    <span className="text-xl font-bold text-signal-good">{met.target}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
