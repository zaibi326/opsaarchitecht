/** Joins step labels once each, with a count, e.g. "Pricing approval (x3), Finance re-approval". */
export function summarizeLabels(labels: string[], max = 4): string {
  const counts = new Map<string, number>();
  for (const raw of labels) {
    const label = (raw || "").trim();
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const parts = [...counts].map(([label, n]) => (n > 1 ? `${label} (x${n})` : label));
  const extra = parts.length - max;
  return extra > 0 ? `${parts.slice(0, max).join(", ")} and ${extra} more` : parts.join(", ");
}

/** Repairs findings saved before summarizeLabels existed, whose text repeats the same step many times. */
export function collapseRepeatedLabels(text: string): string {
  if (typeof text !== "string") return text;
  return text.replace(
    /((?:Redundant approval points in workflow|Process delays mapped): )([^:"\n[\]]+)/g,
    (_m, prefix: string, list: string) => {
      const tail = list.match(/\s*$/)?.[0] ?? "";
      const labels = list.trim().split(/,\s*/);
      return new Set(labels).size === labels.length ? prefix + list : prefix + summarizeLabels(labels) + tail;
    },
  );
}
