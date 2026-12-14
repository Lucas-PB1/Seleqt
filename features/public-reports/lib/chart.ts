import type { ReportColumn } from "@/features/report-runner/types";

export type ChartItem = { label: string; value: number };

export type ChartSpec = {
  labelColumn: ReportColumn;
  valueColumn: ReportColumn;
};

const NUMERIC = new Set(["integer", "decimal"]);

/**
 * Um relatório é "graficável" quando tem uma coluna de categoria (texto/data) e
 * ao menos uma numérica que não seja um identificador. Usa a primeira de cada.
 */
export function numericColumns(columns: ReportColumn[]) {
  return columns.filter((column) => NUMERIC.has(column.semantic));
}

export function pickChartSpec(
  columns: ReportColumn[],
  valueName?: string,
): ChartSpec | null {
  const numeric = numericColumns(columns);
  const valueColumn =
    numeric.find((column) => column.name === valueName) ?? numeric[0];
  const labelColumn = columns.find(
    (column) =>
      column !== valueColumn &&
      ["text", "date", "datetime", "boolean", "id"].includes(column.semantic),
  );

  return labelColumn && valueColumn ? { labelColumn, valueColumn } : null;
}

/** Soma por categoria (a consulta pode repetir a categoria), ordena desc e limita. */
export function buildChartItems(
  rows: Record<string, unknown>[],
  spec: ChartSpec,
  formatLabel: (value: unknown) => string,
  limit = 12,
): ChartItem[] {
  const totals = new Map<string, number>();

  for (const row of rows) {
    const value = Number(row[spec.valueColumn.name]);

    if (!Number.isFinite(value)) {
      continue;
    }

    const label = formatLabel(row[spec.labelColumn.name]);
    totals.set(label, (totals.get(label) ?? 0) + value);
  }

  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}
