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
});
