import { signOut } from "@/auth";

async function logoutAction() {
  "use server";

  await signOut({
    redirectTo: "/login",
  });
}

export default function LogoutPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Sessao
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">Sair</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          Encerre a sessao atual e volte para a tela de login.
        </p>
        <form action={logoutAction} className="mt-6">
          <button
            className="flex h-11 w-full items-center justify-center rounded-md bg-zinc-950 px-4 text-sm font-semibold text-white transition hover:bg-zinc-800"
            type="submit"
          >
            Sair agora
          </button>
        </form>
      </div>
    </main>
  );
}
