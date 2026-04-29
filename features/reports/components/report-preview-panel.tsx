"use client";

import { useState } from "react";

import { ReportTable } from "@/features/public-reports";
import type { ReportQueryResult } from "@/features/report-runner/types";

type PreviewState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; result: ReportQueryResult }
  | { status: "error"; message: string };

export function ReportPreviewPanel({ reportId }: { reportId: string }) {
  const [state, setState] = useState<PreviewState>({ status: "idle" });

  async function runPreview() {
    setState({ status: "loading" });
    const response = await fetch(`/api/admin/reports/${reportId}/preview`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        parameters: {},
        page: 1,
        pageSize: 50,
      }),
    });
    const data = (await response.json()) as
      | ReportQueryResult
      | { error?: { message?: string } };

    if (!response.ok) {
      setState({
        status: "error",
        message:
          "error" in data && data.error?.message
            ? data.error.message
            : "Erro na pre-visualizacao.",
      });
      return;
    }

    setState({ status: "success", result: data as ReportQueryResult });
  }

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-zinc-950">Previa</h2>
        <button
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:bg-zinc-400"
          disabled={state.status === "loading"}
          onClick={runPreview}
          type="button"
        >
          {state.status === "loading" ? "Executando..." : "Executar"}
        </button>
      </div>

      <div className="mt-4">
        {state.status === "idle" ? (
          <p className="text-sm text-zinc-500">
            Execute para validar SQL, parametros e tipos de colunas.
          </p>
        ) : null}
        {state.status === "error" ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.message}
          </p>
        ) : null}
        {state.status === "success" ? (
          <ReportTable result={state.result} />
        ) : null}
      </div>
    </section>
  );
}
