import { describe, expect, it } from "vitest";

import {
  dataSourceCreateSchema,
  validateConnectionUrlForType,
} from "./validation";

describe("data source validation", () => {
  it("accepts MySQL connection URLs", () => {
    const parsed = dataSourceCreateSchema.parse({
      connectionUrl:
        "mysql://root:rootsecret@shared-mysql:3306/dna_development",
      name: "DNA",
      type: "mysql",
    });

    expect(parsed.type).toBe("mysql");
  });

  it("rejects URL protocol that does not match the selected type", () => {
    expect(
      validateConnectionUrlForType("mysql", "postgres://u:p@host:5432/db"),
    ).toMatch(/MySQL/);
  });
});
