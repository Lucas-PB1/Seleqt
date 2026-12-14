import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import "server-only";

import { getRequiredEnv } from "@/features/shared/server/env";

const KDF_SALT = "relatorios-pg-url-v1";

function encryptionKey(): Buffer {
  return scryptSync(getRequiredEnv("AUTH_SECRET"), KDF_SALT, 32);
}

export function encryptPostgresUrlForStorage(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64");
}

export function decryptPostgresUrlFromStorage(stored: string): string {
  const buf = Buffer.from(stored, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString(
    "utf8",
  );
}

export const encryptConnectionUrlForStorage = encryptPostgresUrlForStorage;
export const decryptConnectionUrlFromStorage = decryptPostgresUrlFromStorage;
