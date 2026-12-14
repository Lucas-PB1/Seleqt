import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReportTable, formatDate } from "./report-table";

describe("ReportTable", () => {
  it("renders formatted rows and null placeholders", () => {
    render(
      <ReportTable
        result={{
          columns: [
            {
              name: "cliente",
              label: "Cliente",
              dbType: "TEXT",
              semantic: "text",
              nullable: false,
            },
            {
              name: "ativo",
              dbType: "BOOL",
              semantic: "boolean",
              nullable: false,
            },
            {
              name: "observacao",
              dbType: "TEXT",
              semantic: "text",
              nullable: true,
            },
          ],
          rows: [{ cliente: "Acme", ativo: true, observacao: null }],
          pageInfo: {
            page: 1,
            pageSize: 50,
            maxRows: 1000,
            returnedRows: 1,
            hasMore: false,
          },
        }}
      />,
    );

    expect(
      screen.getByRole("columnheader", { name: "Cliente" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("Acme"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("Sim"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("—"),
    ).toBeInTheDocument();
  });

  it("renders semantic number formatting", () => {
    render(
      <ReportTable
        result={{
          columns: [
            {
              name: "total",
              label: "Total",
              dbType: "NUMERIC",
              semantic: "decimal",
              nullable: false,
              format: "currency:BRL",
            },
          ],
          rows: [{ total: 1234.5 }],
          pageInfo: {
            page: 1,
            pageSize: 50,
            maxRows: 1000,
            returnedRows: 1,
            hasMore: false,
          },
        }}
      />,
    );

    expect(
      screen.getByRole("columnheader", { name: "Total" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText(
        (content) => content.replace(/\s/g, " ") === "R$ 1.234,50",
      ),
    ).toBeInTheDocument();
  });
});

describe("formatDate", () => {
  it("keeps the calendar day regardless of the viewer timezone", () => {
    expect(formatDate("2024-01-15T00:00:00.000Z", "short")).toBe("15/01/2024");
  });
});
