import { describe, expect, it } from "vitest";

import { buildChartItems, pickChartSpec } from "./chart";

const col = (name: string, semantic: string) =>
  ({ name, semantic, dbType: "x", nullable: true }) as never;

describe("chart", () => {
  it("picks the first category and first numeric (non-id) column", () => {
    const spec = pickChartSpec([
      col("cliente_id", "id"),
      col("segmento", "text"),
      col("total", "decimal"),
    ]);

    expect(spec?.labelColumn.name).toBe("cliente_id");
    expect(spec?.valueColumn.name).toBe("total");
  });

  it("returns null without a numeric column", () => {
    expect(pickChartSpec([col("a", "text"), col("b", "text")])).toBeNull();
  });

  it("sums repeated categories, sorts desc and limits", () => {
    const spec = pickChartSpec([col("seg", "text"), col("v", "integer")])!;
    const items = buildChartItems(
      [
        { seg: "A", v: 1 },
        { seg: "B", v: 5 },
        { seg: "A", v: "3" },
        { seg: "C", v: null },
      ],
      spec,
      String,
      2,
    );

    expect(items).toEqual([
      { label: "B", value: 5 },
      { label: "A", value: 4 },
    ]);
  });
});
