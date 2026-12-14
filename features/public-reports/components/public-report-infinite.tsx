"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ChevronDown, Download, RotateCcw } from "lucide-react";

import type { ReportQueryResult } from "@/features/report-runner/types";
import type { ReportParameterDefinition } from "@/features/reports/types";
import {
  Alert,
  Button,
  LinkButton,
  LoadingState,
} from "@/features/shared/components/ui";
import { CopyLinkButton } from "@/features/shared/components/ui/copy-link-button";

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
  /** Texto já formatado (fuso do relatório) de quando os dados foram consultados. */
  updatedAt?: string;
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

function buildExportUrl(
  slug: string,
  token: string | undefined,
  parameterQuery: Record<string, string | undefined>,
) {
  const params = new URLSearchParams();
  if (token) {
    params.set("t", token);
  }
  for (const [key, value] of Object.entries(parameterQuery)) {
    if (value != null && value !== "") {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return `/api/public/reports/${slug}/export${query ? `?${query}` : ""}`;
}

export function PublicReportInfinite({
  slug,
  title,
  description,
  token,
  parameterDefinitions,
  parameterQuery,
  initialResult,
  updatedAt,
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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    nextPageRef.current = nextPage;
  }, [nextPage]);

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
    rows.length === 1
      ? "1 linha carregada"
      : `${rows.length} linhas carregadas`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
            Relatório público
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--rs-ink)]">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--rs-ink-muted)]">
              {description}
            </p>
          ) : null}
          {updatedAt ? (
            <p className="mt-1 text-xs text-[var(--rs-ink-subtle)]">
              Dados consultados em {updatedAt}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyLinkButton />
          <LinkButton
            download
            href={buildExportUrl(slug, token, parameterQuery)}
            icon={Download}
            size="sm"
            variant="secondary"
          >
            Exportar CSV
          </LinkButton>
        </div>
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

        <p className="text-sm text-[var(--rs-ink-muted)]" aria-live="polite">
          <strong className="text-[var(--rs-ink)]">{linhasLabel}</strong>
          {nextPage != null ? (
            <span>
              {" "}
              - continue rolando para carregar mais (máx. {maxRows} linhas por
              consulta).
            </span>
          ) : rows.length > 0 ? (
            <span> - não há mais páginas.</span>
          ) : null}
        </p>

        {error ? (
          <Alert tone="danger">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button
                icon={RotateCcw}
                onClick={() => void loadMore()}
                size="sm"
                type="button"
                variant="danger"
              >
                Tentar de novo
              </Button>
            </div>
          </Alert>
        ) : null}

        {nextPage != null ? (
          <div
            className="flex min-h-14 flex-col items-center justify-center gap-1 py-6 text-center"
            ref={sentinelRef}
          >
            {loading ? (
              <LoadingState label="Carregando mais" />
            ) : (
              <>
                <span className="text-xs text-[var(--rs-ink-subtle)]">
                  Role para ver mais resultados
                </span>
                <Button
                  icon={ChevronDown}
                  onClick={() => void loadMore()}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  Carregar mais
                </Button>
              </>
            )}
          </div>
        ) : null}

        {!loading && nextPage == null && rows.length >= maxRows ? (
          <p className="text-xs text-[var(--rs-ink-muted)]">
            Limite de {maxRows} linhas desta consulta atingido (proteção do
            servidor).
          </p>
        ) : null}
      </div>
    </div>
  );
}
