import "server-only";

import { configurationError } from "@/features/shared/lib/app-error";

export function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw configurationError(`Variavel de ambiente ausente: ${name}.`);
  }

  return value;
}

export function getOptionalEnv(name: string) {
  return process.env[name] || undefined;
}

export function splitEnvList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
