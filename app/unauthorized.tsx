import Link from "next/link";

import { ShieldAlert } from "lucide-react";

import { LinkButton } from "@/features/shared/components/ui";

export default function UnauthorizedPage() {
  return (
    <main className="hd-shell flex min-h-screen items-center justify-center px-4 py-12">
      <section className="hd-card w-full max-w-md p-6 text-center">
        <span className="inline-block text-xl font-bold tracking-tight text-[var(--hd-ink)]">Relatórios SQL</span>
        <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--hd-orange-soft)] text-[var(--hd-orange)]">
          <ShieldAlert aria-hidden className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--hd-ink)]">
          Acesso não autorizado
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--hd-ink-muted)]">
          Entre com uma conta autorizada para acessar o Relatórios SQL.
        </p>
        <div className="mt-6">
          <LinkButton href="/login">Entrar</LinkButton>
        </div>
        <p className="mt-4 text-xs text-[var(--hd-ink-subtle)]">
          <Link className="font-semibold text-[var(--hd-orange)]" href="/">
            Voltar para o início
          </Link>
        </p>
      </section>
    </main>
  );
}
