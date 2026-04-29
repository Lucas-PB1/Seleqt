import "server-only";

import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { executePostgresReport } from "@/features/report-runner/server/postgres";
import { logReportRun } from "@/features/report-runner/server/run-log-repository";
import { getReportRepository } from "@/features/reports/server/report-repository";
import { notFound } from "@/features/shared/lib/app-error";

export async function executeReportById(input: {
  reportId: string;
  parameters: Record<string, unknown>;
  page: number;
  pageSize: number;
  userId?: string;
}) {
  const report = await getReportRepository().get(input.reportId);

  if (!report) {
    throw notFound("Relatorio nao encontrado.");
  }

  const dataSource = await getDataSourceRepository().get(report.dataSourceId);

  if (!dataSource) {
    throw notFound("Fonte de dados nao encontrada.");
  }

  const start = performance.now();
  const result = await executePostgresReport({
    report,
    dataSource,
    parameters: input.parameters,
    page: input.page,
    pageSize: input.pageSize,
  });

  await logReportRun({
    reportId: report.id,
    dataSourceId: dataSource.id,
    userId: input.userId,
    returnedRows: result.rows.length,
    durationMs: Math.round(performance.now() - start),
  });

  return result;
}
