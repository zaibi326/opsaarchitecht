import { band, bandBar, bandClass } from "@/lib/ops-data";

export function ScorePanel({
  label,
  score,
  delta,
  note,
}: {
  label: string;
  score: number;
  delta?: number;
  note?: string;
}) {
  const b = band(score);
  return (
    <div className="panel flex flex-col justify-between p-5">
      <div className="label-eyebrow">{label}</div>
      <div className="mt-6 flex items-end gap-3">
        <span className={`font-mono text-4xl leading-none ${bandClass[b]}`}>{score}</span>
        <span className="pb-1 font-mono text-xs text-muted-foreground">/100</span>
        {typeof delta === "number" && delta !== 0 && (
          <span className="pb-1 ml-auto font-mono text-xs text-muted-foreground">
            {delta > 0 ? "+" : ""}
            {delta} QoQ
          </span>
        )}
      </div>
      <div className="mt-4 h-px w-full bg-border">
        <div className={`h-px ${bandBar[b]}`} style={{ width: `${score}%` }} />
      </div>
      {note && <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  );
}

export function ScoreRow({
  label,
  score,
  comment,
}: {
  label: string;
  score: number;
  comment?: string;
}) {
  const b = band(score);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-border py-4 md:grid-cols-[220px_1fr_auto]">
      <div className="text-sm font-medium">{label}</div>
      <div className="order-3 col-span-2 md:order-none md:col-span-1">
        <div className="h-1 w-full bg-secondary">
          <div className={`h-1 ${bandBar[b]}`} style={{ width: `${score}%` }} />
        </div>
        {comment && <p className="mt-2 text-xs text-muted-foreground">{comment}</p>}
      </div>
      <div className={`font-mono text-sm ${bandClass[b]}`}>{score}</div>
    </div>
  );
}
