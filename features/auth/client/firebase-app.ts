"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

function getFirebaseClientConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
}

export function isFirebaseGoogleClientConfigured() {
  const config = getFirebaseClientConfig();

  return Boolean(config.apiKey && config.authDomain && config.projectId);
}

export function getFirebaseClientAuth() {
  const config = getFirebaseClientConfig();

  if (!isFirebaseGoogleClientConfigured()) {
    throw new Error("Firebase client nao configurado.");
  }

  const app = getApps().length > 0 ? getApp() : initializeApp(config);

  return getAuth(app);
}
