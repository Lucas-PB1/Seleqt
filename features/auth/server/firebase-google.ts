import "server-only";

import {
  badRequest,
  configurationError,
} from "@/features/shared/lib/app-error";
import { getOptionalFirebaseAuth } from "@/features/shared/server/firebase-admin";

export type FirebaseGoogleUser = {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
};

type FirebaseDecodedToken = {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  firebase?: {
    sign_in_provider?: string;
  };
};

export async function verifyFirebaseGoogleIdToken(
  idToken: string,
): Promise<FirebaseGoogleUser> {
  const auth = getOptionalFirebaseAuth();

  if (!auth) {
    throw configurationError(
      "Firebase Admin nao configurado para validar login Google.",
    );
  }

  const decoded = (await auth.verifyIdToken(idToken)) as FirebaseDecodedToken;

  if (decoded.firebase?.sign_in_provider !== "google.com") {
    throw badRequest("Token nao veio do login Google do Firebase.");
  }

  if (!decoded.email || decoded.email_verified === false) {
    throw badRequest("E-mail Google nao verificado.");
  }

  return {
    uid: decoded.uid,
    email: decoded.email,
    displayName: decoded.name,
    photoURL: decoded.picture,
  };
}
