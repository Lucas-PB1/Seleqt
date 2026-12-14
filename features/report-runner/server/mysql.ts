import {
  type FieldPacket,
  type Pool,
  type PoolOptions,
  type RowDataPacket,
  createPool,
} from "mysql2/promise";
import "server-only";

import { resolveConnectionUrlForDataSource } from "@/features/data-sources/server/secret-resolver";
import type { DataSource } from "@/features/data-sources/types";
import { applyColumnPresentation } from "@/features/report-runner/lib/column-presentation";
import { mysqlTypeName } from "@/features/report-runner/lib/mysql-types";
import { validateReportParameters } from "@/features/report-runner/lib/parameters";
import { semanticFromDbType } from "@/features/report-runner/lib/semantic-types";
import {
  assertReadOnlySelectSql,
  compileNamedParameters,
  wrapWithPagination,
} from "@/features/report-runner/lib/sql-guard";
import type { ReportQueryResult } from "@/features/report-runner/types";
import type { ParameterType, Report } from "@/features/reports/types";

type MysqlSchemaColumnRow = RowDataPacket & {
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
};

type MysqlSchemaJoinRow = RowDataPacket & {
  table_schema: string;
  table_name: string;
  column_name: string;
  foreign_table_schema: string;
  foreign_table_name: string;
  foreign_column_name: string;
};

const pools = new Map<string, Pool>();
const lastResolvedUrlByDataSourceId = new Map<string, string>();

function poolOptionsFromConnectionString(
  connectionString: string,
  connectionLimit: number,
): PoolOptions {
  const parsed = new URL(connectionString);
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));

  return {
    connectTimeout: 5_000,
    connectionLimit,
    database: database || undefined,
    host: parsed.hostname,
    multipleStatements: false,
    password: decodeURIComponent(parsed.password),
    port: parsed.port ? Number(parsed.port) : 3306,
    supportBigNumbers: true,
    user: decodeURIComponent(parsed.username),
    waitForConnections: true,
  };
}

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

  const pool = createPool(poolOptionsFromConnectionString(connectionString, 5));

  pools.set(dataSource.id, pool);
  return pool;
}

function columnsFromFields(fields: FieldPacket[]) {
  return fields.map((field) => {
    const dbType =
      field.typeName ?? mysqlTypeName(field.columnType ?? field.type);

    return {
      dbType,
      name: field.name,
      nullable: true,
      semantic: semanticFromDbType(field.name, dbType),
    };
  });
}

async function withEphemeralMysqlPool<T>(
  connectionString: string,
  fn: (pool: Pool) => Promise<T>,
): Promise<T> {
  const pool = createPool(poolOptionsFromConnectionString(connectionString, 1));

  try {
    return await fn(pool);
  } finally {
    await pool.end().catch(() => undefined);
  }
}

export async function testMysqlConnection(dataSource: DataSource) {
  const pool = getPool(dataSource);
  const start = performance.now();
  const [rows] = await pool.query<RowDataPacket[]>("select 1 as ok");

  return {
    durationMs: Math.round(performance.now() - start),
    ok: Number(rows[0]?.ok) === 1,
  };
}

export async function testMysqlConnectionString(connectionString: string) {
  return withEphemeralMysqlPool(connectionString, async (pool) => {
    const start = performance.now();
    const [rows] = await pool.query<RowDataPacket[]>("select 1 as ok");

    return {
      durationMs: Math.round(performance.now() - start),
      ok: Number(rows[0]?.ok) === 1,
    };
  });
}

async function introspectMysqlSchemaWithPool(pool: Pool) {
  const [columns] = await pool.query<MysqlSchemaColumnRow[]>(`
    select table_schema, table_name, column_name, data_type, is_nullable
    from information_schema.columns
    where table_schema = database()
    order by table_schema, table_name, ordinal_position
  `);
  const [joins] = await pool.query<MysqlSchemaJoinRow[]>(`
    select
      kcu.table_schema,
      kcu.table_name,
      kcu.column_name,
      kcu.referenced_table_schema as foreign_table_schema,
      kcu.referenced_table_name as foreign_table_name,
      kcu.referenced_column_name as foreign_column_name
    from information_schema.key_column_usage kcu
    where kcu.table_schema = database()
      and kcu.referenced_table_schema is not null
      and kcu.referenced_table_name is not null
      and kcu.referenced_column_name is not null
    order by kcu.table_schema, kcu.table_name, kcu.column_name
  `);

  return {
    columns: columns.map((row) => ({
      column_name: row.column_name,
      data_type: row.data_type,
      is_nullable: row.is_nullable,
      table_name: row.table_name,
      table_schema: row.table_schema,
    })),
    joins: joins.map((row) => ({
      column_name: row.column_name,
      foreign_column_name: row.foreign_column_name,
      foreign_table_name: row.foreign_table_name,
      foreign_table_schema: row.foreign_table_schema,
      table_name: row.table_name,
      table_schema: row.table_schema,
    })),
  };
}

export async function introspectMysqlSchemaFromConnectionString(
  connectionString: string,
) {
  return withEphemeralMysqlPool(connectionString, (pool) =>
    introspectMysqlSchemaWithPool(pool),
  );
}

export async function introspectMysqlSchema(dataSource: DataSource) {
  const pool = getPool(dataSource);

  return introspectMysqlSchemaWithPool(pool);
}

/** MySQL 5.7.8+ (ms) e MariaDB (s) usam variáveis diferentes; falha de suporte não deve derrubar o relatório. */
async function applyMysqlTimeout(
  client: { query: (sql: string) => Promise<unknown> },
  timeoutMs: number,
) {
  const ms = Math.max(1, Math.floor(timeoutMs));

  try {
    await client.query(`SET SESSION MAX_EXECUTION_TIME = ${ms}`);
  } catch {
    await client
      .query(`SET SESSION max_statement_time = ${Math.max(1, ms / 1000)}`)
      .catch(() => undefined);
  }
}

export async function executeMysqlReport(input: {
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
    "mysql",
  );
  const paginated = wrapWithPagination(
    compiled,
    page,
    pageSize,
    maxRows,
    "mysql",
  );
  const pool = getPool(input.dataSource);
  const client = await pool.getConnection();

  try {
    await applyMysqlTimeout(client, input.statementTimeoutMs ?? 5_000);
    await client.query("START TRANSACTION READ ONLY");

    const sanitizedValues = paginated.values.map((value) =>
      value === undefined ? null : value,
    );
    const [rows, fields] = await client.query<RowDataPacket[]>(
      paginated.sql,
      sanitizedValues,
    );
    await client.query("COMMIT");

    const offset = (page - 1) * pageSize;
    const remainingRows = Math.max(maxRows - offset, 0);
    const visibleLimit = Math.min(pageSize, remainingRows);
    const visibleRows = rows.slice(0, visibleLimit);
    const hasMore =
      rows.length > visibleLimit && offset + visibleLimit < maxRows;

    return {
      columns: applyColumnPresentation(columnsFromFields(fields), input.report),
      pageInfo: {
        hasMore,
        maxRows,
        page,
        pageSize,
        returnedRows: visibleRows.length,
      },
      rows: visibleRows as Record<string, unknown>[],
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
