"use client";

import { ReportTable } from "@/features/public-reports";
import type { ReportQueryResult } from "@/features/report-runner/types";
import { createReportAction } from "@/features/reports/server/actions";
import type { FormEvent } from "react";
import { useCallback, useMemo, useState } from "react";

type DataSourceOption = { id: string; name: string };

type SqlMode = "manual" | "gemini";

const fieldClass =
  "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const textAreaClass =
  "min-h-40 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";

/** Igual ao hidden `parameterDefinitions` do formulário. */
const PARAMETER_DEFINITIONS_JSON = "[]";

export function NewReportForm({ dataSources }: { dataSources: DataSourceOption[] }) {
  const [mode, setMode] = useState<SqlMode>("manual");
  const [sql, setSql] = useState("");
  const [prompt, setPrompt] = useState("");
  const [dataSourceId, setDataSourceId] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [submitHint, setSubmitHint] = useState<string | null>(null);
  /** Última combinação fonte+SQL que passou em Testar consulta. */
  const [verifiedKey, setVerifiedKey] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<ReportQueryResult | null>(null);

  const verificationKey = useMemo(
    () => `${dataSourceId.trim()}|${sql.trim()}`,
    [dataSourceId, sql],
  );

  const queryTestOk =
    verifiedKey !== null && verifiedKey === verificationKey && sql.trim().length >= 8;

  const canTestQuery =
    dataSourceId.trim().length > 0 && sql.trim().length >= 8;

  const canUseGemini = dataSourceId.trim().length > 0 && prompt.trim().length >= 8;

  const handleGemini = useCallback(async () => {
    if (!dataSourceId.trim()) {
      setAiError("Selecione uma fonte primeiro.");

      return;
    }

    setAiError(null);
    setAiLoading(true);
    setAssumptions([]);

    try {
      const response = await fetch("/api/admin/ai/sql", {
        body: JSON.stringify({
          dataSourceId,
          prompt: prompt.trim(),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const data = (await response.json()) as
        | { assumptions?: string[]; sql?: string }
        | { error?: { message?: string } };

      if (!response.ok || !data || typeof data !== "object" || !("sql" in data)) {
        const message =
          "error" in data && data.error?.message
            ? data.error.message
            : "Não foi possível gerar SQL.";

        setAiError(message);

        return;
      }

      setSql(data.sql ?? "");
      setAssumptions(Array.isArray(data.assumptions) ? data.assumptions : []);
    } catch {
      setAiError("Erro de rede ao contactar o servidor.");
    } finally {
      setAiLoading(false);
    }
  }, [dataSourceId, prompt]);

  const handleTestQuery = useCallback(async () => {
    if (!canTestQuery) {
      return;
    }

    const runKey = `${dataSourceId.trim()}|${sql.trim()}`;

    setPreviewError(null);
    setPreviewLoading(true);

    try {
      const response = await fetch("/api/admin/reports/preview-draft", {
        body: JSON.stringify({
          dataSourceId,
          page: 1,
          pageSize: 50,
          parameterDefinitions: PARAMETER_DEFINITIONS_JSON,
          parameters: {},
          sql: sql.trim(),
        }),
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json()) as
        | ReportQueryResult
        | { error?: { message?: string } };

      if (!response.ok || !("columns" in payload)) {
        const message =
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "A consulta falhou.";

        setVerifiedKey(null);
        setPreviewResult(null);
        setPreviewError(message);

        return;
      }

      setPreviewResult(payload);
      setVerifiedKey(runKey);
      setPreviewError(null);
    } catch {
      setVerifiedKey(null);
      setPreviewResult(null);
      setPreviewError("Erro de rede ao executar a pré-visualização.");
    } finally {
      setPreviewLoading(false);
    }
  }, [canTestQuery, dataSourceId, sql]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      setSubmitHint(null);

      if (sql.trim().length < 8) {
        event.preventDefault();
        setSubmitHint("Informe ou gere uma SQL com pelo menos 8 caracteres antes de criar.");

        return;
      }

      if (!queryTestOk) {
        event.preventDefault();
        setSubmitHint("Execute Testar consulta com sucesso antes de criar o relatório.");

        return;
      }
    },
    [queryTestOk, sql],
  );

  return (
    <form action={createReportAction} className="mt-4 space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-zinc-900" htmlFor="nr-name">
            Nome
          </label>
          <input className={fieldClass} id="nr-name" name="name" minLength={2} required />
        </div>
        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-900"
            htmlFor="nr-dataSourceId"
          >
            Fonte
          </label>
          <select
            className={fieldClass}
            id="nr-dataSourceId"
            name="dataSourceId"
            onChange={(event) => setDataSourceId(event.target.value)}
            required
            value={dataSourceId}
          >
            <option value="">Selecione</option>
            {dataSources.map((dataSource) => (
              <option key={dataSource.id} value={dataSource.id}>
                {dataSource.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-900" htmlFor="nr-description">
          Descrição
        </label>
        <input className={fieldClass} id="nr-description" name="description" />
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium text-zinc-900">SQL</legend>
        <div className="flex flex-wrap gap-6" role="radiogroup" aria-label="Origem do SQL">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-800">
            <input
              checked={mode === "manual"}
              className="h-4 w-4 border-zinc-300 text-emerald-700 focus:ring-emerald-600"
              name="sqlModeUi"
              onChange={() => setMode("manual")}
              type="radio"
              value="manual"
            />
            SQL manual
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-800">
            <input
              checked={mode === "gemini"}
              className="h-4 w-4 border-zinc-300 text-emerald-700 focus:ring-emerald-600"
              name="sqlModeUi"
              onChange={() => setMode("gemini")}
              type="radio"
              value="gemini"
            />
            Gerar com Gemini
          </label>
        </div>

        {mode === "gemini" ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 space-y-3">
            <p className="text-xs text-zinc-600">
              A fonte precisa ter schema sincronizado (Admin → Fontes → Atualizar schema). Descreva o
              relatório desejado; o resultado aparece no campo SQL abaixo para revisão.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-800" htmlFor="nr-prompt">
                Pedido em linguagem natural
              </label>
              <textarea
                className="min-h-24 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                id="nr-prompt"
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Ex.: total de pedidos por mês e por cliente no último ano"
                value={prompt}
              />
            </div>
            <button
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={aiLoading || !canUseGemini}
              onClick={(event) => {
                event.preventDefault();
                void handleGemini();
              }}
              type="button"
            >
              {aiLoading ? "A gerar…" : "Gerar SQL com Gemini"}
            </button>
            {aiError ? (
              <p className="text-sm text-red-700" role="alert">
                {aiError}
              </p>
            ) : null}
            {assumptions.length > 0 ? (
              <div>
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Premissas
                </p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-600">
                  {assumptions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-sm font-medium text-zinc-900" htmlFor="nr-sql">
            {mode === "gemini" ? "SQL (revise antes de criar)" : "SQL"}
          </label>
          <textarea
            className={textAreaClass}
            id="nr-sql"
            name="sql"
            onChange={(event) => setSql(event.target.value)}
            placeholder={
              mode === "manual"
                ? "select * from tabela where criado_em >= :inicio"
                : "Gere com Gemini ou escreva aqui."
            }
            required={mode === "manual"}
            value={sql}
          />
        </div>

        <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="rounded-md border border-emerald-700 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!canTestQuery || previewLoading}
              onClick={(event) => {
                event.preventDefault();
                void handleTestQuery();
              }}
              type="button"
            >
              {previewLoading ? "A executar…" : "Testar consulta"}
            </button>
            {queryTestOk ? (
              <span className="text-sm font-medium text-emerald-800">
                Consulta válida — pode criar o relatório.
              </span>
            ) : (
              <span className="text-sm text-zinc-600">
                Obrigatório executar com sucesso antes de gravar.
              </span>
            )}
          </div>
          {previewError ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              {previewError}
            </p>
          ) : null}
          {queryTestOk && previewResult ? (
            <div className="max-h-[min(24rem,70vh)] overflow-auto rounded-lg border border-zinc-200 bg-white">
              <ReportTable result={previewResult} />
            </div>
          ) : null}
        </div>
      </fieldset>

      <input name="parameterDefinitions" type="hidden" value="[]" />
      <input name="status" type="hidden" value="draft" />
      <input name="publicAccess" type="hidden" value="open" />

      {submitHint ? (
        <p className="text-sm text-red-700" role="alert">
          {submitHint}
        </p>
      ) : null}

      <button
        className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
        disabled={!queryTestOk || previewLoading || aiLoading}
        type="submit"
      >
        Criar relatório
      </button>
    </form>
  );
}
