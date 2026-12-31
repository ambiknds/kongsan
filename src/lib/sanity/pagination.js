/**
 * Safe integer pagination and limit helpers.
 *
 * GROQ slice bounds (`[start...end]`) must be constant integers rather than
 * `$params`. Always validate and clamp bounds here before building a query.
 */

const MAX_PAGE_NUMBER = 1000;

/**
 * Clamp a query limit to a positive integer within `[1, maxLimit]`.
 */
export function clampLimit(limit, defaultLimit, maxLimit) {
  if (limit === undefined || limit === null || limit === '') {
    return defaultLimit;
  }
  const parsed = Number(limit);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return defaultLimit;
  }
  return Math.min(parsed, maxLimit);
}

/**
 * Normalize pagination inputs into safe integer GROQ slice bounds `[start...end)`.
 */
export function normalizePagination({
  page = 1,
  pageSize,
  defaultPageSize = 12,
  maxPageSize = 50,
} = {}) {
  const safePageSize = clampLimit(pageSize, defaultPageSize, maxPageSize);
  const parsedPage = Number(page);
  const safePage =
    Number.isInteger(parsedPage) && parsedPage >= 1
      ? Math.min(parsedPage, MAX_PAGE_NUMBER)
      : 1;

  const start = (safePage - 1) * safePageSize;
  const end = start + safePageSize;

  return Object.freeze({
    page: safePage,
    pageSize: safePageSize,
    start,
    end,
  });
}

/**
 * Compute pagination metadata from a normalized pagination window and total count.
 */
export function buildPaginationMeta({ page, pageSize, total }) {
  const safeTotal = Number.isInteger(total) && total >= 0 ? total : 0;
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;

  return Object.freeze({
    page,
    pageSize,
    total: safeTotal,
    totalPages,
    hasNextPage: totalPages > 0 && page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
    start,
    end,
  });
}
