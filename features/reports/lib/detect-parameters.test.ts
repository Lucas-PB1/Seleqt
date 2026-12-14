import { describe, expect, it } from "vitest";

import {
  detectSqlParameterNames,
  inferParameterDefinitions,
} from "./detect-parameters";

describe("detectSqlParameterNames", () => {
  it("finds named params once, ignoring casts, strings and comments", () => {
    expect(
      detectSqlParameterNames(
        "select to_char(x, 'HH24:MI'), :status::text, :status, :data_inicio -- :ignorado\n from t where a = :id /* :nao */",
      ),
    ).toEqual(["status", "data_inicio", "id"]);
  });
});

describe("inferParameterDefinitions", () => {
  it("guesses types, keeps existing definitions", () => {
    const result = inferParameterDefinitions(
      "where d >= :data_inicio and s = :status and c = :cliente_id",
      [{ name: "status", type: "text", required: true, label: "Status" }],
    );

    expect(result.map((d) => [d.name, d.type])).toEqual([
      ["data_inicio", "date"],
      ["status", "text"],
      ["cliente_id", "number"],
    ]);
    expect(result[1].required).toBe(true);
  });
});
