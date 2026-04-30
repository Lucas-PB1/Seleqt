import type { ReportQueryResult } from "@/features/report-runner/types";
import type { ReportColumn } from "@/features/report-runner/types";
import { cn } from "@/features/shared/lib/class-names";

function titleizeColumn(name: string) {
  return name
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: unknown, dateStyle: "short" | "medium") {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle,
  }).format(date);
}

function formatDateTime(value: unknown) {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

function formatNumber(value: unknown, column: ReportColumn) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) {
    return String(value);
  }

  if (column.format?.startsWith("currency:")) {
    const currency = column.format.split(":")[1] || "BRL";
    return new Intl.NumberFormat("pt-BR", {
      currency,
      style: "currency",
    }).format(number);
  }

  if (column.format === "percent") {
    return new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: 2,
      style: "percent",
    }).format(number);
  }

  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: column.semantic === "integer" ? 0 : 2,
  }).format(number);
}

function formatValue(value: unknown, column: ReportColumn) {
  if (value == null) {
    return "—";
  }

  if (column.semantic === "date") {
    return formatDate(value, "short");
  }

  if (column.semantic === "datetime" || value instanceof Date) {
    return formatDateTime(value);
  }

  if (typeof value === "boolean") {
    return value ? "Sim" : "Não";
  }

  if (column.semantic === "boolean") {
    if (value === "true" || value === "1") {
      return "Sim";
    }
    if (value === "false" || value === "0") {
      return "Não";
    }
  }

  if (column.semantic === "integer" || column.semantic === "decimal") {
    return formatNumber(value, column);
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function cellAlign(column: ReportColumn) {
  if (column.semantic === "integer" || column.semantic === "decimal") {
    return "text-right tabular-nums";
  }
  if (column.semantic === "boolean") {
    return "text-center";
  }
  return "text-left";
}

export function ReportTable({ result }: { result: ReportQueryResult }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--hd-border)] bg-white">
      <div className="max-h-[70vh] overflow-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--hd-surface-muted)] text-xs uppercase tracking-[0.08em] text-[var(--hd-ink-muted)]">
            <tr>
              {result.columns.map((column) => (
                <th
                  className={cn(
                    "whitespace-nowrap px-4 py-3 font-semibold",
                    cellAlign(column),
                  )}
                  key={column.name}
                  scope="col"
                >
                  {column.label || titleizeColumn(column.name)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hd-border)]">
            {result.rows.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-10 text-center text-[var(--hd-ink-muted)]"
                  colSpan={Math.max(result.columns.length, 1)}
                >
                  Nenhum dado encontrado.
                </td>
              </tr>
            ) : (
              result.rows.map((row, index) => (
                <tr className="hover:bg-[var(--hd-surface-muted)]" key={index}>
                  {result.columns.map((column) => (
                    <td
                      className={cn(
                        "max-w-[28rem] px-4 py-3 align-top text-[var(--hd-ink)]",
                        cellAlign(column),
                        column.semantic === "json"
                          ? "whitespace-pre-wrap font-mono text-xs"
                          : "whitespace-nowrap",
                      )}
                      key={column.name}
                    >
                      {formatValue(row[column.name], column)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
