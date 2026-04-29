import { describe, expect, it } from "vitest";

import { getUnsafePostgresDateSqlIssue } from "@/features/ai-sql/lib/postgres-sql-ai-lint";

describe("getUnsafePostgresDateSqlIssue", () => {
  it("aceita SQL com INTERVAL valido", () => {
    expect(
      getUnsafePostgresDateSqlIssue(
        "select 1 where x > now() - interval '7 days'",
      ),
    ).toBeNull();
  });

  it("rejeita INTERVAL vazio", () => {
    expect(getUnsafePostgresDateSqlIssue("select interval ''")).not.toBeNull();
  });

  it("rejeita ''::interval", () => {
    expect(
      getUnsafePostgresDateSqlIssue("select ''::interval"),
    ).not.toBeNull();
  });
});
