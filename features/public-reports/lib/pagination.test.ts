import { describe, expect, it } from "vitest";

import { parsePaginationParams } from "./pagination";

describe("parsePaginationParams", () => {
  it("uses safe defaults for missing or invalid values", () => {
    expect(parsePaginationParams({ page: "abc", pageSize: "nan" })).toEqual({
      page: 1,
      pageSize: 150,
    });
  });

  it("clamps page and page size to public bounds", () => {
    expect(parsePaginationParams({ page: "-4", pageSize: "999" })).toEqual({
      page: 1,
      pageSize: 200,
    });
  });
});
