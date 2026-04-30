"use client";

import { useEffect, useMemo, useState } from "react";

import {
  columnKey,
  type SchemaColumnPick,
} from "@/features/ai-sql/lib/filter-columns";
import type { ReportParameterDefinition } from "@/features/reports/types";

type AiState =
  | { status: "idle" }
  | { status: "loading"; mode: "full" | "wire" }
  | {
      status: "success";
      sql: string;
      assumptions: string[];
      parameterDefinitions?: ReportParameterDefinition[];
    }
  | { status: "error"; message: string };

type ApiColumn = SchemaColumnPick;

type AiSqlPanelProps = {
  dataSourceId: string;
  /** Lista colunas da fonte + encaixar filtros com Gemini (substitui editar JSON à mão). */
  filterAssistant?: boolean;
};

export function AiSqlPanel({
  dataSourceId,
  filterAssistant = false,
}: AiSqlPanelProps) {
  const [prompt, setPrompt] = useState("");
  const [state, setState] = useState<AiState>({ status: "idle" });

  const [columns, setColumns] = useState<ApiColumn[]>([]);
  const [columnsLoad, setColumnsLoad] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [columnSearch, setColumnSearch] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!filterAssistant) {
      return;
    }

    let cancelled = false;
    setColumnsLoad("loading");

    void (async () => {
      try {
        const response = await fetch(
          `/api/admin/data-sources/${dataSourceId}/columns`,
        );
        const data = (await response.json()) as
          | { columns?: ApiColumn[] }
          | { error?: { message?: string } };

        if (!response.ok || !data || !("columns" in data) || !data.columns) {
          throw new Error(
            "error" in data && data.error?.message
              ? data.error.message
              : "Nao foi possivel carregar colunas.",
          );
        }

        if (!cancelled) {
          setColumns(data.columns);
          setColumnsLoad("idle");
        }
      } catch {
        if (!cancelled) {
          setColumnsLoad("error");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dataSourceId, filterAssistant]);

  const columnByKey = useMemo(() => {
    const map = new Map<string, ApiColumn>();
    for (const column of columns) {
      map.set(columnKey(column), column);
    }
    return map;
  }, [columns]);

  const filteredColumns = useMemo(() => {
    const query = columnSearch.trim().toLowerCase();
    if (!query) {
      return columns;
    }

    return columns.filter((column) => {
      const haystack = `${column.tableSchema}.${column.tableName}.${column.columnName} ${column.dataType}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [columns, columnSearch]);

  const grouped = useMemo(() => {
    const groups = new Map<string, ApiColumn[]>();
    for (const column of filteredColumns) {
      const groupKey = `${column.tableSchema}.${column.tableName}`;
      const list = groups.get(groupKey) ?? [];
      list.push(column);
      groups.set(groupKey, list);
    }

    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filteredColumns]);

  function readCurrentSql() {
    return (
      document.querySelector<HTMLTextAreaElement>('textarea[name="sql"]')?.value ??
      ""
    );
  }

  function setFormFieldValue(name: string, value: string) {
    const field = document.querySelector<
      HTMLTextAreaElement | HTMLInputElement
    >(`textarea[name="${name}"], input[name="${name}"]`);
    if (!field) {
      return;
    }
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function toggleColumn(col: ApiColumn) {
    const key = columnKey(col);
    setSelectedKeys((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  async function suggestSql() {
    setState({ status: "loading", mode: "full" });
    const response = await fetch("/api/admin/ai/sql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dataSourceId,
        prompt,
      }),
    });
    const data = (await response.json()) as
      | {
          sql: string;
          assumptions: string[];
          parameterDefinitions?: ReportParameterDefinition[];
        }
      | { error?: { message?: string } };

    if (!response.ok || !("sql" in data)) {
      setState({
        status: "error",
        message:
          "error" in data && data.error?.message
            ? data.error.message
            : "Nao foi possivel sugerir SQL.",
      });
      return;
    }

    setState({
      status: "success",
      sql: data.sql,
      assumptions: data.assumptions,
      parameterDefinitions: data.parameterDefinitions,
    });
  }

  async function wireFiltersFromColumns() {
    const filterColumns: SchemaColumnPick[] = [];
    for (const key of selectedKeys) {
      const column = columnByKey.get(key);
      if (column) {
        filterColumns.push(column);
      }
    }

    setState({ status: "loading", mode: "wire" });
    const currentSql = readCurrentSql();
    const response = await fetch("/api/admin/ai/sql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dataSourceId,
        mode: "wire_filters",
        prompt: "",
        currentSql,
        filterColumns,
      }),
    });
    const data = (await response.json()) as
      | {
          sql: string;
          assumptions: string[];
          parameterDefinitions?: ReportParameterDefinition[];
        }
      | { error?: { message?: string } };

    if (!response.ok || !("sql" in data)) {
      setState({
        status: "error",
        message:
          "error" in data && data.error?.message
            ? data.error.message
            : "Nao foi possivel ajustar a SQL.",
      });
      return;
    }

    setState({
      status: "success",
      sql: data.sql,
      assumptions: data.assumptions,
      parameterDefinitions: data.parameterDefinitions,
    });
  }

  function applySql() {
    if (state.status !== "success") {
      return;
    }

    setFormFieldValue("sql", state.sql);
    if (state.parameterDefinitions && state.parameterDefinitions.length > 0) {
      setFormFieldValue(
        "parameterDefinitions",
        JSON.stringify(state.parameterDefinitions),
      );
    }
  }

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Gemini
        </p>
        <h2 className="mt-2 text-lg font-semibold text-zinc-950">
          Sugerir SQL
        </h2>
      </div>
      <div className="mt-4 space-y-3">
        <textarea
          className="min-h-24 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ex.: listar receita mensal por cliente nos ultimos 12 meses"
          value={prompt}
        />
        <button
          className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:bg-zinc-400"
          disabled={state.status === "loading" || prompt.trim().length < 8}
          onClick={suggestSql}
          type="button"
        >
          {state.status === "loading" && state.mode === "full"
            ? "Gerando..."
            : "Gerar rascunho"}
        </button>
      </div>

      {filterAssistant ? (
        <div className="mt-8 border-t border-zinc-100 pt-6">
          <h3 className="text-base font-semibold text-zinc-950">
            Filtros por coluna (substitui o JSON manual)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600">
            Marque as colunas em que o visitante poderá filtrar. O Gemini ajusta a SQL e preenche o
            campo <strong>Parâmetros JSON</strong> ao aplicar.
          </p>

          {columnsLoad === "loading" ? (
            <p className="mt-3 text-sm text-zinc-500">A carregar colunas…</p>
          ) : null}
          {columnsLoad === "error" ? (
            <p className="mt-3 text-sm text-red-600">
              Não foi possível listar colunas. Confirme a fonte e o schema.
            </p>
          ) : null}

          {columnsLoad === "idle" && columns.length > 0 ? (
            <>
              <label className="mt-3 block">
                <span className="sr-only">Procurar coluna</span>
                <input
                  className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  onChange={(event) => setColumnSearch(event.target.value)}
                  placeholder="Filtrar lista por tabela ou nome da coluna…"
                  type="search"
                  value={columnSearch}
                />
              </label>
              <div className="mt-3 max-h-72 overflow-y-auto rounded-md border border-zinc-200 bg-zinc-50/80 p-2">
                {grouped.length === 0 ? (
                  <p className="px-2 py-4 text-center text-sm text-zinc-500">
                    Nenhuma coluna corresponde à pesquisa.
                  </p>
                ) : (
                  grouped.map(([groupKey, rows]) => (
                    <div className="mb-4 last:mb-0" key={groupKey}>
                      <p className="sticky top-0 bg-zinc-50/95 px-2 py-1 font-mono text-xs font-semibold text-zinc-700">
                        {groupKey}
                      </p>
                      <ul className="mt-1 space-y-1">
                        {rows.map((column) => {
                          const key = columnKey(column);
                          const id = `col-${key.replace(/\./g, "-")}`;
                          return (
                            <li key={key}>
                              <label
                                className="flex cursor-pointer items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-white"
                                htmlFor={id}
                              >
                                <input
                                  checked={selectedKeys.has(key)}
                                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-emerald-700 focus:ring-emerald-600"
                                  id={id}
                                  onChange={() => toggleColumn(column)}
                                  type="checkbox"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="font-mono text-xs text-zinc-900">
                                    {column.columnName}
                                  </span>
                                  <span className="block text-xs text-zinc-500">
                                    {column.dataType}
                                  </span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))
                )}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {selectedKeys.size} coluna(s) selecionada(s)
              </p>
              <button
                className="mt-3 rounded-md border border-emerald-700 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-50"
                disabled={
                  state.status === "loading" ||
                  selectedKeys.size === 0 ||
                  readCurrentSql().trim().length < 8
                }
                onClick={wireFiltersFromColumns}
                title={
                  readCurrentSql().trim().length < 8
                    ? "Escreva SQL no campo acima primeiro"
                    : undefined
                }
                type="button"
              >
                {state.status === "loading" && state.mode === "wire"
                  ? "Ajustando SQL e parâmetros..."
                  : "Gemini: aplicar filtros à SQL e aos parâmetros"}
              </button>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {state.status === "error" ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.message}
          </p>
        ) : null}
        {state.status === "success" ? (
          <div className="space-y-3">
            <pre className="overflow-auto rounded-md bg-zinc-950 p-4 text-sm text-zinc-100">
              <code>{state.sql}</code>
            </pre>
            {state.assumptions.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-600">
                {state.assumptions.map((assumption) => (
                  <li key={assumption}>{assumption}</li>
                ))}
              </ul>
            ) : null}
            {state.parameterDefinitions &&
            state.parameterDefinitions.length > 0 ? (
              <p className="text-xs text-zinc-500">
                Ao aplicar, o campo <strong>Parâmetros JSON</strong> é preenchido automaticamente.
              </p>
            ) : null}
            <button
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100"
              onClick={applySql}
              type="button"
            >
              Aplicar ao editor (SQL
              {state.parameterDefinitions?.length ? " + parâmetros" : ""})
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
