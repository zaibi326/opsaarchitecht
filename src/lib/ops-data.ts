export type Band = "good" | "warn" | "bad";

export function band(score: number): Band {
  if (score >= 75) return "good";
  if (score >= 55) return "warn";
  return "bad";
}

export const bandClass: Record<Band, string> = {
  good: "text-signal-good",
  warn: "text-signal-warn",
  bad: "text-signal-bad",
};

export const bandBar: Record<Band, string> = {
  good: "bg-signal-good",
  warn: "bg-signal-warn",
  bad: "bg-signal-bad",
};

export const bandBadge: Record<Band, string> = {
  good: "bg-signal-good/15 text-signal-good border-signal-good/30",
  warn: "bg-signal-warn/15 text-signal-warn border-signal-warn/30",
  bad: "bg-signal-bad/15 text-signal-bad border-signal-bad/30",
};

export const company = {
  name: "Northwind Industrial Group",
  headcount: 480,
  departments: 7,
  assessedOn: "12 March 2026",
  analyst: "OpsArchitect AI — Diagnostic Engine v4",
};

export type Metric = {
  key: string;
  label: string;
  score: number;
  delta: number;
  note: string;
};

export const metrics: Metric[] = [
  {
    key: "health",
    label: "Operational Health Score",
    score: 58,
    delta: 4,
    note: "Structure exists but is inconsistently applied across regions.",
  },
  {
    key: "ownership",
    label: "Ownership Score",
    score: 41,
    delta: -3,
    note: "31% of workflow steps have no single accountable owner.",
  },
  {
    key: "workflow",
    label: "Workflow Maturity",
    score: 52,
    delta: 2,
    note: "Documented end-to-end for Finance only; Sales is tribal knowledge.",
  },
  {
    key: "decision",
    label: "Decision Flow Score",
    score: 47,
    delta: 1,
    note: "Average 3.8 approvals per commercial decision.",
  },
  {
    key: "data",
    label: "Data Quality",
    score: 44,
    delta: -6,
    note: "Customer records duplicated across CRM, ERP and two spreadsheets.",
  },
  {
    key: "readiness",
    label: "AI Readiness Score",
    score: 38,
    delta: 0,
    note: "Below the 65 threshold required to begin automation.",
  },
  {
    key: "automation",
    label: "Automation Potential",
    score: 71,
    delta: 5,
    note: "High latent value — unlocked only after structural remediation.",
  },
];

export const READINESS_THRESHOLD = 65;
export const readinessScore = 38;
export const isAiReady = readinessScore >= READINESS_THRESHOLD;

export const blockers = [
  "Ownership is unclear.",
  "Decision flow is inconsistent.",
  "Data quality is insufficient.",
  "Workflow contains duplicate approvals.",
];

export const executiveSummary =
  "Northwind operates a capable but undocumented operating model. Throughput problems are not caused by a lack of technology — the organisation already runs eleven systems. They are caused by unclear accountability at the point of decision, duplicated approvals between Operations and Finance, and a fragmented customer record. Introducing AI at this stage would accelerate the wrong behaviours and encode duplicated work. The recommended sequence is structural remediation over 90 days, ownership reassignment in weeks 1–3, and a re-assessment before any automation is commissioned.";

export const principles = [
  "Diagnose before recommending.",
  "Fix ownership before automation.",
  "Fix workflows before AI.",
  "AI is an execution layer — not the strategy.",
  "Never automate broken processes.",
  "Technology should reinforce good decisions, not amplify existing problems.",
  "Human adoption is as important as technology.",
];

export type DiagnosticSection = {
  id: string;
  title: string;
  question: string;
  captured: string[];
  status: "complete" | "partial" | "open";
};

export const diagnosticSections: DiagnosticSection[] = [
  {
    id: "departments",
    title: "Departments",
    question: "Which departments exist, and which of them own a P&L line?",
    captured: ["Sales", "Marketing", "Operations", "Finance", "HR", "Support", "Production"],
    status: "complete",
  },
  {
    id: "roles",
    title: "Roles",
    question: "List every role that can authorise spend, hiring or a customer commitment.",
    captured: ["COO", "Regional Ops Manager", "Finance Controller", "Sales Director", "Plant Lead"],
    status: "complete",
  },
  {
    id: "decision-flow",
    title: "Decision Flow",
    question: "Where is a commercial decision actually made — and who can reverse it?",
    captured: ["Deal desk (informal)", "Weekly ops review", "COO escalation"],
    status: "partial",
  },
  {
    id: "approval-chains",
    title: "Approval Chains",
    question: "Walk through the approval chain for a £25k purchase order.",
    captured: ["Requester → Ops Manager → Controller → COO → Finance re-check"],
    status: "partial",
  },
  {
    id: "kpis",
    title: "KPIs",
    question: "Which KPI does each department believe it is judged on?",
    captured: ["OTIF 91%", "Gross margin 34%", "Ticket FRT 6h", "Attrition 14%"],
    status: "complete",
  },
  {
    id: "pain-points",
    title: "Pain Points",
    question: "Where does work most often stop and wait?",
    captured: ["PO approvals", "Quote turnaround", "Month-end close", "Onboarding"],
    status: "complete",
  },
  {
    id: "software",
    title: "Current Software",
    question: "Which systems hold a customer, order or employee record?",
    captured: ["Salesforce", "SAP B1", "HubSpot", "Zendesk", "BambooHR", "Sheets", "Notion"],
    status: "complete",
  },
  {
    id: "meetings",
    title: "Meetings",
    question: "Which recurring meetings exist and what decision do they produce?",
    captured: ["14 recurring weeklies", "9 produce no recorded decision"],
    status: "complete",
  },
  {
    id: "manual-tasks",
    title: "Manual Tasks",
    question: "What is re-keyed by hand between two systems?",
    captured: ["Order entry", "Invoice matching", "Commission calc", "Shift rota"],
    status: "complete",
  },
  {
    id: "duplicate-work",
    title: "Duplicate Work",
    question: "Which output is produced twice by two different teams?",
    captured: ["Weekly revenue pack (Sales + Finance)", "Stock report (Ops + Production)"],
    status: "partial",
  },
  {
    id: "channels",
    title: "Communication Channels",
    question: "Where does work actually get requested?",
    captured: ["Email", "WhatsApp groups", "Teams", "Verbal on the floor"],
    status: "open",
  },
];

export const workflowDomains = [
  "Sales",
  "Marketing",
  "Operations",
  "Finance",
  "HR",
  "Support",
  "Production",
] as const;

export const flowLayers = ["Information Flow", "Decision Flow", "Approval Flow"] as const;

export type WorkflowNode = {
  id: string;
  label: string;
  layer: (typeof flowLayers)[number];
  x: number;
  y: number;
  flag?: "duplicate" | "no-owner" | "delay";
};

export const initialNodes: WorkflowNode[] = [
  { id: "n1", label: "Lead captured", layer: "Information Flow", x: 32, y: 32 },
  { id: "n2", label: "Quote prepared", layer: "Information Flow", x: 250, y: 32, flag: "delay" },
  { id: "n3", label: "Pricing approval", layer: "Approval Flow", x: 468, y: 32, flag: "duplicate" },
  {
    id: "n4",
    label: "Finance re-approval",
    layer: "Approval Flow",
    x: 686,
    y: 32,
    flag: "duplicate",
  },
  {
    id: "n5",
    label: "Order entered in SAP",
    layer: "Information Flow",
    x: 32,
    y: 196,
    flag: "no-owner",
  },
  { id: "n6", label: "Production scheduled", layer: "Decision Flow", x: 250, y: 196 },
  { id: "n7", label: "Dispatch confirmed", layer: "Information Flow", x: 468, y: 196 },
  { id: "n8", label: "Invoice raised", layer: "Approval Flow", x: 686, y: 196, flag: "delay" },
];

export type OwnershipRow = {
  step: string;
  processOwner: string;
  decisionOwner: string;
  responsible?: string;
  accountable?: string;
  consulted?: string;
  informed?: string;
  dataOwner: string;
  kpiOwner: string;
  aiOwner: string;
  issue:
    | "none"
    | "no-owner"
    | "multiple"
    | "conflicting"
    | "missing-accountability"
    | "multiple-accountable"
    | "unclear-decision-rights"
    | "responsibility-without-authority";
};

export const ownershipRows: OwnershipRow[] = [
  {
    step: "Lead qualification",
    processOwner: "Sales Director",
    decisionOwner: "Sales Director",
    responsible: "Sales Director",
    accountable: "Sales Director",
    consulted: "Marketing Ops",
    informed: "Sales Director",
    dataOwner: "Marketing Ops",
    kpiOwner: "Sales Director",
    aiOwner: "—",
    issue: "none",
  },
  {
    step: "Quote preparation",
    processOwner: "Regional Sales Mgr",
    decisionOwner: "Sales Director / Controller",
    responsible: "Regional Sales Mgr",
    accountable: "Sales Director / Controller",
    consulted: "—",
    informed: "Sales Director",
    dataOwner: "—",
    kpiOwner: "Sales Director",
    aiOwner: "—",
    issue: "conflicting",
  },
  {
    step: "Pricing approval",
    processOwner: "Controller",
    decisionOwner: "Controller, COO",
    responsible: "Controller",
    accountable: "Controller, COO",
    consulted: "Finance",
    informed: "—",
    dataOwner: "Finance",
    kpiOwner: "—",
    aiOwner: "—",
    issue: "multiple",
  },
  {
    step: "Order entry (SAP)",
    processOwner: "—",
    decisionOwner: "—",
    responsible: "—",
    accountable: "—",
    consulted: "—",
    informed: "Ops Manager",
    dataOwner: "—",
    kpiOwner: "Ops Manager",
    aiOwner: "—",
    issue: "no-owner",
  },
  {
    step: "Production scheduling",
    processOwner: "Plant Lead",
    decisionOwner: "Plant Lead",
    responsible: "Plant Lead",
    accountable: "Plant Lead",
    consulted: "Production Analyst",
    informed: "COO",
    dataOwner: "Production Analyst",
    kpiOwner: "COO",
    aiOwner: "—",
    issue: "none",
  },
  {
    step: "Dispatch confirmation",
    processOwner: "Logistics Coord.",
    decisionOwner: "Logistics Coord.",
    responsible: "Logistics Coord.",
    accountable: "Logistics Coord.",
    consulted: "—",
    informed: "—",
    dataOwner: "—",
    kpiOwner: "—",
    aiOwner: "—",
    issue: "missing-accountability",
  },
  {
    step: "Invoice & credit control",
    processOwner: "Finance Ops",
    decisionOwner: "Controller",
    responsible: "Finance Ops",
    accountable: "Controller",
    consulted: "Finance Ops",
    informed: "Controller",
    dataOwner: "Finance Ops",
    kpiOwner: "Controller",
    aiOwner: "—",
    issue: "none",
  },
];

export const ownershipIssueLabel: Record<OwnershipRow["issue"], string> = {
  none: "Clear",
  "no-owner": "No owner",
  multiple: "Multiple owners",
  "multiple-accountable": "Multiple accountable",
  conflicting: "Conflicting authority",
  "missing-accountability": "Missing accountability",
  "unclear-decision-rights": "Unclear decision rights",
  "responsibility-without-authority": "Resp. without authority",
};

export type Bottleneck = {
  title: string;
  category: string;
  impact: string;
  priority: "Critical" | "High" | "Medium";
  rootCause: string;
  recommendation: string;
};

export const bottlenecks: Bottleneck[] = [
  {
    title: "Repeated approvals on commercial pricing",
    category: "Repeated approvals",
    impact: "4.2 days added to average quote turnaround; 18% of deals slip a quarter.",
    priority: "Critical",
    rootCause: "Finance re-approves a decision the Controller already authorised.",
    recommendation:
      "Collapse to a single approval with a delegated authority matrix by value band.",
  },
  {
    title: "Manual re-keying between Salesforce and SAP",
    category: "Manual work",
    impact: "Around 61 hours per week across 9 people; 3.4% order error rate.",
    priority: "Critical",
    rootCause: "No system of record agreed for the customer object.",
    recommendation: "Declare SAP the master, define a one-way sync contract, assign a data owner.",
  },
  {
    title: "Information delay at dispatch confirmation",
    category: "Information delays",
    impact: "Support answers 240 'where is my order' tickets per month.",
    priority: "High",
    rootCause: "Dispatch status lives on a paper sheet until end of shift.",
    recommendation:
      "Capture status at the point of event before considering any notification layer.",
  },
  {
    title: "Duplicate systems holding customer records",
    category: "Duplicate systems",
    impact: "Four sources of truth; reconciliation consumes 2 FTE at month end.",
    priority: "Critical",
    rootCause: "HubSpot retained after the Salesforce migration; two shadow spreadsheets.",
    recommendation: "Decommission HubSpot, migrate spreadsheets, enforce field-level ownership.",
  },
  {
    title: "Recurring meetings that produce no decision",
    category: "Repeated meetings",
    impact: "9 of 14 weeklies produce no recorded decision — 118 leader-hours per month.",
    priority: "Medium",
    rootCause: "Meetings used as a status broadcast substitute for reporting.",
    recommendation: "Convert status meetings to written updates; keep only decision forums.",
  },
  {
    title: "Disconnected Production and Sales planning",
    category: "Disconnected teams",
    impact: "Committed dates missed on 9% of orders.",
    priority: "High",
    rootCause: "Capacity is not visible at the point of commitment.",
    recommendation: "Introduce a joint commitment checkpoint before promising a date.",
  },
  {
    title: "Shadow process for urgent orders",
    category: "Shadow processes",
    impact: "22% of volume bypasses the documented flow entirely.",
    priority: "High",
    rootCause: "The official path is too slow, so WhatsApp is used instead.",
    recommendation: "Design a sanctioned expedite lane with explicit authority and audit trail.",
  },
  {
    title: "Reporting overload",
    category: "Reporting overload",
    impact: "37 recurring reports; 11 have no recorded reader.",
    priority: "Medium",
    rootCause: "Reports added on request, never retired.",
    recommendation: "Retire unread reports, define one KPI owner per surviving report.",
  },
];

export const readinessDimensions = [
  { label: "Structure", score: 56, comment: "Org chart exists; operating model does not." },
  { label: "Ownership", score: 41, comment: "Accountability breaks at four workflow steps." },
  { label: "Documentation", score: 34, comment: "Only Finance has current process documentation." },
  { label: "Data Quality", score: 44, comment: "Duplicate customer master across four systems." },
  { label: "Workflow Clarity", score: 52, comment: "Happy path known; exceptions undefined." },
  { label: "Decision Quality", score: 47, comment: "Decisions are made, then re-made." },
  { label: "Process Stability", score: 49, comment: "22% of volume bypasses the documented flow." },
  {
    label: "Human Adoption",
    score: 61,
    comment: "Leadership sponsorship strong, floor trust mixed.",
  },
];

export const recommendations = [
  {
    area: "Operational Improvements",
    horizon: "Weeks 1–4",
    items: [
      "Define a single operating model document per department.",
      "Establish a sanctioned expedite lane to eliminate the WhatsApp shadow path.",
    ],
  },
  {
    area: "Ownership Changes",
    horizon: "Weeks 1–3",
    items: [
      "Assign a named process owner to order entry — currently unowned.",
      "Resolve conflicting pricing authority between Sales Director and Controller.",
      "Publish a delegated authority matrix by value band.",
    ],
  },
  {
    area: "Workflow Simplification",
    horizon: "Weeks 3–8",
    items: [
      "Remove the duplicate Finance re-approval step.",
      "Merge the Sales and Finance weekly revenue pack into one artefact.",
    ],
  },
  {
    area: "Decision Improvements",
    horizon: "Weeks 2–6",
    items: [
      "Record every decision forum output in a single decision log.",
      "Retire the nine weeklies that produce no decision.",
    ],
  },
  {
    area: "Data Cleanup",
    horizon: "Weeks 4–10",
    items: [
      "Declare SAP the customer master and decommission HubSpot.",
      "Assign field-level data owners before any integration work begins.",
    ],
  },
  {
    area: "Governance Improvements",
    horizon: "Weeks 6–12",
    items: [
      "Stand up a fortnightly operating review with a fixed decision agenda.",
      "Define the change-control path for process amendments.",
    ],
  },
];

export const blueprintItems = [
  {
    title: "AI Agent Suggestions",
    detail: "Quote-drafting assistant grounded in the approved price book.",
    unlock: "Requires Ownership ≥ 70 and a single pricing authority.",
  },
  {
    title: "CRM Automation",
    detail: "Stage progression and hygiene enforcement on the customer master.",
    unlock: "Requires SAP declared as master and HubSpot decommissioned.",
  },
  {
    title: "Email Automation",
    detail: "Order acknowledgement and exception notification sequences.",
    unlock: "Requires dispatch status captured at point of event.",
  },
  {
    title: "WhatsApp Automation",
    detail: "Structured order status replies replacing the shadow channel.",
    unlock: "Requires the sanctioned expedite lane to exist first.",
  },
  {
    title: "n8n Workflows",
    detail: "One-way Salesforce to SAP sync contract with an error queue.",
    unlock: "Requires an agreed data contract and a named data owner.",
  },
  {
    title: "Approval Automation",
    detail: "Value-band routing driven by the delegated authority matrix.",
    unlock: "Requires the duplicate Finance re-approval to be removed.",
  },
  {
    title: "Reporting Automation",
    detail: "Scheduled generation of the surviving reporting set.",
    unlock: "Requires the report retirement exercise to complete.",
  },
  {
    title: "Executive Dashboards",
    detail: "Live OTIF, margin and cycle-time surfaces for the board.",
    unlock: "Requires one KPI owner per metric.",
  },
  {
    title: "Knowledge Base AI",
    detail: "Retrieval assistant over documented processes and policies.",
    unlock: "Requires Documentation ≥ 70. Currently 34.",
  },
];

export const reportSections = [
  { title: "Operational Assessment", pages: "3–9", status: "Ready" },
  { title: "Root Cause Analysis", pages: "10–16", status: "Ready" },
  { title: "Ownership Map", pages: "17–21", status: "Ready" },
  { title: "Workflow Diagram", pages: "22–27", status: "Ready" },
  { title: "AI Readiness Report", pages: "28–33", status: "Ready" },
  { title: "Risk Analysis", pages: "34–38", status: "Ready" },
  { title: "Automation Roadmap", pages: "39–44", status: "Gated — readiness below threshold" },
  { title: "Expected ROI", pages: "45–48", status: "Ready" },
  { title: "90-Day Transformation Plan", pages: "49–56", status: "Ready" },
];

export const roadmap = [
  {
    phase: "Days 0–30",
    title: "Accountability",
    points: [
      "Name an owner for every workflow step.",
      "Publish the delegated authority matrix.",
      "Retire decision-free meetings.",
    ],
  },
  {
    phase: "Days 31–60",
    title: "Simplification",
    points: [
      "Remove duplicate approvals.",
      "Consolidate the customer master onto SAP.",
      "Document the exception paths, not just the happy path.",
    ],
  },
  {
    phase: "Days 61–90",
    title: "Stabilise and re-assess",
    points: [
      "Measure cycle time against the new model.",
      "Re-run the readiness assessment.",
      "Commission automation only above a score of 65.",
    ],
  },
];
