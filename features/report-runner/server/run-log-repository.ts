import "server-only";

import { nowIso } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { getOptionalFirestore } from "@/features/shared/server/firebase-admin";

export type ReportRunLog = {
  id: string;
  reportId: string;
  dataSourceId: string;
  userId?: string;
  publicSlug?: string;
  returnedRows: number;
  durationMs: number;
  createdAt: string;
};

const memoryRunLogs: ReportRunLog[] = [];

export async function logReportRun(
  input: Omit<ReportRunLog, "id" | "createdAt">,
) {
  const log: ReportRunLog = {
    id: createId("run"),
    ...input,
    createdAt: nowIso(),
  };
  const firestore = getOptionalFirestore();

  if (firestore) {
    await firestore.collection("reportRuns").doc(log.id).set(log);
    return;
  }

  memoryRunLogs.push(log);
}
