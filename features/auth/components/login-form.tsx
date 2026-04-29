"use client";

import { useActionState, useState } from "react";

import Link from "next/link";
import { signIn } from "next-auth/react";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";

import { getFirebaseClientAuth } from "@/features/auth/client/firebase-app";
import { loginWithCredentialsAction } from "@/features/auth/server/actions";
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
    <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Admin
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Entrar em Relatorios SQL
        </h1>
      </div>

      {googleEnabled ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleGoogleSignIn();
          }}
        >
          <button
            className="mb-4 flex h-11 w-full items-center justify-center rounded-md border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:bg-zinc-100"
            disabled={googlePending}
            type="submit"
          >
            {googlePending
              ? "Abrindo Google..."
              : "Entrar com Google via Firebase"}
          </button>
          {googleMessage ? (
            <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {googleMessage}
            </p>
          ) : null}
        </form>
      ) : null}

      <form action={formAction} className="space-y-4">
        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-800"
            htmlFor="email"
          >
            E-mail
          </label>
          <input
            className="h-11 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-800"
            htmlFor="password"
          >
            Senha
          </label>
          <input
            className="h-11 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>

        {state.message ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.message}
          </p>
        ) : null}

        <button
          className="flex h-11 w-full items-center justify-center rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
          disabled={pending}
          type="submit"
        >
          {pending ? "Entrando..." : "Entrar com e-mail"}
        </button>
      </form>

      {showRegisterLink ? (
        <p className="mt-6 text-center text-sm text-zinc-600">
          <Link
            className="font-medium text-emerald-800 hover:underline"
            href="/register"
          >
            Criar conta (Firebase)
          </Link>
        </p>
      ) : null}
    </div>
  );
}
