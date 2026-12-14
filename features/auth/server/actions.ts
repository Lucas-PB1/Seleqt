"use server";

import { AuthError } from "next-auth";

import { signIn, signOut } from "@/auth";
import { pickAppErrorPayload } from "@/features/shared/lib/app-error";
import type { MutationState } from "@/features/shared/types";

/** Auth.js envolve erros do `authorize` em CallbackRouteError; AppError fica em `cause.err` ou encadeado. */
function messageFromSignInError(error: unknown): string | undefined {
  const seen = new Set<unknown>();

  function walk(candidate: unknown): string | undefined {
    if (candidate == null || seen.has(candidate)) return undefined;
    seen.add(candidate);

    const payload = pickAppErrorPayload(candidate);
    if (payload) return payload.message;

    if (candidate instanceof Error) {
      const { cause } = candidate;
      if (cause && typeof cause === "object" && "err" in cause) {
        const inner = (cause as { err: unknown }).err;
        const msg = walk(inner);
        if (msg) return msg;
      }
      if (cause !== undefined && cause !== null) {
        const msg = walk(cause);
        if (msg) return msg;
      }
    }

    return undefined;
  }

  return walk(error);
}

function isRedirectError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

export async function loginWithCredentialsAction(
  _state: MutationState,
  formData: FormData,
): Promise<MutationState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/admin",
    });
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    const appMessage = messageFromSignInError(error);
    if (appMessage) {
      return { ok: false, message: appMessage };
    }

    if (error instanceof AuthError) {
      return {
        ok: false,
        message: "Nao foi possivel entrar com essas credenciais.",
      };
    }

    console.error(error);
    return {
      ok: false,
      message: "Erro inesperado ao autenticar.",
    };
  }

  return { ok: true };
}

export async function signOutAction() {
  await signOut({
    redirectTo: "/login",
  });
}
