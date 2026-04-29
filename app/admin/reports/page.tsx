import Link from "next/link";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import {
  NewReportForm,
  deleteReportAction,
  listReportsForAdmin,
} from "@/features/reports";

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
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Relatórios
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
          SQL manual revisado
        </h1>
      </header>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-zinc-950">Novo relatório</h2>
          <p className="mt-1 text-sm text-zinc-600">
            <strong>SQL manual</strong> ou <strong>Gerar com Gemini</strong>. Depois use{" "}
            <strong>Testar consulta</strong> (pré-visualização na base); só então{" "}
            <strong>Criar relatório</strong> fica disponível.
          </p>
        </div>
        <div className="px-5 pb-5 pt-2">
          <NewReportForm dataSources={dataSourceOptions} />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-zinc-950">Cadastrados</h2>
        </div>
        <div className="divide-y divide-zinc-100">
          {reports.length === 0 ? (
            <p className="px-5 py-8 text-sm text-zinc-500">Nenhum relatório criado.</p>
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
                    {report.status} · {report.publicEnabled ? "público" : "privado"}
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
