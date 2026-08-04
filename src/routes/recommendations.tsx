import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState, toggleRemediationItem } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { recommendations } from "@/lib/ops-data";
import { toast } from "sonner";
import { Check } from "lucide-react";

const TITLE = "AI Recommendations — OpsArchitect AI";
const DESC =
  "Structural, ownership, workflow, decision, data and governance improvements sequenced before any automation.";

export const Route = createFileRoute("/recommendations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: Recommendations,
});

function Recommendations() {
  const queryClient = useQueryClient();

  const { data: dbState, isLoading } = useQuery({
    queryKey: ["dbState"],
    queryFn: () => getDbState(),
  });

  const [localCompleted, setLocalCompleted] = useState<string[] | null>(null);

  // Keep local state in sync with server dbState
  useEffect(() => {
    if (dbState?.remediation_completed) {
      setLocalCompleted(dbState.remediation_completed);
    }
  }, [dbState?.remediation_completed]);

  const completedItems = localCompleted !== null ? localCompleted : (dbState?.remediation_completed || []);

  const toggleItemMutation = useMutation({
    mutationFn: (item: string) => toggleRemediationItem(item),
    onSuccess: () => {
      // Quietly invalidate query without destroying local state
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
      toast.success("Action item status updated.");
    },
    onError: (_err, item: string) => {
      // Revert item in local state on error
      setLocalCompleted((prev) => {
        const current = prev || [];
        return current.includes(item) ? current.filter((i) => i !== item) : [...current, item];
      });
      toast.error("Failed to update action item.");
    },
  });

  const handleCheckboxChange = (item: string) => {
    // 1. Instant local state update
    const isChecked = completedItems.includes(item);
    const updated = isChecked
      ? completedItems.filter((i) => i !== item)
      : [...completedItems, item];
    
    setLocalCompleted(updated);

    // 2. Sync React Query cache for dbState instantly
    queryClient.setQueryData(["dbState"], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        remediation_completed: updated,
      };
    });

    // 3. Persist mutation to server
    toggleItemMutation.mutate(item);
  };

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

  const computed = computeMetrics({
    ...dbState,
    remediation_completed: completedItems,
  });

  // Check how many items are resolved
  let totalItemsCount = 0;
  let completedItemsCount = 0;
  recommendations.forEach((r) => {
    r.items.forEach((item) => {
      totalItemsCount++;
      if (completedItems.includes(item)) {
        completedItemsCount++;
      }
    });
  });

  return (
    <AppShell>
      <PageHeader
        module="Module 06 — AI Recommendations &amp; Action Roadmap"
        title="Fix the operating model first."
        intro="No technology is recommended while critical structural issues remain open. Ticking these items tracks your organization's transition progress and directly influences your operational health profile."
        actions={
          <div className="text-right">
            <div className="label-eyebrow">Transformation Progress</div>
            <div className="font-mono text-sm font-semibold text-accent">
              {completedItemsCount} / {totalItemsCount} actions closed
            </div>
          </div>
        }
      />

      <div className="space-y-6 px-6 py-10 md:px-10">
        {!computed.isAiReady && (
          <div className="panel border-l-2 border-l-signal-bad p-6 bg-signal-bad/5">
            <div className="label-eyebrow">Constraint active</div>
            <p className="mt-2 text-sm text-foreground">
              AI and automation recommendations are locked in the blueprint until readiness clears
              the threshold of 65. Complete the action items below to resolve process gaps.
            </p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {recommendations.map((r) => (
            <section key={r.area} className="panel p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <h2 className="text-sm font-semibold text-foreground">{r.area}</h2>
                  <span className="font-mono text-[9px] tracking-widest text-accent uppercase font-medium">
                    {r.horizon}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {r.items.map((item) => {
                    const isChecked = completedItems.includes(item);
                    return (
                      <div
                        key={item}
                        onClick={() => handleCheckboxChange(item)}
                        className={`group flex items-start gap-3 text-sm transition-all cursor-pointer p-3 rounded-lg border select-none ${
                          isChecked
                            ? "bg-accent/10 border-accent/30 text-foreground"
                            : "bg-card border-border hover:border-accent/50 hover:bg-secondary/20"
                        }`}
                      >
                        <div
                          className={`mt-0.5 size-5 shrink-0 rounded flex items-center justify-center transition-all ${
                            isChecked
                              ? "bg-accent text-accent-foreground border border-accent shadow-sm"
                              : "border-2 border-muted-foreground/50 bg-background group-hover:border-accent"
                          }`}
                        >
                          {isChecked && <Check className="size-3.5 stroke-[3]" />}
                        </div>
                        <span
                          className={`leading-relaxed transition-all ${
                            isChecked
                              ? "text-muted-foreground line-through font-medium"
                              : "text-foreground font-medium"
                          }`}
                        >
                          {item}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="flex justify-between items-center pt-4">
          <Link
            to="/blueprint"
            className="inline-flex border border-border px-5 py-2.5 text-sm transition-colors hover:bg-secondary text-foreground hover:border-accent"
          >
            {computed.isAiReady
              ? "Proceed to Automation Blueprint →"
              : "View locked Automation Blueprint"}
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
