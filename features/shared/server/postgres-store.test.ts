// @vitest-environment node
import { describe, expect, it } from "vitest";

import { normalizeConnectionString } from "./postgres-store";

describe("normalizeConnectionString", () => {
  it.each(["require", "prefer", "verify-ca"])(
    "torna explícito o sslmode=%s como verify-full",
    (mode) => {
      expect(
        normalizeConnectionString(`postgres://u:p@h/db?sslmode=${mode}`),
      ).toBe("postgres://u:p@h/db?sslmode=verify-full");
    },
  );

  it("preserva os demais parâmetros", () => {
    expect(
      normalizeConnectionString(
        "postgres://u:p%40x@h/db?sslmode=require&channel_binding=require",
      ),
    ).toBe(
      "postgres://u:p%40x@h/db?sslmode=verify-full&channel_binding=require",
    );
  });

  it("não mexe em verify-full, disable nem em URLs sem sslmode", () => {
    for (const url of [
      "postgres://u:p@h/db?sslmode=verify-full",
      "postgres://u:p@h/db?sslmode=disable",
      "postgres://u:p@h/db",
    ]) {
      expect(normalizeConnectionString(url)).toBe(url);
    }
  });

  it("respeita uselibpqcompat", () => {
    const url = "postgres://u:p@h/db?uselibpqcompat=true&sslmode=require";

    expect(normalizeConnectionString(url)).toBe(url);
  });
});
