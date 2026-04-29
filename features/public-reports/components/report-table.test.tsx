import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReportTable } from "./report-table";

describe("ReportTable", () => {
  it("renders formatted rows and null placeholders", () => {
    render(
      <ReportTable
        result={{
          columns: [
            {
              name: "cliente",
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

    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Sim")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
