"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createUserWithEmailAndPassword } from "firebase/auth";
import { UserPlus } from "lucide-react";

import {
  getFirebaseClientAuth,
  isFirebaseGoogleClientConfigured,
} from "@/features/auth/client/firebase-app";
import { Alert, Button, Field, Input } from "@/features/shared/components/ui";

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
      setMessage("As senhas não conferem.");
      return;
    }

    if (password.length < 6) {
      setMessage("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (!firebaseReady) {
      setMessage(
        "Firebase não configurado no cliente: defina NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN e NEXT_PUBLIC_FIREBASE_PROJECT_ID.",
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
        setMessage("Este e-mail já está cadastrado. Use a tela de login.");
      } else if (code === "auth/weak-password") {
        setMessage("Senha muito fraca.");
      } else if (code === "auth/invalid-email") {
        setMessage("E-mail inválido.");
      } else if (code === "auth/operation-not-allowed") {
        setMessage(
          "Login por e-mail/senha desativado no Firebase. Ative em Authentication > Sign-in method.",
        );
      } else {
        setMessage(
          "Não foi possível criar a conta. Confira o console do Firebase e se o provedor E-mail/senha está ativo.",
        );
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="hd-card w-full max-w-md p-6">
      <div className="mb-6">
        <Image
          alt="HostDime"
          className="h-10 w-auto"
          height={80}
          priority
          src="/brand/hostdime-logo.png"
          width={390}
        />
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--hd-orange)]">
          Admin
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[var(--hd-ink)]">
          Criar conta
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--hd-ink-muted)]">
          A conta é criada no Firebase. O acesso ao admin respeita{" "}
          <code className="rounded bg-[var(--hd-surface-muted)] px-1 text-xs">
            ADMIN_EMAIL_ALLOWLIST
          </code>
          .
        </p>
      </div>

      <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
        <Field htmlFor="register-email" label="E-mail" required>
          <Input
            autoComplete="email"
            id="register-email"
            name="email"
            required
            type="email"
          />
        </Field>

        <Field htmlFor="register-password" label="Senha" required>
          <Input
            autoComplete="new-password"
            id="register-password"
            name="password"
            minLength={6}
            required
            type="password"
          />
        </Field>

        <Field htmlFor="register-confirm" label="Confirmar senha" required>
          <Input
            autoComplete="new-password"
            id="register-confirm"
            name="confirm"
            minLength={6}
            required
            type="password"
          />
        </Field>

        {message ? <Alert tone="danger">{message}</Alert> : null}

        <Button
          className="w-full"
          disabled={pending}
          icon={UserPlus}
          type="submit"
        >
          {pending ? "Criando conta..." : "Cadastrar"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--hd-ink-muted)]">
        <Link
          className="font-semibold text-[var(--hd-orange)] hover:underline"
          href="/login"
        >
          Já tenho conta - entrar
        </Link>
      </p>
    </div>
  );
}
