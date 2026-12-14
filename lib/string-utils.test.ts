import { describe, expect, it } from "vitest";

import { truncate } from "./string-utils";

describe("truncate", () => {
  it("returns original string when shorter than max", () => {
    expect(truncate("abc", 10)).toBe("abc");
  });

  it("returns original when equal to max", () => {
    expect(truncate("abcd", 4)).toBe("abcd");
  });

  it("truncates with ellipsis when longer than max", () => {
    expect(truncate("abcdefghij", 6)).toBe("abc...");
  });

  it("throws when maxLength is negative", () => {
    expect(() => truncate("a", -1)).toThrow(RangeError);
  });
});
