import { query } from "./db-postgres";

export interface AutomationAction {
  type: "email" | "webhook" | "resolve_bottleneck" | "update_raci";
  // Email action details
  to?: string;
  subject?: string;
  body?: string;
  // Webhook action details
  url?: string;
  // Resolve Bottleneck details
  bottleneckId?: string;
  // Update RACI details
  step?: string;
  field?: "process_owner" | "decision_owner" | "data_owner" | "kpi_owner" | "ai_owner";
  value?: string;
}

export interface AutomationTriggerResult {
  runId: string;
  status: "completed" | "failed";
  logs: string[];
}

export async function triggerAutomation(
  automationId: string,
  payload: unknown,
): Promise<AutomationTriggerResult> {
  const logs: string[] = [];
  logs.push(`Initializing execution for automation ID: ${automationId}`);

  // Fetch the automation configuration
  const autoRes = await query(
    "SELECT id, organization_id, name, actions, status FROM automations WHERE id = $1::uuid OR id::text = $1",
    [automationId],
  );

  if (autoRes.rowCount === 0) {
    throw new Error(`Automation config not found for ID: ${automationId}`);
  }

  const automation = autoRes.rows[0];
  if (automation.status !== "active") {
    throw new Error(`Automation "${automation.name}" is currently inactive`);
  }

  const actions = (automation.actions || []) as AutomationAction[];
  const organizationId = automation.organization_id;

  // Insert an execution run log entry as pending
  const runRes = await query(
    "INSERT INTO automation_runs (organization_id, automation_id, status, payload, result) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [organizationId, automation.id, "pending", JSON.stringify(payload), ""],
  );
  const runId = runRes.rows[0].id;

  let executionStatus: "completed" | "failed" = "completed";

  try {
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      logs.push(`Running action ${i + 1} of ${actions.length} [Type: ${action.type}]`);

      switch (action.type) {
        case "email":
          logs.push(
            `[SIMULATED EMAIL RELAY] Sending to: ${action.to} | Subject: ${action.subject} | Body: ${action.body}`,
          );
          break;

        case "webhook":
          if (action.url) {
            logs.push(`Dispatching HTTP POST request to external URL: ${action.url}`);
            const response = await fetch(action.url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ payload, timestamp: new Date().toISOString() }),
            });
            logs.push(`Webhook target responded with HTTP status code: ${response.status}`);
            if (!response.ok) {
              throw new Error(`External webhook failed with status ${response.status}`);
            }
          } else {
            logs.push("Warning: Webhook action configured without a target URL.");
          }
          break;

        case "resolve_bottleneck":
          if (action.bottleneckId) {
            logs.push(`Database Mutation: Resolving bottleneck "${action.bottleneckId}"`);
            const updateRes = await query(
              "UPDATE bottlenecks SET resolved = TRUE WHERE organization_id = $1 AND bottleneck_id = $2",
              [organizationId, action.bottleneckId],
            );
            logs.push(`Resolved status updated for ${updateRes.rowCount} rows`);
          } else {
            logs.push("Warning: Resolve Bottleneck action configured without an ID.");
          }
          break;

        case "update_raci":
          if (!["process_owner", "decision_owner", "data_owner", "kpi_owner", "ai_owner"].includes(action.field ?? "")) {
            throw new Error(`Unknown owner field: ${action.field}`);
          }
          if (action.step && action.field && action.value) {
            logs.push(
              `Database Mutation: Setting RACI step "${action.step}" field "${action.field}" to "${action.value}"`,
            );
            const updateRes = await query(
              `UPDATE ownership SET ${action.field} = $1, issue = 'none' WHERE organization_id = $2 AND step = $3`,
              [action.value, organizationId, action.step],
            );
            logs.push(`RACI ownership updated for ${updateRes.rowCount} steps`);
          } else {
            logs.push("Warning: Update RACI action configured with missing parameters.");
          }
          break;

        default:
          logs.push(`Error: Unrecognized action type: ${(action as any).type}`);
          throw new Error(`Unrecognized action type: ${(action as any).type}`);
      }
    }

    logs.push("Execution run completed successfully.");
  } catch (error: any) {
    executionStatus = "failed";
    logs.push(`Execution Failed: ${error.message}`);
  }

  // Update the execution run status
  await query("UPDATE automation_runs SET status = $1, result = $2 WHERE id = $3", [
    executionStatus,
    logs.join("\n"),
    runId,
  ]);

  return {
    runId,
    status: executionStatus,
    logs,
  };
}
