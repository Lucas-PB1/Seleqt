"use client";

import { useActionState } from "react";

import { KeyRound, ShieldCheck } from "lucide-react";

import { loginWithCredentialsAction } from "@/features/auth/server/actions";
import { Logo } from "@/features/shared/components/logo";
import { Alert, Button, Field, Input } from "@/features/shared/components/ui";
import type { MutationState } from "@/features/shared/types";

const initialState: MutationState = {
  ok: false,
};

export function LoginForm({
  justConfigured = false,
}: {
  justConfigured?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    loginWithCredentialsAction,
    initialState,
  );

  return (
    <div className="rs-card relative w-full max-w-md overflow-hidden p-6 shadow-2xl shadow-slate-900/10">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-[var(--rs-primary)]" />
      <div className="mb-6">
        <div>
          <Logo />
        </div>
        <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--rs-primary-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--rs-primary-ink)]">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5" />
          Acesso restrito
        </p>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--rs-ink)]">
          Entrar
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--rs-ink-muted)]">
          Continue para gerenciar fontes, relatórios e páginas públicas.
        </p>
      </div>

      {justConfigured ? (
        <Alert className="mb-4" tone="success">
          Instalação concluída. Entre com o e-mail e a senha que você acabou de
          criar.
        </Alert>
      ) : null}

      <form action={formAction} className="space-y-4">
        <Field htmlFor="email" label="E-mail" required>
          <Input
            autoComplete="email"
            id="email"
            name="email"
            required
            type="email"
          />
        </Field>

        <Field htmlFor="password" label="Senha" required>
          <Input
            autoComplete="current-password"
            id="password"
            name="password"
            required
            type="password"
          />
        </Field>

        {state.message ? <Alert tone="danger">{state.message}</Alert> : null}

        <Button
          className="h-11 w-full"
          disabled={pending}
          icon={KeyRound}
          type="submit"
        >
          {pending ? "Entrando..." : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
