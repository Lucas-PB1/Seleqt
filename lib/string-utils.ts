/**
 * Trunca uma string com reticências quando excede o máximo.
 */
export function truncate(text: string, maxLength: number): string {
  if (maxLength < 0) {
    throw new RangeError("maxLength must be non-negative");
  }
  if (text.length <= maxLength) {
    return text;
  }
  if (maxLength <= 3) {
    return text.slice(0, maxLength);
  }
  return `${text.slice(0, maxLength - 3)}...`;
}
