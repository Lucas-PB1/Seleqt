"use client";

import type { FormEvent } from "react";
import { useCallback, useMemo, useState } from "react";

import { Bot, CheckCircle2, Play, Plus, Sparkles } from "lucide-react";

import { ReportTable } from "@/features/public-reports";
import type { ReportQueryResult } from "@/features/report-runner/types";
import { inferParameterDefinitions } from "@/features/reports/lib/detect-parameters";
import { createReportAction } from "@/features/reports/server/actions";
import {
  Alert,
  Button,
  Field,
  Input,
  Select,
  Textarea,
} from "@/features/shared/components/ui";

type DataSourceOption = { id: string; name: string };

type SqlMode = "manual" | "gemini";

export function NewReportForm({
  dataSources,
}: {
  dataSources: DataSourceOption[];
}) {
  const [mode, setMode] = useState<SqlMode>("manual");
  const [sql, setSql] = useState("");
  /** `:param` escritos no SQL viram filtros opcionais automaticamente (editáveis depois). */
  const parameterDefinitions = useMemo(
    () => inferParameterDefinitions(sql),
    [sql],
  );
  const parameterDefinitionsJson = useMemo(
    () => JSON.stringify(parameterDefinitions),
    [parameterDefinitions],
  );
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
  const [previewResult, setPreviewResult] = useState<ReportQueryResult | null>(
    null,
  );

  const verificationKey = useMemo(
    () => `${dataSourceId.trim()}|${sql.trim()}`,
    [dataSourceId, sql],
  );

  const queryTestOk =
    verifiedKey !== null &&
    verifiedKey === verificationKey &&
    sql.trim().length >= 8;

  const canTestQuery = dataSourceId.trim().length > 0 && sql.trim().length >= 8;

  const canUseGemini =
    dataSourceId.trim().length > 0 && prompt.trim().length >= 8;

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

      if (
        !response.ok ||
        !data ||
        typeof data !== "object" ||
        !("sql" in data)
      ) {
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

  const handleFixWithAi = useCallback(async () => {
    if (!previewError || !dataSourceId) {
      return;
    }

    setAiError(null);
    setAiLoading(true);

    try {
      const response = await fetch("/api/admin/ai/sql", {
        body: JSON.stringify({
          currentSql: sql,
          dataSourceId,
          errorMessage: previewError,
          mode: "fix",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const data = (await response.json()) as
        | { assumptions?: string[]; sql?: string }
        | { error?: { message?: string } };

      if (!response.ok || !("sql" in data) || !data.sql) {
        setAiError(
          "error" in data && data.error?.message
            ? data.error.message
            : "Não foi possível corrigir a SQL.",
        );

        return;
      }

      setSql(data.sql);
      setAssumptions(Array.isArray(data.assumptions) ? data.assumptions : []);
      setPreviewError(null);
    } catch {
      setAiError("Erro de rede ao contactar o servidor.");
    } finally {
      setAiLoading(false);
    }
  }, [dataSourceId, previewError, sql]);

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
          parameterDefinitions: parameterDefinitionsJson,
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
  }, [canTestQuery, dataSourceId, parameterDefinitionsJson, sql]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      setSubmitHint(null);

      if (sql.trim().length < 8) {
        event.preventDefault();
        setSubmitHint(
          "Informe ou gere uma SQL com pelo menos 8 caracteres antes de criar.",
        );

        return;
      }

      if (!queryTestOk) {
        event.preventDefault();
        setSubmitHint(
          "Execute Testar consulta com sucesso antes de criar o relatório.",
        );

        return;
      }
    },
    [queryTestOk, sql],
  );

  return (
    <form
      action={createReportAction}
      className="mt-4 space-y-5"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field htmlFor="nr-name" label="Nome" required>
          <Input id="nr-name" name="name" minLength={2} required />
        </Field>
        <Field htmlFor="nr-dataSourceId" label="Fonte" required>
          <Select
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
          </Select>
        </Field>
      </div>

      <Field htmlFor="nr-description" label="Descrição">
        <Input id="nr-description" name="description" />
      </Field>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold text-[var(--rs-ink)]">
          SQL
        </legend>
        <div
          className="inline-flex rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white p-1"
          role="radiogroup"
          aria-label="Origem do SQL"
        >
          <label className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-sm font-semibold text-[var(--rs-ink-muted)] has-[:checked]:bg-[var(--rs-primary-soft)] has-[:checked]:text-[var(--rs-primary-ink)]">
            <input
              checked={mode === "manual"}
              className="sr-only"
              name="sqlModeUi"
              onChange={() => setMode("manual")}
              type="radio"
              value="manual"
            />
            SQL manual
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-sm font-semibold text-[var(--rs-ink-muted)] has-[:checked]:bg-[var(--rs-primary-soft)] has-[:checked]:text-[var(--rs-primary-ink)]">
            <input
              checked={mode === "gemini"}
              className="sr-only"
              name="sqlModeUi"
              onChange={() => setMode("gemini")}
              type="radio"
              value="gemini"
            />
            Gerar com Gemini
          </label>
        </div>

        {mode === "gemini" ? (
          <div className="space-y-3 rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-4">
            <Field htmlFor="nr-prompt" label="Pedido em linguagem natural">
              <Textarea
                className="min-h-24"
                id="nr-prompt"
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Ex.: total de pedidos por mês e por cliente no último ano"
                value={prompt}
              />
            </Field>
            <Button
              disabled={aiLoading || !canUseGemini}
              icon={Bot}
              onClick={(event) => {
                event.preventDefault();
                void handleGemini();
              }}
              type="button"
              variant="secondary"
            >
              {aiLoading ? "A gerar…" : "Gerar SQL com Gemini"}
            </Button>
            {aiError ? <Alert tone="danger">{aiError}</Alert> : null}
            {assumptions.length > 0 ? (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--rs-ink-muted)]">
                  Premissas
                </p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--rs-ink-muted)]">
                  {assumptions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <Field
          htmlFor="nr-sql"
          label={mode === "gemini" ? "SQL (revise antes de criar)" : "SQL"}
          required={mode === "manual"}
        >
          <Textarea
            className="min-h-40 font-mono"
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
        </Field>

        {parameterDefinitions.length > 0 ? (
          <p className="text-xs text-[var(--rs-ink-muted)]">
            Filtros detectados no SQL:{" "}
            {parameterDefinitions.map((definition) => (
              <code
                className="mr-1 rounded bg-[var(--rs-primary-soft)] px-1.5 py-0.5 text-[var(--rs-primary-ink)]"
                key={definition.name}
              >
                :{definition.name}
              </code>
            ))}
            — ficam opcionais; ajuste tipo e rótulo depois de criar.
          </p>
        ) : null}

        <div className="space-y-3 rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={!canTestQuery || previewLoading}
              icon={Play}
              onClick={(event) => {
                event.preventDefault();
                void handleTestQuery();
              }}
              type="button"
            >
              {previewLoading ? "A executar…" : "Testar consulta"}
            </Button>
            {queryTestOk ? (
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800">
                <CheckCircle2 aria-hidden className="h-4 w-4" />
                Consulta válida — pode criar o relatório.
              </span>
            ) : (
              <span className="text-sm text-[var(--rs-ink-muted)]">
                Obrigatório executar com sucesso antes de gravar.
              </span>
            )}
          </div>
          {previewError ? (
            <Alert tone="danger">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{previewError}</span>
                <Button
                  disabled={aiLoading}
                  icon={Sparkles}
                  onClick={() => void handleFixWithAi()}
                  size="sm"
                  type="button"
                  variant="danger"
                >
                  {aiLoading ? "Corrigindo…" : "Corrigir com IA"}
                </Button>
              </div>
            </Alert>
          ) : null}
          {aiError && mode === "manual" ? (
            <Alert tone="warning">{aiError}</Alert>
          ) : null}
          {queryTestOk && previewResult ? (
            <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white">
              <ReportTable result={previewResult} />
            </div>
          ) : null}
        </div>
      </fieldset>

      <input
        name="parameterDefinitions"
        type="hidden"
        value={parameterDefinitionsJson}
      />
      <input name="columnPresentation" type="hidden" value="" />
      <input name="status" type="hidden" value="draft" />
      <input name="publicAccess" type="hidden" value="open" />

      {submitHint ? <Alert tone="danger">{submitHint}</Alert> : null}

      <Button
        disabled={!queryTestOk || previewLoading || aiLoading}
        icon={Plus}
        type="submit"
      >
        Criar relatório
      </Button>
    </form>
  );
}
