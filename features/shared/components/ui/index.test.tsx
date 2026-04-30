import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable, EmptyState } from ".";

describe("shared UI states", () => {
  it("renders data table empty state", () => {
    render(
      <DataTable
        columns={[
          {
            key: "name",
            header: "Nome",
            render: (row: { name: string }) => row.name,
          },
        ]}
        empty="Nada por aqui"
        getRowKey={(row) => row.name}
        rows={[]}
      />,
    );

    expect(screen.getByText("Nada por aqui")).toBeInTheDocument();
  });

  it("renders reusable empty state content", () => {
    render(<EmptyState title="Sem registros" description="Crie o primeiro." />);

    expect(screen.getByText("Sem registros")).toBeInTheDocument();
    expect(screen.getByText("Crie o primeiro.")).toBeInTheDocument();
  });
});
