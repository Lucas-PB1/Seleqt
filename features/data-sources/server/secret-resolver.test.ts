import { afterEach, describe, expect, it, vi } from "vitest";

import type { DataSource } from "@/features/data-sources/types";
import { encryptPostgresUrlForStorage } from "@/features/shared/server/postgres-url-crypto";

import { resolvePostgresConnectionForDataSource } from "./secret-resolver";

describe("secret resolver", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("exige URL guardada na fonte", () => {
    const ds: DataSource = {
      id: "ds_1",
      name: "Teste",
      type: "postgres",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(() => resolvePostgresConnectionForDataSource(ds)).toThrow();
  });

  it("descriptografa URL guardada", () => {
    vi.stubEnv("AUTH_SECRET", "test-secret-at-least-32-chars-long-enough");

    const url = "postgres://u:p@127.0.0.1:54329/db";
    const ds: DataSource = {
      id: "ds_1",
      name: "Teste",
      type: "postgres",
      postgresConnectionEnc: encryptPostgresUrlForStorage(url),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(resolvePostgresConnectionForDataSource(ds)).toBe(url);
  });
});
