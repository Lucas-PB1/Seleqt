import { describe, expect, it } from "vitest";

import { brand } from "./brand";
import { siteMetadata, siteViewport } from "./site-metadata";

describe("siteMetadata", () => {
  it("defines a title template, description and theme color", () => {
    expect(siteMetadata.title).toMatchObject({
      default: brand.name,
      template: `%s · ${brand.name}`,
    });
    expect(siteMetadata.description).toContain("consultas SQL");
    expect(siteViewport.themeColor).toBe("#0f766e");
  });
});
