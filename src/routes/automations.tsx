import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getDbState,
  getAutomations,
  createAutomation,
  updateAutomationStatus,
  deleteAutomation,
  getAutomationRuns,
  runAutomationManually,
} from "@/lib/api";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { ReadinessGate } from "@/components/readiness-gate";
import {
  Cpu,
  Plus,
  Play,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Code,
  Terminal,
  Activity,
  ArrowRight,
  Copy,
  Check,
  Mail,
  Link2,
  Settings,
  AlertTriangle,
} from "lucide-react";

const TITLE = "Automation Engine — OpsArchitect AI";
const DESC = "Native event automation and webhook execution logs.";

export const Route = createFileRoute("/automations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: AutomationsManager,
});

function AutomationsManager() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: dbState, isLoading: dbLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const { data: automations = [], isLoading: autoLoading } = useQuery({
    queryKey: ["automations"],
    queryFn: () => getAutomations(),
    enabled: !!dbState && !dbState.isGuest,
  });

  const [activeAutomationId, setActiveAutomationId] = useState<string | null>(null);

  const { data: runHistory = [] } = useQuery({
    queryKey: ["automationRuns", activeAutomationId],
    queryFn: () => getAutomationRuns(activeAutomationId!),
    enabled: !!activeAutomationId,
    refetchInterval: 3000, // Poll logs
  });

  // Form states
  const [newAutoName, setNewAutoName] = useState("");
  const [newAutoTrigger, setNewAutoTrigger] = useState("webhook");
  const [actionsList, setActionsList] = useState<any[]>([]);

  // Action builder states
  const [actionType, setActionType] = useState<"email" | "webhook" | "resolve_bottleneck" | "update_raci">("email");
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [targetBottleneckId, setTargetBottleneckId] = useState("");
  const [raciStep, setRaciStep] = useState("");
  const [raciField, setRaciField] = useState("process_owner");
  const [raciValue, setRaciValue] = useState("");

  const [manualPayload, setManualPayload] = useState('{\n  "source": "manual_trigger"\n}');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (dbState && !dbState.authenticated) {
      navigate({ to: "/auth" });
    }
  }, [dbState, navigate]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createAutomation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["automations"] });
      toast.success("Automation created successfully.");
      setNewAutoName("");
      setActionsList([]);
    },
    onError: () => {
      toast.error("Failed to create automation.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: updateAutomationStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["automations"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAutomation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["automations"] });
      if (activeAutomationId) setActiveAutomationId(null);
      toast.success("Automation deleted.");
    },
  });

  const runMutation = useMutation({
    mutationFn: runAutomationManually,
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["automationRuns", activeAutomationId] });
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      if (res?.status === "failed") toast.error("The run failed. See the log for the reason.");
      else toast.success("Automation ran successfully.");
    },
    onError: (err: any) => {
      toast.error(err.message || "Manual run failed.");
    },
  });

  if (dbLoading || autoLoading || !dbState?.authenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <span className="text-xs font-mono text-muted-foreground animate-pulse">Loading engine context...</span>
      </div>
    );
  }

  const handleAddAction = () => {
    let actionPayload: any = { type: actionType };
    if (actionType === "email") {
      if (!emailTo || !emailSubject) {
        toast.error("Email target and subject are required.");
        return;
      }
      actionPayload = { ...actionPayload, to: emailTo, subject: emailSubject, body: emailBody };
    } else if (actionType === "webhook") {
      if (!webhookUrl) {
        toast.error("Webhook URL is required.");
        return;
      }
      actionPayload = { ...actionPayload, url: webhookUrl };
    } else if (actionType === "resolve_bottleneck") {
      if (!targetBottleneckId) {
        toast.error("Bottleneck ID is required.");
        return;
      }
      actionPayload = { ...actionPayload, bottleneckId: targetBottleneckId };
    } else if (actionType === "update_raci") {
      if (!raciStep || !raciValue) {
        toast.error("Step and target owner value are required.");
        return;
      }
      actionPayload = { ...actionPayload, step: raciStep, field: raciField, value: raciValue };
    }

    setActionsList([...actionsList, actionPayload]);

    // Reset action form
    setEmailTo("");
    setEmailSubject("");
    setEmailBody("");
    setWebhookUrl("");
    setTargetBottleneckId("");
    setRaciStep("");
    setRaciValue("");
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAutoName.trim()) {
      toast.error("Please enter a name.");
      return;
    }
    if (actionsList.length === 0) {
      toast.error("Configure at least one action step.");
      return;
    }
    createMutation.mutate({
      name: newAutoName,
      triggerType: newAutoTrigger,
      actions: actionsList,
    });
  };

  const copyWebhookUrl = (id: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/api/webhooks/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success("Webhook URL copied to clipboard.");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleManualTrigger = () => {
    if (!activeAutomationId) return;
    try {
      const parsed = JSON.parse(manualPayload);
      runMutation.mutate({ automationId: activeAutomationId, payload: parsed });
    } catch {
      toast.error("Invalid JSON payload structure.");
    }
  };

  return (
    <AppShell>
      <ReadinessGate minScore={75} message="You must achieve a 75+ AI Readiness Score to execute or build automations. Automating an unstable operating model is prohibited.">
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="size-5 text-accent animate-pulse" />
              <span className="text-xs font-mono text-accent uppercase tracking-wider">Operational Execution Layer</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Native Automation Engine
            </h1>
            <p className="mt-2 text-xs text-muted-foreground max-w-2xl">
              Configure event-driven scripts that link your verified RACI models downstream. Execute code triggers, HTTP hooks, email alerts, or structural transformations natively inside the platform.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Automation List */}
            <div className="lg:col-span-2 space-y-6">
              <div className="panel p-6 bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Activity className="size-4 text-accent" />
                  <span>Active Automations ({automations.length})</span>
                </h2>

                {automations.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border rounded">
                    <AlertTriangle className="size-6 text-muted-foreground mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">No automations configured yet. Create one below.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border border border-border rounded overflow-hidden">
                    {automations.map((auto: any) => (
                      <div
                        key={auto.id}
                        onClick={() => setActiveAutomationId(auto.id)}
                        className={`p-4 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                          activeAutomationId === auto.id ? "bg-accent/5 border-l-2 border-l-accent" : "hover:bg-card/50"
                        }`}
                      >
                        <div className="space-y-1">
                          <h3 className="text-xs font-semibold text-foreground flex items-center gap-2">
                            <span>{auto.name}</span>
                            <span className="bg-secondary text-muted-foreground text-[9px] font-mono px-1.5 py-0.5 rounded uppercase">
                              {auto.triggerType}
                            </span>
                          </h3>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <span>{auto.actions?.length || 0} Action steps</span>
                            <span>•</span>
                            <span>Created {new Date(auto.createdAt).toLocaleDateString()}</span>
                          </div>

                          {auto.triggerType === "webhook" && (
                            <div className="mt-2 flex items-center gap-2 bg-background p-1.5 rounded border border-border text-[9px] font-mono text-muted-foreground max-w-xs md:max-w-md">
                              <span className="truncate">/api/webhooks/{auto.id}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyWebhookUrl(auto.id);
                                }}
                                className="hover:text-foreground cursor-pointer shrink-0 ml-auto"
                              >
                                {copiedId === auto.id ? <Check className="size-3 text-green-500" /> : <Copy className="size-3" />}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 ml-auto md:ml-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() =>
                              toggleMutation.mutate({
                                id: auto.id,
                                status: auto.status === "active" ? "inactive" : "active",
                              })
                            }
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            {auto.status === "active" ? (
                              <ToggleRight className="size-6 text-accent" />
                            ) : (
                              <ToggleLeft className="size-6" />
                            )}
                          </button>
                          <button
                            aria-label={`Delete ${auto.name}`}
                            onClick={() => {
                              if (confirm(`Delete "${auto.name}"?`)) deleteMutation.mutate(auto.id);
                            }}
                            className="text-muted-foreground hover:text-destructive cursor-pointer p-1"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Creator Form */}
              <form onSubmit={handleCreate} className="panel p-6 bg-card space-y-6">
                <div>
                  <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Plus className="size-4 text-accent" />
                    <span>Create Custom Script</span>
                  </h2>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Combine actions into sequential scripts executed dynamically.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="label-eyebrow">Script Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Sync Pricing Conflict Alert"
                      value={newAutoName}
                      onChange={(e) => setNewAutoName(e.target.value)}
                      className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                    />
                  </div>

                  <div>
                    <label className="label-eyebrow">Trigger Event</label>
                    <select
                      value={newAutoTrigger}
                      onChange={(e) => setNewAutoTrigger(e.target.value)}
                      className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                    >
                      <option value="webhook">External Webhook Call</option>
                      <option value="manual">Manual Exec Trigger</option>
                    </select>
                  </div>
                </div>

                {/* Actions configured list */}
                <div className="space-y-2">
                  <span className="label-eyebrow">Action Pipeline Steps ({actionsList.length})</span>
                  {actionsList.length === 0 ? (
                    <p className="text-[10px] text-muted-foreground bg-secondary/30 p-4 rounded text-center">
                      Configure action items below to build the pipeline.
                    </p>
                  ) : (
                    <div className="border border-border rounded divide-y divide-border overflow-hidden bg-background">
                      {actionsList.map((act, index) => (
                        <div key={index} className="p-3 text-[10px] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="bg-accent/15 text-accent px-1.5 py-0.5 rounded font-mono text-[9px] font-bold">
                              {index + 1}
                            </span>
                            <span className="font-semibold text-foreground capitalize">{act.type.replace("_", " ")}</span>
                            <span className="text-muted-foreground shrink-0 max-w-xs truncate">
                              {act.type === "email" && `To: ${act.to}`}
                              {act.type === "webhook" && `POST -> ${act.url}`}
                              {act.type === "resolve_bottleneck" && `ID: ${act.bottleneckId}`}
                              {act.type === "update_raci" && `Update step: ${act.step}`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActionsList(actionsList.filter((_, idx) => idx !== index))}
                            className="text-muted-foreground hover:text-destructive text-[10px]"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Builder */}
                <div className="border border-border p-4 rounded space-y-4 bg-background">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Settings className="size-3.5 text-accent" />
                      Add Pipeline Step
                    </span>
                  </div>

                  <div>
                    <label className="label-eyebrow">Action</label>
                    <select
                      value={actionType}
                      onChange={(e: any) => setActionType(e.target.value)}
                      className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                    >
                      <option value="email">Simulate Email Alert</option>
                      <option value="webhook">POST HTTP Webhook Downstream</option>
                      <option value="resolve_bottleneck">Auto-Resolve Database Bottleneck</option>
                      <option value="update_raci">Modify Database RACI Owners</option>
                    </select>
                  </div>

                  {actionType === "email" && (
                    <div className="space-y-3">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="label-eyebrow">Target Recipient Address</label>
                          <input
                            type="email"
                            placeholder="ops-architect@company.com"
                            value={emailTo}
                            onChange={(e) => setEmailTo(e.target.value)}
                            className="mt-1 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                          />
                        </div>
                        <div>
                          <label className="label-eyebrow">Subject Title</label>
                          <input
                            type="text"
                            placeholder="Accountability Warning: Unowned Step"
                            value={emailSubject}
                            onChange={(e) => setEmailSubject(e.target.value)}
                            className="mt-1 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="label-eyebrow">Template Body</label>
                        <textarea
                          rows={2}
                          placeholder="Please review workflow step..."
                          value={emailBody}
                          onChange={(e) => setEmailBody(e.target.value)}
                          className="mt-1 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded resize-none"
                        />
                      </div>
                    </div>
                  )}

                  {actionType === "webhook" && (
                    <div>
                      <label className="label-eyebrow">POST Endpoint Target URL</label>
                      <input
                        type="url"
                        placeholder="https://api.externalcrm.com/v1/alert"
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                      />
                    </div>
                  )}

                  {actionType === "resolve_bottleneck" && (
                    <div>
                      <label className="label-eyebrow">Target Bottleneck Key ID</label>
                      <input
                        type="text"
                        placeholder="e.g. b1"
                        value={targetBottleneckId}
                        onChange={(e) => setTargetBottleneckId(e.target.value)}
                        className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                      />
                    </div>
                  )}

                  {actionType === "update_raci" && (
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <label className="label-eyebrow">RACI Step Key</label>
                        <input
                          type="text"
                          placeholder="e.g. Order entry (SAP)"
                          value={raciStep}
                          onChange={(e) => setRaciStep(e.target.value)}
                          className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                        />
                      </div>
                      <div>
                        <label className="label-eyebrow">Owner Field</label>
                        <select
                          value={raciField}
                          onChange={(e: any) => setRaciField(e.target.value)}
                          className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                        >
                          <option value="process_owner">Process Owner</option>
                          <option value="decision_owner">Decision Owner</option>
                          <option value="data_owner">Data Owner</option>
                          <option value="kpi_owner">KPI Owner</option>
                          <option value="ai_owner">AI Owner</option>
                        </select>
                      </div>
                      <div>
                        <label className="label-eyebrow">Target Owner Value</label>
                        <input
                          type="text"
                          placeholder="Operations Lead"
                          value={raciValue}
                          onChange={(e) => setRaciValue(e.target.value)}
                          className="mt-2 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground rounded"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleAddAction}
                    className="bg-secondary text-foreground hover:bg-secondary/80 px-4 py-2 rounded text-[10px] font-semibold cursor-pointer"
                  >
                    Append to Pipeline
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="bg-primary text-primary-foreground px-6 py-2.5 rounded text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Code className="size-4" />
                  Save Script Configuration
                </button>
              </form>
            </div>

            {/* Run Logs Console */}
            <div className="space-y-6">
              <div className="panel p-6 bg-card space-y-4">
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Terminal className="size-4 text-accent" />
                  <span>Interactive Runner</span>
                </h2>

                {activeAutomationId ? (
                  <div className="space-y-4">
                    <div>
                      <label className="label-eyebrow">Payload JSON Body</label>
                      <textarea
                        rows={5}
                        value={manualPayload}
                        onChange={(e) => setManualPayload(e.target.value)}
                        className="mt-2 w-full border border-input bg-background p-3 text-[10px] font-mono outline-none focus:border-accent text-foreground rounded resize-none"
                      />
                    </div>

                    <button
                      onClick={handleManualTrigger}
                      disabled={runMutation.isPending}
                      className="w-full bg-accent text-accent-foreground py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Play className="size-3.5" />
                      <span>{runMutation.isPending ? "Running..." : "Manual Execute Trigger"}</span>
                    </button>

                    <div className="border-t border-border pt-4">
                      <span className="label-eyebrow">Recent Executions Logs</span>
                      {runHistory.length === 0 ? (
                        <p className="text-[10px] text-muted-foreground mt-2">No run execution entries registered yet.</p>
                      ) : (
                        <div className="space-y-3 mt-3 max-h-96 overflow-y-auto pr-1">
                          {runHistory.map((run: any) => (
                            <div key={run.id} className="p-3 bg-secondary/20 rounded border border-border/80 space-y-2">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-mono text-[8px] text-muted-foreground truncate max-w-[120px]">
                                  {run.id}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[8px] font-mono uppercase tracking-wider font-bold ${
                                    run.status === "completed"
                                      ? "bg-green-500/10 text-green-500"
                                      : run.status === "failed"
                                        ? "bg-red-500/10 text-red-500"
                                        : "bg-yellow-500/10 text-yellow-500"
                                  }`}
                                >
                                  {run.status}
                                </span>
                              </div>
                              <p className="text-[9px] text-muted-foreground font-mono whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto bg-background p-2 rounded">
                                {run.result || "No diagnostic results printed."}
                              </p>
                              <div className="text-[8px] text-muted-foreground text-right">
                                {new Date(run.createdAt).toLocaleString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    Select an active automation script from the pipeline index list to launch the manual trigger and inspect run logs.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </ReadinessGate>
    </AppShell>
  );
}
