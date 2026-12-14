"use client";

import { useActionState } from "react";

import { UserPlus } from "lucide-react";

import { Alert, Button, Field, Input } from "@/features/shared/components/ui";
import type { MutationState } from "@/features/shared/types";
import { createUserAction } from "@/features/users/server/actions";

const initialState: MutationState = { ok: false };

export function UserCreateForm() {
  const [state, formAction, pending] = useActionState(
    createUserAction,
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-4 md:grid-cols-2">
      <Field htmlFor="user-name" label="Nome">
        <Input id="user-name" name="name" />
      </Field>
      <Field htmlFor="user-email" label="E-mail" required>
        <Input id="user-email" name="email" required type="email" />
      </Field>
      <Field
        hint="Mínimo de 10 caracteres."
        htmlFor="user-password"
        label="Senha"
        required
      >
        <Input
          autoComplete="new-password"
          id="user-password"
          minLength={10}
          name="password"
          required
          type="password"
        />
      </Field>
      <Field htmlFor="user-confirm" label="Confirmar senha" required>
        <Input
          autoComplete="new-password"
          id="user-confirm"
          minLength={10}
          name="confirm"
          required
          type="password"
        />
      </Field>
      {state.message ? (
        <Alert className="md:col-span-2" tone={state.ok ? "success" : "danger"}>
          {state.message}
        </Alert>
      ) : null}
      <div className="md:col-span-2">
        <Button disabled={pending} icon={UserPlus} type="submit">
          {pending ? "Criando…" : "Criar usuário"}
        </Button>
      </div>
    </form>
  );
}
