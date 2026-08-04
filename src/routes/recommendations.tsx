import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app-shell";
import { getDbState, toggleRemediationItem } from "@/lib/api";
import { computeMetrics } from "@/lib/scoring";
import { recommendations } from "@/lib/ops-data";
import { toast } from "sonner";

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

  const toggleItemMutation = useMutation({
    mutationFn: (item: string) => toggleRemediationItem(item),
    onMutate: async (item: string) => {
      await queryClient.cancelQueries({ queryKey: ["dbState"] });
      const previousDbState = queryClient.getQueryData(["dbState"]);

      queryClient.setQueryData(["dbState"], (old: any) => {
        if (!old) return old;
        const currentItems = old.remediation_completed || [];
        const isChecked = currentItems.includes(item);
        const nextItems = isChecked
          ? currentItems.filter((i: string) => i !== item)
          : [...currentItems, item];
        return {
          ...old,
          remediation_completed: nextItems,
        };
      });

      return { previousDbState };
    },
    onError: (_err, _item, context) => {
      if (context?.previousDbState) {
        queryClient.setQueryData(["dbState"], context.previousDbState);
      }
      toast.error("Failed to update action item.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["dbState"] });
    },
    onSuccess: () => {
      toast.success("Action item status updated.");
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

  const computed = computeMetrics(dbState);
  const completedItems = dbState.remediation_completed || [];

  const handleCheckboxChange = (item: string) => {
    toggleItemMutation.mutate(item);
  };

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
            <div className="font-mono text-sm">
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
                <div className="mt-4 space-y-4">
                  {r.items.map((item) => {
                    const isChecked = completedItems.includes(item);
                    return (
                      <label
                        key={item}
                        className={`flex items-start gap-3 text-sm transition-all cursor-pointer p-2 rounded hover:bg-secondary/20 ${
                          isChecked ? "opacity-50 line-through bg-secondary/5" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleCheckboxChange(item)}
                          disabled={toggleItemMutation.isPending}
                          className="mt-1 size-4 shrink-0 rounded border-input bg-background accent-accent text-accent focus:ring-accent"
                        />
                        <span className="text-muted-foreground hover:text-foreground select-none leading-relaxed">
                          {item}
                        </span>
                      </label>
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
