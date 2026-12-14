import { describe, expect, it } from "vitest";

import { assignUniqueParamNames, columnKey } from "./filter-columns";

describe("assignUniqueParamNames", () => {
  it("creates unique param names for same column names in different tables", () => {
    const payloads = assignUniqueParamNames([
      {
        tableSchema: "public",
        tableName: "clientes",
        columnName: "id",
        dataType: "bigint",
      },
      {
        tableSchema: "public",
        tableName: "pedidos",
        columnName: "id",
        dataType: "bigint",
      },
    ]);
    expect(payloads.map((p) => p.paramName)).toEqual([
      "clientes_id",
      "pedidos_id",
    ]);
  });
});

describe("columnKey", () => {
  it("builds stable keys", () => {
    expect(
      columnKey({
        tableSchema: "public",
        tableName: "a",
        columnName: "b",
        dataType: "text",
      }),
    ).toBe("public.a.b");
  });
});
