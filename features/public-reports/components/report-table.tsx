"use client";

import { useMemo, useState } from "react";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Table2,
} from "lucide-react";

import { ReportChart } from "@/features/public-reports/components/report-chart";
import {
  buildChartItems,
  numericColumns,
  pickChartSpec,
} from "@/features/public-reports/lib/chart";
import type { ReportQueryResult } from "@/features/report-runner/types";
import type { ReportColumn } from "@/features/report-runner/types";
import { SearchInput } from "@/features/shared/components/ui";
import { cn } from "@/features/shared/lib/class-names";

function titleizeColumn(name: string) {
  return name
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/**
 * Coluna `date` é um dia de calendário: o servidor serializa como meia-noite
 * UTC, então formatar no fuso do navegador (ex.: BRT, UTC-3) mostrava o dia
 * anterior. Por isso a formatação é feita em UTC.
 */
export function formatDate(value: unknown, dateStyle: "short" | "medium") {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle,
    timeZone: "UTC",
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

type SortState = { column: string; direction: "asc" | "desc" } | null;

function compareValues(a: unknown, b: unknown, column: ReportColumn) {
  if (a == null && b == null) {
    return 0;
  }
  if (a == null) {
    return 1;
  }
  if (b == null) {
    return -1;
  }

  if (column.semantic === "integer" || column.semantic === "decimal") {
    return Number(a) - Number(b);
  }
  if (column.semantic === "date" || column.semantic === "datetime") {
    return new Date(String(a)).getTime() - new Date(String(b)).getTime();
  }

  return String(a).localeCompare(String(b), "pt-BR", {
    numeric: true,
    sensitivity: "base",
  });
}

export function ReportTable({
  result,
  searchable = true,
}: {
  result: ReportQueryResult;
  searchable?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState>(null);
  const [view, setView] = useState<"table" | "chart">("table");
  const [metric, setMetric] = useState<string | undefined>();
  const chartSpec = useMemo(
    () => pickChartSpec(result.columns, metric),
    [result.columns, metric],
  );
  const metrics = useMemo(
    () => numericColumns(result.columns),
    [result.columns],
  );

  const visibleRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    let rows = result.rows;

    if (term) {
      rows = rows.filter((row) =>
        result.columns.some((column) =>
          formatValue(row[column.name], column)
            .toLocaleLowerCase("pt-BR")
            .includes(term),
        ),
      );
    }

    if (sort) {
      const column = result.columns.find((item) => item.name === sort.column);
      if (column) {
        const factor = sort.direction === "asc" ? 1 : -1;
        rows = [...rows].sort((left, right) => {
          const aNull = left[column.name] == null;
          const bNull = right[column.name] == null;
          /** Nulos ficam sempre no fim, qualquer que seja a direção. */
          if (aNull || bNull) {
            return compareValues(left[column.name], right[column.name], column);
          }
          return (
            factor *
            compareValues(left[column.name], right[column.name], column)
          );
        });
      }
    }

    return rows;
  }, [result.rows, result.columns, search, sort]);

  function toggleSort(name: string) {
    setSort((current) => {
      if (current?.column !== name) {
        return { column: name, direction: "asc" };
      }
      return current.direction === "asc"
        ? { column: name, direction: "desc" }
        : null;
    });
  }

  const filtering = search.trim() !== "";

  return (
    <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white">
      {searchable && result.rows.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-3">
          <div className="w-full sm:max-w-xs">
            <SearchInput
              aria-label="Buscar nas linhas carregadas"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar nas linhas carregadas"
              value={search}
            />
          </div>
          <div className="flex items-center gap-3">
            {filtering ? (
              <p
                aria-live="polite"
                className="text-xs text-[var(--rs-ink-muted)]"
              >
                {visibleRows.length} de {result.rows.length} linhas
              </p>
            ) : null}
            {chartSpec && view === "chart" && metrics.length > 1 ? (
              <select
                aria-label="Métrica do gráfico"
                className="h-9 rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white px-2 text-xs font-semibold text-[var(--rs-ink)]"
                onChange={(event) => setMetric(event.target.value)}
                value={chartSpec.valueColumn.name}
              >
                {metrics.map((column) => (
                  <option key={column.name} value={column.name}>
                    {column.label || titleizeColumn(column.name)}
                  </option>
                ))}
              </select>
            ) : null}
            {chartSpec ? (
              <div
                aria-label="Modo de exibição"
                className="inline-flex rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white p-0.5"
                role="group"
              >
                {(
                  [
                    ["table", "Tabela", Table2],
                    ["chart", "Gráfico", BarChart3],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    aria-pressed={view === id}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-[5px] px-2.5 text-xs font-semibold transition",
                      view === id
                        ? "bg-[var(--rs-primary-soft)] text-[var(--rs-primary-ink)]"
                        : "text-[var(--rs-ink-muted)] hover:text-[var(--rs-ink)]",
                    )}
                    key={id}
                    onClick={() => setView(id)}
                    type="button"
                  >
                    <Icon aria-hidden className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      {view === "chart" && chartSpec ? (
        <ReportChart
          formatValue={(value) => formatValue(value, chartSpec.valueColumn)}
          items={buildChartItems(visibleRows, chartSpec, (value) =>
            formatValue(value, chartSpec.labelColumn),
          )}
          title={`${chartSpec.valueColumn.label || titleizeColumn(chartSpec.valueColumn.name)} por ${(chartSpec.labelColumn.label || titleizeColumn(chartSpec.labelColumn.name)).toLowerCase()}`}
        />
      ) : null}
      {view === "table" || !chartSpec ? (
        <ul className="divide-y divide-[var(--rs-border)] md:hidden">
          {visibleRows.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-[var(--rs-ink-muted)]">
              {filtering
                ? "Nenhuma linha corresponde à busca."
                : "Nenhum dado encontrado."}
            </li>
          ) : (
            visibleRows.map((row, index) => (
              <li className="space-y-1.5 px-4 py-3.5" key={index}>
                {result.columns.map((column) => (
                  <div
                    className="flex items-baseline justify-between gap-4 text-sm"
                    key={column.name}
                  >
                    <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--rs-ink-muted)]">
                      {column.label || titleizeColumn(column.name)}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 break-words text-right text-[var(--rs-ink)]",
                        (column.semantic === "integer" ||
                          column.semantic === "decimal") &&
                          "tabular-nums",
                      )}
                    >
                      {formatValue(row[column.name], column)}
                    </span>
                  </div>
                ))}
              </li>
            ))
          )}
        </ul>
      ) : null}
      <div
        className={cn(
          "max-h-[70vh] overflow-auto",
          view === "chart" && chartSpec ? "hidden" : "hidden md:block",
        )}
      >
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--rs-surface-muted)] text-xs uppercase tracking-[0.08em] text-[var(--rs-ink-muted)]">
            <tr>
              {result.columns.map((column) => {
                const active = sort?.column === column.name;
                const SortIcon = !active
                  ? ArrowUpDown
                  : sort.direction === "asc"
                    ? ArrowUp
                    : ArrowDown;

                return (
                  <th
                    aria-sort={
                      active
                        ? sort.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    className="whitespace-nowrap p-0 font-semibold"
                    key={column.name}
                    scope="col"
                  >
                    <button
                      className={cn(
                        "flex w-full items-center gap-1.5 px-4 py-3 uppercase tracking-[0.08em] transition hover:text-[var(--rs-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--rs-focus)]",
                        cellAlign(column) === "text-left"
                          ? "justify-start"
                          : "justify-end",
                        active && "text-[var(--rs-ink)]",
                      )}
                      onClick={() => toggleSort(column.name)}
                      type="button"
                    >
                      {column.label || titleizeColumn(column.name)}
                      <SortIcon
                        aria-hidden
                        className={cn("h-3 w-3", !active && "opacity-40")}
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rs-border)]">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-10 text-center text-[var(--rs-ink-muted)]"
                  colSpan={Math.max(result.columns.length, 1)}
                >
                  {filtering
                    ? "Nenhuma linha corresponde à busca."
                    : "Nenhum dado encontrado."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, index) => (
                <tr className="hover:bg-[var(--rs-surface-muted)]" key={index}>
                  {result.columns.map((column) => (
                    <td
                      className={cn(
                        "max-w-[28rem] px-4 py-3 align-top text-[var(--rs-ink)]",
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
