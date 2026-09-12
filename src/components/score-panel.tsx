import { band, bandBar, bandClass } from "@/lib/ops-data";

export function ScorePanel({
  label,
  score,
  delta,
  note,
  onViewEvidence,
}: {
  label: string;
  score: number;
  delta?: number;
  note?: string;
  onViewEvidence?: () => void;
}) {
  const b = band(score);
  return (
    <div className="panel flex flex-col justify-between p-5 relative group">
      <div className="flex items-center justify-between">
        <div className="label-eyebrow">{label}</div>
        {onViewEvidence && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewEvidence();
            }}
            className="text-[11px] font-mono text-primary hover:underline hover:text-primary/80 transition-colors flex items-center gap-1"
          >
            Why? Trace Evidence &rarr;
          </button>
        )}
      </div>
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
  onViewEvidence,
}: {
  label: string;
  score: number;
  comment?: string;
  onViewEvidence?: () => void;
}) {
  const b = band(score);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-border py-4 md:grid-cols-[220px_1fr_auto]">
      <div className="text-sm font-medium flex items-center justify-between gap-2">
        <span>{label}</span>
      </div>
      <div className="order-3 col-span-2 md:order-none md:col-span-1">
        <div className="h-1 w-full bg-secondary">
          <div className={`h-1 ${bandBar[b]}`} style={{ width: `${score}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          {comment && <p className="text-xs text-muted-foreground">{comment}</p>}
          {onViewEvidence && (
            <button
              onClick={onViewEvidence}
              className="text-[11px] font-mono text-primary hover:underline shrink-0 ml-auto"
            >
              Why?
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`font-mono text-sm ${bandClass[b]}`}>{score}</span>
      </div>
    </div>
  );
}
