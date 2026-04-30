import type { ParameterType } from "@/features/reports/types";
import { badRequest } from "@/features/shared/lib/app-error";

/**
 * Casts explícitos para o Postgres inferir tipos em prepared statements.
 * Sem isto, contextos como ILIKE / || / COALESCE podem gerar
 * "could not determine data type of parameter $n".
 */
function postgresCastForBind(
  name: string,
  value: unknown,
  parameterTypesByName?: Record<string, ParameterType>,
): string {
  const declared = parameterTypesByName?.[name];
  if (declared === "number") {
    return "::double precision";
  }
  if (declared === "boolean") {
    return "::boolean";
  }
  if (declared === "date") {
    return "::date";
  }
  if (declared === "text") {
    return "::text";
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return "::double precision";
  }
  if (typeof value === "boolean") {
    return "::boolean";
  }

  return "::text";
}

/** Gemini e editores podem inserir aspas tipográficas (U+2018/U+2019); Postgres só aceita ASCII \'. */
export function normalizeSqlAsciiQuotes(sql: string): string {
  return sql
    .replace(/\u2018/g, "'")
    .replace(/\u2019/g, "'")
    .replace(/\u201c/g, '"')
    .replace(/\u201d/g, '"');
}

const FORBIDDEN_SQL =
  /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|copy|call|do|execute|merge|vacuum|analyze|outfile|dumpfile|load_file)\b/i;

function stripCommentsAndStrings(sql: string) {
  return sql
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/'(?:''|[^'])*'/g, "''")
    .replace(/"(?:[^"]|"")*"/g, '""');
}

export function assertReadOnlySelectSql(sql: string) {
  const normalizedInput = normalizeSqlAsciiQuotes(sql).trim();
  /** Só para validar comando/forbid — substitui literais por `''` e não deve ser devolvida. */
  const cleaned = stripCommentsAndStrings(normalizedInput).trim();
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

  return normalizedInput.replace(/;\s*$/, "").trim();
}

export type CompiledNamedSql = {
  sql: string;
  values: unknown[];
};

export type SqlDialect = "postgres" | "mysql";

/** Remove literais entre aspas simples para :nome não apanhar `:MI` em TO_CHAR(..., 'HH24:MI'). */
function maskSingleQuotedLiterals(sql: string): {
  literals: string[];
  masked: string;
} {
  const literals: string[] = [];
  const masked = sql.replace(/'(?:''|[^'])*'/g, (literal) => {
    literals.push(literal);

    return `__SQL_GUARD_LIT_${literals.length - 1}__`;
  });

  return { literals, masked };
}

function unmaskSingleQuotedLiterals(sql: string, literals: string[]): string {
  /** Regex criado por chamada — evita estado `lastIndex` de regex /g partilhado entre pedidos. */
  return sql.replace(/__SQL_GUARD_LIT_(\d+)__/g, (_, index: string) => {
    const literal = literals[Number(index)];

    if (literal === undefined) {
      throw badRequest(
        "Erro interno ao restaurar literais da SQL (indices inconsistentes).",
      );
    }

    return literal;
  });
}

export function compileNamedParameters(
  sql: string,
  valuesByName: Record<string, unknown>,
  parameterTypesByName?: Record<string, ParameterType>,
  dialect: SqlDialect = "postgres",
): CompiledNamedSql {
  const { literals, masked } = maskSingleQuotedLiterals(
    normalizeSqlAsciiQuotes(sql),
  );
  const values: unknown[] = [];
  const positions = new Map<string, number>();
  const compiledMasked = masked.replace(
    /(?<!:):([a-zA-Z_][a-zA-Z0-9_]*)/g,
    (_match, name: string) => {
      if (!(name in valuesByName)) {
        throw badRequest(`Parametro ausente: ${name}.`);
      }

      if (dialect === "mysql") {
        values.push(valuesByName[name]);

        return "?";
      }

      const existing = positions.get(name);

      if (existing) {
        return `$${existing}`;
      }

      values.push(valuesByName[name]);
      positions.set(name, values.length);
      const cast = postgresCastForBind(
        name,
        valuesByName[name],
        parameterTypesByName,
      );
      return `$${values.length}${cast}`;
    },
  );

  const compiled = unmaskSingleQuotedLiterals(compiledMasked, literals);

  return { sql: compiled, values };
}

export function wrapWithPagination(
  compiled: CompiledNamedSql,
  page: number,
  pageSize: number,
  maxRows = Number.MAX_SAFE_INTEGER,
  dialect: SqlDialect = "postgres",
) {
  const limitPosition = compiled.values.length + 1;
  const offsetPosition = compiled.values.length + 2;
  const offset = (page - 1) * pageSize;
  const remainingRows = Math.max(maxRows - offset, 0);
  const limit = Math.min(pageSize + 1, remainingRows + 1);

  if (dialect === "mysql") {
    return {
      sql: `select * from (${compiled.sql}) report_query limit ? offset ?`,
      values: [...compiled.values, limit, offset],
    };
  }

  return {
    sql: `select * from (${compiled.sql}) report_query limit $${limitPosition} offset $${offsetPosition}`,
    values: [...compiled.values, limit, offset],
  };
}
