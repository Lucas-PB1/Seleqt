import "server-only";

import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { logReportRun } from "@/features/report-runner/server/run-log-repository";
import { executeReportForDataSource } from "@/features/report-runner/server/sql-engines";
import { parseParameterDefinitions } from "@/features/reports/lib/validation";
import { getReportRepository } from "@/features/reports/server/report-repository";
import type { Report } from "@/features/reports/types";
import { badRequest, notFound } from "@/features/shared/lib/app-error";
import { nowIso } from "@/features/shared/lib/dates";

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
  const result = await executeReportForDataSource({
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

/** Executa SQL de rascunho (relatório ainda não guardado) — sem registo de run log. */
export async function executeReportPreviewDraft(input: {
  dataSourceId: string;
  sql: string;
  parameterDefinitionsJson: string;
  parameters: Record<string, unknown>;
  page: number;
  pageSize: number;
}) {
  const dataSource = await getDataSourceRepository().get(input.dataSourceId);

  if (!dataSource) {
    throw notFound("Fonte de dados nao encontrada.");
  }

  let parameterDefinitions;

  try {
    parameterDefinitions = parseParameterDefinitions(
      input.parameterDefinitionsJson || "[]",
    );
  } catch {
    throw badRequest("Definicao de parametros invalida.");
  }

  const draftReport: Report = {
    id: "__preview__",
    name: "preview",
    dataSourceId: input.dataSourceId,
    sql: input.sql.trim(),
    parameterDefinitions,
    status: "draft",
    publicEnabled: false,
    publicAccess: "open",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  return executeReportForDataSource({
    report: draftReport,
    dataSource,
    parameters: input.parameters,
    page: input.page,
    pageSize: input.pageSize,
  });
}
