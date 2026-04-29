export function optionalString(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function checkboxValue(value: FormDataEntryValue | null) {
  return value === "on" || value === "true";
}
