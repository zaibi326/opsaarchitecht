import type {
  AutomationCandidateProcess,
  AutomationGateDimension,
  GateStatus,
} from "../enterprise/types";
import { toCandidate, type OwnCandidate } from "../own-records";

export const DEFAULT_AUTOMATION_CANDIDATES: AutomationCandidateProcess[] = [
  {
    id: "auto-prior-auth",
    processName: "Healthcare Prior Authorization & Payer Verification",
    department: "Patient Access & Revenue Cycle",
    automationReadinessScore: 52,
    automationRiskScore: 84, // HIGH RISK
    gateStatus: "RED",
    isBlockedFromAutomation: true, // "DO NOT AUTOMATE YET"
    potentialBenefit: "Automated payer portal scraping and real-time status retrieval.",
    blockedReasons: [
      "Fragmented decision authority between Registration, Case Management, and Revenue Cycle.",
      "High clinical exception frequency (34% of specialized surgical requests require tailored peer-to-peer physician consult).",
      "Regulatory exposure: Failure to follow strict clinical necessity submission formats results in irreversible claim denials.",
      "Data inconsistency: Payer policy requirement database has no single accountable owner.",
    ],
    requiredRemediations: [
      "Establish single accountable owner across the prior-authorization lifecycle.",
      "Publish explicit clinical documentation criteria by payer contract.",
      "Create leading operational indicator for pending authorizations >48h prior to service.",
      "Define standard escalation path for urgent peer-to-peer scheduling.",
    ],
    humanOversightPolicy: "Mandatory human review for all denied or delayed requests; zero unsupervised algorithmic cancellations.",
    dimensions: [
      {
        name: "Process Criticality",
        score: 95,
        weight: 15,
        status: "FAIL",
        findings: "Directly impacts patient clinical access, surgical theater scheduling, and hospital revenue.",
        remediationPrerequisite: "Must establish guaranteed emergency procedure override protocol.",
      },
      {
        name: "Decision Authority",
        score: 38,
        weight: 15,
        status: "FAIL",
        findings: "Split across 3 departments with conflicting performance incentives.",
        remediationPrerequisite: "Unify under single Revenue Cycle Utilization Lead.",
      },
      {
        name: "Data Quality",
        score: 46,
        weight: 10,
        status: "WARN",
        findings: "Clinical notes unstructured; diagnosis codes occasionally mismatched at registration.",
      },
      {
        name: "Ownership Clarity",
        score: 41,
        weight: 15,
        status: "FAIL",
        findings: "No named individual owns the handoff from Scheduling to Billing.",
      },
      {
        name: "Exception Frequency",
        score: 34,
        weight: 10,
        status: "FAIL",
        findings: "34% of authorization requests diverge from standard criteria.",
      },
      {
        name: "Regulatory Exposure",
        score: 90,
        weight: 10,
        status: "FAIL",
        findings: "State and federal patient access compliance guidelines apply.",
      },
      {
        name: "Human Oversight",
        score: 45,
        weight: 10,
        status: "WARN",
        findings: "No triage queue configured for algorithmic exception routing.",
      },
      {
        name: "Failure Consequence",
        score: 92,
        weight: 5,
        status: "FAIL",
        findings: "Procedure cancellation or uncompensated care write-off up to $65,000 per episode.",
      },
      {
        name: "Decision Reversibility",
        score: 30,
        weight: 5,
        status: "FAIL",
        findings: "Post-service payer appeals take up to 180 days with <40% recovery success.",
      },
      {
        name: "Signal Reliability",
        score: 55,
        weight: 5,
        status: "WARN",
        findings: "Payer portal updates have 12-24 hour batch latency.",
      },
    ],
  },
  {
    id: "auto-pricing-approval",
    processName: "Commercial Quote & Custom Discount Approval",
    department: "Sales Operations & Finance",
    automationReadinessScore: 48,
    automationRiskScore: 78,
    gateStatus: "RED",
    isBlockedFromAutomation: true, // "DO NOT AUTOMATE YET"
    potentialBenefit: "Instant algorithmic discounting based on client historical margin profile.",
    blockedReasons: [
      "Conflicting pricing authority between Regional Sales Director and Finance Controller.",
      "22% of volume bypasses official path via informal WhatsApp shadow lane.",
      "Price book in CRM is disconnected from ERP supplier cost master.",
    ],
    requiredRemediations: [
      "Publish delegated authority matrix with hard gross margin floors (>32%).",
      "Eliminate redundant secondary finance re-approval after controller sign-off.",
      "Declare SAP as single source of truth for supplier costs and sync CRM weekly.",
    ],
    humanOversightPolicy: "Human sign-off required for any deal with a discount above 10%, gross margin below 32%, or contract value above $50k.",
    dimensions: [
      {
        name: "Process Criticality",
        score: 85,
        weight: 15,
        status: "WARN",
        findings: "Directly determines enterprise gross margin and commercial conversion.",
      },
      {
        name: "Decision Authority",
        score: 42,
        weight: 15,
        status: "FAIL",
        findings: "Sales and Finance hold conflicting veto rights.",
      },
      {
        name: "Data Quality",
        score: 44,
        weight: 10,
        status: "FAIL",
        findings: "Multiple pricing spreadsheets in active use.",
      },
      {
        name: "Ownership Clarity",
        score: 45,
        weight: 15,
        status: "FAIL",
        findings: "Order entry step has no single accountable owner.",
      },
      {
        name: "Exception Frequency",
        score: 50,
        weight: 10,
        status: "WARN",
        findings: "1 in 4 orders contains custom bespoke delivery requirements.",
      },
      {
        name: "Regulatory Exposure",
        score: 25,
        weight: 10,
        status: "PASS",
        findings: "Internal commercial governance only.",
      },
      {
        name: "Human Oversight",
        score: 60,
        weight: 10,
        status: "WARN",
        findings: "Oversight exists but is repetitive rather than strategic.",
      },
      {
        name: "Failure Consequence",
        score: 75,
        weight: 5,
        status: "WARN",
        findings: "Erosion of gross profit margin across major accounts.",
      },
      {
        name: "Decision Reversibility",
        score: 40,
        weight: 5,
        status: "FAIL",
        findings: "Contractual prices committed to clients are legally binding.",
      },
      {
        name: "Signal Reliability",
        score: 62,
        weight: 5,
        status: "PASS",
        findings: "CRM opportunity records are well structured.",
      },
    ],
  },
  {
    id: "auto-invoice-matching",
    processName: "Standard PO-to-Invoice 3-Way Reconciliation",
    department: "Accounts Payable",
    automationReadinessScore: 78,
    automationRiskScore: 32,
    gateStatus: "GREEN",
    isBlockedFromAutomation: false, // SAFE TO AUTOMATE
    potentialBenefit: "Automated OCR matching of PO, Goods Receipt, and Supplier Invoice.",
    blockedReasons: [],
    requiredRemediations: [],
    humanOversightPolicy: "Exception threshold: Flag to AP clerk if line variance exceeds $50 or 2%.",
    dimensions: [
      {
        name: "Process Criticality",
        score: 60,
        weight: 15,
        status: "PASS",
        findings: "Routine transactional workflow with established matching rules.",
      },
      {
        name: "Decision Authority",
        score: 85,
        weight: 15,
        status: "PASS",
        findings: "AP Controller has full delegated sign-off authority.",
      },
      {
        name: "Data Quality",
        score: 82,
        weight: 10,
        status: "PASS",
        findings: "Clean electronic invoices in standard XML/PDF format.",
      },
      {
        name: "Ownership Clarity",
        score: 90,
        weight: 15,
        status: "PASS",
        findings: "Named AP lead owns the entire reconciliation lifecycle.",
      },
      {
        name: "Exception Frequency",
        score: 18,
        weight: 10,
        status: "PASS",
        findings: "Less than 5% of standard PO invoices contain line variances.",
      },
      {
        name: "Regulatory Exposure",
        score: 70,
        weight: 10,
        status: "PASS",
        findings: "Full audit trail captured automatically in ERP.",
      },
      {
        name: "Human Oversight",
        score: 88,
        weight: 10,
        status: "PASS",
        findings: "Variance queue routes mismatched invoices to human clerk.",
      },
      {
        name: "Failure Consequence",
        score: 35,
        weight: 5,
        status: "PASS",
        findings: "Overpayment risk prevented by pre-payment bank hold rules.",
      },
      {
        name: "Decision Reversibility",
        score: 85,
        weight: 5,
        status: "PASS",
        findings: "Payment batches can be halted up to 2 hours before BACS release.",
      },
      {
        name: "Signal Reliability",
        score: 92,
        weight: 5,
        status: "PASS",
        findings: "Goods receipt status logged electronically at warehouse loading bay.",
      },
    ],
  },
];

export interface BlockedProcessReportItem {
  processId: string;
  process: string;
  department: string;
  readinessScore: number;
  riskScore: number;
  status: "DO NOT AUTOMATE YET" | "CONTROLLED AUTOMATION" | "SAFE TO AUTOMATE";
  whyBlocked: string;
  failedConditions: string[];
  ownerGap: string;
  decisionRightGap: string;
  dataGap: string;
  workflowGap: string;
  regulatoryRiskGap: string;
  requiredRemediation: string[];
  reassessmentCondition: string;
}

export function evaluateAutomationGate(
  initialCandidates: AutomationCandidateProcess[] = DEFAULT_AUTOMATION_CANDIDATES,
  dbState?: any,
) {
  const own: OwnCandidate[] = dbState?.automation_candidates ?? [];
  if (own.length > 0) return summarizeGate(own.map(toCandidate), false);

  // Deep clone candidates so mutations don't pollute static constants
  const candidates: AutomationCandidateProcess[] = JSON.parse(
    JSON.stringify(initialCandidates || DEFAULT_AUTOMATION_CANDIDATES),
  );

  if (dbState) {
    const ownership = dbState.ownership || [];
    const customBottlenecks = dbState.custom_bottlenecks || [];
    const workflowNodes = dbState.workflow_nodes || [];

    const unownedCount = ownership.filter(
      (r: any) =>
        r.issue === "no-owner" ||
        r.issue === "unclear-decision-rights" ||
        r.issue === "responsibility-without-authority" ||
        r.processOwner === "—" ||
        r.decisionOwner === "—",
    ).length;
    const conflictingCount = ownership.filter(
      (r: any) =>
        r.issue === "conflicting" ||
        r.issue === "multiple" ||
        r.issue === "multiple-accountable",
    ).length;
    const activeBottlenecks = customBottlenecks.filter((b: any) => !b.resolved).length;
    const duplicateNodes = workflowNodes.filter((n: any) => n.flag === "duplicate").length;

    // Dynamically adjust "Commercial Quote & Custom Discount Approval" candidate based on live enterprise state
    const commercialCandidate = candidates.find((c) => c.id === "auto-pricing-approval");
    if (commercialCandidate) {
      if (unownedCount === 0 && conflictingCount === 0 && duplicateNodes === 0) {
        commercialCandidate.automationReadinessScore = 84;
        commercialCandidate.automationRiskScore = 26;
        commercialCandidate.gateStatus = "GREEN";
        commercialCandidate.isBlockedFromAutomation = false;
        commercialCandidate.blockedReasons = [];
        commercialCandidate.requiredRemediations = [
          "Maintain weekly automated sync between CRM and ERP price books.",
        ];
        // Mark dimensions as PASS
        commercialCandidate.dimensions.forEach((d) => {
          d.status = "PASS";
          d.score = Math.max(d.score, 85);
        });
      } else if (unownedCount <= 1 && conflictingCount <= 1 && duplicateNodes <= 1) {
        commercialCandidate.automationReadinessScore = 66;
        commercialCandidate.automationRiskScore = 46;
        commercialCandidate.gateStatus = "YELLOW";
        commercialCandidate.isBlockedFromAutomation = false;
        commercialCandidate.blockedReasons = [
          "Residual approval loops remain, requiring mandatory human supervisory checkpoints.",
        ];
        commercialCandidate.dimensions.forEach((d) => {
          if (d.status === "FAIL") d.status = "WARN";
          d.score = Math.max(d.score, 65);
        });
      } else {
        commercialCandidate.automationReadinessScore = Math.max(
          35,
          65 - unownedCount * 5 - conflictingCount * 6 - duplicateNodes * 5,
        );
        commercialCandidate.automationRiskScore = Math.min(
          95,
          60 + unownedCount * 5 + conflictingCount * 5 + activeBottlenecks * 3,
        );
        commercialCandidate.gateStatus = "RED";
        commercialCandidate.isBlockedFromAutomation = true;
      }
    }

    // Connect Operational Validation & Outcomes to Automation Candidates
    const interventions = dbState?.operational_interventions || [];
    const priorAuthCandidate = candidates.find((c) => c.id === "auto-prior-auth");
    const validatedHealthcareInt = interventions.find(
      (i: any) =>
        (i.process?.toLowerCase().includes("discharge") ||
          i.process?.toLowerCase().includes("auth") ||
          i.domain === "Healthcare") &&
        i.status === "VALIDATED" &&
        (i.validationVerdict === "Validated" || i.validationVerdict === "Partially Validated"),
    );

    if (priorAuthCandidate) {
      if (validatedHealthcareInt) {
        // Reassessed only upon empirical validated outcome & sustained observation
        priorAuthCandidate.automationReadinessScore = 72;
        priorAuthCandidate.automationRiskScore = 44;
        priorAuthCandidate.gateStatus = "YELLOW";
        priorAuthCandidate.isBlockedFromAutomation = false;
        priorAuthCandidate.blockedReasons = [
          "Controlled automation: Clinical exception override authority validated; human review required for denials.",
        ];
        priorAuthCandidate.dimensions.forEach((d) => {
          if (d.name.includes("Ownership") || d.name.includes("Decision Authority")) {
            d.status = "PASS";
            d.score = 82;
          }
        });
      } else {
        // Enforce strict DO NOT AUTOMATE YET if no validated evidence
        priorAuthCandidate.isBlockedFromAutomation = true;
        priorAuthCandidate.gateStatus = "RED";
      }
    }
  }

  return summarizeGate(candidates, true);
}

function summarizeGate(candidates: AutomationCandidateProcess[], isExample: boolean) {
  const blockedProcesses = candidates.filter((c) => c.isBlockedFromAutomation);
  const greenProcesses = candidates.filter((c) => c.gateStatus === "GREEN");
  const yellowProcesses = candidates.filter((c) => c.gateStatus === "YELLOW");
  const redProcesses = candidates.filter((c) => c.gateStatus === "RED");

  return {
    isExample,
    totalEvaluated: candidates.length,
    blockedCount: blockedProcesses.length,
    greenCount: greenProcesses.length,
    yellowCount: yellowProcesses.length,
    redCount: redProcesses.length,
    blockedProcesses,
    candidates,
  };
}

export function getDoNotAutomateYetReport(candidates: AutomationCandidateProcess[]): BlockedProcessReportItem[] {
  return candidates.map((c) => {
    const ownerDim = c.dimensions.find((d) => d.name.toLowerCase().includes("ownership"));
    const decisionDim = c.dimensions.find((d) => d.name.toLowerCase().includes("decision"));
    const dataDim = c.dimensions.find((d) => d.name.toLowerCase().includes("data"));
    const workflowDim = c.dimensions.find((d) => d.name.toLowerCase().includes("workflow") || d.name.toLowerCase().includes("process"));
    const regRiskDim = c.dimensions.find((d) => d.name.toLowerCase().includes("regulatory") || d.name.toLowerCase().includes("failure"));

    const failed = c.dimensions.filter((d) => d.status === "FAIL" || d.status === "WARN").map((d) => `${d.name}: ${d.findings}`);

    const status: BlockedProcessReportItem["status"] = c.isBlockedFromAutomation
      ? "DO NOT AUTOMATE YET"
      : c.gateStatus === "YELLOW"
        ? "CONTROLLED AUTOMATION"
        : "SAFE TO AUTOMATE";

    return {
      processId: c.id,
      process: c.processName,
      department: c.department,
      readinessScore: c.automationReadinessScore,
      riskScore: c.automationRiskScore,
      status,
      whyBlocked: c.blockedReasons[0] || "Process requires human oversight policy compliance.",
      failedConditions: failed.length > 0 ? failed : ["No critical failure conditions detected."],
      ownerGap: ownerDim?.findings || "No named owner assigned across handoff boundaries.",
      decisionRightGap: decisionDim?.findings || "Fragmented authority between operational and financial stakeholders.",
      dataGap: dataDim?.findings || "Data records split across un-reconciled spreadsheets and systems.",
      workflowGap: workflowDim?.findings || "Workflow contains duplicated verification and shadow bypasses.",
      regulatoryRiskGap: regRiskDim?.findings || "High consequence of failure with non-reversible downstream write-offs.",
      requiredRemediation: c.requiredRemediations.length > 0 ? c.requiredRemediations : ["None required."],
      reassessmentCondition: "Reassess operational readiness after baseline SLA and ownership criteria are measured for 30 consecutive operating days.",
    };
  });
}
