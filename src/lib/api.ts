import * as fn from "./server-functions";

export const getDbState = () => fn.getDbState();
export const resetDatabase = () => fn.resetDatabase();
export const getUserSession = () => fn.getUserSession();
export const logoutUser = () => fn.logoutUser();
export const getAutomations = () => fn.getAutomations();

export const signupUser = async (data: {
  email: string;
  password: string;
  companyName: string;
  assessmentData?: any;
}) => fn.signupUser({ data });

export const loginUser = async (data: { email: string; password: string }) =>
  fn.loginUser({ data });

export const updateCompany = async (data: {
  name: string;
  headcount: number;
  departments: number;
  analyst: string;
}) => fn.updateCompany({ data });

export const saveDiagnosticAnswer = async (data: {
  sectionId: string;
  captured: string[];
  status: "complete" | "partial" | "open";
}) => fn.saveDiagnosticAnswer({ data });

export const addDiagnosticQuestion = async (data: { title: string; question: string }) =>
  fn.addDiagnosticQuestion({ data });

export const deleteDiagnosticQuestion = async (data: { sectionId: string }) =>
  fn.deleteDiagnosticQuestion({ data });

export const saveWorkflowNodes = async (data: { nodes: any[] }) =>
  fn.saveWorkflowNodes({ data });

export const saveWorkflowEdges = async (data: { edges: any[] }) =>
  fn.saveWorkflowEdges({ data });

export const addWorkflowNode = async (data: {
  label: string;
  layer: "Information Flow" | "Decision Flow" | "Approval Flow";
  x: number;
  y: number;
  flag?: "duplicate" | "no-owner" | "delay" | "none";
  description?: string;
}) => fn.addWorkflowNode({ data });

export const deleteWorkflowNode = async (data: { id: string }) =>
  fn.deleteWorkflowNode({ data });

export const saveOwnershipRow = async (data: {
  step: string;
  field: string;
  value: string;
}) => fn.saveOwnershipRow({ data });

export const addOwnershipRow = async (data: { step: string; processOwner?: string }) =>
  fn.addOwnershipRow({ data });

export const deleteOwnershipRow = async (data: { step: string }) =>
  fn.deleteOwnershipRow({ data });

export const toggleBottleneckResolved = async (data: { id: string }) =>
  fn.toggleBottleneckResolved({ data });

export const addBottleneck = async (data: {
  title: string;
  category: string;
  impact: string;
  priority: "Critical" | "High" | "Medium";
  rootCause: string;
  recommendation: string;
}) => fn.addBottleneck({ data });

export const deleteBottleneck = async (data: { id: string }) =>
  fn.deleteBottleneck({ data });

export const toggleRemediationItem = async (data: { item_name: string }) =>
  fn.toggleRemediationItem({ data });

export const createBooking = async (data: {
  name: string;
  role?: string;
  company: string;
  email: string;
  context?: string;
}) => fn.createBooking({ data });

export const createAutomation = async (data: {
  name: string;
  triggerType: string;
  actions: unknown;
}) => fn.createAutomation({ data });

export const updateAutomationStatus = async (data: { id: string; status: string }) =>
  fn.updateAutomationStatus({ data });

export const deleteAutomation = async (data: { id: string }) =>
  fn.deleteAutomation({ data });

export const getAutomationRuns = async (data: { automationId: string }) =>
  fn.getAutomationRuns({ data });

export const runAutomationManually = async (data: { automationId: string }) =>
  fn.runAutomationManually({ data });
