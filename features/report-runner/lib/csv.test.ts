import { describe, expect, it } from "vitest";

import { toCsv } from "./csv";

describe("toCsv", () => {
  const columns = [{ name: "nome" }, { name: "valor", label: "Valor total" }];

  it("writes header, rows, BOM and escapes quotes/commas/newlines", () => {
    const csv = toCsv(columns, [
      { nome: 'Ana "A", Silva', valor: 10.5 },
      { nome: "linha\nquebrada", valor: null },
    ]);

    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("nome,Valor total\r\n");
    expect(csv).toContain('"Ana ""A"", Silva",10.5\r\n');
    expect(csv).toContain('"linha\nquebrada",\r\n');
  });

  it("neutralizes spreadsheet formulas in text but keeps real negatives", () => {
    const csv = toCsv(columns, [{ nome: '=HYPERLINK("x")', valor: -5 }]);

    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain(",-5\r\n");
  });
});

describe("toCsv dates", () => {
  it("writes date columns without time", () => {
    const csv = toCsv(
      [{ name: "dia", semantic: "date" }],
      [{ dia: "2024-01-15T00:00:00.000Z" }],
    );

    expect(csv).toContain("\r\n2024-01-15\r\n");
  });
});
