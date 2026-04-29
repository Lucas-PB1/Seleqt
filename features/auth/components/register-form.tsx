"use client";

import { useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";

import {
  getFirebaseClientAuth,
  isFirebaseGoogleClientConfigured,
} from "@/features/auth/client/firebase-app";

export function RegisterForm() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const firebaseReady = isFirebaseGoogleClientConfigured();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");

    if (password !== confirm) {
      setMessage("As senhas nao conferem.");
      return;
    }

    if (password.length < 6) {
      setMessage("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (!firebaseReady) {
      setMessage(
        "Firebase nao configurado no cliente: defina NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN e NEXT_PUBLIC_FIREBASE_PROJECT_ID.",
      );
      return;
    }

    setPending(true);
    try {
      const auth = getFirebaseClientAuth();
      await createUserWithEmailAndPassword(auth, email, password);
      form.reset();
      router.replace("/login?registered=1");
    } catch (error: unknown) {
      const code =
        error &&
        typeof error === "object" &&
        "code" in error &&
        typeof (error as { code: unknown }).code === "string"
          ? (error as { code: string }).code
          : "";

      if (code === "auth/email-already-in-use") {
        setMessage("Este e-mail ja esta cadastrado. Use a tela de login.");
      } else if (code === "auth/weak-password") {
        setMessage("Senha muito fraca.");
      } else if (code === "auth/invalid-email") {
        setMessage("E-mail invalido.");
      } else if (code === "auth/operation-not-allowed") {
        setMessage(
          "Login por e-mail/senha desativado no Firebase. Ative em Authentication > Sign-in method.",
        );
      } else {
        setMessage(
          "Nao foi possivel criar a conta. Confira o console do Firebase e se o provedor E-mail/senha esta ativo.",
        );
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Admin
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          Criar conta
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          A conta e criada no Firebase. Depois de entrar, seu e-mail precisa
          estar em{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">
            ADMIN_EMAIL_ALLOWLIST
          </code>{" "}
          (ou deixe a lista vazia em desenvolvimento para aceitar qualquer
          e-mail).
        </p>
      </div>

      <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-800"
            htmlFor="register-email"
          >
            E-mail
          </label>
          <input
            autoComplete="email"
            className="h-11 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            id="register-email"
            name="email"
            required
            type="email"
          />
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-800"
            htmlFor="register-password"
          >
            Senha
          </label>
          <input
            autoComplete="new-password"
            className="h-11 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            id="register-password"
            name="password"
            minLength={6}
            required
            type="password"
          />
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-800"
            htmlFor="register-confirm"
          >
            Confirmar senha
          </label>
          <input
            autoComplete="new-password"
            className="h-11 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            id="register-confirm"
            name="confirm"
            minLength={6}
            required
            type="password"
          />
        </div>

        {message ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {message}
          </p>
        ) : null}

        <button
          className="flex h-11 w-full items-center justify-center rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
          disabled={pending}
          type="submit"
        >
          {pending ? "Criando conta..." : "Cadastrar"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        <Link className="font-medium text-emerald-800 hover:underline" href="/login">
          Ja tenho conta — entrar
        </Link>
      </p>
    </div>
  );
}
