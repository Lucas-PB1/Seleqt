import NextAuth from "next-auth";
import { AuthError } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { z } from "zod";

import { verifyFirebaseGoogleIdToken } from "@/features/auth/server/firebase-google";
import { verifyFirebasePasswordCredentials } from "@/features/auth/server/firebase-password";
import { ensureAdminProfile } from "@/features/auth/server/profiles";
import { getUserRepository } from "@/features/users/server/user-repository";
import { pickAppErrorPayload } from "@/features/shared/lib/app-error";

const credentialsSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

const firebaseGoogleSchema = z.object({
  idToken: z.string().min(20),
});

const providers = [
  Credentials({
    id: "credentials",
    name: "E-mail e senha",
    credentials: {
      email: { label: "E-mail", type: "email" },
      password: { label: "Senha", type: "password" },
    },
    async authorize(credentials) {
      const parsed = credentialsSchema.safeParse(credentials);

      if (!parsed.success) {
        return null;
      }

      const firebaseUser = await verifyFirebasePasswordCredentials(
        parsed.data.email,
        parsed.data.password,
      );
      const profile = await ensureAdminProfile({
        id: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.displayName,
      });

      return {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        image: profile.image,
      };
    },
  }),
  Credentials({
    id: "firebase-google",
    name: "Google via Firebase",
    credentials: {
      idToken: { label: "Firebase ID token", type: "text" },
    },
    async authorize(credentials) {
      const parsed = firebaseGoogleSchema.safeParse(credentials);

      if (!parsed.success) {
        return null;
      }

      const firebaseUser = await verifyFirebaseGoogleIdToken(
        parsed.data.idToken,
      );
      const profile = await ensureAdminProfile({
        id: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.displayName,
        image: firebaseUser.photoURL,
      });

      return {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        image: profile.image,
      };
    },
  }),
];

/** Cookie de sessão JWT criptografado com outro AUTH_SECRET — Auth.js descarta o cookie; não precisa poluir o log. */
function isStaleEncryptedSessionCookie(error: Error): boolean {
  const typed = error as Error & { type?: string; cause?: unknown };
  if (typed.type !== "JWTSessionError") return false;
  const cause = typed.cause;
  if (!cause || typeof cause !== "object" || !("err" in cause)) return false;
  const inner = (cause as { err: unknown }).err;
  return (
    inner instanceof Error &&
    inner.message === "no matching decryption secret"
  );
}

/** Allowlist — erro esperado; mensagem vai para o form de login. */
function isForbiddenCredentialsAuthorizeError(error: Error): boolean {
  const typed = error as Error & { type?: string; cause?: unknown };
  if (typed.type !== "CallbackRouteError") return false;
  const cause = typed.cause;
  if (!cause || typeof cause !== "object" || !("err" in cause)) return false;
  const inner = (cause as { err: unknown }).err;
  return pickAppErrorPayload(inner)?.code === "FORBIDDEN";
}

/** Mesmo formato do logger interno do @auth/core (evita depender de export não público). */
function logAuthJsError(error: Error) {
  const red = "\x1b[31m";
  const reset = "\x1b[0m";
  const name = error instanceof AuthError ? error.type : error.name;
  console.error(`${red}[auth][error]${reset} ${name}: ${error.message}`);
  if (
    error.cause &&
    typeof error.cause === "object" &&
    "err" in error.cause &&
    (error.cause as { err: unknown }).err instanceof Error
  ) {
    const { err, ...data } = error.cause as {
      err: Error;
      [key: string]: unknown;
    };
    console.error(`${red}[auth][cause]${reset}:`, err.stack);
    if (Object.keys(data).length > 0) {
      console.error(`${red}[auth][details]${reset}:`, JSON.stringify(data, null, 2));
    }
  } else if (error.stack) {
    console.error(error.stack.replace(/.*/, "").substring(1));
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  logger: {
    error(error) {
      if (isStaleEncryptedSessionCookie(error)) return;
      if (isForbiddenCredentialsAuthorizeError(error)) return;
      logAuthJsError(error);
    },
  },
  providers,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
      }

      if (typeof token.userId === "string") {
        const profile = await getUserRepository().getById(token.userId);
        token.role = profile?.role;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.userId === "string") {
        session.user.id = token.userId;
      }

      if (session.user && token.role === "admin") {
        session.user.role = "admin";
      }

      return session;
    },
  },
});
