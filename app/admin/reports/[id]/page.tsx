import Link from "next/link";
import { notFound } from "next/navigation";

import { AiSqlPanel } from "@/features/ai-sql";
import { listDataSourcesForAdmin } from "@/features/data-sources";
import {
  ReportPreviewPanel,
  getReportForAdmin,
  updateReportAction,
} from "@/features/reports";
import type { Report } from "@/features/reports/types";

const fieldClassName =
  "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const textAreaClassName =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const sectionHeaderClass =
  "bg-zinc-50/90 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-zinc-600 sm:px-5";
const rowLabelClass =
  "text-sm font-medium text-zinc-500 sm:w-40 sm:flex-shrink-0 sm:pt-2.5";

function defaultTimezoneInputValue(report: Report): string {
  const value = report.defaultTimezone?.trim();
  if (!value) {
    return "";
  }
  if (value.includes("@")) {
    return "";
  }
  return value;
}

function shouldWarnInvalidTimezone(report: Report): boolean {
  return Boolean(
    report.defaultTimezone?.trim().includes("@"),
  );
}

function parameterDefinitionsText(report: Report): string {
  if (report.parameterDefinitions.length === 0) {
    return "[]";
  }

  return JSON.stringify(report.parameterDefinitions, null, 2);
}

function canOpenPublicPage(report: Report): boolean {
  return (
    report.status === "published" &&
    report.publicEnabled === true &&
    Boolean(report.publicSlug?.trim())
  );
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [report, dataSources] = await Promise.all([
    getReportForAdmin(id),
    listDataSourcesForAdmin(),
  ]);

  if (!report) {
    notFound();
  }

  const invalidTimezone = shouldWarnInvalidTimezone(report);
  const timezoneValue = defaultTimezoneInputValue(report);
  const publicSlug = report.publicSlug?.trim();
  const publicPageReady = canOpenPublicPage(report);

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-10">
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Relatório
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
          {report.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Ajuste a consulta, parâmetros <code className="rounded bg-zinc-100 px-1 font-mono text-xs">:nome</code> e
          regras de publicação. O resultado da consulta vê-se na secção{" "}
          <a className="font-medium text-emerald-800 underline decoration-emerald-700/40 underline-offset-2 hover:decoration-emerald-700" href="#report-preview">
            Pré-visualização
          </a>{" "}
          (botão <strong>Executar</strong>). Com o relatório publicado, os mesmos dados podem aparecer na página pública{" "}
          {publicSlug ? (
            <Link
              className="font-medium text-emerald-800 underline decoration-emerald-700/40 underline-offset-2 hover:decoration-emerald-700"
              href={`/r/${publicSlug}`}
            >
              /r/{publicSlug}
            </Link>
          ) : (
            <span className="font-mono text-xs text-zinc-700">/r/o-seu-slug</span>
          )}
          .
        </p>
      </header>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <form action={updateReportAction} autoComplete="off" className="text-left">
          <input name="id" type="hidden" value={report.id} />

          <div className="border-b border-zinc-100 px-4 py-3 sm:px-5">
            <h2 className="text-base font-semibold text-zinc-950">Definições</h2>
            <p className="text-sm text-zinc-600">Nome, fonte de dados e descrição.</p>
          </div>

          <div className="divide-y divide-zinc-100">
            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
              <label className={rowLabelClass} htmlFor="rep-name">
                Nome
              </label>
              <div className="min-w-0 flex-1">
                <input
                  className={fieldClassName}
                  defaultValue={report.name}
                  id="rep-name"
                  name="name"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
              <label className={rowLabelClass} htmlFor="rep-ds">
                Fonte
              </label>
              <div className="min-w-0 flex-1">
                <select
                  className={fieldClassName}
                  defaultValue={report.dataSourceId}
                  id="rep-ds"
                  name="dataSourceId"
                  required
                >
                  {dataSources.map((dataSource) => (
                    <option key={dataSource.id} value={dataSource.id}>
                      {dataSource.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
              <label className={rowLabelClass} htmlFor="rep-desc">
                Descrição
              </label>
              <div className="min-w-0 flex-1">
                <input
                  className={fieldClassName}
                  defaultValue={report.description ?? ""}
                  id="rep-desc"
                  name="description"
                  placeholder="Resumo para administradores"
                />
              </div>
            </div>
          </div>

          <h3 className={sectionHeaderClass}>Consulta SQL</h3>
          <div className="px-4 py-3 sm:px-5">
            <p className="mb-2 text-xs text-zinc-600">
              Apenas <strong>SELECT</strong>. Parâmetros nomeados na SQL devem corresponder ao JSON abaixo.
            </p>
            <label className="sr-only" htmlFor="rep-sql">
              SQL
            </label>
            <textarea
              className={`${textAreaClassName} min-h-44 text-xs leading-relaxed`}
              defaultValue={report.sql}
              id="rep-sql"
              name="sql"
              required
              spellCheck={false}
            />
          </div>

          <h3 className={sectionHeaderClass}>Parâmetros (JSON)</h3>
          <div className="px-4 py-3 sm:px-5">
            <p className="mb-2 text-xs text-zinc-600">
              Use <code className="rounded bg-zinc-100 px-1 font-mono">[]</code> se a SQL não tiver{" "}
              <code className="rounded bg-zinc-100 px-1 font-mono">:filtros</code>. Cada parâmetro: nome, tipo, obrigatório
              e opcionalmente valor por defeito.
            </p>
            <label className="sr-only" htmlFor="rep-params">
              Parâmetros JSON
            </label>
            <textarea
              className={`${textAreaClassName} min-h-24 text-xs`}
              defaultValue={parameterDefinitionsText(report)}
              id="rep-params"
              name="parameterDefinitions"
              spellCheck={false}
            />
          </div>

          <h3 className={sectionHeaderClass}>Publicação na landing</h3>
          <div className="divide-y divide-zinc-100">
            <div className="grid gap-4 px-4 py-3 sm:grid-cols-2 sm:px-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="rep-status">
                  Estado
                </label>
                <select
                  className={fieldClassName}
                  defaultValue={report.status}
                  id="rep-status"
                  name="status"
                >
                  <option value="draft">Rascunho</option>
                  <option value="published">Publicado</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="rep-slug">
                  Slug público
                </label>
                <input
                  className={fieldClassName}
                  defaultValue={report.publicSlug ?? ""}
                  id="rep-slug"
                  name="publicSlug"
                  placeholder="ex.: vendas-mensais"
                />
                <p className="mt-1 text-xs text-zinc-500">URL amigável — só letras minúsculas, números e hífens.</p>
              </div>
            </div>

            <div className="grid gap-4 px-4 py-3 sm:grid-cols-2 sm:px-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="rep-access">
                  Acesso público
                </label>
                <select
                  className={fieldClassName}
                  defaultValue={report.publicAccess}
                  id="rep-access"
                  name="publicAccess"
                >
                  <option value="open">Aberto (sem token)</option>
                  <option value="token">Protegido por token</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="rep-tz">
                  Fuso horário (IANA)
                </label>
                <input
                  autoComplete="off"
                  className={fieldClassName}
                  defaultValue={timezoneValue}
                  id="rep-tz"
                  name="defaultTimezone"
                  placeholder="America/Sao_Paulo"
                />
                <p className="mt-1 text-xs text-zinc-500">
                  Opcional — datas nos relatórios públicos. Não use e-mail aqui.
                </p>
                {invalidTimezone ? (
                  <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
                    O valor guardado parecia um e-mail; introduza um fuso válido ou deixe em branco e salve.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-4 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-6 sm:px-5">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-800">
                <input
                  className="h-4 w-4 rounded border-zinc-300 text-emerald-700 focus:ring-emerald-600"
                  defaultChecked={report.publicEnabled}
                  name="publicEnabled"
                  type="checkbox"
                />
                Aparecer na landing pública
              </label>
              <div className="relative min-w-0 flex-1 sm:max-w-md">
                <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="rep-token">
                  Novo token público
                </label>
                {/*
                  Isca para o autofill: senão o Chrome associa o campo de texto acima
                  (ex.: fuso) ao par username+password e preenche com o e-mail.
                */}
                <input
                  aria-hidden="true"
                  autoComplete="username"
                  className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
                  readOnly
                  tabIndex={-1}
                  type="text"
                />
                <input
                  autoComplete="new-password"
                  className={fieldClassName}
                  id="rep-token"
                  name="publicToken"
                  placeholder={
                    report.publicAccess === "token"
                      ? "Defina um token se escolheu acesso por token"
                      : "Só necessário se mudar para acesso por token"
                  }
                  type="password"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-zinc-100 bg-zinc-50/90 px-4 py-4 sm:px-5">
            <button
              className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
              type="submit"
            >
              Guardar alterações
            </button>
          </div>
        </form>
      </section>

      <div className="space-y-6">
        <div
          className="scroll-mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
          id="report-preview"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Validar na base
          </p>
          <h2 className="mt-1 text-lg font-semibold text-zinc-950">Pré-visualização</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Executa o relatório como administrador. Use <strong>Executar</strong> — o resultado em tabela aparece logo abaixo do botão.
          </p>
          <div className="mt-4">
            <ReportPreviewPanel reportId={report.id} />
          </div>

          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-4">
            <p className="text-sm font-semibold text-emerald-950">Página pública (visitante)</p>
            {publicPageReady && publicSlug ? (
              <>
                <p className="mt-1 text-sm text-emerald-900/90">
                  Abre o relatório como quem vê no site.{" "}
                  {report.publicAccess === "token"
                    ? "Este relatório pede token na URL (?t=…)."
                    : null}
                </p>
                <Link
                  className="mt-3 inline-flex items-center justify-center rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
                  href={`/r/${publicSlug}`}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Abrir página pública
                </Link>
              </>
            ) : (
              <p className="mt-1 text-sm text-emerald-900/90">
                Para gerar o link: estado <strong>Publicado</strong>, marcar{" "}
                <strong>Aparecer na landing</strong> e definir um <strong>slug público</strong>.
              </p>
            )}
            <p className="mt-4 border-t border-emerald-200/80 pt-4 text-sm text-zinc-700">
              Procurar outros relatórios por fonte ou nome:{" "}
              <Link
                className="font-semibold text-emerald-800 underline decoration-emerald-700/40 underline-offset-2 hover:decoration-emerald-700"
                href="/admin/reports/ver"
              >
                Explorar relatórios
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            IA (opcional)
          </p>
          <h2 className="mt-1 text-lg font-semibold text-zinc-950">Outra sugestão de SQL</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Gera um rascunho com Gemini a partir do schema da fonte; copie para o campo SQL acima se fizer sentido.
          </p>
          <div className="mt-4">
            <AiSqlPanel dataSourceId={report.dataSourceId} />
          </div>
        </div>
      </div>
    </div>
  );
}
