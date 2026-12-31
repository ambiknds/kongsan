/**
 * Browser-safe API wrapper for Kongsan Bible verse search.
 *
 * Calls the server-side Netlify Function (`/.netlify/functions/search-verses`)
 * so that:
 * - Zero API keys, private Sanity tokens, or unapproved Bible API URLs exist in browser code.
 * - Translation selection and licensing enforcement remain strictly single-translation.
 * - Never invents, caches, or mixes translations.
 * - Never stores search history in cookies or browser storage.
 */

import {
  BIBLE_VERSE_SEARCH_LIMITS,
  formatSingleVerseReference,
  parseBibleSearchInput,
} from './sanity/queries/bible-verse.js';

export const BIBLE_SEARCH_ENDPOINT = '/.netlify/functions/search-verses';
export const BIBLE_SEARCH_DEFAULT_PAGE_SIZE = BIBLE_VERSE_SEARCH_LIMITS.defaultPageSize;
export const BIBLE_SEARCH_MIN_QUERY_LENGTH = BIBLE_VERSE_SEARCH_LIMITS.minQueryLength;
export const BIBLE_SEARCH_MAX_QUERY_LENGTH = BIBLE_VERSE_SEARCH_LIMITS.maxQueryLength;

export const BIBLE_SEARCH_STATUS = Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  EMPTY: 'empty',
  UNCONFIGURED: 'unconfigured',
  RATE_LIMITED: 'rate_limited',
  ERROR: 'error',
});

export function normalizeVerseSearchInput(rawValue) {
  return parseBibleSearchInput(rawValue);
}

function isAbortError(error) {
  return Boolean(error && (error.name === 'AbortError' || error.code === 'ABORT_ERR'));
}

async function readJsonSafely(response) {
  const contentType = (response.headers?.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return { ok: false, payload: null };
  }
  try {
    const payload = await response.json();
    return { ok: true, payload };
  } catch {
    return { ok: false, payload: null };
  }
}

function makeEmptyPagination(page = 1, pageSize = BIBLE_SEARCH_DEFAULT_PAGE_SIZE) {
  return {
    page,
    pageSize,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: page > 1,
  };
}

/**
 * Defense-in-depth client sanitization ensuring only valid entries matching
 * the single reported translation are rendered.
 */
function sanitizeVerseList(rawItems, expectedTranslation, fallbackLabel) {
  if (!Array.isArray(rawItems) || typeof expectedTranslation !== 'string' || !expectedTranslation.trim()) {
    return [];
  }

  const target = expectedTranslation.trim().toLowerCase();
  const seen = new Set();
  const safe = [];

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const translation = typeof item.translation === 'string' ? item.translation.trim() : '';
    if (!translation || translation.toLowerCase() !== target) continue;

    const text = typeof item.text === 'string' ? item.text.trim() : '';
    const bookName = typeof item.bookName === 'string' ? item.bookName.trim() : '';
    const chapter = Number.isInteger(item.chapter) && item.chapter > 0 ? item.chapter : null;
    const verse = Number.isInteger(item.verse) && item.verse > 0 ? item.verse : null;
    const verseLabel =
      typeof item.verseLabel === 'string' && item.verseLabel.trim()
        ? item.verseLabel.trim()
        : null;
    if (!text || !bookName || !chapter || !verse) continue;

    const reference =
      typeof item.reference === 'string' && item.reference.trim()
        ? item.reference.trim()
        : formatSingleVerseReference({ bookName, chapter, verse });
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : `${target}:${bookName.toLowerCase()}:${chapter}:${verse}`;
    if (seen.has(id)) continue;
    seen.add(id);

    safe.push({
      id,
      bookId: typeof item.bookId === 'string' ? item.bookId.trim() : '',
      bookName,
      bookOrder: Number.isInteger(item.bookOrder) && item.bookOrder > 0 ? item.bookOrder : null,
      chapter,
      verse,
      verseLabel,
      reference,
      text,
      translation: expectedTranslation,
      translationLabel:
        typeof item.translationLabel === 'string' && item.translationLabel.trim()
          ? item.translationLabel.trim()
          : fallbackLabel || expectedTranslation,
    });
  }

  return safe;
}

function sanitizePublicMeta(rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object') {
    return {
      configured: false,
      status: 'pending_owner_approval',
      translation: null,
      translationLabel: null,
      attribution: null,
      searchMode: 'keyword',
    };
  }

  const configured = Boolean(rawMeta.configured && rawMeta.translation);
  return {
    configured,
    status: typeof rawMeta.status === 'string' ? rawMeta.status : 'pending_owner_approval',
    translation: configured ? String(rawMeta.translation) : null,
    translationLabel: configured
      ? String(rawMeta.translationLabel || rawMeta.translation)
      : null,
    attribution:
      configured && typeof rawMeta.attribution === 'string' && rawMeta.attribution.trim()
        ? rawMeta.attribution.trim()
        : null,
    searchMode: 'keyword',
  };
}

/**
 * Fetch safe public configuration status for Bible verse search without
 * triggering a 503 error on initial page load while owner approval is pending.
 */
export async function fetchBibleSearchStatus({
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      data: sanitizePublicMeta(null),
      error: { code: 'UNAVAILABLE', message: 'Bible verse search status is unavailable.' },
    };
  }

  let response;
  try {
    response = await fetchImpl(`${BIBLE_SEARCH_ENDPOINT}?status=1`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      return {
        ok: false,
        data: null,
        error: { code: 'ABORTED', message: 'Request was cancelled.' },
      };
    }
    return {
      ok: false,
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the Bible verse search service right now.',
      },
    };
  }

  const parsed = await readJsonSafely(response);
  if (!parsed.ok || !response.ok || !parsed.payload?.ok) {
    return {
      ok: false,
      data: null,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to reach the Bible verse search service right now.',
      },
    };
  }

  return {
    ok: true,
    data: sanitizePublicMeta(parsed.payload.data),
    error: null,
  };
}

/**
 * Search Bible verses by keyword or quoted exact phrase through the server endpoint.
 */
export async function searchBibleVersesApi({
  query,
  page = 1,
  pageSize = BIBLE_SEARCH_DEFAULT_PAGE_SIZE,
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  const emptyData = {
    query: '',
    isExactPhrase: false,
    searchMode: 'keyword',
    translation: null,
    translationLabel: null,
    attribution: null,
    items: [],
    pagination: makeEmptyPagination(page, pageSize),
  };

  const validated = parseBibleSearchInput(query);
  if (!validated.ok) {
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.ERROR,
      data: emptyData,
      meta: null,
      error: {
        code: validated.code,
        message: validated.message,
        retryable: false,
      },
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.ERROR,
      data: { ...emptyData, query: validated.query },
      meta: null,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to search Bible verses right now. Please try again later.',
        retryable: true,
      },
    };
  }

  const params = new URLSearchParams({
    q: validated.query,
    page: String(page),
    pageSize: String(pageSize),
  });

  let response;
  try {
    response = await fetchImpl(`${BIBLE_SEARCH_ENDPOINT}?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      return {
        ok: false,
        status: BIBLE_SEARCH_STATUS.ERROR,
        data: { ...emptyData, query: validated.query },
        meta: null,
        error: { code: 'ABORTED', message: 'Request was cancelled.', retryable: true },
      };
    }
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.ERROR,
      data: { ...emptyData, query: validated.query },
      meta: null,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the Bible verse search service. Check your connection and try again.',
        retryable: true,
      },
    };
  }

  const parsed = await readJsonSafely(response);
  if (!parsed.ok) {
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.ERROR,
      data: { ...emptyData, query: validated.query },
      meta: null,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to reach the Bible verse search service right now. Please try again later.',
        retryable: true,
      },
    };
  }

  const meta = sanitizePublicMeta(parsed.payload?.meta);

  if (response.status === 503) {
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.UNCONFIGURED,
      data: { ...emptyData, query: validated.query },
      meta,
      error: {
        code: parsed.payload?.error?.code || 'BIBLE_SEARCH_UNCONFIGURED',
        status: parsed.payload?.error?.status || meta.status,
        message:
          parsed.payload?.error?.message ||
          'Bible verse search is temporarily unavailable while the owner-approved Bible translation and source are being configured.',
        retryable: false,
      },
    };
  }

  if (response.status === 429) {
    const retryAfter = Number.isInteger(parsed.payload?.error?.retryAfterSeconds)
      ? parsed.payload.error.retryAfterSeconds
      : null;
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.RATE_LIMITED,
      data: { ...emptyData, query: validated.query },
      meta,
      error: {
        code: 'RATE_LIMITED',
        message:
          parsed.payload?.error?.message ||
          'Too many searches right now. Please wait a moment and try again.',
        retryAfterSeconds: retryAfter,
        retryable: true,
      },
    };
  }

  if (!response.ok || !parsed.payload?.ok || !parsed.payload?.data) {
    return {
      ok: false,
      status: BIBLE_SEARCH_STATUS.ERROR,
      data: { ...emptyData, query: validated.query },
      meta,
      error: {
        code: parsed.payload?.error?.code || 'SEARCH_ERROR',
        message:
          parsed.payload?.error?.message ||
          'Unable to search Bible verses right now. Please try again.',
        retryable: response.status >= 500,
      },
    };
  }

  const payload = parsed.payload.data;
  const translation = typeof payload.translation === 'string' ? payload.translation : null;
  const translationLabel =
    typeof payload.translationLabel === 'string' && payload.translationLabel.trim()
      ? payload.translationLabel.trim()
      : translation;
  const attribution =
    typeof payload.attribution === 'string' && payload.attribution.trim()
      ? payload.attribution.trim()
      : null;

  const items = sanitizeVerseList(payload.items, translation, translationLabel);
  const pagination = payload.pagination || makeEmptyPagination(page, pageSize);

  const normalizedData = {
    query: typeof payload.query === 'string' && payload.query ? payload.query : validated.query,
    isExactPhrase: Boolean(payload.isExactPhrase),
    searchMode: 'keyword',
    translation,
    translationLabel,
    attribution,
    items,
    pagination,
  };

  if (items.length === 0) {
    return {
      ok: true,
      status: BIBLE_SEARCH_STATUS.EMPTY,
      data: normalizedData,
      meta: sanitizePublicMeta({
        configured: Boolean(translation),
        status: 'configured',
        translation,
        translationLabel,
        attribution,
      }),
      error: null,
    };
  }

  return {
    ok: true,
    status: BIBLE_SEARCH_STATUS.SUCCESS,
    data: normalizedData,
    meta: sanitizePublicMeta({
      configured: Boolean(translation),
      status: 'configured',
      translation,
      translationLabel,
      attribution,
    }),
    error: null,
  };
}
