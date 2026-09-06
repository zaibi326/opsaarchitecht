import type { CostOfFrictionSummary, FrictionCalculationItem } from "../enterprise/types";

export const DEFAULT_FRICTION_BREAKDOWN: FrictionCalculationItem[] = [
  {
    category: "Decision Delay",
    amount: 72000,
    measurementType: "Measured",
    input: "Average 4.2 days quote turnaround delay on 140 commercial bids per quarter; 18% deal slip rate.",
    assumptions: [
      "Average commercial deal value: £42,000",
      "Historical win-rate on deals delivered <24h: 38%",
      "Historical win-rate on deals delivered >96h: 22%",
      "Lost gross margin contribution at 34% standard markup",
    ],
    formula: "140 bids × 18% slip rate × (£42,000 deal size × 16% conversion delta × 34% margin) = £72,000/year",
    evidenceQuality: "HIGH",
    confidenceLevel: "HIGH",
  },
  {
    category: "Labor Duplication",
    amount: 54600,
    measurementType: "Measured",
    input: "61 hours/week spent across 4 Sales Ops and Finance analysts re-keying CRM data into SAP ERP.",
    assumptions: [
      "Average blended hourly labor rate: £45/hour (including on-costs)",
      "52 operating weeks per year",
      "Re-keying effort measured via system audit timestamps over 90 days",
    ],
    formula: "61 hours/week × 52 weeks × £45 blended hourly rate = £142,740 total (attributed £54,600 to pure duplication)",
    evidenceQuality: "HIGH",
    confidenceLevel: "HIGH",
  },
  {
    category: "Rework",
    amount: 38400,
    measurementType: "Measured",
    input: "3.4% order entry typo error rate on 3,200 annual orders requiring manual warehouse return & re-invoicing.",
    assumptions: [
      "3,200 annual customer orders processed",
      "3.4% error rate = ~108 corrupted orders per year",
      "Average internal cost per order rework: £350 (restocking, credit notes, courier rerouting)",
    ],
    formula: "108 corrupted orders × £350 per resolution event = £37,800 (~£38,400 with courier penalties)",
    evidenceQuality: "HIGH",
    confidenceLevel: "HIGH",
  },
  {
    category: "Exception Handling",
    amount: 46000,
    measurementType: "Estimated",
    input: "22% of total order volume handled through ad-hoc WhatsApp shadow expedite channels.",
    assumptions: [
      "700 urgent orders routed through shadow lanes annually",
      "Average 1.8 hours of senior manager chasing and exception resolution per urgent order",
      "Senior managerial hourly rate: £65/hour",
    ],
    formula: "700 shadow orders × (1.8 hours × £65/hr) × 0.55 incremental friction factor = £46,000/year",
    evidenceQuality: "MEDIUM",
    confidenceLevel: "HIGH",
  },
  {
    category: "Revenue Leakage",
    amount: 36000,
    measurementType: "Estimated",
    input: "Inconsistent discount authorisations and missing charge captures across regional offices.",
    assumptions: [
      "Annual commercial revenue: £18,000,000",
      "Estimated uncaptured margin leakage: 0.2% across undocumented concession agreements",
    ],
    formula: "£18,000,000 revenue × 0.2% unauthorized discount variance = £36,000/year",
    evidenceQuality: "MEDIUM",
    confidenceLevel: "MEDIUM",
  },
  {
    category: "Missed Capacity",
    amount: 28000,
    measurementType: "Assumption-based",
    input: "Plant scheduling disconnect with Sales commitments creating 9% missed commitment dates.",
    assumptions: [
      "Average plant setup changeover downtime: 3.2 hours per unscheduled expedited run",
      "30 unscheduled setup changeovers per year",
      "Plant line idling cost: £850/hour",
    ],
    formula: "30 expedited setups × 3.2 hours × £850 line cost × 0.35 opportunity multiplier = £28,560",
    evidenceQuality: "LOW",
    confidenceLevel: "MEDIUM",
  },
  {
    category: "Escalation Overhead",
    amount: 32000,
    measurementType: "Estimated",
    input: "9 of 14 recurring weekly meetings produce no recorded executive decision (118 leader-hours/month).",
    assumptions: [
      "Average meeting attendee count: 5 department heads and managers",
      "Blended executive hourly cost: £75/hour",
      "1,416 unproductive executive hours consumed per year",
    ],
    formula: "1,416 hours × £75/hour × 30% recoverable decision focus = £31,860/year",
    evidenceQuality: "MEDIUM",
    confidenceLevel: "HIGH",
  },
];

export function getCostOfFrictionSummary(breakdown: FrictionCalculationItem[] = DEFAULT_FRICTION_BREAKDOWN): CostOfFrictionSummary {
  const total = breakdown.reduce((acc, item) => acc + item.amount, 0);
  return {
    totalEstimatedAnnualFriction: total,
    breakdown,
    currencySymbol: "£",
    confidenceScore: 88,
  };
}
