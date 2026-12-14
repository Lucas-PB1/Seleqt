import { describe, expect, it } from "vitest";

import { siteMetadata, siteViewport } from "./site-metadata";

describe("siteMetadata", () => {
  it("defines a title template, description and theme color", () => {
    expect(siteMetadata.title).toMatchObject({
      default: "Relatórios SQL",
      template: "%s · Relatórios SQL",
    });
    expect(siteMetadata.description).toContain("consultas SQL");
    expect(siteViewport.themeColor).toBe("#f37720");
  });
});
