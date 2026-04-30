import Image from "next/image";

import { LogOut } from "lucide-react";

import { signOut } from "@/auth";
import { Button } from "@/features/shared/components/ui";

async function logoutAction() {
  "use server";

  await signOut({
    redirectTo: "/login",
  });
}

export default function LogoutPage() {
  return (
    <main className="hd-shell flex min-h-screen items-center justify-center px-4 py-12">
      <div className="hd-card w-full max-w-md p-6">
        <Image
          alt="HostDime"
          className="h-10 w-auto"
          height={80}
          priority
          src="/brand/hostdime-logo.png"
          width={390}
        />
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--hd-orange)]">
          Sessão
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--hd-ink)]">
          Sair
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--hd-ink-muted)]">
          Encerre a sessão atual e volte para a tela de login.
        </p>
        <form action={logoutAction} className="mt-6">
          <Button className="w-full" icon={LogOut} type="submit">
            Sair agora
          </Button>
        </form>
      </div>
    </main>
  );
}
