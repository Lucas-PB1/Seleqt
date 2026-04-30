"use client";

import { useActionState, useState } from "react";

import { signIn } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { KeyRound, LogIn, ShieldCheck } from "lucide-react";

import { getFirebaseClientAuth } from "@/features/auth/client/firebase-app";
import { loginWithCredentialsAction } from "@/features/auth/server/actions";
import { Alert, Button, Field, Input } from "@/features/shared/components/ui";
import type { MutationState } from "@/features/shared/types";

const initialState: MutationState = {
  ok: false,
};

export function LoginForm({
  googleEnabled,
  showRegisterLink = false,
}: {
  googleEnabled: boolean;
  showRegisterLink?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    loginWithCredentialsAction,
    initialState,
  );
  const [googleMessage, setGoogleMessage] = useState<string | null>(null);
  const [googlePending, setGooglePending] = useState(false);

  async function handleGoogleSignIn() {
    setGoogleMessage(null);
    setGooglePending(true);

    try {
      const auth = getFirebaseClientAuth();
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken();
      const signInResult = await signIn("firebase-google", {
        idToken,
        redirect: false,
      });

      if (signInResult?.error) {
        setGoogleMessage("Nao foi possivel entrar com Google.");
        return;
      }

      window.location.assign("/admin");
    } catch (error) {
      console.error(error);
      setGoogleMessage("Falha no login Google via Firebase.");
    } finally {
      setGooglePending(false);
    }
  }

  return (
    <div className="hd-card relative w-full max-w-md overflow-hidden p-6 shadow-2xl shadow-slate-900/10">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-[var(--hd-orange)]" />
      <div className="mb-6">
        <Image
          alt="HostDime"
          className="hd-logo w-[190px]"
          height={80}
          priority
          src="/brand/hostdime-logo.png"
          width={390}
        />
        <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--hd-orange-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--hd-orange-ink)]">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5" />
          Admin seguro
        </p>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--hd-ink)]">
          Entrar no HostDime Reports
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--hd-ink-muted)]">
          Continue para gerenciar fontes, relatórios e páginas públicas.
        </p>
      </div>

      {googleEnabled ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleGoogleSignIn();
          }}
        >
          <Button
            className="mb-4 w-full"
            disabled={googlePending}
            icon={LogIn}
            type="submit"
            variant="secondary"
          >
            {googlePending ? "Abrindo Google..." : "Entrar com Google"}
          </Button>
          {googleMessage ? (
            <Alert className="mb-4" tone="danger">
              {googleMessage}
            </Alert>
          ) : null}
        </form>
      ) : null}

      <form action={formAction} className="space-y-4">
        <Field htmlFor="email" label="E-mail" required>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </Field>

        <Field htmlFor="password" label="Senha" required>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </Field>

        {state.message ? <Alert tone="danger">{state.message}</Alert> : null}

        <Button
          className="h-11 w-full shadow-lg shadow-orange-600/15"
          disabled={pending}
          icon={KeyRound}
          type="submit"
        >
          {pending ? "Entrando..." : "Entrar"}
        </Button>
      </form>

      {showRegisterLink ? (
        <p className="mt-6 text-center text-sm text-[var(--hd-ink-muted)]">
          <Link
            className="font-semibold text-[var(--hd-orange)] hover:underline"
            href="/register"
          >
            Criar conta
          </Link>
        </p>
      ) : null}
    </div>
  );
}
