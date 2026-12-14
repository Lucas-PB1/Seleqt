import type { ReportColumn } from "@/features/report-runner/types";
import type { Report } from "@/features/reports/types";

export function applyColumnPresentation(
  columns: ReportColumn[],
  report: Report,
): ReportColumn[] {
  return columns.map((column) => {
    const presentation = report.columnPresentation?.[column.name];

    if (!presentation) {
      return column;
    }

    const label = presentation.headerLabel?.trim();
    const format = presentation.format?.trim();

    return {
      ...column,
      label: label ? label : undefined,
      semantic: presentation.semantic ?? column.semantic,
      format: format ? format : undefined,
    };
  });
}
