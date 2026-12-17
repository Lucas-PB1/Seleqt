import "server-only";

import { nowIso } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { documents } from "@/features/shared/server/database";

export type AiSuggestionLog = {
  id: string;
  userId: string;
  dataSourceId: string;
  userPrompt: string;
  proposedSql: string;
  createdAt: string;
};

const COLLECTION = "aiSuggestions";
const RETENTION_DAYS = 90;

export async function logAiSuggestion(
  input: Omit<AiSuggestionLog, "id" | "createdAt">,
) {
  const log: AiSuggestionLog = {
    id: createId("ai"),
    ...input,
    createdAt: nowIso(),
  };

  await documents.put(COLLECTION, log.id, log);

  if (Math.random() < 0.01) {
    await documents.pruneOlderThan(COLLECTION, RETENTION_DAYS);
  }
}
