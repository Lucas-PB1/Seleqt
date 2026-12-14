"use client";

import { useActionState } from "react";

import { Rocket } from "lucide-react";

import { Logo } from "@/features/shared/components/logo";
import { Alert, Button, Field, Input } from "@/features/shared/components/ui";
import type { MutationState } from "@/features/shared/types";
import { setupFirstAdminAction } from "@/features/users/server/actions";

const initialState: MutationState = { ok: false };

export function SetupForm() {
  const [state, formAction, pending] = useActionState(
    setupFirstAdminAction,
    initialState,
  );

  return (
    <div className="rs-card relative w-full max-w-md overflow-hidden p-6 shadow-2xl shadow-slate-900/10">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-[var(--rs-primary)]" />
      <Logo />
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rs-primary)]">
        Primeira configuração
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-[var(--rs-ink)]">
        Crie a conta de administrador
      </h1>
      <p className="mt-2 text-sm leading-6 text-[var(--rs-ink-muted)]">
        Esta tela só aparece uma vez, enquanto não existe nenhum usuário. Os
        dados ficam no banco SQLite desta instalação.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <Field htmlFor="name" label="Nome">
          <Input autoComplete="name" id="name" name="name" />
        </Field>
        <Field htmlFor="email" label="E-mail" required>
          <Input
            autoComplete="email"
            id="email"
            name="email"
            required
            type="email"
          />
        </Field>
        <Field
          hint="Mínimo de 10 caracteres."
          htmlFor="password"
          label="Senha"
          required
        >
          <Input
            autoComplete="new-password"
            id="password"
            minLength={10}
            name="password"
            required
            type="password"
          />
        </Field>
        <Field htmlFor="confirm" label="Confirmar senha" required>
          <Input
            autoComplete="new-password"
            id="confirm"
            minLength={10}
            name="confirm"
            required
            type="password"
          />
        </Field>

        {state.message ? <Alert tone="danger">{state.message}</Alert> : null}

        <Button
          className="h-11 w-full"
          disabled={pending}
          icon={Rocket}
          type="submit"
        >
          {pending ? "Criando…" : "Criar administrador"}
        </Button>
      </form>
    </div>
  );
}
