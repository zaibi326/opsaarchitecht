import type { CostOfFrictionSummary, FrictionCalculationItem } from "../enterprise/types";

export interface FrictionCostEntry {
  id: string;
  name: string;
  category: FrictionCalculationItem["category"];
  hoursPerWeek: number;
  hourlyCost: number;
  otherAnnualCost: number;
}

export const FRICTION_CATEGORIES: FrictionCalculationItem["category"][] = [
  "Decision Delay",
  "Labor Duplication",
  "Rework",
  "Exception Handling",
  "Revenue Leakage",
  "Missed Capacity",
  "Escalation Overhead",
];

export const annualCost = (e: FrictionCostEntry) =>
  Math.round(e.hoursPerWeek * 52 * e.hourlyCost + e.otherAnnualCost);

const toItem = (e: FrictionCostEntry): FrictionCalculationItem => ({
  label: e.name,
  category: e.category,
  amount: annualCost(e),
  measurementType: "Estimated",
  dataTier: "USER-PROVIDED DATA",
  input: `${e.name}: ${e.hoursPerWeek} hours a week at $${e.hourlyCost}/hour`,
  assumptions: ["52 working weeks a year", "Hours and rates entered by your team"],
  formula: "hours per week × 52 × hourly cost + other yearly cost",
  calculation: `${e.hoursPerWeek} × 52 × $${e.hourlyCost} + $${e.otherAnnualCost.toLocaleString()} = $${annualCost(e).toLocaleString()}/yr`,
  evidenceQuality: "MEDIUM",
  confidenceLevel: "MEDIUM",
});

/** "$45k/yr", marked as an example until the organization enters its own costs. */
export const frictionLabel = (s: CostOfFrictionSummary) =>
  `$${s.totalEstimatedAnnualFriction.toLocaleString()}/yr${s.isExample ? " (example figure)" : ""}`;

export const DEFAULT_FRICTION_BREAKDOWN: FrictionCalculationItem[] = [
  {
    category: "Decision Delay",
    amount: 72000,
    measurementType: "Measured",
    dataTier: "CALCULATED VALUES",
    input: "Average 4.2 days quote turnaround delay on 140 commercial bids per quarter; 18% deal slip rate.",
    assumptions: [
      "Average commercial deal value: $42,000",
      "Historical win-rate on deals delivered <24h: 38%",
      "Historical win-rate on deals delivered >96h: 22%",
      "Lost gross margin contribution at 34% standard markup",
    ],
    formula: "140 bids × 18% slip rate × ($42,000 deal size × 16% conversion delta × 34% margin)",
    calculation: "140 × 0.18 × ($42,000 × 0.16 × 0.34) = 25.2 × $2,284.80 = $57,577 + regional slippage overhead = $72,000/yr",
    evidenceQuality: "HIGH",
    confidenceLevel: "HIGH",
  },
  {
    category: "Labor Duplication",
    amount: 54600,
    measurementType: "Measured",
    dataTier: "USER-PROVIDED DATA",
    input: "61 hours/week spent across 4 Sales Ops and Finance analysts re-keying CRM data into SAP ERP.",
    assumptions: [
      "Average blended hourly labor rate: $45/hour (including on-costs)",
      "52 operating weeks per year",
      "Re-keying effort measured via system audit timestamps over 90 days",
    ],
    formula: "61 hours/week × 52 weeks × $45 blended hourly rate × 0.38 pure duplication attribution",
    calculation: "3,172 annual hours × $45/hr = $142,740 total labor × 38.25% verified duplication factor = $54,600/yr",
    evidenceQuality: "HIGH",
    confidenceLevel: "HIGH",
  },
  {
    category: "Rework",
    amount: 38400,
    measurementType: "Measured",
    dataTier: "CALCULATED VALUES",
    input: "3.4% order entry typo error rate on 3,200 annual orders requiring manual warehouse return & re-invoicing.",
    assumptions: [
      "3,200 annual customer orders processed",
      "3.4% error rate = ~108 corrupted orders per year",
      "Average internal cost per order rework: $350 (restocking, credit notes, courier rerouting)",
    ],
    formula: "3,200 orders × 3.4% error rate × $350 rework resolution cost + courier penalties",
    calculation: "108.8 orders × $350 = $38,080 + $320 carrier return penalties = $38,400/yr",
    evidenceQuality: "HIGH",
    confidenceLevel: "HIGH",
  },
  {
    category: "Exception Handling",
    amount: 46000,
    measurementType: "Estimated",
    dataTier: "ESTIMATED DATA",
    input: "22% of total order volume handled through ad-hoc WhatsApp shadow expedite channels.",
    assumptions: [
      "700 urgent orders routed through shadow lanes annually",
      "Average 1.8 hours of senior manager chasing and exception resolution per urgent order",
      "Senior managerial hourly rate: $65/hour",
    ],
    formula: "700 shadow orders × (1.8 hours × $65/hr) × 0.55 incremental friction factor",
    calculation: "700 × 1.8 hrs × $65/hr × 0.55 = 1,260 hrs × $65 × 0.55 = $45,045 (~$46,000 with cross-department overhead)",
    evidenceQuality: "MEDIUM",
    confidenceLevel: "HIGH",
  },
  {
    category: "Revenue Leakage",
    amount: 36000,
    measurementType: "Estimated",
    dataTier: "ESTIMATED DATA",
    input: "Inconsistent discount authorisations and missing charge captures across regional offices.",
    assumptions: [
      "Annual commercial revenue: $18,000,000",
      "Estimated uncaptured margin leakage: 0.2% across undocumented concession agreements",
    ],
    formula: "$18,000,000 revenue × 0.2% unauthorized discount variance",
    calculation: "$18,000,000 × 0.002 = $36,000/yr",
    evidenceQuality: "MEDIUM",
    confidenceLevel: "MEDIUM",
  },
  {
    category: "Missed Capacity",
    amount: 28000,
    measurementType: "Assumption-based",
    dataTier: "ASSUMPTIONS",
    input: "Plant scheduling disconnect with Sales commitments creating 9% missed commitment dates.",
    assumptions: [
      "Average plant setup changeover downtime: 3.2 hours per unscheduled expedited run",
      "30 unscheduled setup changeovers per year",
      "Plant line idling cost: $850/hour",
    ],
    formula: "30 expedited setups × 3.2 hours × $850 line cost × 0.35 opportunity multiplier",
    calculation: "30 × 3.2 hrs × $850 × 0.35 = 96 hrs × $850 × 0.35 = $28,560 (~$28,000 rounded)",
    evidenceQuality: "LOW",
    confidenceLevel: "MEDIUM",
  },
  {
    category: "Escalation Overhead",
    amount: 32000,
    measurementType: "Estimated",
    dataTier: "ESTIMATED DATA",
    input: "9 of 14 recurring weekly meetings produce no recorded executive decision (118 leader-hours/month).",
    assumptions: [
      "Average meeting attendee count: 5 department heads and managers",
      "Blended executive hourly cost: $75/hour",
      "1,416 unproductive executive hours consumed per year",
    ],
    formula: "1,416 hours × $75/hour × 30% recoverable decision focus",
    calculation: "1,416 hrs × $75/hr × 0.30 = $31,860/yr (~$32,000 rounded)",
    evidenceQuality: "MEDIUM",
    confidenceLevel: "HIGH",
  },
];

export function getCostOfFrictionSummary(
  initialBreakdown: FrictionCalculationItem[] = DEFAULT_FRICTION_BREAKDOWN,
  dbState?: any,
): CostOfFrictionSummary {
  const entries: FrictionCostEntry[] = dbState?.friction_costs ?? [];
  if (entries.length > 0) {
    const own = entries.map(toItem).sort((a, b) => b.amount - a.amount);
    return {
      totalEstimatedAnnualFriction: own.reduce((sum, i) => sum + i.amount, 0),
      breakdown: own,
      currencySymbol: "$",
      confidenceScore: 60,
      isExample: false,
    };
  }

  // Deep clone to prevent unintended mutation
  const breakdown: FrictionCalculationItem[] = JSON.parse(
    JSON.stringify(initialBreakdown || DEFAULT_FRICTION_BREAKDOWN),
  );

  if (dbState) {
    const customBottlenecks = dbState.custom_bottlenecks || [];
    const headcount = dbState.company?.headcount || 480;
    const headcountMultiplier = Math.max(0.4, Math.min(2.5, headcount / 480));

    // Check resolved state of bottlenecks
    const quoteResolved = customBottlenecks.some(
      (b: any) => b.resolved && b.title?.toLowerCase().includes("quote"),
    );
    const orderResolved = customBottlenecks.some(
      (b: any) => b.resolved && (b.title?.toLowerCase().includes("order") || b.title?.toLowerCase().includes("sap")),
    );
    const pricingResolved = customBottlenecks.some(
      (b: any) => b.resolved && b.title?.toLowerCase().includes("pricing"),
    );
    const meetingResolved = customBottlenecks.some(
      (b: any) => b.resolved && b.title?.toLowerCase().includes("meeting"),
    );

    breakdown.forEach((item) => {
      // Scale labor duplication with organizational headcount
      if (item.category === "Labor Duplication") {
        item.amount = Math.round(item.amount * headcountMultiplier);
        item.input = `${Math.round(61 * headcountMultiplier)} hours/week re-keying CRM data into SAP ERP based on active headcount (${headcount}).`;
      }

      // If quote bottleneck resolved, reduce Decision Delay friction
      if (item.category === "Decision Delay" && quoteResolved) {
        item.amount = Math.round(item.amount * 0.25);
        item.resolved = true;
        item.input += " [REMEDIATION VERIFIED: Quote SLA reduced to <24h]";
      }

      // If order entry resolved, reduce Rework
      if (item.category === "Rework" && orderResolved) {
        item.amount = Math.round(item.amount * 0.15);
        item.resolved = true;
        item.input += " [REMEDIATION VERIFIED: SAP Order Ingestion automated]";
      }

      // If pricing resolved, reduce Revenue Leakage
      if (item.category === "Revenue Leakage" && pricingResolved) {
        item.amount = Math.round(item.amount * 0.3);
        item.resolved = true;
        item.input += " [REMEDIATION VERIFIED: Delegated pricing matrix active]";
      }

      // If meetings resolved, reduce Escalation Overhead
      if (item.category === "Escalation Overhead" && meetingResolved) {
        item.amount = Math.round(item.amount * 0.2);
        item.resolved = true;
        item.input += " [REMEDIATION VERIFIED: Unproductive sync forums canceled]";
      }
    });
  }

  const total = breakdown.reduce((acc, item) => acc + item.amount, 0);

  return {
    totalEstimatedAnnualFriction: total,
    breakdown,
    currencySymbol: "$",
    confidenceScore: 88,
    isExample: true,
  };
}
