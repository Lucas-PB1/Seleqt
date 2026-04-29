import { notFound } from "next/navigation";

import { AiSqlPanel } from "@/features/ai-sql";
import { listDataSourcesForAdmin } from "@/features/data-sources";
import {
  ReportPreviewPanel,
  getReportForAdmin,
  updateReportAction,
} from "@/features/reports";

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

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Relatorio
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-950">
          {report.name}
        </h1>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <form action={updateReportAction} className="grid gap-4">
          <input name="id" type="hidden" value={report.id} />
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Nome</label>
              <input
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                defaultValue={report.name}
                name="name"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Fonte</label>
              <select
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                defaultValue={report.dataSourceId}
                name="dataSourceId"
              >
                {dataSources.map((dataSource) => (
                  <option key={dataSource.id} value={dataSource.id}>
                    {dataSource.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Descricao</label>
            <input
              className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
              defaultValue={report.description}
              name="description"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">SQL</label>
            <textarea
              className="min-h-64 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm"
              defaultValue={report.sql}
              name="sql"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Parametros JSON
            </label>
            <textarea
              className="min-h-28 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm"
              defaultValue={JSON.stringify(
                report.parameterDefinitions,
                null,
                2,
              )}
              name="parameterDefinitions"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Status</label>
              <select
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                defaultValue={report.status}
                name="status"
              >
                <option value="draft">Rascunho</option>
                <option value="published">Publicado</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Slug publico
              </label>
              <input
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                defaultValue={report.publicSlug}
                name="publicSlug"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Acesso</label>
              <select
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                defaultValue={report.publicAccess}
                name="publicAccess"
              >
                <option value="open">Aberto</option>
                <option value="token">Token</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Timezone</label>
              <input
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                defaultValue={report.defaultTimezone}
                name="defaultTimezone"
                placeholder="America/Sao_Paulo"
              />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                defaultChecked={report.publicEnabled}
                name="publicEnabled"
                type="checkbox"
              />
              Publicar na landing
            </label>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Novo token publico
              </label>
              <input
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                name="publicToken"
                type="password"
              />
            </div>
          </div>
          <button
            className="w-fit rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
            type="submit"
          >
            Salvar alteracoes
          </button>
        </form>
      </section>

      <AiSqlPanel dataSourceId={report.dataSourceId} />
      <ReportPreviewPanel reportId={report.id} />
    </div>
  );
}
