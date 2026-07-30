import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState, saveOwnershipRow, addOwnershipRow, deleteOwnershipRow } from "@/lib/server-functions";
import { ownershipIssueLabel, type OwnershipRow } from "@/lib/ops-data";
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
  conflicting: "text-signal-bad bg-signal-bad/5 border-signal-bad/20",
  "missing-accountability": "text-signal-warn bg-signal-warn/5 border-signal-warn/20",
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
  const capturedRoles = dbState?.diagnostics.find(d => d.id === "roles")?.captured || [];
  const rolesList = capturedRoles.length > 0 
    ? ["—", ...capturedRoles]
    : defaultRoles;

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
    if (row.processOwner === "—" || !row.processOwner) {
      return "no-owner";
    }
    if (row.decisionOwner === "—" || !row.decisionOwner) {
      return "no-owner";
    }
    if (row.decisionOwner.includes("/") || row.decisionOwner.includes("&") || row.decisionOwner.includes(",")) {
      return "multiple";
    }
    // Conflicting: Process and Decision owners are both valid but do not match
    if (row.processOwner !== "—" && row.decisionOwner !== "—" && row.processOwner !== row.decisionOwner) {
      // In some workflows this is conflict, in others it's fine. For RACI let's highlight if decision maker is different
      // Let's call it conflicting if they don't match, or keep it custom. Let's make it conflicting for key rows
      if (row.step.toLowerCase().includes("quote") || row.step.toLowerCase().includes("pricing")) {
        return "conflicting";
      }
    }
    if (row.dataOwner === "—" || row.kpiOwner === "—") {
      return "missing-accountability";
    }
    return "none";
  };

  const handleCellChange = (row: OwnershipRow, field: keyof OwnershipRow, value: string) => {
    const updatedRow = { ...row, [field]: value };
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
              className="border border-border px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors cursor-pointer"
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

      <div className="space-y-6 px-6 py-10 md:px-10">
        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="panel p-6 space-y-4 max-w-md">
            <div className="font-semibold text-xs uppercase tracking-wider">Create New RACI Step</div>
            <div>
              <label htmlFor="newStepName" className="label-eyebrow">Step Name / Description</label>
              <input
                id="newStepName"
                placeholder="e.g. Schedule warehouse pickup"
                value={newStep}
                onChange={(e) => setNewStep(e.target.value)}
                className="mt-1.5 w-full border border-input bg-background px-3 py-2 text-xs outline-none focus:border-accent text-foreground"
                required
              />
            </div>
            <button
              type="submit"
              disabled={addRowMutation.isPending}
              className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 hover:opacity-90 transition-opacity cursor-pointer"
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
                  <tr key={r.step} className="border-b border-border last:border-0 hover:bg-secondary/10 transition-colors">
                    <td className="px-5 py-4 font-medium text-foreground max-w-[200px] truncate" title={r.step}>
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
                          onChange={(e) => handleCellChange(r, f.key as keyof OwnershipRow, e.target.value)}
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
                      <span className={`border px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider ${issueStyle[activeIssue]}`}>
                        {ownershipIssueLabel[activeIssue]}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleDelete(r.step)}
                        className="text-xs text-destructive/70 hover:text-destructive hover:underline cursor-pointer"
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

        <div className="grid gap-4 md:grid-cols-4">
          {(
            ["no-owner", "multiple", "conflicting", "missing-accountability"] as const
          ).map((issue) => (
            <div key={issue} className="panel p-5">
              <div className="label-eyebrow">{ownershipIssueLabel[issue]}</div>
              <div className={`mt-3 font-mono text-3xl ${issueStyle[issue].split(" ")[0]}`}>
                {ownershipRows.filter((r) => evaluateIssue(r) === issue).length}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}