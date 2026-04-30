import { describe, expect, it } from "vitest";

import {
  buildMysqlSchemaMarkdown,
  buildPostgresSchemaMarkdown,
} from "./schema-markdown";

describe("buildPostgresSchemaMarkdown", () => {
  it("renders yaml, columns and joins", () => {
    const markdown = buildPostgresSchemaMarkdown({
      schemaVersion: "v1",
      defaultSchema: "public",
      columns: [
        {
          table_schema: "public",
          table_name: "clientes",
          column_name: "id",
          data_type: "bigint",
          is_nullable: "NO",
        },
      ],
      joins: [
        {
          table_schema: "public",
          table_name: "pedidos",
          column_name: "cliente_id",
          foreign_table_schema: "public",
          foreign_table_name: "clientes",
          foreign_column_name: "id",
        },
      ],
    });

    expect(markdown).toContain("engine: postgres");
    expect(markdown).toContain("## public.clientes");
    expect(markdown).toContain("pedidos.cliente_id");
  });

  it("renders MySQL engine metadata", () => {
    const markdown = buildMysqlSchemaMarkdown({
      schemaVersion: "v1",
      defaultSchema: "database()",
      columns: [
        {
          table_schema: "dna_development",
          table_name: "users",
          column_name: "id",
          data_type: "bigint",
          is_nullable: "NO",
        },
      ],
      joins: [],
    });

    expect(markdown).toContain("engine: mysql");
    expect(markdown).toContain("## dna_development.users");
  });
});
