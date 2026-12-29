import type { ReactNode } from "react";

/** Marks content that illustrates the product and is not the organization's own data. */
export function SampleNotice({ children }: { children?: ReactNode }) {
  return (
    <p className="rounded border border-signal-warn/30 bg-signal-warn/10 px-4 py-3 text-xs text-foreground">
      <strong>Example data.</strong> {children ?? "Everything on this page is a worked example, not your company's results."}
    </p>
  );
}
