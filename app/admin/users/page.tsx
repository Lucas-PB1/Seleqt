import { requireAdminSession } from "@/features/auth/server/authorization";
import { DataTable, PageHeader } from "@/features/shared/components/ui";
import { ConfirmSubmitButton } from "@/features/shared/components/ui/confirm-submit-button";
import { UserCreateForm } from "@/features/users/components/user-create-form";
import { deleteUserAction } from "@/features/users/server/actions";
import { getUserRepository } from "@/features/users/server/user-repository";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await requireAdminSession();
  const users = await getUserRepository().list();

  return (
    <div className="space-y-8">
      <PageHeader
        description="Quem pode entrar neste painel. Todos os usuários são administradores."
        eyebrow="Usuários"
        title="Acesso ao painel"
      />

      <section className="rs-card overflow-hidden">
        <div className="border-b border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-5 py-4">
          <h2 className="rs-section-title">Novo usuário</h2>
        </div>
        <div className="p-5">
          <UserCreateForm />
        </div>
      </section>

      <DataTable
        columns={[
          {
            key: "user",
            header: "Usuário",
            render: (user) => (
              <div>
                <p className="font-semibold">{user.name || user.email}</p>
                {user.name ? (
                  <p className="text-xs text-[var(--rs-ink-muted)]">
                    {user.email}
                  </p>
                ) : null}
              </div>
            ),
          },
          {
            key: "created",
            header: "Criado em",
            render: (user) =>
              new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(
                new Date(user.createdAt),
              ),
          },
          {
            key: "actions",
            header: "Ações",
            align: "right",
            render: (user) =>
              user.id === session.user.id ? (
                <span className="text-xs text-[var(--rs-ink-muted)]">Você</span>
              ) : (
                <form action={deleteUserAction}>
                  <input name="id" type="hidden" value={user.id} />
                  <ConfirmSubmitButton
                    message={`Remover o acesso de ${user.email}?`}
                    variant="danger"
                  >
                    Remover
                  </ConfirmSubmitButton>
                </form>
              ),
          },
        ]}
        getRowKey={(user) => user.id}
        rows={users}
      />
    </div>
  );
}
