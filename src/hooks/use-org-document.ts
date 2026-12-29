import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getOrgDocument, saveOrgDocument } from "@/lib/api";
import type { OrgDocumentKind } from "@/lib/org-documents";

export type SaveStatus = "loading" | "saved" | "saving" | "demo" | "error";

/**
 * Loads and saves one team document. Visitors and the shared demo account are not
 * saved to the database, so their edits stay in this browser tab.
 */
export function useOrgDocument<T>(kind: OrgDocumentKind, initial: () => T) {
  const [value, setValue] = useState<T>(initial);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const initialValue = useRef(initial);
  const version = useRef(0);
  const mode = useRef<"loading" | "team" | "demo">("loading");
  const latest = useRef<T>(value);
  const confirmed = useRef<T>(value);
  // Raised when a save fails, so later saves built on that change are dropped too.
  const generation = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const show = (next: T) => {
    latest.current = next;
    setValue(next);
  };

  const load = useCallback(async () => {
    mode.current = "loading";
    setStatus("loading");
    try {
      const res = await getOrgDocument(kind);
      if (res.canSave) {
        version.current = res.document.version;
        if (res.document.payload) show(res.document.payload as T);
        confirmed.current = latest.current;
        mode.current = "team";
        setStatus("saved");
        return;
      }
      try {
        const saved = JSON.parse(sessionStorage.getItem(`demo:${kind}`) || "null");
        if (saved) show(saved);
      } catch {
        // Unreadable demo edits: keep the example.
      }
      mode.current = "demo";
      setStatus("demo");
    } catch {
      setStatus("error");
    }
  }, [kind]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(
    (next: T): Promise<boolean> => {
      if (mode.current === "loading") {
        toast.error("Your saved data has not loaded yet. Try again in a moment.");
        return Promise.resolve(false);
      }
      show(next);
      if (mode.current === "demo") {
        try {
          sessionStorage.setItem(`demo:${kind}`, JSON.stringify(next));
        } catch {
          // Storage unavailable: the edit lasts until the page reloads.
        }
        return Promise.resolve(true);
      }
      setStatus("saving");
      // One save at a time, so each uses the version returned by the one before.
      const startedIn = generation.current;
      const run = queue.current.then(async () => {
        if (startedIn !== generation.current) return false;
        try {
          const res = await saveOrgDocument(kind, next, version.current);
          if (!res.ok) {
            generation.current++;
            version.current = res.current.version;
            confirmed.current = (res.current.payload as T | null) ?? initialValue.current();
            show(confirmed.current);
            setStatus("saved");
            toast.error("Someone else changed this first. Their version is shown now, so please redo your change.");
            return false;
          }
          version.current = res.version;
          confirmed.current = next;
          setStatus(latest.current === next ? "saved" : "saving");
          return true;
        } catch (err: any) {
          // Put back what the database has, so the page never shows an unsaved change as saved.
          generation.current++;
          show(confirmed.current);
          setStatus("saved");
          toast.error(
            err?.message === "Unauthenticated"
              ? "Not saved. Your session ended, so sign in again."
              : `Not saved. ${err?.message || "Check your connection."}`,
          );
          return false;
        }
      });
      queue.current = run;
      return run;
    },
    [kind],
  );

  return { value, save, status, reload: load };
}
