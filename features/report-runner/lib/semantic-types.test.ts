import { describe, expect, it } from "vitest";

import { semanticFromDbType } from "./semantic-types";

describe("semanticFromDbType", () => {
  it("derives semantic types from names and db types", () => {
    expect(semanticFromDbType("cliente_id", "INT8")).toBe("id");
    expect(semanticFromDbType("emitido_em", "TIMESTAMPTZ")).toBe("datetime");
    expect(semanticFromDbType("total", "NUMERIC")).toBe("decimal");
    expect(semanticFromDbType("ativo", "BOOL")).toBe("boolean");
    expect(semanticFromDbType("payload", "JSONB")).toBe("json");
  });
});
