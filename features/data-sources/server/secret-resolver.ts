import "server-only";

import type { DataSource } from "@/features/data-sources/types";
import { configurationError } from "@/features/shared/lib/app-error";
import { decryptPostgresUrlFromStorage } from "@/features/shared/server/postgres-url-crypto";

export function resolvePostgresConnectionForDataSource(dataSource: DataSource) {
  const stored = dataSource.postgresConnectionEnc;

  if (!stored) {
    throw configurationError(
      "Esta fonte nao tem URL Postgres. Edite e informe a URL.",
    );
  }

  try {
    return decryptPostgresUrlFromStorage(stored);
  } catch {
    throw configurationError(
      "Nao foi possivel ler a URL Postgres guardada (AUTH_SECRET mudou?).",
    );
  }
}
