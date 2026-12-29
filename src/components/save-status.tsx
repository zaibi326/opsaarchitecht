import { Link } from "@tanstack/react-router";
import type { SaveStatus as Status } from "@/hooks/use-org-document";

const TEXT: Record<Status, string> = {
  loading: "Loading saved data…",
  saving: "Saving…",
  saved: "Saved for your team",
  error: "Could not load your saved data.",
  demo: "Demo: changes stay in this tab.",
};

export function SaveStatus({ status, onRetry }: { status: Status; onRetry: () => void }) {
  const failed = status === "error";
  return (
    <span role="status" className={`text-[11px] ${failed ? "text-destructive" : "text-muted-foreground"}`}>
      {TEXT[status]}{" "}
      {failed && (
        <button onClick={onRetry} className="underline cursor-pointer">
          Try again
        </button>
      )}
      {status === "demo" && (
        <Link to="/auth" className="text-accent underline">
          Sign in to save
        </Link>
      )}
    </span>
  );
}
