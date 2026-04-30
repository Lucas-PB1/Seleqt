"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ReportQueryResult } from "@/features/report-runner/types";
import type { ReportParameterDefinition } from "@/features/reports/types";

import { PublicReportFilters } from "./public-report-filters";
import { ReportTable } from "./report-table";

type PublicReportInfiniteProps = {
  slug: string;
  title: string;
  description?: string;
  token?: string;
  parameterDefinitions: ReportParameterDefinition[];
  parameterQuery: Record<string, string | undefined>;
  initialResult: ReportQueryResult;
};

function buildApiUrl(
  slug: string,
  page: number,
  pageSize: number,
  token: string | undefined,
  parameterQuery: Record<string, string | undefined>,
) {
  const params = new URLSearchParams();
  if (token) {
    params.set("t", token);
  }
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  for (const [key, value] of Object.entries(parameterQuery)) {
    if (value != null && value !== "") {
      params.set(key, value);
    }
  }
  return `/api/public/reports/${slug}?${params.toString()}`;
}

export function PublicReportInfinite({
  slug,
  title,
  description,
  token,
  parameterDefinitions,
  parameterQuery,
  initialResult,
}: PublicReportInfiniteProps) {
  const pageSize = initialResult.pageInfo.pageSize;
  const maxRows = initialResult.pageInfo.maxRows;

  const initialNext =
    initialResult.pageInfo.hasMore === true
      ? initialResult.pageInfo.page + 1
      : null;

  const [rows, setRows] = useState(initialResult.rows);
  const [nextPage, setNextPage] = useState<number | null>(initialNext);
  const nextPageRef = useRef<number | null>(initialNext);
  nextPageRef.current = nextPage;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    const pageToLoad = nextPageRef.current;
    if (pageToLoad == null || loadingRef.current) {
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        buildApiUrl(slug, pageToLoad, pageSize, token, parameterQuery),
      );
      const payload = (await response.json()) as
        | { result: ReportQueryResult }
        | { error?: { message?: string } };

      if (!response.ok) {
        const message =
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "Não foi possível carregar mais dados.";
        throw new Error(message);
      }

      if (!("result" in payload) || !payload.result) {
        throw new Error("Resposta inválida do servidor.");
      }

      const chunk = payload.result;
      const newNext = chunk.pageInfo.hasMore ? pageToLoad + 1 : null;

      nextPageRef.current = newNext;
      setNextPage(newNext);
      setRows((previous) => [...previous, ...chunk.rows]);
    } catch (fetchError) {
      setError(
        fetchError instanceof Error ? fetchError.message : "Erro ao carregar.",
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [slug, pageSize, token, parameterQuery]);

  useEffect(() => {
    if (nextPage == null) {
      return;
    }

    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry?.isIntersecting && !loadingRef.current) {
          void loadMore();
        }
      },
      { root: null, rootMargin: "400px", threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [nextPage, loadMore]);

  const tableResult: ReportQueryResult = {
    ...initialResult,
    rows,
    pageInfo: {
      ...initialResult.pageInfo,
      returnedRows: rows.length,
      hasMore: nextPage != null,
    },
  };

  const linhasLabel =
    rows.length === 1 ? "1 linha carregada" : `${rows.length} linhas carregadas`;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Relatorio publico
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-zinc-600">{description}</p>
        ) : null}
      </div>

      <PublicReportFilters
        currentValues={parameterQuery}
        definitions={parameterDefinitions}
        pageSize={pageSize}
        slug={slug}
        token={token}
      />

      <div aria-busy={loading} className="space-y-3">
        <ReportTable result={tableResult} />

        <p className="text-sm text-zinc-600">
          <strong className="text-zinc-800">{linhasLabel}</strong>
          {nextPage != null ? (
            <span className="text-zinc-500">
              {" "}
              — continue a rolar para carregar mais (máx. {maxRows} linhas por
              consulta).
            </span>
          ) : rows.length > 0 ? (
            <span className="text-zinc-500"> — não há mais páginas.</span>
          ) : null}
        </p>

        {error ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <span>{error}</span>
            <button
              className="rounded-md bg-red-700 px-2 py-1 text-xs font-semibold text-white hover:bg-red-800"
              onClick={() => void loadMore()}
              type="button"
            >
              Tentar de novo
            </button>
          </div>
        ) : null}

        {nextPage != null ? (
          <div
            className="flex min-h-14 flex-col items-center justify-center gap-1 py-6 text-center"
            ref={sentinelRef}
          >
            {loading ? (
              <span className="text-sm text-zinc-500">A carregar mais…</span>
            ) : (
              <span className="text-xs text-zinc-400">
                Role para ver mais resultados
              </span>
            )}
          </div>
        ) : null}

        {!loading && nextPage == null && rows.length >= maxRows ? (
          <p className="text-xs text-zinc-500">
            Limite de {maxRows} linhas desta consulta atingido (proteção do
            servidor).
          </p>
        ) : null}
      </div>
    </div>
  );
}
