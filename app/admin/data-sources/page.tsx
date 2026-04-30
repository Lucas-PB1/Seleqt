import { Download, RefreshCw, Server } from "lucide-react";

import {
  deleteDataSourceAction,
  listDataSourcesForAdmin,
  syncDataSourceSchemaAction,
  updateDataSourceAction,
} from "@/features/data-sources";
import { NewDataSourceForm } from "@/features/data-sources/components/new-data-source-form";
import type { DataSourceType } from "@/features/data-sources/types";
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  LinkButton,
  PageHeader,
  Select,
  Textarea,
} from "@/features/shared/components/ui";
import { ConfirmSubmitButton } from "@/features/shared/components/ui/confirm-submit-button";

/** Coluna de rótulo (lista tipo definição). */
const rowLabelClass =
  "text-sm font-semibold text-[var(--hd-ink-muted)] sm:w-36 sm:flex-shrink-0 sm:pt-2.5";

const dataSourceTypeLabel: Record<DataSourceType, string> = {
  mysql: "MySQL",
  postgres: "Postgres",
};

const connectionPlaceholder: Record<DataSourceType, string> = {
  mysql: "mysql://root:senha@shared-mysql:3306/base",
  postgres: "postgres://utilizador:senha@host:porta/base",
};

export default async function DataSourcesPage() {
  const dataSources = await listDataSourcesForAdmin();

  return (
    <div className="space-y-8">
      <PageHeader
        description="Cadastre conexões Postgres e MySQL, valide credenciais e mantenha o schema sincronizado para relatórios e IA."
        eyebrow="Fontes"
        title="Conexões SQL"
      />

      <section className="hd-card overflow-hidden">
        <div className="border-b border-[var(--hd-border)] bg-[var(--hd-surface-muted)] px-4 py-4 sm:px-5">
          <h2 className="hd-section-title">Nova fonte</h2>
          <p className="mt-1 text-sm text-[var(--hd-ink-muted)]">
            A conexão é validada antes de salvar e as credenciais ficam cifradas
            no servidor.
          </p>
        </div>
        <div className="px-4 pb-5 pt-2 sm:px-5">
          <NewDataSourceForm />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="hd-section-title">Fontes cadastradas</h2>
          <p className="text-sm text-[var(--hd-ink-muted)]">
            {dataSources.length} fonte(s) disponível(is).
          </p>
        </div>
        {dataSources.length === 0 ? (
          <EmptyState
            description="Crie uma fonte SQL para começar a validar consultas."
            icon={Server}
            title="Nenhuma fonte cadastrada"
          />
        ) : null}
        {dataSources.map((dataSource) => (
          <article className="hd-card overflow-hidden" key={dataSource.id}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hd-border)] bg-[var(--hd-surface-muted)] px-4 py-3 sm:px-5">
              <div>
                <h3 className="font-semibold text-[var(--hd-ink)]">
                  {dataSource.name}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-[var(--hd-ink-subtle)]">
                  {dataSource.id}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="brand">
                  {dataSourceTypeLabel[dataSource.type]}
                </Badge>
                {dataSource.schemaDoc ? (
                  <Badge tone="success">Schema sincronizado</Badge>
                ) : (
                  <Badge tone="warning">Sem schema</Badge>
                )}
              </div>
            </div>

            <div className="divide-y divide-[var(--hd-border)]">
              <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                <span className={rowLabelClass}>Schema</span>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm text-[var(--hd-ink-muted)]">
                    {dataSource.schemaDoc ? (
                      <>
                        Sincronizado · versão{" "}
                        <span className="font-mono text-[var(--hd-ink)]">
                          {dataSource.schemaVersion ?? "—"}
                        </span>
                      </>
                    ) : (
                      <span className="text-amber-800">
                        Sem schema salvo para IA SQL.
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <form
                      action={syncDataSourceSchemaAction}
                      className="inline"
                    >
                      <input name="id" type="hidden" value={dataSource.id} />
                      <Button
                        disabled={!dataSource.hasStoredConnection}
                        icon={RefreshCw}
                        size="sm"
                        type="submit"
                      >
                        Atualizar schema
                      </Button>
                    </form>
                    <LinkButton
                      icon={Download}
                      size="sm"
                      variant="secondary"
                      href={`/api/admin/data-sources/${dataSource.id}/schema`}
                    >
                      Baixar Markdown
                    </LinkButton>
                  </div>
                  {!dataSource.hasStoredConnection ? (
                    <p className="text-xs text-red-700">
                      Guarde uma URL na linha abaixo antes de atualizar o
                      schema.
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

                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                  <label
                    className={rowLabelClass}
                    htmlFor={`name-${dataSource.id}`}
                  >
                    Nome
                  </label>
                  <div className="min-w-0 flex-1">
                    <Input
                      defaultValue={dataSource.name}
                      id={`name-${dataSource.id}`}
                      name="name"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                  <label
                    className={rowLabelClass}
                    htmlFor={`type-${dataSource.id}`}
                  >
                    Tipo
                  </label>
                  <div className="min-w-0 flex-1">
                    <Select
                      defaultValue={dataSource.type}
                      id={`type-${dataSource.id}`}
                      name="type"
                    >
                      <option value="postgres">Postgres</option>
                      <option value="mysql">MySQL</option>
                    </Select>
                  </div>
                </div>

                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-6 sm:px-5">
                  <span className={rowLabelClass}>URL de conexão</span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs text-[var(--hd-ink-muted)]">
                      {dataSource.hasStoredConnection ? (
                        <>Credenciais guardadas no servidor (cifrado).</>
                      ) : (
                        <span className="text-red-700">
                          Nenhuma URL guardada.
                        </span>
                      )}{" "}
                      Nova URL substitui a anterior; vazio mantém a atual.
                    </p>
                    <Input
                      autoComplete="off"
                      id={`pg-url-${dataSource.id}`}
                      name="connectionUrl"
                      placeholder={connectionPlaceholder[dataSource.type]}
                      type="password"
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--hd-ink-muted)]">
                      <input
                        className="h-4 w-4 rounded border-[var(--hd-border-strong)] text-[var(--hd-orange)] focus:ring-[var(--hd-orange)]"
                        name="clearStoredConnection"
                        type="checkbox"
                      />
                      Remover URL guardada
                    </label>
                  </div>
                </div>

                <details className="group border-t border-[var(--hd-border)] px-4 py-3 sm:px-5">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--hd-ink-muted)] marker:hidden [&::-webkit-details-marker]:hidden">
                    <span className="inline-flex items-center gap-1">
                      <span className="text-[var(--hd-ink-subtle)] transition group-open:rotate-90">
                        ▸
                      </span>
                      Edição manual do schema
                    </span>
                  </summary>
                  <div className="mt-4 space-y-4 border-l-2 border-[var(--hd-border)] pl-4">
                    <Field htmlFor={`sv-${dataSource.id}`} label="Versão">
                      <Input
                        defaultValue={dataSource.schemaVersion}
                        id={`sv-${dataSource.id}`}
                        name="schemaVersion"
                      />
                    </Field>
                    <Field htmlFor={`sd-${dataSource.id}`} label="Markdown">
                      <Textarea
                        className="min-h-28 font-mono text-xs leading-relaxed"
                        defaultValue={dataSource.schemaDoc}
                        id={`sd-${dataSource.id}`}
                        name="schemaDoc"
                      />
                    </Field>
                  </div>
                </details>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hd-border)] bg-[var(--hd-surface-muted)] px-4 py-3 sm:px-5">
                <div className="flex flex-wrap gap-2">
                  <Button form={`edit-ds-${dataSource.id}`} type="submit">
                    Guardar alterações
                  </Button>
                  <LinkButton
                    variant="secondary"
                    href={`/api/admin/data-sources/${dataSource.id}/test`}
                  >
                    Testar conexão
                  </LinkButton>
                </div>
                <form action={deleteDataSourceAction} className="inline">
                  <input name="id" type="hidden" value={dataSource.id} />
                  <ConfirmSubmitButton
                    message={`Excluir a fonte "${dataSource.name}"?`}
                  >
                    Excluir fonte
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
