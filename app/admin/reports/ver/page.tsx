import Link from "next/link";

import { ExternalLink, Filter, Search } from "lucide-react";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import { listReportsForAdmin } from "@/features/reports";
import type { Report } from "@/features/reports/types";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Field,
  Input,
  LinkButton,
  PageHeader,
  Select,
} from "@/features/shared/components/ui";

function filterReports(
  reports: Report[],
  fonteId: string | undefined,
  nameQuery: string | undefined,
): Report[] {
  const fonte = fonteId?.trim();
  const q = nameQuery?.trim().toLowerCase();

  return reports.filter((report) => {
    if (fonte && report.dataSourceId !== fonte) {
      return false;
    }

    if (q && !report.name.toLowerCase().includes(q)) {
      return false;
    }

    return true;
  });
}

function canOpenPublicPage(report: Report): boolean {
  return (
    report.status === "published" &&
    report.publicEnabled === true &&
    Boolean(report.publicSlug?.trim())
  );
}

export default async function ReportsExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ fonte?: string; q?: string }>;
}) {
  const query = await searchParams;
  const fonte = typeof query.fonte === "string" ? query.fonte : "";
  const q = typeof query.q === "string" ? query.q : "";

  const [reports, dataSources] = await Promise.all([
    listReportsForAdmin(),
    listDataSourcesForAdmin(),
  ]);

  const sourceById = new Map(
    dataSources.map((dataSource) => [dataSource.id, dataSource.name]),
  );

  const filtered = filterReports(reports, fonte || undefined, q || undefined);

  return (
    <div className="space-y-8">
      <PageHeader
        description="Filtre, edite ou abra relatórios publicados."
        eyebrow="Relatórios"
        title="Explorar"
      />

      <section className="rs-card overflow-hidden">
        <form
          className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-4 sm:px-5"
          action="/admin/reports/ver"
          method="get"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field htmlFor="filter-fonte" label="Fonte de dados">
              <Select defaultValue={fonte} id="filter-fonte" name="fonte">
                <option value="">Todas</option>
                {dataSources.map((dataSource) => (
                  <option key={dataSource.id} value={dataSource.id}>
                    {dataSource.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field htmlFor="filter-q" label="Nome contém">
              <Input
                defaultValue={q}
                id="filter-q"
                name="q"
                placeholder="Ex.: vendas"
                type="search"
              />
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button icon={Filter} type="submit">
              Aplicar filtros
            </Button>
            {(fonte || q) && (
              <LinkButton href="/admin/reports/ver" variant="secondary">
                Limpar
              </LinkButton>
            )}
          </div>
        </form>

        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              description="Ajuste os filtros ou crie um novo relatório."
              icon={Search}
              title="Nenhum relatório encontrado"
            />
          </div>
        ) : (
          <DataTable
            className="rounded-none border-0"
            columns={[
              {
                key: "name",
                header: "Relatório",
                render: (report) => (
                  <div className="min-w-64">
                    <p className="font-semibold text-[var(--rs-ink)]">
                      {report.name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--rs-ink-muted)]">
                      {sourceById.get(report.dataSourceId) ??
                        report.dataSourceId}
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
                header: "Landing",
                render: (report) =>
                  report.publicEnabled ? (
                    <Badge tone="brand">Disponível</Badge>
                  ) : (
                    <Badge>Fora</Badge>
                  ),
              },
              {
                key: "actions",
                header: "Ações",
                align: "right",
                render: (report) => {
                  const openPublic = canOpenPublicPage(report);
                  const slug = report.publicSlug?.trim();

                  return (
                    <div className="flex justify-end gap-2">
                      <Link
                        className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-[var(--rs-border)] bg-white px-3 text-sm font-semibold text-[var(--rs-ink)] transition hover:bg-[var(--rs-surface-muted)]"
                        href={`/admin/reports/${report.id}`}
                      >
                        Editar
                      </Link>
                      {openPublic && slug ? (
                        <Link
                          className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--rs-primary)] px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--rs-primary-strong)]"
                          href={`/r/${slug}`}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          Abrir
                          <ExternalLink aria-hidden className="h-4 w-4" />
                        </Link>
                      ) : (
                        <Badge>Indisponível</Badge>
                      )}
                    </div>
                  );
                },
              },
            ]}
            getRowKey={(report) => report.id}
            rows={filtered}
          />
        )}
      </section>

      <p className="text-center text-sm text-[var(--rs-ink-muted)]">
        <Link
          className="font-semibold text-[var(--rs-primary)] underline"
          href="/admin/reports"
        >
          Voltar a relatórios
        </Link>
      </p>
    </div>
  );
}
