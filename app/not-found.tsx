import { SearchX } from "lucide-react";

import { Logo } from "@/features/shared/components/logo";
import { LinkButton } from "@/features/shared/components/ui";

export default function NotFound() {
  return (
    <main className="hd-shell flex min-h-screen items-center justify-center px-4 py-12">
      <section className="hd-card w-full max-w-md p-6 text-center">
        <Logo />
        <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--hd-orange-soft)] text-[var(--hd-orange)]">
          <SearchX aria-hidden className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--hd-ink)]">
          Página não encontrada
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--hd-ink-muted)]">
          O endereço não existe ou o relatório deixou de ser público.
        </p>
        <div className="mt-6">
          <LinkButton href="/">Voltar para o início</LinkButton>
        </div>
      </section>
    </main>
  );
}
