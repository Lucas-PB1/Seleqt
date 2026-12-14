import "server-only";

import type { DataSource } from "@/features/data-sources/types";
import { configurationError } from "@/features/shared/lib/app-error";
import { decryptConnectionUrlFromStorage } from "@/features/shared/server/postgres-url-crypto";

const dataSourceTypeLabel = {
  mysql: "MySQL",
  mssql: "SQL Server",
  postgres: "Postgres",
} as const;

export function resolveConnectionUrlForDataSource(dataSource: DataSource) {
  const stored = dataSource.connectionEnc ?? dataSource.postgresConnectionEnc;

  if (!stored) {
    throw configurationError(
      `Esta fonte nao tem URL ${dataSourceTypeLabel[dataSource.type]}. Edite e informe a URL.`,
    );
  }

  try {
    return decryptConnectionUrlFromStorage(stored);
  } catch {
    throw configurationError(
      `Nao foi possivel ler a URL ${dataSourceTypeLabel[dataSource.type]} guardada (AUTH_SECRET mudou?).`,
    );
  }
}

export function resolvePostgresConnectionForDataSource(dataSource: DataSource) {
  return resolveConnectionUrlForDataSource(dataSource);
}
