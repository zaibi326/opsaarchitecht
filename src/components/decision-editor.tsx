import { RecordEditor, type RecordField } from "@/components/record-editor";
import type { SaveStatus } from "@/hooks/use-org-document";
import type { OwnDecision } from "@/lib/own-records";

const FIELDS: RecordField<OwnDecision>[] = [
  { key: "title", label: "Which decision?", required: true, placeholder: "Approve a discount above 10%" },
  { key: "area", label: "Team or area" },
  { key: "signal", label: "What makes this decision necessary?", type: "textarea", required: true },
  { key: "action", label: "What should happen?", type: "textarea" },
  { key: "owner", label: "Who owns the decision?", required: true },
  { key: "approver", label: "Who can approve it?", required: true },
  { key: "severity", label: "How serious is it?", type: "select", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
  { key: "deadline", label: "By when?", placeholder: "Same day" },
  { key: "goal", label: "Which business goal does it serve?" },
  { key: "financialRisk", label: "Money at risk ($, if known)", type: "number" },
  { key: "expectedResult", label: "What result do you expect?", type: "textarea" },
  { key: "delayEffect", label: "What happens at work if it is late?", type: "textarea" },
  { key: "customerEffect", label: "What does the customer feel if it is late?", type: "textarea" },
  { key: "informationNeeded", label: "Information needed (one per line)", type: "textarea" },
  { key: "systemMay", label: "What may software do by itself?", type: "textarea" },
  { key: "humanMust", label: "When must a person decide?", type: "textarea" },
  { key: "escalation", label: "When does it go higher, and to whom?", type: "textarea" },
  { key: "outcomeOwner", label: "Who answers for the result?" },
];

interface DecisionEditorProps {
  records: OwnDecision[];
  editing: OwnDecision | null;
  onDone: () => void;
  onSave: (next: OwnDecision[]) => Promise<boolean>;
  onSaved: (d: OwnDecision) => void;
  status: SaveStatus;
  onReload: () => void;
}

/** One form for the decisions shown on Decision Intelligence and Governance. */
export function DecisionEditor(props: DecisionEditorProps) {
  return <RecordEditor noun="decision" fields={FIELDS} {...props} />;
}
