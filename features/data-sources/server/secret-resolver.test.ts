import { afterEach, describe, expect, it, vi } from "vitest";

import type { DataSource } from "@/features/data-sources/types";
import {
  encryptConnectionUrlForStorage,
  encryptPostgresUrlForStorage,
} from "@/features/shared/server/postgres-url-crypto";

import {
  resolveConnectionUrlForDataSource,
  resolvePostgresConnectionForDataSource,
} from "./secret-resolver";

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

  it("descriptografa URL generica para MySQL", () => {
    vi.stubEnv("AUTH_SECRET", "test-secret-at-least-32-chars-long-enough");

    const url = "mysql://u:p@127.0.0.1:3306/db";
    const ds: DataSource = {
      id: "ds_2",
      name: "MySQL",
      type: "mysql",
      connectionEnc: encryptConnectionUrlForStorage(url),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(resolveConnectionUrlForDataSource(ds)).toBe(url);
  });
});
