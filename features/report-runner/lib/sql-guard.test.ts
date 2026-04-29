import { describe, expect, it } from "vitest";

import {
  assertReadOnlySelectSql,
  compileNamedParameters,
  wrapWithPagination,
} from "./sql-guard";

describe("sql guard", () => {
  it("accepts a single select", () => {
    expect(assertReadOnlySelectSql("select * from clientes;")).toBe(
      "select * from clientes",
    );
  });

  it("rejects writes and multi statements", () => {
    expect(() => assertReadOnlySelectSql("delete from clientes")).toThrow(
      /SELECT/,
    );
    expect(() => assertReadOnlySelectSql("select 1; select 2")).toThrow(
      /Apenas uma/,
    );
  });

  it("compiles named parameters to positional binds", () => {
    const compiled = compileNamedParameters(
      "select * from vendas where cliente_id = :clienteId and status = :status or status = :status",
      {
        clienteId: 10,
        status: "pago",
      },
    );

    expect(compiled.sql).toContain("$1");
    expect(compiled.sql).toContain("$2");
    expect(compiled.values).toEqual([10, "pago"]);
  });

  it("wraps SQL with stable pagination binds", () => {
    const paginated = wrapWithPagination(
      {
        sql: "select * from vendas where status = $1",
        values: ["pago"],
      },
      2,
      50,
    );

    expect(paginated.sql).toContain("limit $2 offset $3");
    expect(paginated.values).toEqual(["pago", 51, 50]);
  });
});
