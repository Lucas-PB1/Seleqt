import { cert, getApps, initializeApp } from "firebase-admin/app";
import { type Auth, getAuth } from "firebase-admin/auth";
import { type Firestore, getFirestore } from "firebase-admin/firestore";
import { type Storage, getStorage } from "firebase-admin/storage";
import "server-only";

type FirebaseAdminConfig = {
  projectId?: string;
  clientEmail?: string;
  privateKey?: string;
  storageBucket?: string;
};

function getFirebaseAdminConfig(): FirebaseAdminConfig {
  return {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  };
}

export function hasFirebaseAdminConfig() {
  const config = getFirebaseAdminConfig();

  return Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    (config.projectId && config.clientEmail && config.privateKey),
  );
}

function getFirebaseApp() {
  const [existing] = getApps();

  if (existing) {
    return existing;
  }

  const config = getFirebaseAdminConfig();

  if (config.projectId && config.clientEmail && config.privateKey) {
    return initializeApp({
      credential: cert({
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey,
      }),
      storageBucket: config.storageBucket,
    });
  }

  return initializeApp({
    projectId: config.projectId,
    storageBucket: config.storageBucket,
  });
}

export function getOptionalFirestore(): Firestore | null {
  if (!hasFirebaseAdminConfig()) {
    return null;
  }

  return getFirestore(getFirebaseApp());
}

export function getOptionalFirebaseAuth(): Auth | null {
  if (!hasFirebaseAdminConfig()) {
    return null;
  }

  return getAuth(getFirebaseApp());
}

export function getOptionalStorage(): Storage | null {
  if (!hasFirebaseAdminConfig()) {
    return null;
  }

  return getStorage(getFirebaseApp());
}
