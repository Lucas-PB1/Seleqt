export const DEFAULT_PUBLIC_PAGE_SIZE = 150;
export const MAX_PUBLIC_PAGE_SIZE = 200;

type QueryValue = string | string[] | null | undefined;

export function getOneQueryValue(value: QueryValue): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value ?? undefined;
}

function parseBoundedInteger(
  value: QueryValue,
  fallback: number,
  min: number,
  max: number,
) {
  const raw = getOneQueryValue(value);
  const parsed = Number(raw);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  const integer = Math.floor(parsed);
  return Math.min(Math.max(integer, min), max);
}

export function parsePaginationParams(input: {
  page?: QueryValue;
  pageSize?: QueryValue;
}) {
  return {
    page: parseBoundedInteger(input.page, 1, 1, Number.MAX_SAFE_INTEGER),
    pageSize: parseBoundedInteger(
      input.pageSize,
      DEFAULT_PUBLIC_PAGE_SIZE,
      1,
      MAX_PUBLIC_PAGE_SIZE,
    ),
  };
}
