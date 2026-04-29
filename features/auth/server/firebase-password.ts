import "server-only";

import {
  badRequest,
  configurationError,
} from "@/features/shared/lib/app-error";

export type FirebasePasswordUser = {
  uid: string;
  email: string;
  displayName?: string;
};

type FirebasePasswordResponse = {
  localId?: string;
  email?: string;
  displayName?: string;
  error?: {
    message?: string;
  };
};

export async function verifyFirebasePasswordCredentials(
  email: string,
  password: string,
): Promise<FirebasePasswordUser> {
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.DEV_AUTH_ENABLED === "true"
  ) {
    const devEmail = process.env.DEV_AUTH_EMAIL ?? "admin@example.com";
    const devPassword = process.env.DEV_AUTH_PASSWORD ?? "admin123";

    if (
      email.toLowerCase() === devEmail.toLowerCase() &&
      password === devPassword
    ) {
      return {
        uid: "dev-admin",
        email: devEmail,
        displayName: "Admin Local",
      };
    }
  }

  const apiKey = process.env.FIREBASE_WEB_API_KEY;

  if (!apiKey) {
    throw configurationError(
      "FIREBASE_WEB_API_KEY ausente para login por e-mail e senha.",
    );
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    },
  );
  const data = (await response.json()) as FirebasePasswordResponse;

  if (!response.ok || !data.localId || !data.email) {
    console.warn("Firebase password auth failed", data.error?.message);
    throw badRequest("E-mail ou senha invalidos.");
  }

  return {
    uid: data.localId,
    email: data.email,
    displayName: data.displayName,
  };
}
