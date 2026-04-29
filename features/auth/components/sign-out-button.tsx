import { signOutAction } from "@/features/auth/server/actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
        type="submit"
      >
        Sair
      </button>
    </form>
  );
}
