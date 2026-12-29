interface Owners {
  processOwner?: string;
  decisionOwner?: string;
  dataOwner?: string;
  kpiOwner?: string;
}

const named = (v?: string) => Boolean(v) && v !== "\u2014";

/** What is still wrong with one row of the ownership matrix. */
export function ownershipIssue(row: Owners) {
  if (!named(row.processOwner) && !named(row.decisionOwner)) return "no-owner";
  if (!named(row.decisionOwner)) return "responsibility-without-authority";
  if (/[/&,]| and /i.test(row.decisionOwner!)) return "multiple-accountable";
  if (!named(row.processOwner)) return "no-owner";
  if (!named(row.dataOwner) || !named(row.kpiOwner)) return "missing-accountability";
  return "none";
}
