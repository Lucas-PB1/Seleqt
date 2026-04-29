import "server-only";

import { nowIso } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { getOptionalFirestore } from "@/features/shared/server/firebase-admin";

export type AiSuggestionLog = {
  id: string;
  userId: string;
  dataSourceId: string;
  userPrompt: string;
  proposedSql: string;
  createdAt: string;
};

const memoryAiSuggestions: AiSuggestionLog[] = [];

export async function logAiSuggestion(
  input: Omit<AiSuggestionLog, "id" | "createdAt">,
) {
  const log: AiSuggestionLog = {
    id: createId("ai"),
    ...input,
    createdAt: nowIso(),
  };
  const firestore = getOptionalFirestore();

  if (firestore) {
    await firestore.collection("aiSuggestions").doc(log.id).set(log);
    return;
  }

  memoryAiSuggestions.push(log);
}
