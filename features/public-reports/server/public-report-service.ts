import "server-only";

import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { logReportRun } from "@/features/report-runner/server/run-log-repository";
import { executeReportForDataSource } from "@/features/report-runner/server/sql-engines";
import type { ReportQueryResult } from "@/features/report-runner/types";
import { getReportRepository } from "@/features/reports/server/report-repository";
import { notFound, unauthorized } from "@/features/shared/lib/app-error";
import { compareSecretHash } from "@/features/shared/server/crypto";

export async function getPublishedReportBySlug(slug: string, token?: string) {
  const report = await getReportRepository().getBySlug(slug);

  if (
    !report ||
    report.status !== "published" ||
    report.publicEnabled !== true
  ) {
    throw notFound("Relatorio publico nao encontrado.");
  }

  if (report.publicAccess === "token") {
    if (!token || !compareSecretHash(token, report.publicTokenHash)) {
      throw unauthorized("Token publico invalido.");
    }
  }

  return report;
}

export async function executePublishedReportBySlug(input: {
  slug: string;
  token?: string;
  parameters: Record<string, unknown>;
  page: number;
  pageSize: number;
}) {
  const report = await getPublishedReportBySlug(input.slug, input.token);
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
    publicSlug: input.slug,
    returnedRows: result.rows.length,
    durationMs: Math.round(performance.now() - start),
  });

  return {
    report: {
      id: report.id,
      name: report.name,
      description: report.description,
      parameterDefinitions: report.parameterDefinitions,
      defaultTimezone: report.defaultTimezone,
    },
    result,
  };
}

const EXPORT_PAGE_SIZE = 200;

/** Percorre todas as páginas (respeitando o limite máximo do executor) para exportar. */
export async function exportPublishedReportBySlug(input: {
  slug: string;
  token?: string;
  parameters: Record<string, unknown>;
}) {
  let page = 1;
  let columns: ReportQueryResult["columns"] = [];
  const rows: ReportQueryResult["rows"] = [];
  let name = "";

  while (true) {
    const { report, result } = await executePublishedReportBySlug({
      ...input,
      page,
      pageSize: EXPORT_PAGE_SIZE,
    });

    name = report.name;
    columns = result.columns;
    rows.push(...result.rows);

    if (!result.pageInfo.hasMore) {
      break;
    }

    page += 1;
  }

  return { name, columns, rows };
}
