import {
  deleteDataSourceAction,
  listDataSourcesForAdmin,
  syncDataSourceSchemaAction,
  updateDataSourceAction,
} from "@/features/data-sources";
import { NewDataSourceForm } from "@/features/data-sources/components/new-data-source-form";

const fieldClassName =
  "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const textAreaClassName =
  "min-h-28 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";

/** Coluna de rótulo (lista tipo definição). */
const rowLabelClass =
  "text-sm font-medium text-zinc-500 sm:w-36 sm:flex-shrink-0 sm:pt-2.5";

export default async function DataSourcesPage() {
  const dataSources = await listDataSourcesForAdmin();

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Fontes
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
          Conexões Postgres
        </h1>
      </header>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-4 py-4 sm:px-5">
          <h2 className="text-base font-semibold text-zinc-950">Nova fonte</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Nome e URL → <strong>Testar conexão e carregar schema</strong> →{" "}
            <strong>Salvar</strong>. O servidor valida outra vez ao gravar. URL cifrada com
            AUTH_SECRET. Docker:{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs">
              pnpm db:populate
            </code>{" "}
            /{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs">
              pnpm db:reset
            </code>
            .
          </p>
        </div>
        <div className="px-4 pb-5 pt-2 sm:px-5">
          <NewDataSourceForm />
        </div>
      </section>

      <section className="space-y-6">
        {dataSources.map((dataSource) => (
          <article
            className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm"
            key={dataSource.id}
          >
            <div className="border-b border-zinc-100 px-4 py-3 sm:px-5">
              <h3 className="font-semibold text-zinc-950">{dataSource.name}</h3>
              <p className="mt-0.5 font-mono text-xs text-zinc-400">{dataSource.id}</p>
            </div>

            <div className="divide-y divide-zinc-100">
              <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                <span className={rowLabelClass}>Schema</span>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm text-zinc-700">
                    {dataSource.schemaDoc ? (
                      <>
                        Sincronizado · versão{" "}
                        <span className="font-mono text-zinc-900">
                          {dataSource.schemaVersion ?? "—"}
                        </span>
                      </>
                    ) : (
                      <span className="text-amber-800">
                        Sem schema guardado — necessário para IA SQL.
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={syncDataSourceSchemaAction} className="inline">
                      <input name="id" type="hidden" value={dataSource.id} />
                      <button
                        className="rounded-md border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={!dataSource.hasStoredPostgresUrl}
                        type="submit"
                      >
                        Atualizar schema
                      </button>
                    </form>
                    <a
                      className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
                      href={`/api/admin/data-sources/${dataSource.id}/schema`}
                    >
                      Baixar Markdown
                    </a>
                  </div>
                  {!dataSource.hasStoredPostgresUrl ? (
                    <p className="text-xs text-red-700">
                      Guarde uma URL na linha abaixo antes de atualizar o schema.
                    </p>
                  ) : null}
                </div>
              </div>

              <form
                action={updateDataSourceAction}
                className="contents"
                id={`edit-ds-${dataSource.id}`}
              >
                <input name="id" type="hidden" value={dataSource.id} />
                <input name="type" type="hidden" value="postgres" />

                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                  <label className={rowLabelClass} htmlFor={`name-${dataSource.id}`}>
                    Nome
                  </label>
                  <div className="min-w-0 flex-1">
                    <input
                      className={fieldClassName}
                      defaultValue={dataSource.name}
                      id={`name-${dataSource.id}`}
                      name="name"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                  <span className={rowLabelClass}>URL Postgres</span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs text-zinc-600">
                      {dataSource.hasStoredPostgresUrl ? (
                        <>Credenciais guardadas no servidor (cifrado).</>
                      ) : (
                        <span className="text-red-700">Nenhuma URL guardada.</span>
                      )}{" "}
                      Nova URL substitui a anterior; vazio mantém a atual.
                    </p>
                    <input
                      autoComplete="off"
                      className={fieldClassName}
                      id={`pg-url-${dataSource.id}`}
                      name="postgresConnectionUrl"
                      placeholder="postgres://utilizador:senha@host:porta/base"
                      type="password"
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
                      <input
                        className="h-4 w-4 rounded border-zinc-300 text-emerald-700 focus:ring-emerald-600"
                        name="clearStoredPostgresConnection"
                        type="checkbox"
                      />
                      Remover URL guardada
                    </label>
                  </div>
                </div>

                <details className="group border-t border-zinc-100 px-4 py-3 sm:px-5">
                  <summary className="cursor-pointer list-none text-sm font-medium text-zinc-600 marker:hidden [&::-webkit-details-marker]:hidden">
                    <span className="inline-flex items-center gap-1">
                      <span className="text-zinc-400 transition group-open:rotate-90">▸</span>
                      Edição manual do schema
                    </span>
                  </summary>
                  <div className="mt-4 space-y-4 border-l-2 border-zinc-100 pl-4">
                    <div>
                      <label
                        className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-500"
                        htmlFor={`sv-${dataSource.id}`}
                      >
                        Versão
                      </label>
                      <input
                        className={fieldClassName}
                        defaultValue={dataSource.schemaVersion}
                        id={`sv-${dataSource.id}`}
                        name="schemaVersion"
                      />
                    </div>
                    <div>
                      <label
                        className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-500"
                        htmlFor={`sd-${dataSource.id}`}
                      >
                        Markdown
                      </label>
                      <textarea
                        className={textAreaClassName}
                        defaultValue={dataSource.schemaDoc}
                        id={`sd-${dataSource.id}`}
                        name="schemaDoc"
                      />
                    </div>
                  </div>
                </details>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/80 px-4 py-3 sm:px-5">
                <div className="flex flex-wrap gap-2">
                  <button
                    className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                    form={`edit-ds-${dataSource.id}`}
                    type="submit"
                  >
                    Guardar alterações
                  </button>
                  <a
                    className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
                    href={`/api/admin/data-sources/${dataSource.id}/test`}
                  >
                    Testar conexão
                  </a>
                </div>
                <form action={deleteDataSourceAction} className="inline">
                  <input name="id" type="hidden" value={dataSource.id} />
                  <button
                    className="text-sm font-medium text-red-600 hover:text-red-700"
                    type="submit"
                  >
                    Excluir fonte
                  </button>
                </form>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
