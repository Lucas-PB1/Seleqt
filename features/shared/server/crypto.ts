import { createHash, timingSafeEqual } from "node:crypto";
import "server-only";

export function hashSecret(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function compareSecretHash(value: string, expectedHash?: string) {
  if (!expectedHash) {
    return false;
  }

  const actual = Buffer.from(hashSecret(value), "hex");
  const expected = Buffer.from(expectedHash, "hex");

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
