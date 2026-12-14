import type {
  ParameterType,
  ReportParameterDefinition,
} from "@/features/reports/types";
import { badRequest } from "@/features/shared/lib/app-error";

function coerceValue(type: ParameterType, value: unknown) {
  if (value == null || value === "") {
    return undefined;
  }

  if (type === "number") {
    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
      throw badRequest("Parametro numerico invalido.");
    }

    return numberValue;
  }

  if (type === "boolean") {
    if (typeof value === "boolean") {
      return value;
    }

    if (value === "true" || value === "1") {
      return true;
    }

    if (value === "false" || value === "0") {
      return false;
    }

    throw badRequest("Parametro booleano invalido.");
  }

  if (type === "date") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw badRequest("Parametro de data invalido.");
    }

    return value;
  }

  return String(value);
}

export function validateReportParameters(
  definitions: ReportParameterDefinition[],
  input: Record<string, unknown>,
) {
  const values: Record<string, unknown> = {};

  for (const definition of definitions) {
    const rawValue = input[definition.name] ?? definition.defaultValue;
    const value = coerceValue(definition.type, rawValue);

    if (value === undefined && definition.required) {
      throw badRequest(`Parametro obrigatorio: ${definition.name}.`);
    }

    values[definition.name] = value ?? null;
  }

  return values;
}
