export function nowIso() {
  return new Date().toISOString();
}

export function toIsoDate(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    value != null &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }

  if (typeof value === "string") {
    return value;
  }

  return nowIso();
}
