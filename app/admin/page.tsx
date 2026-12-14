import Link from "next/link";

import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock3,
  Database,
  ExternalLink,
  Globe2,
  Plus,
  ServerCog,
  TrendingUp,
} from "lucide-react";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import { listReportsForAdmin } from "@/features/reports";
import {
  MotionItem,
  MotionReveal,
  MotionStagger,
} from "@/features/shared/components/motion";
import {
  Badge,
  DataTable,
  EmptyState,
  LinkButton,
} from "@/features/shared/components/ui";

export default async function AdminPage() {
  const [dataSources, reports] = await Promise.all([
    listDataSourcesForAdmin(),
    listReportsForAdmin(),
  ]);
  const publishedReports = reports.filter(
    (report) => report.status === "published",
  );
  const publicReports = reports.filter(
    (report) => report.publicEnabled && report.publicSlug,
  );
  const draftReports = reports.filter((report) => report.status === "draft");
  const sourcesWithoutSchema = dataSources.filter(
    (dataSource) => !dataSource.schemaDoc,
  );
  const recentReports = reports.slice(0, 6);
  const publicationRate =
    reports.length > 0
      ? Math.round((publishedReports.length / reports.length) * 100)
      : 0;

  const metrics = [
    {
      label: "Fontes conectadas",
      value: dataSources.length,
      href: "/admin/data-sources",
      detail:
        sourcesWithoutSchema.length > 0
          ? `${sourcesWithoutSchema.length} sem schema`
          : "Schemas em dia",
      icon: Database,
      tone: sourcesWithoutSchema.length > 0 ? "warning" : "success",
    },
    {
      label: "Relatórios",
      value: reports.length,
      href: "/admin/reports",
      detail: `${draftReports.length} rascunho(s)`,
      icon: BarChart3,
      tone: "brand",
    },
    {
      label: "Publicados",
      value: publishedReports.length,
      href: "/admin/reports/ver",
      detail: `${publicationRate}% do catálogo`,
      icon: CheckCircle2,
      tone: "success",
    },
    {
      label: "Páginas públicas",
      value: publicReports.length,
      href: "/admin/reports/ver",
      detail: "Landing ativa",
      icon: Globe2,
      tone: "brand",
    },
  ] as const;

  return (
    <div className="space-y-8">
      <MotionReveal>
        <section className="relative overflow-hidden rounded-[var(--radius-surface)] bg-[var(--rs-ink)] p-6 text-white shadow-2xl shadow-slate-900/10 sm:p-8">
          <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[var(--rs-primary)]/35 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
                Admin
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Painel do Seleqt
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/65">
                Visão operacional das fontes conectadas, relatórios publicados e
                páginas públicas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <LinkButton
                href="/admin/data-sources"
                icon={Database}
                variant="secondary"
              >
                Nova fonte
              </LinkButton>
              <LinkButton href="/admin/reports" icon={BarChart3}>
                Novo relatório
              </LinkButton>
            </div>
          </div>
        </section>
      </MotionReveal>

      <MotionStagger className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <MotionItem key={metric.label}>
              <Link
                className="rs-card group block h-full p-4 transition sm:p-5 hover:-translate-y-1 hover:border-[var(--rs-primary)] hover:shadow-xl hover:shadow-slate-900/8"
                href={metric.href}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] bg-[var(--rs-primary-soft)] text-[var(--rs-primary)] transition group-hover:scale-105 sm:h-11 sm:w-11">
                    <Icon aria-hidden className="h-5 w-5" />
                  </span>
                  <Badge tone={metric.tone}>{metric.detail}</Badge>
                </div>
                <p className="mt-3 text-sm font-semibold text-[var(--rs-ink-muted)] sm:mt-5">
                  {metric.label}
                </p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-[var(--rs-ink)] sm:mt-2 sm:text-4xl">
                  {metric.value}
                </p>
              </Link>
            </MotionItem>
          );
        })}
      </MotionStagger>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <MotionReveal>
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="rs-section-title">Relatórios recentes</h2>
                <p className="text-sm text-[var(--rs-ink-muted)]">
                  Últimos itens do catálogo administrativo.
                </p>
              </div>
              <Link
                className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--rs-primary)] hover:underline"
                href="/admin/reports/ver"
              >
                Explorar
                <ExternalLink aria-hidden className="h-4 w-4" />
              </Link>
            </div>
            {recentReports.length === 0 ? (
              <EmptyState
                description="Crie uma fonte de dados e cadastre o primeiro relatório."
                icon={BarChart3}
                title="Nenhum relatório cadastrado"
              />
            ) : (
              <DataTable
                columns={[
                  {
                    key: "name",
                    header: "Relatório",
                    render: (report) => (
                      <Link
                        className="font-semibold text-[var(--rs-ink)] hover:text-[var(--rs-primary)]"
                        href={`/admin/reports/${report.id}`}
                      >
                        {report.name}
                      </Link>
                    ),
                  },
                  {
                    key: "status",
                    header: "Status",
                    render: (report) => (
                      <Badge
                        tone={
                          report.status === "published" ? "success" : "warning"
                        }
                      >
                        {report.status === "published"
                          ? "Publicado"
                          : "Rascunho"}
                      </Badge>
                    ),
                  },
                  {
                    key: "public",
                    header: "Público",
                    render: (report) =>
                      report.publicEnabled ? (
                        <Badge tone="brand">Landing</Badge>
                      ) : (
                        <Badge>Privado</Badge>
                      ),
                  },
                ]}
                getRowKey={(report) => report.id}
                rows={recentReports}
              />
            )}
          </section>
        </MotionReveal>

        <MotionReveal delay={0.12}>
          <aside className="space-y-4">
            <section className="rs-card overflow-hidden">
              <div className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-5 py-4">
                <h2 className="rs-section-title">Saúde operacional</h2>
                <p className="mt-1 text-sm text-[var(--rs-ink-muted)]">
                  Pontos para manter os relatórios prontos.
                </p>
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--rs-ink)]">
                      Taxa de publicação
                    </span>
                    <span className="font-semibold text-[var(--rs-primary)]">
                      {publicationRate}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--rs-surface-muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--rs-primary)]"
                      style={{ width: `${publicationRate}%` }}
                    />
                  </div>
                </div>

                {[
                  {
                    icon: Activity,
                    label: "Schemas pendentes",
                    value: sourcesWithoutSchema.length,
                  },
                  {
                    icon: Clock3,
                    label: "Rascunhos",
                    value: draftReports.length,
                  },
                  {
                    icon: ServerCog,
                    label: "Fontes ativas",
                    value: dataSources.length,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      className="flex items-center justify-between rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white px-3 py-3"
                      key={item.label}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] bg-[var(--rs-primary-soft)] text-[var(--rs-primary)]">
                          <Icon aria-hidden className="h-4 w-4" />
                        </span>
                        <span className="text-sm font-semibold text-[var(--rs-ink)]">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-lg font-semibold text-[var(--rs-ink)]">
                        {item.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rs-card p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
                Atalho
              </p>
              <h2 className="mt-2 text-lg font-semibold text-[var(--rs-ink)]">
                Criar fluxo novo
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--rs-ink-muted)]">
                Comece por uma fonte validada e depois crie o relatório SQL.
              </p>
              <div className="mt-4 grid gap-2">
                <LinkButton href="/admin/data-sources" icon={Plus}>
                  Adicionar fonte
                </LinkButton>
                <LinkButton
                  href="/admin/reports"
                  icon={TrendingUp}
                  variant="secondary"
                >
                  Criar relatório
                </LinkButton>
              </div>
            </section>
          </aside>
        </MotionReveal>
      </div>
    </div>
  );
}
