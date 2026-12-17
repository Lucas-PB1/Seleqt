import "server-only";

import { nowIso } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { documents } from "@/features/shared/server/database";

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

const COLLECTION = "reportRuns";
const RETENTION_DAYS = 90;

export async function logReportRun(
  input: Omit<ReportRunLog, "id" | "createdAt">,
) {
  const log: ReportRunLog = {
    id: createId("run"),
    ...input,
    createdAt: nowIso(),
  };

  await documents.put(COLLECTION, log.id, log);

  /** Mantem a tabela enxuta sem depender de um job agendado. */
  if (Math.random() < 0.01) {
    await documents.pruneOlderThan(COLLECTION, RETENTION_DAYS);
  }
}
