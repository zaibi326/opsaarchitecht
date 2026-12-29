import { useState } from "react";
import { DecisionLedgerView } from "@/components/decision-ledger-view";
import { RecordEditor, type RecordField } from "@/components/record-editor";
import { SampleNotice } from "@/components/sample-notice";
import type { useTeamRecords } from "@/hooks/use-team-records";
import { ledgerNumber, toLedgerEntry, type OwnLedgerEntry } from "@/lib/own-records";

const DECISION_FIELDS: RecordField<OwnLedgerEntry>[] = [
  { key: "decision", label: "What was decided?", required: true, placeholder: "Gave the Miller job a 12% discount" },
  { key: "context", label: "Which work or customer?" },
  { key: "madeBy", label: "Who decided?", required: true },
  { key: "approvedBy", label: "Who approved it?", required: true },
  { key: "action", label: "What was allowed to happen?", type: "textarea", required: true },
  { key: "knownFacts", label: "What did you know at the time? (one per line)", type: "textarea" },
  { key: "rule", label: "Which rule or limit applied?" },
  { key: "risk", label: "What was the risk?" },
  { key: "financialRisk", label: "Money at risk ($, if known)", type: "number" },
];

const RESULT_FIELDS: RecordField<OwnLedgerEntry>[] = [
  { key: "actualAction", label: "What was really done?", type: "textarea" },
  { key: "outcome", label: "What was the result?", type: "textarea", required: true },
  { key: "evidence", label: "What proves it?", type: "textarea" },
  { key: "learning", label: "What did you learn?", type: "textarea" },
  { key: "followUp", label: "What is next?" },
];

/** The team's record of decisions made. The decision is fixed once saved; its result is added later. */
export function TeamLedger({ own, save, status, reload }: ReturnType<typeof useTeamRecords<OwnLedgerEntry>>) {
  const [resultFor, setResultFor] = useState<OwnLedgerEntry | null>(null);
  const isExample = own.length === 0;
  const common = { records: own, onSave: save, status, onReload: reload };

  return (
    <div className="space-y-6">
      {isExample && (
        <SampleNotice>These records show how the ledger works. Record your first decision and your own replace them.</SampleNotice>
      )}
      {resultFor ? (
        <RecordEditor
          key={resultFor.id}
          {...common}
          noun="result"
          fields={RESULT_FIELDS}
          editing={resultFor}
          onDone={() => setResultFor(null)}
          hint={`For ${ledgerNumber(resultFor)}: ${resultFor.decision}`}
        />
      ) : (
        <RecordEditor
          key="new"
          {...common}
          noun="decision record"
          fields={DECISION_FIELDS}
          editing={null}
          onDone={() => {}}
          defaults={() => ({
            recordedAt: new Date().toISOString(),
            actualAction: "",
            outcome: "",
            evidence: "",
            learning: "",
            followUp: "",
          })}
          hint="Check it before saving. A saved decision cannot be changed or removed; you can only add its result."
        />
      )}
      <DecisionLedgerView
        entries={isExample ? undefined : [...own].reverse().map(toLedgerEntry)}
        renderAction={
          isExample
            ? undefined
            : (entry) => (
                <button
                  type="button"
                  onClick={() => setResultFor(own.find((e) => ledgerNumber(e) === entry.decisionId) ?? null)}
                  className="text-xs text-accent hover:underline cursor-pointer"
                >
                  {entry.outcome === "Outcome pending" ? "Add result" : "Update result"}
                </button>
              )
        }
      />
    </div>
  );
}
