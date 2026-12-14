import type { DataSourceType } from "@/features/data-sources/types";

type SchemaColumn = {
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
};

type SchemaJoin = {
  table_schema: string;
  table_name: string;
  column_name: string;
  foreign_table_schema: string;
  foreign_table_name: string;
  foreign_column_name: string;
};

type BuildSchemaMarkdownInput = {
  engine: DataSourceType;
  schemaVersion: string;
  defaultSchema: string;
  columns: SchemaColumn[];
  joins: SchemaJoin[];
};

export function buildSqlSchemaMarkdown(input: BuildSchemaMarkdownInput) {
  const lines = [
    "---",
    `engine: ${input.engine}`,
    `schemaVersion: ${input.schemaVersion}`,
    `defaultSchema: ${input.defaultSchema}`,
    "---",
    "",
  ];
  const tables = new Map<string, SchemaColumn[]>();

  for (const column of input.columns) {
    const key = `${column.table_schema}.${column.table_name}`;
    tables.set(key, [...(tables.get(key) ?? []), column]);
  }

  for (const [table, columns] of tables) {
    lines.push(`## ${table}`, "");
    lines.push("| Coluna | Tipo | Nullable | Descricao |");
    lines.push("| --- | --- | --- | --- |");

    for (const column of columns) {
      lines.push(
        `| ${column.column_name} | ${column.data_type} | ${column.is_nullable === "YES" ? "sim" : "nao"} | |`,
      );
    }

    lines.push("");
  }

  if (input.joins.length > 0) {
    lines.push("## JOINs", "");

    for (const join of input.joins) {
      lines.push(
        `- ${join.table_schema}.${join.table_name}.${join.column_name} -> ${join.foreign_table_schema}.${join.foreign_table_name}.${join.foreign_column_name}`,
      );
    }
  }

  return `${lines.join("\n").trim()}\n`;
}

export function buildPostgresSchemaMarkdown(
  input: Omit<BuildSchemaMarkdownInput, "engine">,
) {
  return buildSqlSchemaMarkdown({ ...input, engine: "postgres" });
}

export function buildMysqlSchemaMarkdown(
  input: Omit<BuildSchemaMarkdownInput, "engine">,
) {
  return buildSqlSchemaMarkdown({ ...input, engine: "mysql" });
}

export function buildMssqlSchemaMarkdown(
  input: Omit<BuildSchemaMarkdownInput, "engine">,
) {
  return buildSqlSchemaMarkdown({ ...input, engine: "mssql" });
}
