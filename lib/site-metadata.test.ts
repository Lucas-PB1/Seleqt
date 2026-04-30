import { describe, expect, it } from "vitest";

import { siteMetadata } from "./site-metadata";

describe("siteMetadata", () => {
  it("defines title and description", () => {
    expect(siteMetadata.title).toBe("HostDime Reports");
    expect(siteMetadata.description).toBe(
      "Sistema seguro de publicação de relatórios SQL da HostDime.",
    );
  });
});
