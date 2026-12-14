import type { ReportColumn } from "@/features/report-runner/types";

/**
 * Células de texto que começam com = + - @ são interpretadas como fórmula pelo
 * Excel/Sheets (CSV injection). Prefixar com apóstrofo neutraliza, mas só para
 * strings — números negativos de verdade continuam números.
 */
function neutralizeFormula(text: string) {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function cellToText(value: unknown, semantic?: string): string {
  if (value == null) {
    return "";
  }
  if (value instanceof Date) {
    const iso = value.toISOString();

    return semantic === "date" ? iso.slice(0, 10) : iso;
  }
  if (semantic === "date" && typeof value === "string") {
    return value.slice(0, 10);
  }
  if (typeof value === "number" || typeof value === "bigint") {
    return String(value);
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "object") {
    return neutralizeFormula(JSON.stringify(value));
  }

  return neutralizeFormula(String(value));
}

function escapeCell(text: string) {
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function titleize(name: string) {
  return name.replace(/[_-]+/g, " ").trim();
}

export function toCsv(
  columns: (Pick<ReportColumn, "name" | "label"> & { semantic?: string })[],
  rows: Record<string, unknown>[],
) {
  const header = columns
    .map((column) => escapeCell(column.label || titleize(column.name)))
    .join(",");
  const lines = rows.map((row) =>
    columns
      .map((column) =>
        escapeCell(cellToText(row[column.name], column.semantic)),
      )
      .join(","),
  );

  /** BOM para o Excel reconhecer UTF-8 (acentos). */
  return `﻿${[header, ...lines].join("\r\n")}\r\n`;
}
