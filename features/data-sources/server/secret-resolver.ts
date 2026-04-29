import "server-only";

import { configurationError } from "@/features/shared/lib/app-error";

export function connectionRefToEnvName(connectionRef: string) {
  const normalized = connectionRef
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();

  return `POSTGRES_CONNECTION_${normalized}`;
}

export function resolvePostgresConnectionString(connectionRef: string) {
  const envName = connectionRefToEnvName(connectionRef);
  const value = process.env[envName];

  if (!value) {
    throw configurationError(
      `Connection string nao configurada para ${envName}.`,
    );
  }

  return value;
}
