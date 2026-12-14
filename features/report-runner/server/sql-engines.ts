import "server-only";

import type { DataSource, DataSourceType } from "@/features/data-sources/types";
import {
  buildMssqlSchemaMarkdown,
  buildMysqlSchemaMarkdown,
  buildPostgresSchemaMarkdown,
} from "@/features/report-runner/lib/schema-markdown";
import {
  executeMssqlReport,
  introspectMssqlSchema,
  introspectMssqlSchemaFromConnectionString,
  testMssqlConnection,
  testMssqlConnectionString,
} from "@/features/report-runner/server/mssql";
import {
  executeMysqlReport,
  introspectMysqlSchema,
  introspectMysqlSchemaFromConnectionString,
  testMysqlConnection,
  testMysqlConnectionString,
} from "@/features/report-runner/server/mysql";
import {
  executePostgresReport,
  introspectPostgresSchema,
  introspectPostgresSchemaFromConnectionString,
  testPostgresConnection,
  testPostgresConnectionString,
} from "@/features/report-runner/server/postgres";
import type { Report } from "@/features/reports/types";
import { badRequest } from "@/features/shared/lib/app-error";

type SchemaIntrospection = Awaited<
  ReturnType<typeof introspectSchemaFromConnectionStringForType>
>;

export const dataSourceTypeLabels: Record<DataSourceType, string> = {
  mssql: "SQL Server",
  mysql: "MySQL",
  postgres: "Postgres",
};

export function defaultSchemaForDataSourceType(type: DataSourceType) {
  if (type === "mysql") {
    return "database()";
  }

  return type === "mssql" ? "dbo" : "public";
}

export async function testConnectionStringForType(
  type: DataSourceType,
  connectionString: string,
) {
  if (type === "mysql") {
    return testMysqlConnectionString(connectionString);
  }

  if (type === "mssql") {
    return testMssqlConnectionString(connectionString);
  }

  return testPostgresConnectionString(connectionString);
}

export async function testDataSourceConnection(dataSource: DataSource) {
  if (dataSource.type === "mysql") {
    return testMysqlConnection(dataSource);
  }

  if (dataSource.type === "mssql") {
    return testMssqlConnection(dataSource);
  }

  return testPostgresConnection(dataSource);
}

export async function introspectSchemaFromConnectionStringForType(
  type: DataSourceType,
  connectionString: string,
) {
  if (type === "mysql") {
    return introspectMysqlSchemaFromConnectionString(connectionString);
  }

  if (type === "mssql") {
    return introspectMssqlSchemaFromConnectionString(connectionString);
  }

  return introspectPostgresSchemaFromConnectionString(connectionString);
}

export async function introspectDataSourceSchema(dataSource: DataSource) {
  if (dataSource.type === "mysql") {
    return introspectMysqlSchema(dataSource);
  }

  if (dataSource.type === "mssql") {
    return introspectMssqlSchema(dataSource);
  }

  return introspectPostgresSchema(dataSource);
}

export function buildSchemaMarkdownForType(input: {
  type: DataSourceType;
  schemaVersion: string;
  columns: SchemaIntrospection["columns"];
  joins: SchemaIntrospection["joins"];
}) {
  const common = {
    columns: input.columns,
    defaultSchema: defaultSchemaForDataSourceType(input.type),
    joins: input.joins,
    schemaVersion: input.schemaVersion,
  };

  if (input.type === "mysql") {
    return buildMysqlSchemaMarkdown(common);
  }

  if (input.type === "mssql") {
    return buildMssqlSchemaMarkdown(common);
  }

  return buildPostgresSchemaMarkdown(common);
}

export async function executeReportForDataSource(input: {
  report: Report;
  dataSource: DataSource;
  parameters: Record<string, unknown>;
  page: number;
  pageSize: number;
  maxRows?: number;
  statementTimeoutMs?: number;
}) {
  if (input.dataSource.type === "mysql") {
    return executeMysqlReport(input);
  }

  if (input.dataSource.type === "mssql") {
    return executeMssqlReport(input);
  }

  if (input.dataSource.type === "postgres") {
    return executePostgresReport(input);
  }

  throw badRequest("Tipo de fonte nao suportado.");
}
