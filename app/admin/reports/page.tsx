import Link from "next/link";

import { BarChart3, Copy, ExternalLink, Plus } from "lucide-react";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import {
  NewReportForm,
  deleteReportAction,
  duplicateReportAction,
  listReportsForAdmin,
} from "@/features/reports";
import {
  Badge,
  DataTable,
  EmptyState,
  PageHeader,
} from "@/features/shared/components/ui";
import { ConfirmSubmitButton } from "@/features/shared/components/ui/confirm-submit-button";
import { CopyLinkButton } from "@/features/shared/components/ui/copy-link-button";

export default async function ReportsPage() {
  const [reports, dataSources] = await Promise.all([
    listReportsForAdmin(),
    listDataSourcesForAdmin(),
  ]);

  const dataSourceOptions = dataSources.map((dataSource) => ({
    id: dataSource.id,
    name: dataSource.name,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        description="Crie, valide e publique consultas SQL para páginas internas ou públicas."
        eyebrow="Relatórios"
        title="SQL revisado"
      />

      <section className="rs-card overflow-hidden">
        <div className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-5 py-4">
          <h2 className="rs-section-title">Novo relatório</h2>
          <p className="mt-1 text-sm text-[var(--rs-ink-muted)]">
            Use SQL manual ou uma sugestão do Gemini, valide a consulta e salve
            como rascunho.
          </p>
        </div>
        <div className="px-5 pb-5 pt-2">
          <NewReportForm dataSources={dataSourceOptions} />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="rs-section-title">Cadastrados</h2>
            <p className="text-sm text-[var(--rs-ink-muted)]">
              {reports.length} relatório(s) no ambiente.
            </p>
          </div>
          <Link
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white px-4 text-sm font-semibold text-[var(--rs-ink)] transition hover:bg-[var(--rs-surface-muted)]"
            href="/admin/reports/ver"
          >
            <BarChart3 aria-hidden className="h-4 w-4" />
            Explorar
          </Link>
        </div>
        {reports.length === 0 ? (
          <EmptyState
            action={
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--rs-primary)]">
                <Plus aria-hidden className="h-4 w-4" />
                Use o formulário acima
              </span>
            }
            description="Relatórios criados aparecem aqui com status, publicação e ações rápidas."
            icon={BarChart3}
            title="Nenhum relatório criado"
          />
        ) : (
          <DataTable
            columns={[
              {
                key: "name",
                header: "Relatório",
                render: (report) => (
                  <div>
                    <Link
                      className="font-semibold text-[var(--rs-ink)] hover:text-[var(--rs-primary)]"
                      href={`/admin/reports/${report.id}`}
                    >
                      {report.name}
                    </Link>
                    <p className="mt-1 text-xs text-[var(--rs-ink-muted)]">
                      {report.publicSlug
                        ? `/r/${report.publicSlug}`
                        : "Sem slug público"}
                    </p>
                  </div>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (report) => (
                  <Badge
                    tone={report.status === "published" ? "success" : "warning"}
                  >
                    {report.status === "published" ? "Publicado" : "Rascunho"}
                  </Badge>
                ),
              },
              {
                key: "public",
                header: "Acesso",
                render: (report) =>
                  report.publicEnabled ? (
                    <Badge tone="brand">Landing</Badge>
                  ) : (
                    <Badge>Privado</Badge>
                  ),
              },
              {
                key: "actions",
                header: "Ações",
                align: "right",
                render: (report) => (
                  <div className="flex justify-end gap-2">
                    <Link
                      className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white px-3 text-sm font-semibold text-[var(--rs-ink)] transition hover:bg-[var(--rs-surface-muted)]"
                      href={`/admin/reports/${report.id}`}
                    >
                      Editar
                    </Link>
                    {report.publicEnabled &&
                    report.status === "published" &&
                    report.publicSlug ? (
                      <>
                        <CopyLinkButton
                          href={`/r/${report.publicSlug}`}
                          label="Link"
                        />
                        <a
                          aria-label={`Abrir página pública de ${report.name}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white px-3 text-sm font-semibold text-[var(--rs-ink)] transition hover:bg-[var(--rs-surface-muted)]"
                          href={`/r/${report.publicSlug}`}
                          rel="noreferrer"
                          target="_blank"
                        >
                          <ExternalLink aria-hidden className="h-4 w-4" />
                          Abrir
                        </a>
                      </>
                    ) : null}
                    <form action={duplicateReportAction}>
                      <input name="id" type="hidden" value={report.id} />
                      <button
                        className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white px-3 text-sm font-semibold text-[var(--rs-ink)] transition hover:bg-[var(--rs-surface-muted)]"
                        type="submit"
                      >
                        <Copy aria-hidden className="h-4 w-4" />
                        Duplicar
                      </button>
                    </form>
                    <form action={deleteReportAction}>
                      <input name="id" type="hidden" value={report.id} />
                      <ConfirmSubmitButton
                        message={`Excluir o relatório "${report.name}"?`}
                        variant="danger"
                      >
                        Excluir
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                ),
              },
            ]}
            getRowKey={(report) => report.id}
            rows={reports}
          />
        )}
      </section>
    </div>
  );
}
