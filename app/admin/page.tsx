import Link from "next/link";

import { listDataSourcesForAdmin } from "@/features/data-sources";
import { listReportsForAdmin } from "@/features/reports";

export default async function AdminPage() {
  const [dataSources, reports] = await Promise.all([
    listDataSourcesForAdmin(),
    listReportsForAdmin(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Admin
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-950">
          Painel de relatorios
        </h1>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <Link
          className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-emerald-300"
          href="/admin/data-sources"
        >
          <p className="text-sm text-zinc-500">Fontes de dados</p>
          <p className="mt-2 text-3xl font-semibold text-zinc-950">
            {dataSources.length}
          </p>
        </Link>
        <Link
          className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-emerald-300"
          href="/admin/reports"
        >
          <p className="text-sm text-zinc-500">Relatorios</p>
          <p className="mt-2 text-3xl font-semibold text-zinc-950">
            {reports.length}
          </p>
        </Link>
      </section>
    </div>
  );
}
