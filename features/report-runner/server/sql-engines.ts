import "server-only";

import type {
  DataSource,
  DataSourceType,
} from "@/features/data-sources/types";
import {
  buildMysqlSchemaMarkdown,
  buildPostgresSchemaMarkdown,
} from "@/features/report-runner/lib/schema-markdown";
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
  mysql: "MySQL",
  postgres: "Postgres",
};

export function defaultSchemaForDataSourceType(type: DataSourceType) {
  return type === "mysql" ? "database()" : "public";
}

export async function testConnectionStringForType(
  type: DataSourceType,
  connectionString: string,
) {
  if (type === "mysql") {
    return testMysqlConnectionString(connectionString);
  }

  return testPostgresConnectionString(connectionString);
}

export async function testDataSourceConnection(dataSource: DataSource) {
  if (dataSource.type === "mysql") {
    return testMysqlConnection(dataSource);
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

  return introspectPostgresSchemaFromConnectionString(connectionString);
}

export async function introspectDataSourceSchema(dataSource: DataSource) {
  if (dataSource.type === "mysql") {
    return introspectMysqlSchema(dataSource);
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

  if (input.dataSource.type === "postgres") {
    return executePostgresReport(input);
  }

  throw badRequest("Tipo de fonte nao suportado.");
}
