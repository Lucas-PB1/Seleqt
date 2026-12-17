// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashPassword, verifyPassword } from "@/features/auth/server/password";
import { getReportRepository } from "@/features/reports/server/report-repository";
import { getUserRepository } from "@/features/users/server/user-repository";

import { documents, resetDatabaseForTests } from "./database";

beforeEach(async () => {
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("DATABASE_PATH", ":memory:");
  await resetDatabaseForTests();
});

const reportInput = {
  name: "Vendas",
  description: "Descricao",
  dataSourceId: "ds_1",
  sql: "select 1",
  parameterDefinitions: [],
  status: "published" as const,
  publicEnabled: true,
  publicSlug: "vendas",
  publicAccess: "open" as const,
};

describe("document store", () => {
  it("stores, reads, lists and removes documents", async () => {
    await documents.put("things", "a", { name: "A" });
    await documents.put("things", "b", { name: "B" });

    expect(await documents.get("things", "a")).toMatchObject({
      id: "a",
      name: "A",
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
});

describe("report repository", () => {
  it("keeps slugs unique and frees them when cleared", async () => {
    const reports = getReportRepository();
    const first = await reports.create(reportInput);

    await expect(
      reports.create({ ...reportInput, name: "Outro" }),
    ).rejects.toThrow(/Slug/);

    /** Limpar descricao e slug precisa persistir (antes ficavam com o valor antigo). */
    const updated = await reports.update(first.id, {
      ...reportInput,
      description: undefined,
      publicSlug: undefined,
    });

    expect(updated.description).toBeUndefined();
    expect(updated.publicSlug).toBeUndefined();
    expect(await reports.getBySlug("vendas")).toBeNull();
    await expect(
      reports.create({ ...reportInput, name: "Outro" }),
    ).resolves.toBeTruthy();
  });
});

describe("user repository and passwords", () => {
  it("creates users with unique e-mails and verifies the password", async () => {
    const users = getUserRepository();
    const hash = await hashPassword("uma-senha-bem-longa");

    await users.create({
      email: "Admin@Example.com",
      role: "admin",
      passwordHash: hash,
    });

    await expect(
      users.create({
        email: "admin@example.com",
        role: "admin",
        passwordHash: hash,
      }),
    ).rejects.toThrow(/e-mail/);

    const found = await users.getAuthByEmail("ADMIN@example.com");

    expect(found?.user.email).toBe("admin@example.com");
    expect(
      await verifyPassword("uma-senha-bem-longa", found!.passwordHash),
    ).toBe(true);
    expect(await verifyPassword("errada", found!.passwordHash)).toBe(false);
    expect(await users.count()).toBe(1);
  });

  it("never stores the plain password and rejects malformed hashes", async () => {
    const hash = await hashPassword("segredo-segredo");

    expect(hash).not.toContain("segredo");
    expect(await verifyPassword("x", "texto-invalido")).toBe(false);
  });
});
