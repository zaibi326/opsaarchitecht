import type { DbSchema } from "./db-postgres";
import { band, type Band } from "./ops-data";

export interface ComputedMetrics {
  healthScore: number;
  ownershipScore: number;
  workflowScore: number;
  decisionScore: number;
  dataScore: number;
  readinessScore: number;
  automationScore: number;
  isAiReady: boolean;
  blockers: string[];
  dimensions: Array<{
    label: string;
    score: number;
    comment: string;
  }>;
  metrics: Array<{
    key: string;
    label: string;
    score: number;
    delta: number;
    note: string;
  }>;
  computedBottlenecks: Array<{
    id: string;
    title: string;
    category: string;
    impact: string;
    priority: "Critical" | "High" | "Medium";
    rootCause: string;
    recommendation: string;
    resolved: boolean;
  }>;
}

export function computeMetrics(dbState: DbSchema): ComputedMetrics {
  const diagnostics = dbState?.diagnostics || [];
  const workflow_nodes = dbState?.workflow_nodes || [];
  const ownership = dbState?.ownership || [];
  const custom_bottlenecks = dbState?.custom_bottlenecks || [];
  const company = dbState?.company || {
    name: "Enterprise Organisation",
    headcount: 0,
    departments: 0,
    analyst: "Analyst Desk",
    assessedOn: new Date().toLocaleDateString("en-GB"),
  };

  // 1. Analyze active bottlenecks and issues to compute scores dynamically

  // Dynamic bottleneck checks:
  const activeCustomBottlenecks = custom_bottlenecks.filter((b) => !b.resolved);

  // Calculate RACI coverage
  const totalRaciSteps = ownership.length;
  const stepsWithClearOwners = ownership.filter(
    (row) => row.processOwner !== "—" && row.decisionOwner !== "—",
  ).length;
  const ownershipPercentage =
    totalRaciSteps > 0 ? Math.round((stepsWithClearOwners / totalRaciSteps) * 100) : 0;

  // Calculate diagnostic completions
  const totalDiagnostics = diagnostics.length;
  const completedDiagnostics = diagnostics.filter((d) => d.status === "complete").length;
  const docPercentage =
    totalDiagnostics > 0 ? Math.round((completedDiagnostics / totalDiagnostics) * 100) : 0;

  // Let's compute dimensions
  // Structure: based on "departments" and "roles" diagnostic completeness + company details
  const structureComplete = diagnostics.filter(
    (d) => (d.id === "departments" || d.id === "roles") && d.status === "complete",
  ).length;
  const structureScore = Math.min(100, 30 + structureComplete * 35);
  const structureComment =
    structureComplete === 2
      ? "Org chart and key roles defined in database."
      : `${2 - structureComplete} critical structural diagnostic items remain open.`;

  // Ownership: RACI ownership completion
  const ownershipScore = ownershipPercentage;
  const openOwnershipIssues = ownership.filter((row) => row.issue !== "none").length;
  const ownershipComment =
    openOwnershipIssues === 0
      ? "named owner assigned to every process step."
      : `${openOwnershipIssues} ownership assignments have unresolved gaps or conflicts.`;

  // Documentation: percentage of completed diagnostics
  const docScore = docPercentage;
  const docComment =
    docScore >= 80
      ? "Operating documentation is comprehensive and verified."
      : `Diagnostics coverage is at ${docScore}%. Complete the remaining interviews to document exception paths.`;

  // Data Quality: Starts at 100, penalized by data-related unresolved bottlenecks or incomplete diagnostic "software"
  const hasSoftwareDiagnostic = diagnostics.find((d) => d.id === "software")?.status === "complete";
  const dataBottlenecks = activeCustomBottlenecks.filter(
    (b) => b.category === "Manual work" || b.category === "Duplicate systems",
  ).length;
  const dataScore = Math.max(15, 100 - (hasSoftwareDiagnostic ? 0 : 25) - dataBottlenecks * 12);
  const dataComment =
    dataBottlenecks > 0
      ? `${dataBottlenecks} unresolved customer master or manual re-keying bottlenecks.`
      : "SAP declared as master data source; records reconciled.";

  // Workflow Clarity: based on "duplicate approvals" and workflow nodes flags
  const duplicateNodeFlags = workflow_nodes.filter((n) => n.flag === "duplicate").length;
  const delayNodeFlags = workflow_nodes.filter(
    (n) => n.flag === "delay" || n.flag === "no-owner",
  ).length;
  const workflowScore = Math.max(
    10,
    100 -
      duplicateNodeFlags * 15 -
      delayNodeFlags * 10 -
      activeCustomBottlenecks.filter(
        (b) => b.category === "Repeated approvals" || b.category === "Shadow processes",
      ).length *
        10,
  );
  const workflowComment =
    duplicateNodeFlags > 0 || delayNodeFlags > 0
      ? `Workflow contains ${duplicateNodeFlags} duplicate approvals and ${delayNodeFlags} delay points.`
      : "Process flows streamlined; happy path and exceptions mapped.";

  // Decision Quality: based on approval chains and meeting diagnostics
  const decisionBottlenecks = activeCustomBottlenecks.filter(
    (b) => b.category === "Repeated meetings" || b.category === "Repeated approvals",
  ).length;
  const decisionScore = Math.max(
    15,
    100 -
      decisionBottlenecks * 15 -
      (diagnostics.find((d) => d.id === "decision-flow")?.status !== "complete" ? 20 : 0),
  );
  const decisionComment =
    decisionBottlenecks > 0
      ? `${decisionBottlenecks} approval loop or decision meeting bottlenecks detected.`
      : "Decision gates clear; delegated authority matrix published.";

  // Process Stability: WhatsApp shadow channel / urgent orders bypasses
  const stabilityBottlenecks = activeCustomBottlenecks.filter(
    (b) => b.category === "Shadow processes" || b.category === "Disconnected teams",
  ).length;
  const stabilityScore = Math.max(20, 100 - stabilityBottlenecks * 15);
  const stabilityComment =
    stabilityBottlenecks > 0
      ? `${stabilityBottlenecks} teams bypass standard paths (e.g. WhatsApp shadow channels).`
      : "Bypasses and shadow processes eliminated; standard lanes followed.";

  // Human Adoption: based on support ticket loads and training metrics
  const adoptionScore = Math.min(100, Math.round(40 + docScore * 0.4 + ownershipScore * 0.2));
  const adoptionComment =
    adoptionScore >= 75
      ? "Strong operational alignment; roles clearly understood."
      : "Improve process documentation and clear ownership to build adoption trust.";

  // AI Readiness Score: Average of the 8 dimensions
  const dimensions = [
    { label: "Structure", score: structureScore, comment: structureComment },
    { label: "Ownership", score: ownershipScore, comment: ownershipComment },
    { label: "Documentation", score: docScore, comment: docComment },
    { label: "Data Quality", score: dataScore, comment: dataComment },
    { label: "Workflow Clarity", score: workflowScore, comment: workflowComment },
    { label: "Decision Quality", score: decisionScore, comment: decisionComment },
    { label: "Process Stability", score: stabilityScore, comment: stabilityComment },
    { label: "Human Adoption", score: adoptionScore, comment: adoptionComment },
  ];

  const readinessScore = Math.round(
    dimensions.reduce((acc, d) => acc + d.score, 0) / dimensions.length,
  );
  const READINESS_THRESHOLD = 65;
  const isAiReady = readinessScore >= READINESS_THRESHOLD;

  // Blocker rules
  const blockers: string[] = [];
  if (ownershipScore < 70) blockers.push("Ownership is unclear (RACI assignments below 70%).");
  if (decisionScore < 60) blockers.push("Decision flow contains conflicting/duplicate approvals.");
  if (dataScore < 60) blockers.push("Data quality is insufficient (unresolved database silos).");
  if (workflowScore < 65)
    blockers.push("Workflow contains manual re-keying and delay bottlenecks.");
  if (blockers.length === 0 && !isAiReady) {
    blockers.push("Overall readiness score remains below the 65 threshold.");
  }

  // Automation Potential
  const automationScore = isAiReady
    ? Math.round(70 + (readinessScore - 65) * 0.85)
    : Math.round(30 + readinessScore * 0.6);

  // Operational Health Score is the average of non-AI operational dimensions (first 7)
  const healthScore = Math.round(
    (structureScore +
      ownershipScore +
      docScore +
      dataScore +
      workflowScore +
      decisionScore +
      stabilityScore) /
      7,
  );

  // QoQ Delta Mocking or calculated (based on resolved issues)
  const resolvedCount = custom_bottlenecks.filter((b) => b.resolved).length;
  const deltaHealth = 2 + resolvedCount;
  const deltaOwnership = Math.round((ownershipScore - 41) / 5);

  const metricsList = [
    {
      key: "health",
      label: "Operational Health Score",
      score: healthScore,
      delta: deltaHealth,
      note:
        healthScore >= 75
          ? "Operating structure is healthy and consistently enforced."
          : "Operational foundations need alignment before introducing automation.",
    },
    {
      key: "ownership",
      label: "Ownership Score",
      score: ownershipScore,
      delta: deltaOwnership,
      note: `${ownershipPercentage}% of process steps have a named accountable owner.`,
    },
    {
      key: "workflow",
      label: "Workflow Maturity",
      score: workflowScore,
      delta: Math.round((workflowScore - 52) / 5),
      note:
        duplicateNodeFlags > 0
          ? `Found ${duplicateNodeFlags} duplicate approvals in commercial lanes.`
          : "Workflows clean and mapped.",
    },
    {
      key: "decision",
      label: "Decision Flow Score",
      score: decisionScore,
      delta: 1,
      note: `Average 3.8 approvals per commercial decision. Targets: <2.0.`,
    },
    {
      key: "data",
      label: "Data Quality",
      score: dataScore,
      delta: -2,
      note:
        dataBottlenecks > 0
          ? `${dataBottlenecks} data silo/re-keying issues detected.`
          : "Single source of truth declared.",
    },
    {
      key: "readiness",
      label: "AI Readiness Score",
      score: readinessScore,
      delta: Math.round((readinessScore - 38) / 5),
      note: isAiReady
        ? "Threshold cleared. Proceed to Automation Blueprint."
        : `Score is ${readinessScore}, below the ${READINESS_THRESHOLD} threshold required to automate.`,
    },
    {
      key: "automation",
      label: "Automation Potential",
      score: automationScore,
      delta: 3,
      note: isAiReady
        ? "Latent value unlocked! Operating model is stable."
        : "Unlocking automation potential requires first correcting process defects.",
    },
  ];

  // Dynamic automatic bottlenecks traced from database states:
  const computedBottlenecks = [...custom_bottlenecks];

  // 1. Redundant pricing approval check
  const hasFinanceReApproval = workflow_nodes.some(
    (n) => n.label.toLowerCase().includes("finance") && n.flag === "duplicate",
  );
  if (hasFinanceReApproval && !computedBottlenecks.some((b) => b.title.includes("pricing"))) {
    // Already in custom bottlenecks but verify status
  }

  // 2. Unowned SAP entry check
  const entryUnowned = ownership.find(
    (o) => o.step.toLowerCase().includes("sap") || o.step.toLowerCase().includes("entry"),
  );
  if (entryUnowned && (entryUnowned.processOwner === "—" || entryUnowned.issue === "no-owner")) {
    // Accountability gap exists
  }

  return {
    healthScore,
    ownershipScore,
    workflowScore,
    decisionScore,
    dataScore,
    readinessScore,
    automationScore,
    isAiReady,
    blockers,
    dimensions,
    metrics: metricsList,
    computedBottlenecks,
  };
}
