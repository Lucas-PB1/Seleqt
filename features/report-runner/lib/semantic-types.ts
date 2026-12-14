import type { ColumnSemantic } from "@/features/report-runner/types";

export function semanticFromDbType(
  name: string,
  dbType: string,
): ColumnSemantic {
  const normalizedName = name.toLowerCase();
  const normalizedType = dbType.toLowerCase();

  if (normalizedName === "id" || normalizedName.endsWith("_id")) {
    return "id";
  }

  if (
    normalizedType.includes("timestamp") ||
    normalizedType.includes("datetime") ||
    normalizedType === "smalldatetime"
  ) {
    return "datetime";
  }

  if (normalizedType === "date") {
    return "date";
  }

  if (
    [
      "int2",
      "int4",
      "int8",
      "integer",
      "bigint",
      "smallint",
      "mediumint",
      "tinyint",
      "money",
    ].some((type) => normalizedType.includes(type))
  ) {
    return "integer";
  }

  if (
    ["numeric", "decimal", "float", "double", "real"].some((type) =>
      normalizedType.includes(type),
    )
  ) {
    return "decimal";
  }

  if (
    ["bool", "boolean", "bit"].some((type) => normalizedType.includes(type))
  ) {
    return "boolean";
  }

  if (["json", "jsonb"].some((type) => normalizedType.includes(type))) {
    return "json";
  }

  return "text";
}
