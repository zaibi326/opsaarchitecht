import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { SaveStatus } from "@/components/save-status";
import type { SaveStatus as Status } from "@/hooks/use-org-document";

export interface RecordField<T> {
  key: keyof T & string;
  label: string;
  type?: "text" | "number" | "checkbox" | "select" | "textarea";
  options?: readonly string[];
  required?: boolean;
  placeholder?: string;
}

interface RecordEditorProps<T extends { id: string }> {
  noun: string;
  fields: RecordField<T>[];
  records: T[];
  /** The record being edited, or null when adding. */
  editing: T | null;
  onDone: () => void;
  onSave: (next: T[]) => Promise<boolean>;
  onSaved?: (record: T) => void;
  /** Values a new record gets for fields that are not on the form. */
  defaults?: () => Partial<T>;
  /** Shown above the save button. */
  hint?: string;
  status: Status;
  onReload: () => void;
}

const input =
  "mt-1 w-full rounded border border-input bg-background px-2 py-1.5 text-xs text-foreground outline-none focus:border-accent";

/** Add or edit form for a list of records that a team saves together. */
export function RecordEditor<T extends { id: string }>({
  noun,
  fields,
  records,
  editing,
  onDone,
  onSave,
  onSaved,
  defaults,
  hint,
  status,
  onReload,
}: RecordEditorProps<T>) {
  const section = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string | boolean>>({});

  useEffect(() => {
    if (!editing) return;
    setDraft(
      Object.fromEntries(
        fields.map((f) => [f.key, f.type === "checkbox" ? Boolean(editing[f.key]) : String(editing[f.key] ?? "")]),
      ),
    );
    setOpen(true);
    section.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Load the form only when a different record is chosen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const close = () => {
    setOpen(false);
    setDraft({});
    onDone();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const values = Object.fromEntries(
      fields.map((f) => {
        const raw = draft[f.key];
        if (f.type === "checkbox") return [f.key, Boolean(raw)];
        if (f.type === "number") return [f.key, Number(raw) || 0];
        return [f.key, String(raw ?? (f.type === "select" ? f.options?.[0] : "") ?? "").trim()];
      }),
    );
    const record = { ...(editing ?? defaults?.()), ...values, id: editing?.id ?? `own-${crypto.randomUUID()}` } as unknown as T;
    // If a teammate removed the record while it was being edited, keep this version.
    const exists = records.some((r) => r.id === record.id);
    const next = exists ? records.map((r) => (r.id === record.id ? record : r)) : [...records, record];
    if (await onSave(next)) {
      onSaved?.(record);
      close();
    }
  };

  const ready = status === "saved" || status === "demo";

  return (
    <section ref={section} className="scroll-mt-20 panel p-5 bg-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {open ? (
          <h2 className="text-sm font-bold text-foreground">{editing ? `Edit ${noun}` : `Add ${noun}`}</h2>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="size-3.5" /> Add {noun}
          </button>
        )}
        <SaveStatus status={status} onRetry={onReload} />
      </div>
      {open && (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) =>
              f.type === "checkbox" ? (
                <label key={f.key} className="flex items-center gap-2 self-end pb-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={Boolean(draft[f.key])}
                    onChange={(e) => setDraft({ ...draft, [f.key]: e.target.checked })}
                  />
                  {f.label}
                </label>
              ) : (
                <label key={f.key} className="text-xs text-muted-foreground">
                  {f.label}
                  {f.type === "select" ? (
                    <select
                      value={String(draft[f.key] ?? f.options?.[0] ?? "")}
                      onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                      className={input}
                    >
                      {f.options?.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea
                      rows={2}
                      required={f.required}
                      placeholder={f.placeholder}
                      value={String(draft[f.key] ?? "")}
                      onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                      className={input}
                    />
                  ) : (
                    <input
                      type={f.type ?? "text"}
                      min={f.type === "number" ? "0" : undefined}
                      step={f.type === "number" ? "any" : undefined}
                      required={f.required}
                      placeholder={f.placeholder}
                      value={String(draft[f.key] ?? "")}
                      onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                      className={input}
                    />
                  )}
                </label>
              ),
            )}
          </div>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={!ready}
              className="rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              Save {noun}
            </button>
            <button
              type="button"
              onClick={close}
              className="px-3 py-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function RecordActions({ name, onEdit, onRemove }: { name: string; onEdit: () => void; onRemove: () => void }) {
  return (
    <div className="flex gap-4 text-xs">
      <button type="button" onClick={onEdit} aria-label={`Edit ${name}`} className="text-accent hover:underline cursor-pointer">
        Edit
      </button>
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={() => {
          if (confirm(`Remove "${name}"?`)) onRemove();
        }}
        className="text-muted-foreground hover:text-destructive cursor-pointer"
      >
        Remove
      </button>
    </div>
  );
}
