"use client";

import { useState } from "react";

import { Play } from "lucide-react";

import { ReportTable } from "@/features/public-reports";
import type { ReportQueryResult } from "@/features/report-runner/types";
import { Alert, Button, EmptyState } from "@/features/shared/components/ui";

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
    <section className="hd-card p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="hd-section-title">Prévia</h2>
        <Button
          disabled={state.status === "loading"}
          icon={Play}
          onClick={runPreview}
          type="button"
        >
          {state.status === "loading" ? "Executando..." : "Executar"}
        </Button>
      </div>

      <div className="mt-4">
        {state.status === "idle" ? (
          <EmptyState
            description="Execute para validar SQL, parâmetros e tipos de colunas."
            icon={Play}
            title="Prévia ainda não executada"
          />
        ) : null}
        {state.status === "error" ? (
          <Alert tone="danger">{state.message}</Alert>
        ) : null}
        {state.status === "success" ? (
          <ReportTable result={state.result} />
        ) : null}
      </div>
    </section>
  );
}
