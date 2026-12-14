import type { ReportParameterDefinition } from "@/features/reports/types";

/**
 * Nomes `:param` usados no SQL, ignorando casts `::tipo`, literais entre aspas
 * simples (ex.: 'HH24:MI') e comentários.
 */
export function detectSqlParameterNames(sql: string): string[] {
  const withoutNoise = sql
    .replace(/--.*$/gm, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/'(?:''|[^'])*'/g, "''");
  const names = new Set<string>();

  for (const match of withoutNoise.matchAll(
    /(?<![:\w]):([a-zA-Z_][a-zA-Z0-9_]*)/g,
  )) {
    names.add(match[1]);
  }

  return [...names];
}

/** Parâmetros opcionais de texto para cada `:param` encontrado, preservando definições já existentes. */
export function inferParameterDefinitions(
  sql: string,
  existing: ReportParameterDefinition[] = [],
): ReportParameterDefinition[] {
  return detectSqlParameterNames(sql).map(
    (name) =>
      existing.find((definition) => definition.name === name) ?? {
        name,
        type: guessType(name),
        required: false,
      },
  );
}

function guessType(name: string): ReportParameterDefinition["type"] {
  if (/(^|_)(data|date|inicio|fim|dt)(_|$)|_(em|at)$/i.test(name)) {
    return "date";
  }
  if (/(^|_)(id|qtd|quantidade|valor|total|min|max|ano|mes)(_|$)/i.test(name)) {
    return "number";
  }
  if (/^(is|has|ativo|ativa)(_|$)/i.test(name)) {
    return "boolean";
  }

  return "text";
}
