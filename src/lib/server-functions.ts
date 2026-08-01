import { createServerFn } from "@tanstack/react-start";
import { db, type DbSchema } from "./db";

// GET entire DB state
export const getDbState = createServerFn({ method: "GET" }).handler(async () => {
  return await db.get();
});

// RESET database to initial defaults
export const resetDatabase = createServerFn({ method: "POST" }).handler(async () => {
  return await db.reset();
});

// UPDATE company details
export const updateCompany = createServerFn({ method: "POST" })
  .validator((d: Partial<DbSchema["company"]>) => d)
  .handler(async ({ data }) => {
    return await db.updateCompany(data);
  });

// DIAGNOSTICS: save an answer
export const saveDiagnosticAnswer = createServerFn({ method: "POST" })
  .validator((d: { id: string; answer: string; status: "complete" | "partial" | "open" }) => d)
  .handler(async ({ data }) => {
    const state = await db.get();
    const index = state.diagnostics.findIndex((x) => x.id === data.id);
    if (index !== -1) {
      // Split by common delimiters to represent structured findings
      const lines = data.answer
        .split(/[\n,;·•]+/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      state.diagnostics[index].captured = lines;
      state.diagnostics[index].status = data.status;
      await db.updateDiagnostics(state.diagnostics);
    }
    return state;
  });

// DIAGNOSTICS: add custom diagnostic question
export const addDiagnosticQuestion = createServerFn({ method: "POST" })
  .validator((d: { title: string; question: string }) => d)
  .handler(async ({ data }) => {
    const state = await db.get();
    const newId = `custom-${Date.now()}`;
    state.diagnostics.push({
      id: newId,
      title: data.title,
      question: data.question,
      captured: [],
      status: "open",
    });
    await db.updateDiagnostics(state.diagnostics);
    return state;
  });

// DIAGNOSTICS: delete custom diagnostic question
export const deleteDiagnosticQuestion = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const state = await db.get();
    state.diagnostics = state.diagnostics.filter((x) => x.id !== id);
    await db.updateDiagnostics(state.diagnostics);
    return state;
  });

// WORKFLOW: save all nodes (batch position coordinates or label updates)
export const saveWorkflowNodes = createServerFn({ method: "POST" })
  .validator((nodes: DbSchema["workflow_nodes"]) => nodes)
  .handler(async ({ data: nodes }) => {
    return await db.updateWorkflowNodes(nodes);
  });

// WORKFLOW: save all edges (connections)
export const saveWorkflowEdges = createServerFn({ method: "POST" })
  .validator((edges: DbSchema["workflow_edges"]) => edges)
  .handler(async ({ data: edges }) => {
    return await db.updateWorkflowEdges(edges);
  });

// WORKFLOW: add node
export const addWorkflowNode = createServerFn({ method: "POST" })
  .validator((node: Omit<DbSchema["workflow_nodes"][number], "id">) => node)
  .handler(async ({ data: nodeData }) => {
    const state = await db.get();
    const newId = `n-${Date.now()}`;
    const newNode = {
      id: newId,
      ...nodeData,
    };
    state.workflow_nodes.push(newNode);

    // Also insert a default ownership RACI mapping row for this new step!
    const stepExists = state.ownership.some(
      (r) => r.step.toLowerCase() === nodeData.label.toLowerCase(),
    );
    if (!stepExists) {
      state.ownership.push({
        step: nodeData.label,
        processOwner: "—",
        decisionOwner: "—",
        dataOwner: "—",
        kpiOwner: "—",
        aiOwner: "—",
        issue: "no-owner",
      });
      await db.updateOwnership(state.ownership);
    }

    await db.updateWorkflowNodes(state.workflow_nodes);
    return state;
  });

// WORKFLOW: delete node
export const deleteWorkflowNode = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const state = await db.get();
    const node = state.workflow_nodes.find((n) => n.id === id);
    state.workflow_nodes = state.workflow_nodes.filter((n) => n.id !== id);
    // Remove related edges too
    state.workflow_edges = state.workflow_edges.filter((e) => e.source !== id && e.target !== id);

    // Also remove related ownership row if applicable
    if (node) {
      state.ownership = state.ownership.filter(
        (r) => r.step.toLowerCase() !== node.label.toLowerCase(),
      );
      await db.updateOwnership(state.ownership);
    }

    await db.updateWorkflowNodes(state.workflow_nodes);
    await db.updateWorkflowEdges(state.workflow_edges);
    return state;
  });

// OWNERSHIP: save/update ownership row
export const saveOwnershipRow = createServerFn({ method: "POST" })
  .validator((d: DbSchema["ownership"][number]) => d)
  .handler(async ({ data: row }) => {
    const state = await db.get();
    const index = state.ownership.findIndex((x) => x.step === row.step);
    if (index !== -1) {
      state.ownership[index] = row;
      await db.updateOwnership(state.ownership);
    }
    return state;
  });

// OWNERSHIP: add step
export const addOwnershipRow = createServerFn({ method: "POST" })
  .validator((d: DbSchema["ownership"][number]) => d)
  .handler(async ({ data: row }) => {
    const state = await db.get();
    const index = state.ownership.findIndex((x) => x.step.toLowerCase() === row.step.toLowerCase());
    if (index === -1) {
      state.ownership.push(row);
      await db.updateOwnership(state.ownership);
    }
    return state;
  });

// OWNERSHIP: delete step
export const deleteOwnershipRow = createServerFn({ method: "POST" })
  .validator((step: string) => step)
  .handler(async ({ data: step }) => {
    const state = await db.get();
    state.ownership = state.ownership.filter((x) => x.step !== step);
    await db.updateOwnership(state.ownership);
    return state;
  });

// BOTTLENECK: toggle bottleneck resolved
export const toggleBottleneckResolved = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const state = await db.get();
    const index = state.custom_bottlenecks.findIndex((x) => x.id === id);
    if (index !== -1) {
      state.custom_bottlenecks[index].resolved = !state.custom_bottlenecks[index].resolved;
      await db.updateCustomBottlenecks(state.custom_bottlenecks);
    }
    return state;
  });

// BOTTLENECK: create custom bottleneck
export const addBottleneck = createServerFn({ method: "POST" })
  .validator((d: Omit<DbSchema["custom_bottlenecks"][number], "id" | "resolved">) => d)
  .handler(async ({ data }) => {
    const state = await db.get();
    const newId = `b-${Date.now()}`;
    state.custom_bottlenecks.push({
      id: newId,
      ...data,
      resolved: false,
    });
    await db.updateCustomBottlenecks(state.custom_bottlenecks);
    return state;
  });

// BOTTLENECK: delete bottleneck
export const deleteBottleneck = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const state = await db.get();
    state.custom_bottlenecks = state.custom_bottlenecks.filter((x) => x.id !== id);
    await db.updateCustomBottlenecks(state.custom_bottlenecks);
    return state;
  });

// RECOMMENDATIONS: toggle completed items
export const toggleRemediationItem = createServerFn({ method: "POST" })
  .validator((item: string) => item)
  .handler(async ({ data: item }) => {
    const state = await db.get();
    const index = state.remediation_completed.indexOf(item);
    if (index === -1) {
      state.remediation_completed.push(item);
    } else {
      state.remediation_completed.splice(index, 1);
    }
    await db.updateRemediationCompleted(state.remediation_completed);
    return state;
  });

// BOOKING: request strategy session
export const createBooking = createServerFn({ method: "POST" })
  .validator(
    (d: { name: string; role: string; company: string; email: string; context: string }) => d,
  )
  .handler(async ({ data }) => {
    return await db.addBooking(data);
  });
