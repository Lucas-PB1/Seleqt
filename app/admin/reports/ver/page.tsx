import Link from "next/link";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import { listReportsForAdmin } from "@/features/reports";
import type { Report } from "@/features/reports/types";

const fieldClassName =
  "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";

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
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Relatórios
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
          Escolher e abrir
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Filtre por fonte e nome, depois abra a página pública ou edite no admin. A vista pública só
          funciona com relatório <strong>publicado</strong>, <strong>na landing</strong> e com{" "}
          <strong>slug</strong> definido.
        </p>
      </header>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <form
          className="border-b border-zinc-100 px-4 py-4 sm:px-5"
          action="/admin/reports/ver"
          method="get"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="filter-fonte">
                Fonte de dados
              </label>
              <select
                className={fieldClassName}
                defaultValue={fonte}
                id="filter-fonte"
                name="fonte"
              >
                <option value="">Todas</option>
                {dataSources.map((dataSource) => (
                  <option key={dataSource.id} value={dataSource.id}>
                    {dataSource.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600" htmlFor="filter-q">
                Nome contém
              </label>
              <input
                className={fieldClassName}
                defaultValue={q}
                id="filter-q"
                name="q"
                placeholder="Ex.: vendas"
                type="search"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
              type="submit"
            >
              Aplicar filtros
            </button>
            {(fonte || q) && (
              <Link
                className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                href="/admin/reports/ver"
              >
                Limpar
              </Link>
            )}
          </div>
        </form>

        <div className="divide-y divide-zinc-100">
          {filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-zinc-500 sm:px-5">
              Nenhum relatório com estes filtros.
            </p>
          ) : (
            filtered.map((report) => {
              const sourceName = sourceById.get(report.dataSourceId) ?? report.dataSourceId;
              const openPublic = canOpenPublicPage(report);
              const slug = report.publicSlug?.trim();

              return (
                <div
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  key={report.id}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-950">{report.name}</p>
                    <p className="text-sm text-zinc-500">
                      {sourceName} · {report.status === "published" ? "Publicado" : "Rascunho"} ·{" "}
                      {report.publicEnabled ? "na landing" : "fora da landing"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-50"
                      href={`/admin/reports/${report.id}`}
                    >
                      Editar
                    </Link>
                    {openPublic && slug ? (
                      <Link
                        className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
                        href={`/r/${slug}`}
                        rel="noopener noreferrer"
                        target="_blank"
                        title={
                          report.publicAccess === "token"
                            ? "Se o acesso for por token, use ?t=seu-token na URL."
                            : undefined
                        }
                      >
                        Ver página pública
                      </Link>
                    ) : (
                      <span className="rounded-md bg-zinc-100 px-3 py-2 text-sm text-zinc-500">
                        Página pública indisponível
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <p className="text-center text-sm text-zinc-500">
        <Link className="font-medium text-emerald-800 underline hover:text-emerald-900" href="/admin/reports">
          Voltar a relatórios
        </Link>
      </p>
    </div>
  );
}
