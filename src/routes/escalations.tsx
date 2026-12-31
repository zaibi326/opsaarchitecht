import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { SampleNotice } from "@/components/sample-notice";
import { RecordActions, RecordEditor, type RecordField } from "@/components/record-editor";
import { useOrgDocument } from "@/hooks/use-org-document";
import {
  ShieldAlert,
  AlertTriangle,
  Scale,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Lock,
  UserCheck,
  Ban,
  Activity,
} from "lucide-react";

const TITLE = "Escalation & Exceptions — Layer 2 Decision Governance";
const DESC =
  "Decision authority boundaries, escalation thresholds, exception handling, and human override governance.";

export const Route = createFileRoute("/escalations")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
    ],
  }),
  component: EscalationsPage,
});

interface EscalationProtocol {
  id: string;
  decisionArea: string;
  triggerCondition: string;
  automatedBoundary: string;
  humanOverrideRequirement: string;
  escalationThreshold: string;
  escalatesToRole: string;
  boundaryOwnerRole: string; // Who owns the case when system reaches its boundary
  slaHours: number;
  unresolvedConsequence: string;
}

const FIELDS: RecordField<EscalationProtocol>[] = [
  { key: "decisionArea", label: "Which decision is this about?", required: true, placeholder: "Discounts on roof replacements" },
  { key: "slaHours", label: "Response time (hours)", type: "number", required: true },
  { key: "triggerCondition", label: "What triggers it?", type: "textarea", required: true },
  { key: "escalationThreshold", label: "When must it go higher?", type: "textarea", required: true },
  { key: "escalatesToRole", label: "Who does it go to?", required: true },
  { key: "boundaryOwnerRole", label: "Who owns the case?", required: true },
  { key: "automatedBoundary", label: "What does the system do by itself?", type: "textarea" },
  { key: "humanOverrideRequirement", label: "When must a person decide?", type: "textarea" },
  { key: "unresolvedConsequence", label: "What happens if nobody responds?", type: "textarea" },
];

const NOT_FILLED = "Not filled in yet.";

const EXAMPLE_PROTOCOLS: EscalationProtocol[] = [
  {
    id: "esc-1",
    decisionArea: "Commercial Deal Discounting & Custom Terms",
    triggerCondition: "Customer asks for a discount above 10%, gross margin falls below 32%, or the deal is above $50k.",
    automatedBoundary: "CRM automatically applies standard 0-10% discount table based on deal volume.",
    humanOverrideRequirement: "Mandatory human sign-off when gross margin is below 32%, the contract is above $50k, or the deal needs non-standard payment terms or SLA penalties.",
    escalationThreshold: "Discount of 10-18% goes to the Sales Director if margin is above 32%. Discount >18% or margin <30% goes to the Finance Controller & CFO.",
    escalatesToRole: "Commercial Finance Controller & CFO",
    boundaryOwnerRole: "Regional Sales Director",
    slaHours: 4,
    unresolvedConsequence: "Deals stall in queue, reducing enterprise win-rate by 18% per quarter.",
  },
  {
    id: "esc-2",
    decisionArea: "Emergency Plant Maintenance Procurement",
    triggerCondition: "Unscheduled production stoppage due to critical spare part failure.",
    automatedBoundary: "Inventory system automatically reorders stock items below minimum safety buffer.",
    humanOverrideRequirement: "Plant Lead can override procurement hold for parts up to $2,500 under emergency p-card authority.",
    escalationThreshold: "Single repair part spend exceeding $2,500 or delivery lead time > 24 hours.",
    escalatesToRole: "Central Procurement Director & COO",
    boundaryOwnerRole: "Plant Shift Supervisor",
    slaHours: 2,
    unresolvedConsequence: "Machinery idled at $850/hr downtime cost, generating late delivery penalties.",
  },
  {
    id: "esc-3",
    decisionArea: "Clinical Prior-Authorization Preemption (Healthcare)",
    triggerCondition: "Procedure scheduled within 72 hours with Prior Authorization status PENDING or DENIED.",
    automatedBoundary: "EDI 278 automated inquiry checks payer portal every 6 hours.",
    humanOverrideRequirement: "Physician peer-to-peer consultation required when clinical necessity criteria are challenged.",
    escalationThreshold: "T-48 hours reached without payer clearance triggers emergency clinical triage.",
    escalatesToRole: "Clinical Medical Director & Revenue Cycle Director",
    boundaryOwnerRole: "Financial Clearance Utilization Lead",
    slaHours: 6,
    unresolvedConsequence: "Day-of-surgery cancellations, idled operating rooms, and uncompensated care bad debt.",
  },
  {
    id: "esc-4",
    decisionArea: "Hospitality Overcapacity & Walk Strategy",
    triggerCondition: "Hotel occupancy exceeds 102% on high-demand event night with VIP arrivals pending.",
    automatedBoundary: "PMS automatically assigns clean rooms based on reservation tier and loyalty tier.",
    humanOverrideRequirement: "Mandatory General Manager sign-off before initiating guest involuntary relocation (walk).",
    escalationThreshold: "Zero ready rooms available at 18:00 with arrival pace > 25 check-ins/hour.",
    escalatesToRole: "General Manager & Hotel Director of Operations",
    boundaryOwnerRole: "Front Office Duty Manager",
    slaHours: 1,
    unresolvedConsequence: "Severe brand reputation damage, guest compensation liabilities, social reviews collapse.",
  },
  {
    id: "esc-5",
    decisionArea: "Supply Chain Expedite & Premium Freight",
    triggerCondition: "Supplier component delivery delayed past assembly line buffer threshold.",
    automatedBoundary: "Standard replenishment orders routed through preferred regional freight carriers.",
    humanOverrideRequirement: "Operations Lead must authorize premium air-freight surcharge if cost < downtime risk.",
    escalationThreshold: "Expedited freight quote exceeds $5,000 or supplier lead time exceeds 48 hours.",
    escalatesToRole: "Supply Chain VP",
    boundaryOwnerRole: "Logistics Coordination Lead",
    slaHours: 2,
    unresolvedConsequence: "Assembly line starvation, $25k overtime catch-up shifts required on weekend.",
  },
];

export function EscalationsPage() {
  const { value: own, save, status, reload } = useOrgDocument<EscalationProtocol[]>("escalations", () => []);
  const [editing, setEditing] = useState<EscalationProtocol | null>(null);
  const isExample = own.length === 0;
  const protocols = isExample ? EXAMPLE_PROTOCOLS : own;
  const [selectedProtocolId, setSelectedProtocolId] = useState<string>("esc-1");
  const selectedProtocol =
    protocols.find((p) => p.id === selectedProtocolId) || protocols[0];
  const averageSla = protocols.reduce((sum, p) => sum + p.slaHours, 0) / protocols.length;
  const withPerson = protocols.filter((p) => p.humanOverrideRequirement).length;

  return (
    <AppShell>
      <PageHeader
        module="Layer 2 — Decision Intelligence & Governance"
        title="Escalation Thresholds & Exception Handling"
        intro="Where does automated logic stop, and who is accountable when the boundary is reached? Governs authority thresholds, human override mandates, exception lanes, and escalation response SLAs."
        actions={
          <div className="flex items-center gap-2 border border-border bg-card/60 px-3 py-1.5 rounded text-xs">
            <Scale className="size-3.5 text-accent" />
            <span className="text-muted-foreground">Governance Standard:</span>
            <span className="font-semibold text-foreground">Decision Authority Matrix</span>
          </div>
        }
      />

      <div className="space-y-8 px-6 py-8 md:px-10">
        {isExample && (
          <SampleNotice>
            These rules show how the page works. Add your first rule and your own list replaces them.
          </SampleNotice>
        )}
        <RecordEditor
          noun="rule"
          fields={FIELDS}
          records={own}
          editing={editing}
          onDone={() => setEditing(null)}
          onSave={save}
          onSaved={(p) => setSelectedProtocolId(p.id)}
          status={status}
          onReload={reload}
        />
        {/* Top Summary Strip */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Governed Escalation Paths</span>
              <AlertTriangle className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {protocols.length} {isExample ? "Example " : ""}Rules
            </div>
            <p className="text-[11px] text-muted-foreground">
              Explicit escalation triggers with assigned named roles.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Human Override Mandate</span>
              <UserCheck className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-signal-good">
              {withPerson} of {protocols.length}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Rules that say when a person must decide.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-border space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Average Escalation SLA</span>
              <Clock className="size-4 text-accent" />
            </div>
            <div className="text-2xl font-bold font-mono text-accent">
              {averageSla.toFixed(1)} Hours
            </div>
            <p className="text-[11px] text-muted-foreground">
              Strict response target before second-tier executive escalation.
            </p>
          </div>

          <div className="panel p-5 bg-card border border-signal-good/30 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Boundary Ownership</span>
              <ShieldAlert className="size-4 text-signal-good" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {protocols.filter((p) => p.boundaryOwnerRole).length} of {protocols.length}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Rules with a named case owner.
            </p>
          </div>
        </section>

        {/* Master-Detail Protocol Inspector */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Protocol Selection List */}
          <div className="lg:col-span-5 space-y-3">
            <span className="label-eyebrow text-muted-foreground block mb-2">
              Select Decision Boundary Protocol
            </span>
            {protocols.map((p) => {
              const isSelected = p.id === selectedProtocol.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProtocolId(p.id)}
                  className={`p-4 rounded-lg border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? "bg-card border-accent ring-1 ring-accent shadow-sm"
                      : "bg-card/40 border-border hover:bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      SLA: {p.slaHours}h Target
                    </span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-accent/15 text-accent">
                      Escalates: {p.escalatesToRole.split("&")[0].trim()}
                    </span>
                  </div>
                  <h4 className="font-bold text-foreground text-sm leading-snug">
                    {p.decisionArea}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                    {p.triggerCondition}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Protocol Deep-Dive Details */}
          <div className="lg:col-span-7 panel p-6 bg-card border border-border space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="label-eyebrow text-accent">Decision Boundary Specification</span>
                <h3 className="text-xl font-bold text-foreground mt-1">
                  {selectedProtocol.decisionArea}
                </h3>
              </div>
              <span className="px-3 py-1 rounded text-xs font-mono font-bold bg-signal-warn/15 text-signal-warn">
                SLA: {selectedProtocol.slaHours}h Response
              </span>
            </div>

            {!isExample && (
              <RecordActions
                name={selectedProtocol.decisionArea}
                onEdit={() => {
                  setEditing(selectedProtocol);
                }}
                onRemove={() => save(own.filter((p) => p.id !== selectedProtocol.id))}
              />
            )}

            <div className="space-y-4 text-xs">
              {/* Trigger Signal */}
              <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                <span className="label-eyebrow text-signal-warn">1. TRIGGER CONDITION</span>
                <p className="text-sm font-semibold text-foreground">
                  {selectedProtocol.triggerCondition}
                </p>
              </div>

              {/* Automated Boundary vs Human Override */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-signal-good">2. WHAT SYSTEM DOES AUTOMATICALLY</span>
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedProtocol.automatedBoundary || NOT_FILLED}
                  </p>
                </div>

                <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-signal-bad">3. WHEN HUMAN JUDGMENT IS MANDATORY</span>
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedProtocol.humanOverrideRequirement || NOT_FILLED}
                  </p>
                </div>
              </div>

              {/* Threshold & Escalation Roles */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-accent">4. ESCALATION THRESHOLD</span>
                  <p className="text-foreground font-medium leading-relaxed">
                    {selectedProtocol.escalationThreshold}
                  </p>
                  <span className="text-[11px] text-muted-foreground block pt-1">
                    Escalation Target: <strong className="text-foreground">{selectedProtocol.escalatesToRole}</strong>
                  </span>
                </div>

                <div className="p-4 rounded bg-background/50 border border-border space-y-1">
                  <span className="label-eyebrow text-foreground">5. BOUNDARY CASE OWNER</span>
                  <p className="text-foreground font-medium leading-relaxed">
                    {selectedProtocol.boundaryOwnerRole}
                  </p>
                  <span className="text-[11px] text-muted-foreground block pt-1">
                    Owns resolution when automated logic reaches its boundary.
                  </span>
                </div>
              </div>

              {/* Risk of Delay */}
              <div className="p-4 rounded bg-signal-bad/5 border border-signal-bad/20 space-y-1">
                <span className="label-eyebrow text-signal-bad">CONSEQUENCE IF UNRESOLVED WITHIN SLA</span>
                <p className="text-muted-foreground leading-relaxed">
                  {selectedProtocol.unresolvedConsequence || NOT_FILLED}
                </p>
              </div>

              <div className="pt-2 flex justify-between items-center border-t border-border">
                <span className="text-xs text-muted-foreground">
                  Need to adjust role assignments?
                </span>
                <Link
                  to="/ownership"
                  className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Update RACI Ownership Matrix</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
