import { useQueryClient } from "@tanstack/react-query";
import type { OrgDocumentKind } from "@/lib/org-documents";
import { useOrgDocument } from "./use-org-document";

/** A saved list that other pages also show, so saving refreshes what they read. */
export function useTeamRecords<T>(kind: OrgDocumentKind) {
  const queryClient = useQueryClient();
  const { value: own, save, status, reload } = useOrgDocument<T[]>(kind, () => []);
  const store = async (next: T[]) => {
    const saved = await save(next);
    if (saved) await queryClient.invalidateQueries({ queryKey: ["dbState"] });
    return saved;
  };
  return { own, save: store, status, reload };
}
