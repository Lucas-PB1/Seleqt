"use client";

import { useEffect } from "react";

import { TriangleAlert } from "lucide-react";

import { Logo } from "@/features/shared/components/logo";
import { Button } from "@/features/shared/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="hd-shell flex min-h-screen items-center justify-center px-4 py-12">
      <section className="hd-card w-full max-w-md p-6 text-center">
        <Logo />
        <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
          <TriangleAlert aria-hidden className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--hd-ink)]">
          Algo deu errado
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--hd-ink-muted)]">
          Não foi possível concluir a operação. Tente novamente em instantes.
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-xs text-[var(--hd-ink-subtle)]">
            Código: {error.digest}
          </p>
        ) : null}
        <div className="mt-6">
          <Button onClick={reset} type="button">
            Tentar novamente
          </Button>
        </div>
      </section>
    </main>
  );
}
