import { afterEach, describe, expect, it, vi } from "vitest";

import {
  decryptPostgresUrlFromStorage,
  encryptPostgresUrlForStorage,
} from "./postgres-url-crypto";

describe("postgres-url-crypto", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("roundtrip", () => {
    vi.stubEnv("AUTH_SECRET", "test-secret-at-least-32-chars-long-enough");

    const url = "postgres://u:p@127.0.0.1:54329/db";
    const enc = encryptPostgresUrlForStorage(url);

    expect(decryptPostgresUrlFromStorage(enc)).toBe(url);
  });
});
