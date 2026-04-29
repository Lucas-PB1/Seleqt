import { describe, expect, it } from "vitest";

import { siteMetadata } from "./site-metadata";

describe("siteMetadata", () => {
  it("defines title and description", () => {
    expect(siteMetadata.title).toBe("Relatorios SQL");
    expect(siteMetadata.description).toBe(
      "Sistema seguro de publicacao de relatorios SQL.",
    );
  });
});
