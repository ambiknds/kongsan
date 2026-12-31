/**
 * Standardized loading, empty, success, and error handling conventions
 * for the Kongsan Sanity data-access layer.
 *
 * UI components consume the same predictable envelope for every query:
 *   { ok, status, data, error, meta }
 */

export const DATA_STATUS = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  EMPTY: 'empty',
  ERROR: 'error',
});

export const ERROR_CODES = Object.freeze({
  NOT_CONFIGURED: 'NOT_CONFIGURED',
  INVALID_INPUT: 'INVALID_INPUT',
  NOT_FOUND: 'NOT_FOUND',
  NETWORK_ERROR: 'NETWORK_ERROR',
  QUERY_ERROR: 'QUERY_ERROR',
  ABORTED: 'ABORTED',
  UNAVAILABLE: 'UNAVAILABLE',
});

export class SanityDataError extends Error {
  constructor(message, { code = ERROR_CODES.QUERY_ERROR, status = null, retryable = false, cause } = {}) {
    super(message);
    this.name = 'SanityDataError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

/**
 * Convert any thrown value into a safe, serializable error descriptor
 * without exposing tokens, internal hostnames, or raw stack traces.
 */
export function normalizeSanityError(error) {
  if (error instanceof SanityDataError) {
    return Object.freeze({
      code: error.code,
      message: error.message,
      status: error.status,
      retryable: error.retryable,
    });
  }

  if (error && (error.name === 'AbortError' || error.code === 'ABORT_ERR')) {
    return Object.freeze({
      code: ERROR_CODES.ABORTED,
      message: 'Request was cancelled.',
      status: null,
      retryable: true,
    });
  }

  const httpStatus =
    typeof error?.statusCode === 'number'
      ? error.statusCode
      : typeof error?.status === 'number'
        ? error.status
        : null;

  if (httpStatus === 401 || httpStatus === 403) {
    return Object.freeze({
      code: ERROR_CODES.QUERY_ERROR,
      message: 'Content is currently unavailable due to access permissions.',
      status: httpStatus,
      retryable: false,
    });
  }

  if (httpStatus === 404) {
    return Object.freeze({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Requested content was not found.',
      status: 404,
      retryable: false,
    });
  }

  if (httpStatus === 429) {
    return Object.freeze({
      code: ERROR_CODES.NETWORK_ERROR,
      message: 'Too many requests right now. Please try again shortly.',
      status: 429,
      retryable: true,
    });
  }

  if (httpStatus !== null && httpStatus >= 500) {
    return Object.freeze({
      code: ERROR_CODES.NETWORK_ERROR,
      message: 'Content service is temporarily unavailable. Please try again.',
      status: httpStatus,
      retryable: true,
    });
  }

  if (error?.name === 'TypeError' || /network|fetch/i.test(String(error?.message || ''))) {
    return Object.freeze({
      code: ERROR_CODES.NETWORK_ERROR,
      message: 'Unable to reach the content service. Check your connection and try again.',
      status: httpStatus,
      retryable: true,
    });
  }

  return Object.freeze({
    code: ERROR_CODES.QUERY_ERROR,
    message: 'Unable to load content right now. Please try again later.',
    status: httpStatus,
    retryable: true,
  });
}

export function createSuccessResult(data, meta = {}) {
  return Object.freeze({
    ok: true,
    status: DATA_STATUS.SUCCESS,
    data,
    error: null,
    meta: Object.freeze({ ...meta }),
  });
}

export function createEmptyResult(emptyData = null, meta = {}) {
  return Object.freeze({
    ok: true,
    status: DATA_STATUS.EMPTY,
    data: emptyData,
    error: null,
    meta: Object.freeze({ ...meta }),
  });
}

export function createErrorResult(error, fallbackData = null, meta = {}) {
  return Object.freeze({
    ok: false,
    status: DATA_STATUS.ERROR,
    data: fallbackData,
    error: normalizeSanityError(error),
    meta: Object.freeze({ ...meta }),
  });
}

/**
 * Helper for React hooks/components managing async Sanity reads.
 */
export function createAsyncState(status = DATA_STATUS.IDLE, data = null, error = null) {
  return {
    status,
    data,
    error,
    isLoading: status === DATA_STATUS.LOADING,
    isEmpty: status === DATA_STATUS.EMPTY,
    isError: status === DATA_STATUS.ERROR,
    isSuccess: status === DATA_STATUS.SUCCESS,
  };
}

export function createInitialAsyncState(initialData = null) {
  return createAsyncState(DATA_STATUS.IDLE, initialData, null);
}

/**
 * Execute a read-only Sanity GROQ query with uniform unconfigured,
 * abort, empty, success, and error handling.
 */
export async function executeReadQuery({
  clientInstance,
  query,
  params = {},
  signal,
  fallbackData = null,
  transform = (value) => value,
  isEmpty = (value) => value === null || value === undefined || (Array.isArray(value) && value.length === 0),
  meta = {},
}) {
  if (!clientInstance) {
    return createErrorResult(
      new SanityDataError(
        'Sanity is not configured. Set VITE_SANITY_PROJECT_ID and VITE_SANITY_DATASET.',
        { code: ERROR_CODES.NOT_CONFIGURED, retryable: false }
      ),
      fallbackData,
      meta
    );
  }

  if (typeof query !== 'string' || !query.trim()) {
    return createErrorResult(
      new SanityDataError('A valid static GROQ query is required.', {
        code: ERROR_CODES.INVALID_INPUT,
        retryable: false,
      }),
      fallbackData,
      meta
    );
  }

  try {
    const fetchOptions = signal ? { signal } : undefined;
    const rawData = await clientInstance.fetch(query, params, fetchOptions);
    const data = transform(rawData);

    if (isEmpty(data)) {
      return createEmptyResult(data, meta);
    }

    return createSuccessResult(data, meta);
  } catch (error) {
    return createErrorResult(error, fallbackData, meta);
  }
}
