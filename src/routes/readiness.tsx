import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ScoreRow } from "@/components/score-panel";
import { getDbState } from "@/lib/server-functions";
import { computeMetrics } from "@/lib/scoring";
import { READINESS_THRESHOLD, blueprintItems } from "@/lib/ops-data";
import { CheckCircle, AlertTriangle, ArrowRight, Play, Info, Sparkles } from "lucide-react";

const TITLE = "AI Readiness Assessment — OpsArchitect AI";
const DESC =
  "Structure, ownership, documentation, data quality, workflow clarity, decision quality, stability and adoption scored.";

export const Route = createFileRoute("/readiness")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Readiness,
});

function Readiness() {
  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  // State for What-If simulator checkboxes
  const [fixRaci, setFixRaci] = useState(false);
  const [fixApprovals, setFixApprovals] = useState(false);
  const [fixMasterData, setFixMasterData] = useState(false);
  const [fixReKeying, setFixReKeying] = useState(false);
  const [fixShadowChannel, setFixShadowChannel] = useState(false);
  const [fixReporting, setFixReporting] = useState(false);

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

  const computed = computeMetrics(dbState);
  const { dimensions, readinessScore, isAiReady, blockers } = computed;

  // Find individual scores
  const structureObj = dimensions.find((d) => d.label === "Structure") || { score: 56 };
  const ownershipObj = dimensions.find((d) => d.label === "Ownership") || { score: 41 };
  const docObj = dimensions.find((d) => d.label === "Documentation") || { score: 34 };
  const dataObj = dimensions.find((d) => d.label === "Data Quality") || { score: 44 };
  const workflowObj = dimensions.find((d) => d.label === "Workflow Clarity") || { score: 52 };
  const decisionObj = dimensions.find((d) => d.label === "Decision Quality") || { score: 47 };
  const stabilityObj = dimensions.find((d) => d.label === "Process Stability") || { score: 49 };
  const adoptionObj = dimensions.find((d) => d.label === "Human Adoption") || { score: 61 };

  // What-If Simulations calculation
  const simStructure = structureObj.score;
  const simDoc = docObj.score;
  const simOwnership = fixRaci ? 100 : ownershipObj.score;
  const simDecision = fixApprovals ? Math.min(100, decisionObj.score + 25) : decisionObj.score;
  const simData = fixMasterData ? Math.min(100, dataObj.score + 35) : dataObj.score;
  const simWorkflow = fixReKeying ? Math.min(100, workflowObj.score + 30) : workflowObj.score;
  const simStability = fixShadowChannel
    ? Math.min(100, stabilityObj.score + 30)
    : stabilityObj.score;

  // Recalculate adoption based on doc + ownership improvements
  const simAdoption = Math.min(
    100,
    Math.round(40 + simDoc * 0.4 + simOwnership * 0.2 + (fixReporting ? 10 : 0)),
  );

  const simulatedDimensions = [
    { label: "Structure", score: simStructure },
    { label: "Ownership", score: simOwnership },
    { label: "Documentation", score: simDoc },
    { label: "Data Quality", score: simData },
    { label: "Workflow Clarity", score: simWorkflow },
    { label: "Decision Quality", score: simDecision },
    { label: "Process Stability", score: simStability },
    { label: "Human Adoption", score: simAdoption },
  ];

  const simulatedScore = Math.round(
    simulatedDimensions.reduce((acc, d) => acc + d.score, 0) / simulatedDimensions.length,
  );
  const isSimReady = simulatedScore >= READINESS_THRESHOLD;

  // Unlocked items simulation count
  // Filter items in blueprint where target requirements are met
  const simulatedUnlockedCount = blueprintItems.filter((item) => {
    if (simulatedScore >= READINESS_THRESHOLD) return true;

    // Check individual unlocks
    const u = item.unlock.toLowerCase();
    if (u.includes("ownership") && simOwnership >= 70) return true;
    if (u.includes("master") && fixMasterData) return true;
    if (u.includes("dispatch") && fixShadowChannel) return true;
    if (u.includes("authority") && fixApprovals) return true;
    if (u.includes("data owner") && fixMasterData) return true;
    if (u.includes("approval") && fixApprovals) return true;
    if (u.includes("report") && fixReporting) return true;
    if (u.includes("documentation") && simDoc >= 70) return true;

    return false;
  }).length;

  return (
    <AppShell>
      <PageHeader
        module="Module 05 — AI Readiness Assessment"
        title="Readiness is earned, not purchased."
        intro={`Eight dimensions are scored independently. An overall score below ${READINESS_THRESHOLD} holds the blueprint. Simulate fixes below to see how to unlock automation.`}
      />

      <div className="space-y-8 px-6 py-10 md:px-10">
        {/* Guided Readiness Pathway */}
        <section className="panel p-6 bg-card border-l-4 border-l-accent relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Sparkles className="size-48" />
          </div>

          <div className="label-eyebrow">Guided Readiness Progression</div>
          <h2 className="text-xl font-bold tracking-tight mt-2">Pathway to AI Deployment</h2>

          <div className="mt-6 grid gap-6 md:grid-cols-5 relative">
            {/* Step 1 */}
            <div className="space-y-2">
              <div className="font-mono text-xs text-accent font-bold">
                Phase 1: Current Profile
              </div>
              <div className="text-2xl font-bold font-mono text-foreground">{readinessScore}</div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Initial operational audit baseline scored.
              </p>
            </div>

            {/* Step 2 */}
            <div className="space-y-2 border-l border-border pl-4 md:border-l-0 md:pl-0">
              <div className="font-mono text-xs text-accent font-bold">Phase 2: Core Defects</div>
              <div className="text-2xl font-bold font-mono text-signal-bad">
                {blockers.length} Gaps
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Critical bottlenecks blocking scaling.
              </p>
            </div>

            {/* Step 3 */}
            <div className="space-y-2 border-l border-border pl-4 md:border-l-0 md:pl-0">
              <div className="font-mono text-xs text-accent font-bold">
                Phase 3: Remediation Fixes
              </div>
              <div className="text-2xl font-bold font-mono text-foreground">6 Options</div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Non-technical operational changes.
              </p>
            </div>

            {/* Step 4 */}
            <div className="space-y-2 border-l border-border pl-4 md:border-l-0 md:pl-0">
              <div className="font-mono text-xs text-accent font-bold">
                Phase 4: Simulated Target
              </div>
              <div className="text-2xl font-bold font-mono text-signal-good">{simulatedScore}</div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Projected score after fixes.
              </p>
            </div>

            {/* Step 5 */}
            <div className="space-y-2 border-l border-border pl-4 md:border-l-0 md:pl-0">
              <div className="font-mono text-xs text-accent font-bold">Phase 5: Blueprint</div>
              <div className="text-2xl font-bold font-mono text-signal-good">
                {simulatedUnlockedCount} / 9
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Automation candidates ready.
              </p>
            </div>
          </div>
        </section>

        {/* What-If Simulator Widgets */}
        <section className="grid gap-6 md:grid-cols-3">
          {/* Checkboxes List */}
          <div className="panel p-6 bg-card md:col-span-2 space-y-4">
            <div>
              <div className="label-eyebrow">Interactive Simulator</div>
              <h3 className="text-lg font-bold text-foreground">
                Select Operating Model Improvements
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Toggle structural adjustments to observe the impact on your organizational readiness
                scores.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => setFixRaci(!fixRaci)}
                className={`flex items-start gap-3 border p-3.5 rounded text-left transition-all w-full cursor-pointer ${
                  fixRaci ? "bg-accent/10 border-accent" : "border-border hover:bg-secondary/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={fixRaci}
                  readOnly
                  className="mt-0.5 size-4 rounded accent-accent shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Name Accountable RACI Owners
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Assign a single named role for every process step. Eliminates unowned and
                    double-owned gaps. (Impact: Ownership score to 100)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFixApprovals(!fixApprovals)}
                className={`flex items-start gap-3 border p-3.5 rounded text-left transition-all w-full cursor-pointer ${
                  fixApprovals
                    ? "bg-accent/10 border-accent"
                    : "border-border hover:bg-secondary/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={fixApprovals}
                  readOnly
                  className="mt-0.5 size-4 rounded accent-accent shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Standardize Price Approval Flows
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Remove finance re-approvals. Shift pricing auth to Sales Director under a value
                    grid. (Impact: Decision Quality +25%)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFixMasterData(!fixMasterData)}
                className={`flex items-start gap-3 border p-3.5 rounded text-left transition-all w-full cursor-pointer ${
                  fixMasterData
                    ? "bg-accent/10 border-accent"
                    : "border-border hover:bg-secondary/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={fixMasterData}
                  readOnly
                  className="mt-0.5 size-4 rounded accent-accent shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Consolidate shadow customer databases
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Decommission secondary CRMs. Enforce SAP B1 master records and declare data
                    fields owners. (Impact: Data Quality +35%)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFixReKeying(!fixReKeying)}
                className={`flex items-start gap-3 border p-3.5 rounded text-left transition-all w-full cursor-pointer ${
                  fixReKeying ? "bg-accent/10 border-accent" : "border-border hover:bg-secondary/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={fixReKeying}
                  readOnly
                  className="mt-0.5 size-4 rounded accent-accent shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Sync Salesforce &amp; SAP automatically
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Eliminate manual order entry re-keying by integrating CRM fields. (Impact:
                    Workflow Clarity +30%)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFixShadowChannel(!fixShadowChannel)}
                className={`flex items-start gap-3 border p-3.5 rounded text-left transition-all w-full cursor-pointer ${
                  fixShadowChannel
                    ? "bg-accent/10 border-accent"
                    : "border-border hover:bg-secondary/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={fixShadowChannel}
                  readOnly
                  className="mt-0.5 size-4 rounded accent-accent shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Sanction Expedite Dispatch Lane
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Eliminate verbal/WhatsApp shadow paths. Scan and log event status at the point
                    of origin. (Impact: Process Stability +30%)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFixReporting(!fixReporting)}
                className={`flex items-start gap-3 border p-3.5 rounded text-left transition-all w-full cursor-pointer ${
                  fixReporting
                    ? "bg-accent/10 border-accent"
                    : "border-border hover:bg-secondary/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={fixReporting}
                  readOnly
                  className="mt-0.5 size-4 rounded accent-accent shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Retire Unread Reports &amp; Meetings
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Cancel status broadcasts and replace them with standard metric pages. (Impact:
                    Adoption +10%)
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Simulated Score dials */}
          <div className="panel p-6 bg-card flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 h-1 bg-accent w-full" />

            <div className="space-y-4">
              <div>
                <div className="label-eyebrow">Simulated Verdict</div>
                <h3 className="text-base font-bold text-foreground mt-1">Projected AI Readiness</h3>
              </div>

              <div className="flex flex-col items-center justify-center py-6">
                <span className="label-eyebrow">Projected Score</span>
                <span
                  className={`text-6xl font-bold font-mono tracking-tighter mt-2 ${isSimReady ? "text-signal-good" : "text-signal-warn"}`}
                >
                  {simulatedScore}
                </span>
                <div className="font-mono text-[10px] text-muted-foreground mt-2">
                  threshold {READINESS_THRESHOLD} · Current: {readinessScore}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs border-b border-border pb-2">
                  <span className="text-muted-foreground">Automation Status:</span>
                  <span
                    className={`font-bold font-mono ${isSimReady ? "text-signal-good" : "text-signal-warn"}`}
                  >
                    {isSimReady ? "UNLOCKED" : "LOCKED"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs border-b border-border pb-2">
                  <span className="text-muted-foreground">Unlocked Candidates:</span>
                  <span className="font-bold font-mono text-foreground">
                    {simulatedUnlockedCount} of 9
                  </span>
                </div>
              </div>

              {isSimReady ? (
                <div className="p-3 bg-signal-good/5 border border-signal-good/20 text-signal-good rounded text-[11px] flex gap-2">
                  <CheckCircle className="size-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Safety Threshold Cleared</span>
                    Your organization is ready for automation. Proceed to deploy agents.
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-signal-warn/5 border border-signal-warn/20 text-signal-warn rounded text-[11px] flex gap-2">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Safety Gate Locked</span>
                    Simulate additional fixes to cross the 65 score boundary.
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-border flex flex-col gap-2">
              <Link
                to="/recommendations"
                className="bg-primary text-primary-foreground text-center py-2 text-xs font-semibold rounded hover:opacity-90 transition-opacity cursor-pointer"
              >
                Go to Remediation Plan
              </Link>
              <Link
                to="/blueprint"
                className="border border-border text-center py-2 text-xs font-semibold rounded hover:bg-secondary transition-colors cursor-pointer text-foreground"
              >
                Go to Blueprint
              </Link>
            </div>
          </div>
        </section>

        {/* Dimension scores block */}
        <section className="panel p-6 md:p-8">
          <div className="label-eyebrow">Simulated Dimension Details</div>
          <div className="mt-4">
            {simulatedDimensions.map((d) => (
              <ScoreRow
                key={d.label}
                label={d.label}
                score={d.score}
                comment={dimensions.find((orig) => orig.label === d.label)?.comment}
              />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
