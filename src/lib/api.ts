import * as fn from "./server-functions";

type Arg<F> = F extends (opts: { data: infer D }) => any ? D : never;

const wrap =
  <F extends (opts: any) => any>(f: F) =>
  (data: Arg<F>) =>
    f({ data } as any) as ReturnType<F>;

export const getDbState = () => fn.getDbState();
export const resetDatabase = () => fn.resetDatabase();
export const getUserSession = () => fn.getUserSession();
export const logoutUser = () => fn.logoutUser();
export const getAutomations = () => fn.getAutomations();

export const signupUser = wrap(fn.signupUser);
export const loginUser = wrap(fn.loginUser);
export const updateCompany = wrap(fn.updateCompany);
export const saveDiagnosticAnswer = wrap(fn.saveDiagnosticAnswer);
export const addDiagnosticQuestion = wrap(fn.addDiagnosticQuestion);
export const deleteDiagnosticQuestion = wrap(fn.deleteDiagnosticQuestion);
export const saveWorkflowNodes = wrap(fn.saveWorkflowNodes);
export const saveWorkflowEdges = wrap(fn.saveWorkflowEdges);
export const addWorkflowNode = wrap(fn.addWorkflowNode);
export const deleteWorkflowNode = wrap(fn.deleteWorkflowNode);
export const saveOwnershipRow = wrap(fn.saveOwnershipRow);
export const addOwnershipRow = wrap(fn.addOwnershipRow);
export const deleteOwnershipRow = wrap(fn.deleteOwnershipRow);
export const toggleBottleneckResolved = wrap(fn.toggleBottleneckResolved);
export const addBottleneck = wrap(fn.addBottleneck);
export const deleteBottleneck = wrap(fn.deleteBottleneck);
export const toggleRemediationItem = wrap(fn.toggleRemediationItem);

export const createBooking = wrap(fn.createBooking);
export const createAutomation = wrap(fn.createAutomation);
export const updateAutomationStatus = wrap(fn.updateAutomationStatus);
export const deleteAutomation = wrap(fn.deleteAutomation);
export const getAutomationRuns = wrap(fn.getAutomationRuns);
export const runAutomationManually = wrap(fn.runAutomationManually);
