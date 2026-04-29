import { afterEach, describe, expect, it, vi } from "vitest";

import {
  connectionRefToEnvName,
  resolvePostgresConnectionString,
} from "./secret-resolver";

describe("secret resolver", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("maps connectionRef to a server-only env name", () => {
    expect(connectionRefToEnvName("financeiro-prod")).toBe(
      "POSTGRES_CONNECTION_FINANCEIRO_PROD",
    );
  });

  it("resolves connection strings without exposing alternative data", () => {
    vi.stubEnv("POSTGRES_CONNECTION_FINANCEIRO", "postgres://readonly@db/app");

    expect(resolvePostgresConnectionString("financeiro")).toBe(
      "postgres://readonly@db/app",
    );
  });
});
