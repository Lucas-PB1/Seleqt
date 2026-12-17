// @vitest-environment node
import { Client } from "pg";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { getReportRepository } from "@/features/reports/server/report-repository";
import { getUserRepository } from "@/features/users/server/user-repository";

import { documents, resetDatabaseForTests } from "./database";

/**
 * Roda só quando `TEST_DATABASE_URL` aponta para um Postgres descartável
 * (as tabelas `docs` são limpas a cada teste).
 *   TEST_DATABASE_URL=postgres://user:pass@localhost:5432/seleqt_test pnpm test
 */
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("postgres document store", () => {
  beforeEach(async () => {
    /** Começa de um schema limpo: o driver recria a tabela sozinho. */
    const admin = new Client({ connectionString: url });

    await admin.connect();
    await admin.query("drop table if exists docs");
    await admin.end();

    vi.stubEnv("DATABASE_URL", url!);
    await resetDatabaseForTests();
  });

  afterAll(async () => {
    await resetDatabaseForTests();
  });

  it("stores, reads, lists, counts and removes documents", async () => {
    await documents.put("things", "a", { name: "A" });
    await documents.put("things", "b", { name: "B" });
    await documents.put("things", "a", { name: "A2" });

    expect(await documents.get("things", "a")).toMatchObject({
      id: "a",
      name: "A2",
    });
    expect(await documents.list("things")).toHaveLength(2);
    expect((await documents.findOne("things", "name", "B"))?.id).toBe("b");
    expect(await documents.count("things")).toBe(2);

    await documents.remove("things", "a");
    expect(await documents.get("things", "a")).toBeNull();
  });

  it("rejects unsafe field names in lookups", async () => {
    await expect(
      documents.findOne("things", "x') or 1=1 --", "v"),
    ).rejects.toThrow();
  });

  it("prunes old log entries", async () => {
    const old = new Date(Date.now() - 100 * 86_400_000).toISOString();

    await documents.put("logs", "old", { createdAt: old });
    await documents.put("logs", "new", { createdAt: new Date().toISOString() });
    await documents.pruneOlderThan("logs", 90);

    expect((await documents.list("logs")).map((d) => d.id)).toEqual(["new"]);
  });

  it("enforces unique e-mails and slugs", async () => {
    const users = getUserRepository();
    const input = {
      email: "A@x.com",
      role: "admin" as const,
      passwordHash: "h",
    };

    await users.create(input);
    await expect(users.create(input)).rejects.toThrow(/e-mail/);

    await expect(
      documents.put("users", "dup", { email: "a@x.com" }),
    ).rejects.toThrow();

    const reports = getReportRepository();
    const report = {
      name: "R",
      dataSourceId: "ds",
      sql: "select 1",
      parameterDefinitions: [],
      status: "published" as const,
      publicEnabled: true,
      publicSlug: "r",
      publicAccess: "open" as const,
    };

    await reports.create(report);
    await expect(reports.create({ ...report, name: "R2" })).rejects.toThrow(
      /Slug/,
    );
  });
});
