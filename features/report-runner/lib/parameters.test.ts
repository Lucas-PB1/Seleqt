import { describe, expect, it } from "vitest";

import { validateReportParameters } from "./parameters";

describe("validateReportParameters", () => {
  it("coerces typed report parameters", () => {
    expect(
      validateReportParameters(
        [
          { name: "inicio", type: "date", required: true },
          { name: "valor", type: "number", required: true },
          { name: "ativo", type: "boolean", required: true },
        ],
        {
          inicio: "2026-04-29",
          valor: "42.5",
          ativo: "true",
        },
      ),
    ).toEqual({
      inicio: "2026-04-29",
      valor: 42.5,
      ativo: true,
    });
  });

  it("rejects missing required parameters", () => {
    expect(() =>
      validateReportParameters(
        [{ name: "inicio", type: "date", required: true }],
        {},
      ),
    ).toThrow(/obrigatorio/);
  });
});
