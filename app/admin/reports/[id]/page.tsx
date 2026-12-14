import Link from "next/link";
import { notFound } from "next/navigation";

import { ExternalLink, Save } from "lucide-react";

import { AiSqlPanel } from "@/features/ai-sql";
import { listDataSourcesForAdmin } from "@/features/data-sources";
import {
  ReportConfigurationEditor,
  ReportPreviewPanel,
  getReportForAdmin,
  updateReportAction,
} from "@/features/reports";
import type { Report } from "@/features/reports/types";
import {
  Button,
  Input,
  LinkButton,
  PageHeader,
  Select,
  Textarea,
} from "@/features/shared/components/ui";

const fieldClassName =
  "h-10 w-full rounded-[var(--radius-control)] border border-[var(--rs-border-strong)] bg-white px-3 text-sm text-[var(--rs-ink)] placeholder:text-[var(--rs-ink-subtle)] focus:border-[var(--rs-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--rs-primary-soft)]";
const textAreaClassName =
  "w-full rounded-[var(--radius-control)] border border-[var(--rs-border-strong)] bg-white px-3 py-2 font-mono text-sm text-[var(--rs-ink)] focus:border-[var(--rs-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--rs-primary-soft)]";
const sectionHeaderClass =
  "bg-[var(--rs-surface-muted)] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--rs-ink-muted)] sm:px-5";
const rowLabelClass =
  "text-sm font-semibold text-[var(--rs-ink-muted)] sm:w-40 sm:flex-shrink-0 sm:pt-2.5";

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
  return Boolean(report.defaultTimezone?.trim().includes("@"));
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
    <div className="space-y-8 pb-10">
      <PageHeader
        actions={
          publicPageReady && publicSlug ? (
            <LinkButton
              href={`/r/${publicSlug}`}
              icon={ExternalLink}
              rel="noopener noreferrer"
              target="_blank"
              variant="secondary"
            >
              Abrir página pública
            </LinkButton>
          ) : null
        }
        description="Ajuste a consulta, filtros públicos, apresentação de colunas e regras de publicação."
        eyebrow="Relatório"
        title={report.name}
      />

      <section className="rs-card overflow-hidden">
        <form
          action={updateReportAction}
          autoComplete="off"
          className="text-left"
        >
          <input name="id" type="hidden" value={report.id} />

          <div className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-3 sm:px-5">
            <h2 className="rs-section-title">Definições</h2>
            <p className="text-sm text-[var(--rs-ink-muted)]">
              Nome, fonte de dados e descrição.
            </p>
          </div>

          <div className="divide-y divide-[var(--rs-border)]">
            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
              <label className={rowLabelClass} htmlFor="rep-name">
                Nome
              </label>
              <div className="min-w-0 flex-1">
                <Input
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
                <Select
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
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
              <label className={rowLabelClass} htmlFor="rep-desc">
                Descrição
              </label>
              <div className="min-w-0 flex-1">
                <Input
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
            <p className="mb-2 text-xs text-[var(--rs-ink-muted)]">
              Apenas <strong>SELECT</strong>. Use{" "}
              <code className="rounded bg-[var(--rs-surface-muted)] px-1 font-mono text-xs">
                :nome
              </code>{" "}
              para filtros; no painel Gemini abaixo escolha colunas para gerar
              SQL e parâmetros automaticamente.
            </p>
            <label className="sr-only" htmlFor="rep-sql">
              SQL
            </label>
            <Textarea
              className={`${textAreaClassName} min-h-44 text-xs leading-relaxed`}
              defaultValue={report.sql}
              id="rep-sql"
              name="sql"
              required
              spellCheck={false}
            />
          </div>

          <h3 className={sectionHeaderClass}>Filtros e colunas</h3>
          <div className="px-4 py-4 sm:px-5">
            <ReportConfigurationEditor
              initialColumnPresentation={report.columnPresentation}
              initialParameters={report.parameterDefinitions}
            />
          </div>

          <h3 className={sectionHeaderClass}>Publicação na landing</h3>
          <div className="divide-y divide-[var(--rs-border)]">
            <div className="grid gap-4 px-4 py-3 sm:grid-cols-2 sm:px-5">
              <div>
                <label
                  className="mb-1 block text-xs font-semibold text-[var(--rs-ink-muted)]"
                  htmlFor="rep-status"
                >
                  Estado
                </label>
                <Select
                  className={fieldClassName}
                  defaultValue={report.status}
                  id="rep-status"
                  name="status"
                >
                  <option value="draft">Rascunho</option>
                  <option value="published">Publicado</option>
                </Select>
              </div>
              <div>
                <label
                  className="mb-1 block text-xs font-semibold text-[var(--rs-ink-muted)]"
                  htmlFor="rep-slug"
                >
                  Slug público
                </label>
                <Input
                  className={fieldClassName}
                  defaultValue={report.publicSlug ?? ""}
                  id="rep-slug"
                  name="publicSlug"
                  placeholder="ex.: vendas-mensais"
                />
                <p className="mt-1 text-xs text-[var(--rs-ink-muted)]">
                  URL amigável com letras minúsculas, números e hífens.
                </p>
              </div>
            </div>

            <div className="grid gap-4 px-4 py-3 sm:grid-cols-2 sm:px-5">
              <div>
                <label
                  className="mb-1 block text-xs font-semibold text-[var(--rs-ink-muted)]"
                  htmlFor="rep-access"
                >
                  Acesso público
                </label>
                <Select
                  className={fieldClassName}
                  defaultValue={report.publicAccess}
                  id="rep-access"
                  name="publicAccess"
                >
                  <option value="open">Aberto (sem token)</option>
                  <option value="token">Protegido por token</option>
                </Select>
              </div>
              <div>
                <label
                  className="mb-1 block text-xs font-semibold text-[var(--rs-ink-muted)]"
                  htmlFor="rep-tz"
                >
                  Fuso horário (IANA)
                </label>
                <Input
                  autoComplete="off"
                  className={fieldClassName}
                  defaultValue={timezoneValue}
                  id="rep-tz"
                  name="defaultTimezone"
                  placeholder="America/Sao_Paulo"
                />
                <p className="mt-1 text-xs text-[var(--rs-ink-muted)]">
                  Opcional — datas nos relatórios públicos. Não use e-mail aqui.
                </p>
                {invalidTimezone ? (
                  <p className="mt-2 rounded-[var(--radius-control)] bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
                    O valor guardado parecia um e-mail; introduza um fuso válido
                    ou deixe em branco e salve.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-4 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-6 sm:px-5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--rs-ink)]">
                <input
                  className="h-4 w-4 rounded border-[var(--rs-border-strong)] text-[var(--rs-primary)] focus:ring-[var(--rs-primary)]"
                  defaultChecked={report.publicEnabled}
                  name="publicEnabled"
                  type="checkbox"
                />
                Aparecer na landing pública
              </label>
              <div className="relative min-w-0 flex-1 sm:max-w-md">
                <label
                  className="mb-1 block text-xs font-semibold text-[var(--rs-ink-muted)]"
                  htmlFor="rep-token"
                >
                  Novo token público
                </label>
                {/*
                  Isca para o autofill: senão o Chrome associa o campo de texto acima
                  (ex.: fuso) ao par username+password e preenche com o e-mail.
                */}
                <Input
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

          <div className="flex justify-end border-t border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-4 sm:px-5">
            <Button icon={Save} type="submit">
              Guardar alterações
            </Button>
          </div>
        </form>
      </section>

      <div className="space-y-6">
        <div className="rs-card scroll-mt-8 p-5" id="report-preview">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
            Validar na base
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[var(--rs-ink)]">
            Pré-visualização
          </h2>
          <p className="mt-1 text-sm text-[var(--rs-ink-muted)]">
            Executa o relatório como administrador. Use{" "}
            <strong>Executar</strong> — o resultado em tabela aparece logo
            abaixo do botão.
          </p>
          <div className="mt-4">
            <ReportPreviewPanel reportId={report.id} />
          </div>

          <div className="mt-6 rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-4">
            <p className="text-sm font-semibold text-[var(--rs-ink)]">
              Página pública (visitante)
            </p>
            {publicPageReady && publicSlug ? (
              <>
                <p className="mt-1 text-sm text-[var(--rs-ink-muted)]">
                  Abre o relatório como quem vê no site.{" "}
                  {report.publicAccess === "token"
                    ? "Este relatório pede token na URL (?t=…)."
                    : null}
                </p>
                <LinkButton
                  className="mt-3"
                  href={`/r/${publicSlug}`}
                  icon={ExternalLink}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Abrir página pública
                </LinkButton>
              </>
            ) : (
              <p className="mt-1 text-sm text-[var(--rs-ink-muted)]">
                Para gerar o link: estado <strong>Publicado</strong>, marcar{" "}
                <strong>Aparecer na landing</strong> e definir um{" "}
                <strong>slug público</strong>.
              </p>
            )}
            <p className="mt-4 border-t border-[var(--rs-border)] pt-4 text-sm text-[var(--rs-ink-muted)]">
              Procurar outros relatórios por fonte ou nome:{" "}
              <Link
                className="font-semibold text-[var(--rs-primary)] underline"
                href="/admin/reports/ver"
              >
                Explorar relatórios
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="rs-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
            IA (opcional)
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[var(--rs-ink)]">
            Outra sugestão de SQL
          </h2>
          <p className="mt-1 text-sm text-[var(--rs-ink-muted)]">
            Gera um rascunho com Gemini a partir do schema da fonte; copie para
            o campo SQL acima se fizer sentido.
          </p>
          <div className="mt-4">
            <AiSqlPanel dataSourceId={report.dataSourceId} filterAssistant />
          </div>
        </div>
      </div>
    </div>
  );
}
