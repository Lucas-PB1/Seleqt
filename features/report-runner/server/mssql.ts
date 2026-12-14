import sql, { type ConnectionPool, type config as MssqlConfig } from "mssql";
import "server-only";

import { resolveConnectionUrlForDataSource } from "@/features/data-sources/server/secret-resolver";
import type { DataSource } from "@/features/data-sources/types";
import { applyColumnPresentation } from "@/features/report-runner/lib/column-presentation";
import { validateReportParameters } from "@/features/report-runner/lib/parameters";
import { semanticFromDbType } from "@/features/report-runner/lib/semantic-types";
import {
  assertReadOnlySelectSql,
  compileNamedParameters,
} from "@/features/report-runner/lib/sql-guard";
import type { ReportQueryResult } from "@/features/report-runner/types";
import type { Report } from "@/features/reports/types";
import { badRequest } from "@/features/shared/lib/app-error";

const pools = new Map<string, Promise<ConnectionPool>>();
const lastResolvedUrlByDataSourceId = new Map<string, string>();

function flag(value: string | null, fallback: boolean) {
  if (value == null) {
    return fallback;
  }

  return !["false", "0", "no"].includes(value.toLowerCase());
}

/** sqlserver://usuario:senha@host:1433/base?encrypt=true&trustServerCertificate=false */
export function mssqlConfigFromConnectionString(
  connectionString: string,
  options: { max: number; requestTimeout: number },
): MssqlConfig {
  const parsed = new URL(connectionString);
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  const instance = parsed.searchParams.get("instanceName") ?? undefined;

  return {
    server: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : instance ? undefined : 1433,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: database || undefined,
    connectionTimeout: 5_000,
    requestTimeout: options.requestTimeout,
    pool: { max: options.max, min: 0, idleTimeoutMillis: 30_000 },
    options: {
      encrypt: flag(parsed.searchParams.get("encrypt"), true),
      trustServerCertificate: flag(
        parsed.searchParams.get("trustServerCertificate"),
        false,
      ),
      instanceName: instance,
      readOnlyIntent: true,
    } as MssqlConfig["options"],
  };
}

function getPool(dataSource: DataSource) {
  const connectionString = resolveConnectionUrlForDataSource(dataSource);
  const previous = lastResolvedUrlByDataSourceId.get(dataSource.id);

  if (previous !== undefined && previous !== connectionString) {
    void pools
      .get(dataSource.id)
      ?.then((pool) => pool.close())
      .catch(() => undefined);
    pools.delete(dataSource.id);
  }

  lastResolvedUrlByDataSourceId.set(dataSource.id, connectionString);

  const existing = pools.get(dataSource.id);

  if (existing) {
    return existing;
  }

  const created = new sql.ConnectionPool(
    mssqlConfigFromConnectionString(connectionString, {
      max: 5,
      requestTimeout: 15_000,
    }),
  )
    .connect()
    .catch((error: unknown) => {
      /** Não cacheia pool que falhou ao conectar. */
      pools.delete(dataSource.id);
      throw error;
    });

  pools.set(dataSource.id, created);
  return created;
}

async function withEphemeralPool<T>(
  connectionString: string,
  fn: (pool: ConnectionPool) => Promise<T>,
) {
  const pool = await new sql.ConnectionPool(
    mssqlConfigFromConnectionString(connectionString, {
      max: 1,
      requestTimeout: 15_000,
    }),
  ).connect();

  try {
    return await fn(pool);
  } finally {
    await pool.close().catch(() => undefined);
  }
}

async function ping(pool: ConnectionPool) {
  const start = performance.now();
  const result = await pool.request().query("select 1 as ok");

  return {
    ok: Number(result.recordset[0]?.ok) === 1,
    durationMs: Math.round(performance.now() - start),
  };
}

export async function testMssqlConnection(dataSource: DataSource) {
  return ping(await getPool(dataSource));
}

export function testMssqlConnectionString(connectionString: string) {
  return withEphemeralPool(connectionString, ping);
}

async function introspectWithPool(pool: ConnectionPool) {
  const columns = await pool.request().query<{
    table_schema: string;
    table_name: string;
    column_name: string;
    data_type: string;
    is_nullable: string;
  }>(`
    select table_schema, table_name, column_name, data_type, is_nullable
    from information_schema.columns
    where table_schema not in ('sys', 'INFORMATION_SCHEMA')
    order by table_schema, table_name, ordinal_position
  `);
  const joins = await pool.request().query<{
    table_schema: string;
    table_name: string;
    column_name: string;
    foreign_table_schema: string;
    foreign_table_name: string;
    foreign_column_name: string;
  }>(`
    select
      sch.name as table_schema,
      tab.name as table_name,
      col.name as column_name,
      rsch.name as foreign_table_schema,
      rtab.name as foreign_table_name,
      rcol.name as foreign_column_name
    from sys.foreign_key_columns fkc
    join sys.tables tab on tab.object_id = fkc.parent_object_id
    join sys.schemas sch on sch.schema_id = tab.schema_id
    join sys.columns col
      on col.object_id = fkc.parent_object_id and col.column_id = fkc.parent_column_id
    join sys.tables rtab on rtab.object_id = fkc.referenced_object_id
    join sys.schemas rsch on rsch.schema_id = rtab.schema_id
    join sys.columns rcol
      on rcol.object_id = fkc.referenced_object_id
      and rcol.column_id = fkc.referenced_column_id
    order by sch.name, tab.name, col.name
  `);

  return { columns: columns.recordset, joins: joins.recordset };
}

export function introspectMssqlSchemaFromConnectionString(
  connectionString: string,
) {
  return withEphemeralPool(connectionString, introspectWithPool);
}

export async function introspectMssqlSchema(dataSource: DataSource) {
  return introspectWithPool(await getPool(dataSource));
}

function declarationOf(type: unknown): string {
  const declared = (type as { declaration?: string } | undefined)?.declaration;

  return declared ?? "unknown";
}

export async function executeMssqlReport(input: {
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
  const guardedSql = assertReadOnlySelectSql(input.report.sql, "mssql");
  const parameterValues = validateReportParameters(
    input.report.parameterDefinitions,
    input.parameters,
  );
  const compiled = compileNamedParameters(
    guardedSql,
    parameterValues,
    undefined,
    "mssql",
  );

  const offset = (page - 1) * pageSize;
  const remainingRows = Math.max(maxRows - offset, 0);
  const visibleLimit = Math.min(pageSize, remainingRows);
  /**
   * SQL Server nao aceita `WITH ...` dentro de subconsulta nem OFFSET sem ORDER BY.
   * Por isso a pagina e recortada aqui: as linhas chegam em streaming e a consulta
   * e cancelada assim que temos a pagina + 1 linha (para saber se ha mais).
   */
  const fetchUntil = offset + visibleLimit + 1;
  const timeoutMs = Math.max(1, input.statementTimeoutMs ?? 5_000);

  const pool = await getPool(input.dataSource);
  const request = pool.request();
  request.stream = true;
  compiled.values.forEach((value, index) => {
    request.input(`p${index + 1}`, value === undefined ? null : value);
  });

  const collected: Record<string, unknown>[] = [];
  let recordsetColumns: Record<string, { name: string; type: unknown }> = {};

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: unknown) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };
    const timer = setTimeout(() => {
      request.cancel();
      finish(badRequest("A consulta excedeu o tempo limite."));
    }, timeoutMs);

    request.on("recordset", (columns) => {
      recordsetColumns = columns as typeof recordsetColumns;
    });
    request.on("row", (row: Record<string, unknown>) => {
      collected.push(row);
      if (collected.length >= fetchUntil) {
        request.cancel();
        finish();
      }
    });
    request.on("error", (error) => {
      /** O cancelamento proposital tambem dispara um erro. */
      finish(collected.length >= fetchUntil ? undefined : error);
    });
    request.on("done", () => finish());
    request.query(compiled.sql);
  });

  const rows = collected.slice(offset, offset + visibleLimit);
  const hasMore =
    collected.length > offset + visibleLimit && offset + visibleLimit < maxRows;
  const columns = Object.values(recordsetColumns).map((column) => {
    const dbType = declarationOf(column.type);

    return {
      name: column.name,
      dbType,
      semantic: semanticFromDbType(column.name, dbType),
      nullable: true,
    };
  });

  return {
    columns: applyColumnPresentation(columns, input.report),
    rows: rows as Record<string, unknown>[],
    pageInfo: {
      page,
      pageSize,
      maxRows,
      returnedRows: rows.length,
      hasMore,
    },
  };
}
