import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReportQueryResult } from "@/features/report-runner/types";

import { PublicReportInfinite } from "./public-report-infinite";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
  }),
}));

class IntersectionObserverMock {
  observe = vi.fn();
  disconnect = vi.fn();
}

function makeResult(
  rows: Record<string, unknown>[],
  hasMore: boolean,
): ReportQueryResult {
  return {
    columns: [
      {
        name: "cliente",
        dbType: "TEXT",
        semantic: "text",
        nullable: false,
      },
    ],
    rows,
    pageInfo: {
      page: 1,
      pageSize: 1,
      maxRows: 10,
      returnedRows: rows.length,
      hasMore,
    },
  };
}

function renderInfinite(result: ReportQueryResult, key = "initial") {
  return render(
    <PublicReportInfinite
      description="Resumo"
      initialResult={result}
      key={key}
      parameterDefinitions={[]}
      parameterQuery={{}}
      slug="vendas"
      title="Vendas"
    />,
  );
}

describe("PublicReportInfinite", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
    vi.stubGlobal("fetch", vi.fn());
  });

  it("loads the next page and appends rows", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          result: makeResult([{ cliente: "Beta" }], false),
        }),
        { status: 200 },
      ),
    );

    renderInfinite(makeResult([{ cliente: "Acme" }], true));

    await user.click(screen.getByRole("button", { name: /carregar mais/i }));

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/public/reports/vendas?page=2&pageSize=1"),
    );
    expect(
      await within(screen.getByRole("table")).findByText("Beta"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("Acme"),
    ).toBeInTheDocument();
  });

  it("shows an error and retries loading", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: "Falhou" } }), {
          status: 500,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: makeResult([{ cliente: "Retry" }], false),
          }),
          { status: 200 },
        ),
      );

    renderInfinite(makeResult([{ cliente: "Acme" }], true));

    await user.click(screen.getByRole("button", { name: /carregar mais/i }));
    expect(await screen.findByText("Falhou")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /tentar de novo/i }));
    expect(
      await within(screen.getByRole("table")).findByText("Retry"),
    ).toBeInTheDocument();
  });

  it("resets rows when the report instance is remounted with new filters", () => {
    const { rerender } = renderInfinite(
      makeResult([{ cliente: "Acme" }], false),
      "a",
    );

    rerender(
      <PublicReportInfinite
        description="Resumo"
        initialResult={makeResult([{ cliente: "Beta" }], false)}
        key="b"
        parameterDefinitions={[]}
        parameterQuery={{ cliente: "Beta" }}
        slug="vendas"
        title="Vendas"
      />,
    );

    expect(
      within(screen.getByRole("table")).queryByText("Acme"),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("table")).getByText("Beta"),
    ).toBeInTheDocument();
  });
});
