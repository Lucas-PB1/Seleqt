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

/**
 * Remove comentários e esvazia literais/identificadores entre aspas num único
 * passe, respeitando quem "abriu" primeiro. Encadear regexes permitia esconder
 * um `;` ou um comando proibido atrás de `'--'` (o `--` dentro da string era
 * tratado como comentário e engolia o resto da consulta).
 */
export function stripCommentsAndStrings(sql: string) {
  let output = "";
  let index = 0;

  while (index < sql.length) {
    const char = sql[index];
    const next = sql[index + 1];

    if (char === "-" && next === "-") {
      while (index < sql.length && sql[index] !== "\n") {
        index += 1;
      }
      continue;
    }

    if (char === "/" && next === "*") {
      const end = sql.indexOf("*/", index + 2);
      index = end === -1 ? sql.length : end + 2;
      output += " ";
      continue;
    }

    if (char === "'" || char === '"' || char === "`") {
      let cursor = index + 1;

      while (cursor < sql.length) {
        if (sql[cursor] === "\\" && char === "'") {
          cursor += 2;
          continue;
        }
        if (sql[cursor] === char) {
          if (sql[cursor + 1] === char) {
            cursor += 2;
            continue;
          }
          break;
        }
        cursor += 1;
      }

      output += char + char;
      index = cursor + 1;
      continue;
    }

    output += char;
    index += 1;
  }

  return output;
}

/** SQL Server nao tem transacao somente leitura: bloqueia o que escreve/executa por outras vias. */
const FORBIDDEN_MSSQL =
  /\b(into|exec|xp_\w+|sp_\w+|openrowset|opendatasource|openquery|bulk|shutdown|waitfor|dbcc|backup|restore|use)\b/i;

export function assertReadOnlySelectSql(
  sql: string,
  dialect: SqlDialect = "postgres",
) {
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

  if (dialect === "mssql" && FORBIDDEN_MSSQL.test(withoutTrailingSemicolon)) {
    throw badRequest("SQL contem comando nao permitido no SQL Server.");
  }

  return normalizedInput.replace(/;\s*$/, "").trim();
}

export type CompiledNamedSql = {
  sql: string;
  values: unknown[];
};

export type SqlDialect = "postgres" | "mysql" | "mssql";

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
        return dialect === "mssql" ? `@p${existing}` : `$${existing}`;
      }

      values.push(valuesByName[name]);
      positions.set(name, values.length);

      if (dialect === "mssql") {
        /** tedious tipa o parametro pelo valor JS; sem cast. */
        return `@p${values.length}`;
      }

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
