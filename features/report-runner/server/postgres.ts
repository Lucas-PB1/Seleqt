import { type FieldDef, Pool } from "pg";
import "server-only";

import { resolveConnectionUrlForDataSource } from "@/features/data-sources/server/secret-resolver";
import type { DataSource } from "@/features/data-sources/types";
import { applyColumnPresentation } from "@/features/report-runner/lib/column-presentation";
import { validateReportParameters } from "@/features/report-runner/lib/parameters";
import { postgresTypeName } from "@/features/report-runner/lib/postgres-types";
import { semanticFromDbType } from "@/features/report-runner/lib/semantic-types";
import {
  assertReadOnlySelectSql,
  compileNamedParameters,
  wrapWithPagination,
} from "@/features/report-runner/lib/sql-guard";
import type { ReportQueryResult } from "@/features/report-runner/types";
import type { ParameterType, Report } from "@/features/reports/types";
import { badRequest } from "@/features/shared/lib/app-error";

function throwMappedPgQueryError(error: unknown): never {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;

    if (code === "22007" || code === "22008") {
      throw badRequest(
        "O Postgres recusou uma data ou INTERVAL na SQL (valor vazio ou formato invalido). Evite INTERVAL '' ou ''::interval; prefira INTERVAL '1 month', INTERVAL '30 days', datas 'YYYY-MM-DD', ou current_date / now(). Edite a SQL ou peca outra versao ao Gemini.",
      );
    }
  }

  throw error;
}

const pools = new Map<string, Pool>();
const lastResolvedUrlByDataSourceId = new Map<string, string>();

function getPool(dataSource: DataSource) {
  const connectionString = resolveConnectionUrlForDataSource(dataSource);
  const prevUrl = lastResolvedUrlByDataSourceId.get(dataSource.id);

  if (prevUrl !== undefined && prevUrl !== connectionString) {
    const oldPool = pools.get(dataSource.id);
    void oldPool?.end().catch(() => undefined);
    pools.delete(dataSource.id);
  }

  lastResolvedUrlByDataSourceId.set(dataSource.id, connectionString);

  const existing = pools.get(dataSource.id);

  if (existing) {
    return existing;
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  pools.set(dataSource.id, pool);
  return pool;
}

function columnsFromFields(fields: FieldDef[]) {
  return fields.map((field) => {
    const dbType = postgresTypeName(field.dataTypeID);

    return {
      name: field.name,
      dbType,
      semantic: semanticFromDbType(field.name, dbType),
      nullable: true,
    };
  });
}

export async function testPostgresConnection(dataSource: DataSource) {
  const pool = getPool(dataSource);
  const start = performance.now();
  const result = await pool.query("select 1 as ok");

  return {
    ok: result.rows[0]?.ok === 1,
    durationMs: Math.round(performance.now() - start),
  };
}

async function withEphemeralPostgresPool<T>(
  connectionString: string,
  fn: (pool: Pool) => Promise<T>,
): Promise<T> {
  const pool = new Pool({
    connectionString,
    max: 1,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 5_000,
  });

  try {
    return await fn(pool);
  } finally {
    await pool.end().catch(() => undefined);
  }
}

/** Teste pontual (sem cache de pool por fonte) — pré-visualização de URL ou validação antes de gravar. */
export async function testPostgresConnectionString(connectionString: string) {
  return withEphemeralPostgresPool(connectionString, async (pool) => {
    const start = performance.now();
    const result = await pool.query("select 1 as ok");

    return {
      ok: result.rows[0]?.ok === 1,
      durationMs: Math.round(performance.now() - start),
    };
  });
}

async function introspectPostgresSchemaWithPool(pool: Pool) {
  const columns = await pool.query<{
    table_schema: string;
    table_name: string;
    column_name: string;
    data_type: string;
    is_nullable: string;
  }>(`
    select table_schema, table_name, column_name, data_type, is_nullable
    from information_schema.columns
    where table_schema not in ('pg_catalog', 'information_schema')
    order by table_schema, table_name, ordinal_position
  `);
  const joins = await pool.query<{
    table_schema: string;
    table_name: string;
    column_name: string;
    foreign_table_schema: string;
    foreign_table_name: string;
    foreign_column_name: string;
  }>(`
    select
      tc.table_schema,
      tc.table_name,
      kcu.column_name,
      ccu.table_schema as foreign_table_schema,
      ccu.table_name as foreign_table_name,
      ccu.column_name as foreign_column_name
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu
      on tc.constraint_name = kcu.constraint_name
      and tc.table_schema = kcu.table_schema
    join information_schema.constraint_column_usage ccu
      on ccu.constraint_name = tc.constraint_name
      and ccu.table_schema = tc.table_schema
    where tc.constraint_type = 'FOREIGN KEY'
    order by tc.table_schema, tc.table_name, kcu.column_name
  `);

  return { columns: columns.rows, joins: joins.rows };
}

export async function introspectPostgresSchemaFromConnectionString(
  connectionString: string,
) {
  return withEphemeralPostgresPool(connectionString, (pool) =>
    introspectPostgresSchemaWithPool(pool),
  );
}

export async function executePostgresReport(input: {
  report: Report;
  dataSource: DataSource;
  parameters: Record<string, unknown>;
  page: number;
  pageSize: number;
  maxRows?: number;
  statementTimeoutMs?: number;
}): Promise<ReportQueryResult> {
  const page = Math.max(1, input.page);
  const pageSize = Math.min(Math.max(input.pageSize, 1), 200);
  const maxRows = input.maxRows ?? 1_000;
  const guardedSql = assertReadOnlySelectSql(input.report.sql);
  const parameterValues = validateReportParameters(
    input.report.parameterDefinitions,
    input.parameters,
  );
  const parameterTypesByName = Object.fromEntries(
    input.report.parameterDefinitions.map((d) => [d.name, d.type]),
  ) as Record<string, ParameterType>;
  const compiled = compileNamedParameters(
    guardedSql,
    parameterValues,
    parameterTypesByName,
  );
  const paginated = wrapWithPagination(compiled, page, pageSize, maxRows);
  const pool = getPool(input.dataSource);
  const client = await pool.connect();

  try {
    await client.query("begin read only");
    await client.query(
      `set local statement_timeout = ${Math.max(
        1,
        input.statementTimeoutMs ?? 5_000,
      )}`,
    );

    const sanitizedValues = paginated.values.map((value) =>
      value === undefined ? null : value,
    );

    const result = await client.query(paginated.sql, sanitizedValues);
    await client.query("commit");

    const offset = (page - 1) * pageSize;
    const remainingRows = Math.max(maxRows - offset, 0);
    const visibleLimit = Math.min(pageSize, remainingRows);
    const rows = result.rows.slice(0, visibleLimit);
    const hasMore =
      result.rows.length > visibleLimit && offset + visibleLimit < maxRows;

    return {
      columns: applyColumnPresentation(
        columnsFromFields(result.fields),
        input.report,
      ),
      rows,
      pageInfo: {
        page,
        pageSize,
        maxRows,
        returnedRows: rows.length,
        hasMore,
      },
    };
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throwMappedPgQueryError(error);
  } finally {
    client.release();
  }
}

export async function introspectPostgresSchema(dataSource: DataSource) {
  const pool = getPool(dataSource);

  return introspectPostgresSchemaWithPool(pool);
}
