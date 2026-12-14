"use client";

import { useEffect, useMemo, useState } from "react";

import {
  type SchemaColumnPick,
  columnKey,
} from "@/features/ai-sql/lib/filter-columns";
import type { ReportParameterDefinition } from "@/features/reports/types";
import { Alert, Button, Textarea } from "@/features/shared/components/ui";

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
  const [columnsLoad, setColumnsLoad] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [columnSearch, setColumnSearch] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    if (!filterAssistant) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        setColumnsLoad("loading");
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
      const haystack =
        `${column.tableSchema}.${column.tableName}.${column.columnName} ${column.dataType}`.toLowerCase();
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
      document.querySelector<HTMLTextAreaElement>('textarea[name="sql"]')
        ?.value ?? ""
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
    if (currentSql.trim().length < 8) {
      setState({
        status: "error",
        message: "Escreva a SQL no editor antes de aplicar filtros.",
      });
      return;
    }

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
    <section className="rs-card p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
          Gemini
        </p>
        <h2 className="mt-2 text-lg font-semibold text-[var(--rs-ink)]">
          Sugerir SQL
        </h2>
      </div>
      <div className="mt-4 space-y-3">
        <Textarea
          className="min-h-24"
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ex.: listar receita mensal por cliente nos últimos 12 meses"
          value={prompt}
        />
        <Button
          disabled={state.status === "loading" || prompt.trim().length < 8}
          onClick={suggestSql}
          type="button"
        >
          {state.status === "loading" && state.mode === "full"
            ? "Gerando..."
            : "Gerar rascunho"}
        </Button>
      </div>

      {filterAssistant ? (
        <div className="mt-8 border-t border-[var(--rs-border)] pt-6">
          <h3 className="text-base font-semibold text-[var(--rs-ink)]">
            Filtros por coluna (substitui o JSON manual)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--rs-ink-muted)]">
            Marque as colunas em que o visitante poderá filtrar. O Gemini ajusta
            a SQL e preenche o campo <strong>Parâmetros JSON</strong> ao
            aplicar.
          </p>

          {columnsLoad === "loading" ? (
            <p className="mt-3 text-sm text-[var(--rs-ink-muted)]">
              A carregar colunas…
            </p>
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
                  className="w-full rounded-[var(--radius-control)] border border-[var(--rs-border-strong)] px-3 py-2 text-sm focus:border-[var(--rs-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--rs-primary-soft)]"
                  onChange={(event) => setColumnSearch(event.target.value)}
                  placeholder="Filtrar lista por tabela ou nome da coluna…"
                  type="search"
                  value={columnSearch}
                />
              </label>
              <div className="mt-3 max-h-72 overflow-y-auto rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-2">
                {grouped.length === 0 ? (
                  <p className="px-2 py-4 text-center text-sm text-[var(--rs-ink-muted)]">
                    Nenhuma coluna corresponde à pesquisa.
                  </p>
                ) : (
                  grouped.map(([groupKey, rows]) => (
                    <div className="mb-4 last:mb-0" key={groupKey}>
                      <p className="sticky top-0 bg-[var(--rs-surface-muted)] px-2 py-1 font-mono text-xs font-semibold text-[var(--rs-ink-muted)]">
                        {groupKey}
                      </p>
                      <ul className="mt-1 space-y-1">
                        {rows.map((column) => {
                          const key = columnKey(column);
                          const id = `col-${key.replace(/\./g, "-")}`;
                          return (
                            <li key={key}>
                              <label
                                className="flex cursor-pointer items-start gap-2 rounded-[var(--radius-control)] px-2 py-1.5 text-sm hover:bg-white"
                                htmlFor={id}
                              >
                                <input
                                  checked={selectedKeys.has(key)}
                                  className="mt-1 h-4 w-4 rounded border-[var(--rs-border-strong)] text-[var(--rs-primary)] focus:ring-[var(--rs-primary)]"
                                  id={id}
                                  onChange={() => toggleColumn(column)}
                                  type="checkbox"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="font-mono text-xs text-[var(--rs-ink)]">
                                    {column.columnName}
                                  </span>
                                  <span className="block text-xs text-[var(--rs-ink-muted)]">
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
              <p className="mt-2 text-xs text-[var(--rs-ink-muted)]">
                {selectedKeys.size} coluna(s) selecionada(s)
              </p>
              <Button
                className="mt-3"
                disabled={state.status === "loading" || selectedKeys.size === 0}
                onClick={wireFiltersFromColumns}
                type="button"
                variant="secondary"
              >
                {state.status === "loading" && state.mode === "wire"
                  ? "Ajustando SQL e parâmetros..."
                  : "Gemini: aplicar filtros à SQL e aos parâmetros"}
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {state.status === "error" ? (
          <Alert tone="danger">{state.message}</Alert>
        ) : null}
        {state.status === "success" ? (
          <div className="space-y-3">
            <pre className="overflow-auto rounded-[var(--radius-surface)] bg-[var(--rs-ink)] p-4 text-sm text-white">
              <code>{state.sql}</code>
            </pre>
            {state.assumptions.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--rs-ink-muted)]">
                {state.assumptions.map((assumption) => (
                  <li key={assumption}>{assumption}</li>
                ))}
              </ul>
            ) : null}
            {state.parameterDefinitions &&
            state.parameterDefinitions.length > 0 ? (
              <p className="text-xs text-[var(--rs-ink-muted)]">
                Ao aplicar, o campo <strong>Parâmetros JSON</strong> é
                preenchido automaticamente.
              </p>
            ) : null}
            <Button onClick={applySql} type="button" variant="secondary">
              Aplicar ao editor (SQL
              {state.parameterDefinitions?.length ? " + parâmetros" : ""})
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
