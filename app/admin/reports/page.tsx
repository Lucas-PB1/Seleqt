import Link from "next/link";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import {
  createReportAction,
  deleteReportAction,
  listReportsForAdmin,
} from "@/features/reports";

const emptyParameters = "[]";

export default async function ReportsPage() {
  const [reports, dataSources] = await Promise.all([
    listReportsForAdmin(),
    listDataSourcesForAdmin(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Relatorios
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-950">
          SQL manual revisado
        </h1>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-950">Novo relatorio</h2>
        <form action={createReportAction} className="mt-4 grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="name">
                Nome
              </label>
              <input
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                id="name"
                name="name"
                required
              />
            </div>
            <div>
              <label
                className="mb-1 block text-sm font-medium"
                htmlFor="dataSourceId"
              >
                Fonte
              </label>
              <select
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
                id="dataSourceId"
                name="dataSourceId"
                required
              >
                <option value="">Selecione</option>
                {dataSources.map((dataSource) => (
                  <option key={dataSource.id} value={dataSource.id}>
                    {dataSource.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label
              className="mb-1 block text-sm font-medium"
              htmlFor="description"
            >
              Descricao
            </label>
            <input
              className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm"
              id="description"
              name="description"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="sql">
              SQL
            </label>
            <textarea
              className="min-h-48 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm"
              id="sql"
              name="sql"
              placeholder="select * from tabela where criado_em >= :inicio"
              required
            />
          </div>
          <input
            name="parameterDefinitions"
            type="hidden"
            value={emptyParameters}
          />
          <input name="status" type="hidden" value="draft" />
          <input name="publicAccess" type="hidden" value="open" />
          <button
            className="w-fit rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
            type="submit"
          >
            Criar relatorio
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-zinc-950">Cadastrados</h2>
        </div>
        <div className="divide-y divide-zinc-100">
          {reports.length === 0 ? (
            <p className="px-5 py-8 text-sm text-zinc-500">
              Nenhum relatorio criado.
            </p>
          ) : (
            reports.map((report) => (
              <div
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                key={report.id}
              >
                <div>
                  <Link
                    className="font-medium text-zinc-950 hover:text-emerald-700"
                    href={`/admin/reports/${report.id}`}
                  >
                    {report.name}
                  </Link>
                  <p className="text-sm text-zinc-500">
                    {report.status} ·{" "}
                    {report.publicEnabled ? "publico" : "privado"}
                  </p>
                </div>
                <form action={deleteReportAction}>
                  <input name="id" type="hidden" value={report.id} />
                  <button
                    className="text-sm font-medium text-red-700 hover:text-red-800"
                    type="submit"
                  >
                    Excluir
                  </button>
                </form>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
