import {
  createDataSourceAction,
  deleteDataSourceAction,
  listDataSourcesForAdmin,
  updateDataSourceAction,
} from "@/features/data-sources";

const fieldClassName =
  "h-10 w-full rounded-md border border-zinc-400 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-600 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200";
const textAreaClassName =
  "min-h-32 w-full rounded-md border border-zinc-400 bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder:text-zinc-600 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200";
const labelClassName = "mb-1 block text-sm font-medium text-zinc-900";

export default async function DataSourcesPage() {
  const dataSources = await listDataSourcesForAdmin();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Fontes
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-950">
          Conexoes Postgres
        </h1>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-950">Nova fonte</h2>
        <form
          action={createDataSourceAction}
          className="mt-4 grid gap-4 md:grid-cols-3"
        >
          <div>
            <label className={labelClassName} htmlFor="name">
              Nome
            </label>
            <input
              className={fieldClassName}
              id="name"
              name="name"
              required
            />
          </div>
          <div>
            <label className={labelClassName} htmlFor="connectionRef">
              connectionRef
            </label>
            <input
              className={fieldClassName}
              id="connectionRef"
              name="connectionRef"
              placeholder="FINANCEIRO"
              required
            />
          </div>
          <div>
            <label className={labelClassName} htmlFor="schemaVersion">
              Versao do schema
            </label>
            <input
              className={fieldClassName}
              id="schemaVersion"
              name="schemaVersion"
              placeholder="v1"
            />
          </div>
          <input name="type" type="hidden" value="postgres" />
          <div className="md:col-span-3">
            <label className={labelClassName} htmlFor="schemaDoc">
              Schema Markdown
            </label>
            <textarea
              className={textAreaClassName}
              id="schemaDoc"
              name="schemaDoc"
            />
          </div>
          <div className="md:col-span-3">
            <button
              className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
              type="submit"
            >
              Salvar fonte
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        {dataSources.map((dataSource) => (
          <article
            className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
            key={dataSource.id}
          >
            <form
              action={updateDataSourceAction}
              className="grid gap-4 md:grid-cols-3"
            >
              <input name="id" type="hidden" value={dataSource.id} />
              <input name="type" type="hidden" value="postgres" />
              <div>
                <label className={labelClassName}>Nome</label>
                <input
                  className={fieldClassName}
                  defaultValue={dataSource.name}
                  name="name"
                />
              </div>
              <div>
                <label className={labelClassName}>connectionRef</label>
                <input
                  className={fieldClassName}
                  defaultValue={dataSource.connectionRef}
                  name="connectionRef"
                />
              </div>
              <div>
                <label className={labelClassName}>Versao do schema</label>
                <input
                  className={fieldClassName}
                  defaultValue={dataSource.schemaVersion}
                  name="schemaVersion"
                />
              </div>
              <div className="md:col-span-3">
                <label className={labelClassName}>Schema Markdown</label>
                <textarea
                  className={textAreaClassName}
                  defaultValue={dataSource.schemaDoc}
                  name="schemaDoc"
                />
              </div>
              <div className="flex flex-wrap gap-2 md:col-span-3">
                <button
                  className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
                  type="submit"
                >
                  Atualizar
                </button>
                <a
                  className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100"
                  href={`/api/admin/data-sources/${dataSource.id}/test`}
                >
                  Testar
                </a>
                <a
                  className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-100"
                  href={`/api/admin/data-sources/${dataSource.id}/schema`}
                >
                  Gerar schema
                </a>
              </div>
            </form>
            <form action={deleteDataSourceAction} className="mt-3">
              <input name="id" type="hidden" value={dataSource.id} />
              <button
                className="text-sm font-medium text-red-700 hover:text-red-800"
                type="submit"
              >
                Excluir fonte
              </button>
            </form>
          </article>
        ))}
      </section>
    </div>
  );
}
