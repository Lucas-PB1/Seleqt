import { describe, expect, it } from "vitest";

import {
  assertReadOnlySelectSql,
  compileNamedParameters,
  normalizeSqlAsciiQuotes,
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

  it("does not let a quoted `--` hide a second statement", () => {
    expect(() =>
      assertReadOnlySelectSql("select '--', 1; drop table clientes"),
    ).toThrow(/Apenas uma/);
    expect(() =>
      assertReadOnlySelectSql(
        "select '--' as a, 1 as b /* x */ ; delete from t",
      ),
    ).toThrow(/Apenas uma/);
  });

  it("ignores forbidden words inside strings, quotes and comments", () => {
    expect(() =>
      assertReadOnlySelectSql(
        "select 'drop; delete' as a, \"update\" from t -- insert here",
      ),
    ).not.toThrow();
  });

  it("still blocks forbidden commands in real code", () => {
    expect(() =>
      assertReadOnlySelectSql("with x as (select 1) delete from t"),
    ).toThrow(/nao permitido/);
  });

  it("compiles named parameters to positional binds", () => {
    const compiled = compileNamedParameters(
      "select * from vendas where cliente_id = :clienteId and status = :status or status = :status",
      {
        clienteId: 10,
        status: "pago",
      },
    );

    expect(compiled.sql).toContain("$1::double precision");
    expect(compiled.sql).toContain("$2::text");
    expect(compiled.values).toEqual([10, "pago"]);
  });

  it("compiles named parameters for MySQL positional binds", () => {
    const compiled = compileNamedParameters(
      "select * from vendas where cliente_id = :clienteId and status = :status or status = :status",
      {
        clienteId: 10,
        status: "pago",
      },
      undefined,
      "mysql",
    );

    expect(compiled.sql).toContain("cliente_id = ?");
    expect(compiled.sql).toContain("status = ? or status = ?");
    expect(compiled.values).toEqual([10, "pago", "pago"]);
  });

  it("nao trata :MI ou :SS dentro de literais TO_CHAR como parametros nomeados", () => {
    const sql =
      "select to_char(emitido_em, 'YYYY-MM-DD HH24:MI:SS') as t from pedidos where id = :id";
    const compiled = compileNamedParameters(sql, { id: 1 });

    expect(compiled.sql).toContain("'YYYY-MM-DD HH24:MI:SS'");
    expect(compiled.sql).not.toContain("$2");
    expect(compiled.sql).toContain("$1::double precision");
    expect(compiled.values).toEqual([1]);
  });

  it("preserva TO_CHAR e INTERVAL com literais consecutivos (sem corromper com string vazia)", () => {
    const sql =
      "SELECT TO_CHAR(emitido_em, 'YYYY-MM') AS mes, SUM(total) AS total_vendas FROM public.pedidos WHERE emitido_em >= current_date - INTERVAL '12 months' GROUP BY 1 ORDER BY 1";
    const compiled = compileNamedParameters(sql, {});

    expect(compiled.sql).toBe(sql);
    expect(compiled.values).toEqual([]);
  });

  it("normaliza aspas tipograficas (Gemini/copia) para literais Postgres serem mascarados bem", () => {
    const withUnicodeQuotes = [
      "SELECT TO_CHAR(DATE_TRUNC(\u2019month\u2019, emitido_em), \u2019YYYY-MM\u2019) AS mes,",
      "SUM(total) AS total_vendas FROM public.pedidos",
      "WHERE emitido_em >= current_date - INTERVAL \u201912 months\u2019",
      "GROUP BY DATE_TRUNC(\u2019month\u2019, emitido_em) ORDER BY mes",
    ].join(" ");

    const guarded = assertReadOnlySelectSql(withUnicodeQuotes);
    expect(guarded).toContain("'month'");
    expect(guarded).toContain("'YYYY-MM'");
    expect(normalizeSqlAsciiQuotes(withUnicodeQuotes)).toContain("'12 months'");

    const compiled = compileNamedParameters(guarded, {});
    expect(compiled.sql).toBe(guarded);
    expect(compiled.values).toEqual([]);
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

  it("wraps MySQL SQL with placeholder pagination", () => {
    const paginated = wrapWithPagination(
      {
        sql: "select * from vendas where status = ?",
        values: ["pago"],
      },
      2,
      50,
      Number.MAX_SAFE_INTEGER,
      "mysql",
    );

    expect(paginated.sql).toContain("limit ? offset ?");
    expect(paginated.values).toEqual(["pago", 51, 50]);
  });

  it("does not request rows beyond maxRows", () => {
    const paginated = wrapWithPagination(
      {
        sql: "select * from vendas",
        values: [],
      },
      5,
      50,
      200,
    );

    expect(paginated.values).toEqual([1, 200]);
  });
});

describe("sql guard - SQL Server", () => {
  it("compiles named parameters to @pN and reuses repeated names", () => {
    const compiled = compileNamedParameters(
      "select * from vendas where a = :x or b = :x and c = :y",
      { x: 1, y: "z" },
      undefined,
      "mssql",
    );

    expect(compiled.sql).toBe(
      "select * from vendas where a = @p1 or b = @p1 and c = @p2",
    );
    expect(compiled.values).toEqual([1, "z"]);
  });

  it("blocks statements that bypass a read-only transaction", () => {
    for (const sql of [
      "select * into nova from t",
      "select 1 from t; exec xp_cmdshell 'dir'",
      "select * from openrowset('x','y','z')",
    ]) {
      expect(() => assertReadOnlySelectSql(sql, "mssql")).toThrow();
    }
    expect(() =>
      assertReadOnlySelectSql("select 1 as a", "mssql"),
    ).not.toThrow();
  });
});
