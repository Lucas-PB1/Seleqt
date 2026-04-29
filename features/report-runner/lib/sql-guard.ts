import { badRequest } from "@/features/shared/lib/app-error";

const FORBIDDEN_SQL =
  /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|copy|call|do|execute|merge|vacuum|analyze)\b/i;

function stripCommentsAndStrings(sql: string) {
  return sql
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/'(?:''|[^'])*'/g, "''")
    .replace(/"(?:[^"]|"")*"/g, '""');
}

export function assertReadOnlySelectSql(sql: string) {
  const cleaned = stripCommentsAndStrings(sql).trim();
  const withoutTrailingSemicolon = cleaned.replace(/;\s*$/, "");

  if (!withoutTrailingSemicolon) {
    throw badRequest("SQL vazia.");
  }

  if (withoutTrailingSemicolon.includes(";")) {
    throw badRequest("Apenas uma instrucao SQL e permitida.");
  }

  if (!/^(select|with)\b/i.test(withoutTrailingSemicolon)) {
    throw badRequest("Apenas SELECT e permitido na v1.");
  }

  if (FORBIDDEN_SQL.test(withoutTrailingSemicolon)) {
    throw badRequest("SQL contem comando nao permitido.");
  }

  return withoutTrailingSemicolon;
}

export type CompiledNamedSql = {
  sql: string;
  values: unknown[];
};

export function compileNamedParameters(
  sql: string,
  valuesByName: Record<string, unknown>,
): CompiledNamedSql {
  const values: unknown[] = [];
  const positions = new Map<string, number>();
  const compiled = sql.replace(
    /(?<!:):([a-zA-Z_][a-zA-Z0-9_]*)/g,
    (match, name: string) => {
      if (!(name in valuesByName)) {
        throw badRequest(`Parametro ausente: ${name}.`);
      }

      const existing = positions.get(name);

      if (existing) {
        return `$${existing}`;
      }

      values.push(valuesByName[name]);
      positions.set(name, values.length);
      return `$${values.length}`;
    },
  );

  return { sql: compiled, values };
}

export function wrapWithPagination(
  compiled: CompiledNamedSql,
  page: number,
  pageSize: number,
) {
  const limitPosition = compiled.values.length + 1;
  const offsetPosition = compiled.values.length + 2;

  return {
    sql: `select * from (${compiled.sql}) report_query limit $${limitPosition} offset $${offsetPosition}`,
    values: [...compiled.values, pageSize + 1, (page - 1) * pageSize],
  };
}
