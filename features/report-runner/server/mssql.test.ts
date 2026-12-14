import { describe, expect, it } from "vitest";

import { validateConnectionUrlForType } from "@/features/data-sources/lib/validation";

import { mssqlConfigFromConnectionString } from "./mssql";

describe("SQL Server connection", () => {
  it("parses a sqlserver:// URL, decoding credentials", () => {
    const config = mssqlConfigFromConnectionString(
      "sqlserver://sa:p%40ss@db.local:1444/vendas?encrypt=false&trustServerCertificate=true",
      { max: 2, requestTimeout: 9_000 },
    );

    expect(config).toMatchObject({
      server: "db.local",
      port: 1444,
      user: "sa",
      password: "p@ss",
      database: "vendas",
      requestTimeout: 9_000,
    });
    expect(config.options).toMatchObject({
      encrypt: false,
      trustServerCertificate: true,
    });
  });

  it("defaults to encrypted connections on port 1433", () => {
    const config = mssqlConfigFromConnectionString("mssql://u:p@host/db", {
      max: 1,
      requestTimeout: 1,
    });

    expect(config.port).toBe(1433);
    expect(config.options).toMatchObject({ encrypt: true });
  });

  it("validates protocols per engine", () => {
    expect(validateConnectionUrlForType("mssql", "sqlserver://u:p@h/db")).toBe(
      null,
    );
    expect(
      validateConnectionUrlForType("mssql", "postgres://u:p@h/db"),
    ).toMatch(/SQL Server/);
    expect(validateConnectionUrlForType("mysql", "mariadb://u:p@h/db")).toBe(
      null,
    );
  });
});
