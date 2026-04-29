"use client";

import { useState } from "react";

type AiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; sql: string; assumptions: string[] }
  | { status: "error"; message: string };

export function AiSqlPanel({ dataSourceId }: { dataSourceId: string }) {
  const [prompt, setPrompt] = useState("");
  const [state, setState] = useState<AiState>({ status: "idle" });

  async function suggestSql() {
    setState({ status: "loading" });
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
      | { sql: string; assumptions: string[] }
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
    });
  }

  function applySql() {
    if (state.status !== "success") {
      return;
    }

    const sqlField = document.querySelector<HTMLTextAreaElement>(
      'textarea[name="sql"]',
    );

    if (sqlField) {
      sqlField.value = state.sql;
      sqlField.dispatchEvent(new Event("input", { bubbles: true }));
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
          {state.status === "loading" ? "Gerando..." : "Gerar rascunho"}
        </button>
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
            <button
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100"
              onClick={applySql}
              type="button"
            >
              Aplicar ao editor
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
