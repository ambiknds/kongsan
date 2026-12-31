/**
 * Server-side Bible verse search service & HTTP handler.
 *
 * Guarantees:
 * - Enforces single configured translation (drops any mismatched item).
 * - Never invents, scrapes, imports, or falls back to an unapproved translation or API.
 * - Uses parameterized GROQ queries with canonical ordering and integer pagination.
 * - Honors upstream HTTP 429 (`Retry-After`), timeouts, and safe error normalization.
 * - Sends `X-Content-Type-Options: nosniff` on every response.
 */

import { createClient } from '@sanity/client';
import {
  buildPaginationMeta,
  normalizePagination,
} from '../../../src/lib/sanity/pagination.js';
import {
  BIBLE_VERSE_SEARCH_LIMITS,
  buildBibleVerseSearchQuery,
  formatSingleVerseReference,
  parseBibleSearchInput,
} from '../../../src/lib/sanity/queries/bible-verse.js';
import {
  BIBLE_CONFIG_STATUS,
  BIBLE_SOURCE_TYPES,
  getPublicBibleSearchStatus,
  readBibleSearchConfig,
} from './bible-search-config.js';
import { executeEsvBibleSearch } from './esv-search-adapter.js';

const UPSTREAM_TIMEOUT_MS = 10_000;
const MAX_RETRY_AFTER_SECONDS = 300;
const MAX_POSITIVE_INT = 1000;

function jsonResponse(status, body, { cacheControl = 'no-store', retryAfter } = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  };
  if (Number.isInteger(retryAfter) && retryAfter > 0) {
    headers['Retry-After'] = String(Math.min(retryAfter, MAX_RETRY_AFTER_SECONDS));
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function parsePositiveIntParam(raw, fallback, { min = 1, max = MAX_POSITIVE_INT } = {}) {
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, value: fallback };
  }
  if (!/^\d+$/.test(String(raw).trim())) {
    return { ok: false, value: null };
  }
  const parsed = Number.parseInt(String(raw).trim(), 10);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return { ok: false, value: null };
  }
  return { ok: true, value: parsed };
}

function parseRetryAfterSeconds(errorOrHeader) {
  const rawHeader =
    typeof errorOrHeader === 'string' || typeof errorOrHeader === 'number'
      ? errorOrHeader
      : errorOrHeader?.response?.headers?.['retry-after'] ??
        errorOrHeader?.headers?.get?.('retry-after');

  if (rawHeader === undefined || rawHeader === null || rawHeader === '') {
    return null;
  }

  const numeric = Number.parseInt(String(rawHeader).trim(), 10);
  if (Number.isInteger(numeric) && numeric > 0) {
    return Math.min(numeric, MAX_RETRY_AFTER_SECONDS);
  }

  const dateMs = Date.parse(String(rawHeader));
  if (Number.isFinite(dateMs)) {
    const deltaSeconds = Math.ceil((dateMs - Date.now()) / 1000);
    if (deltaSeconds > 0) {
      return Math.min(deltaSeconds, MAX_RETRY_AFTER_SECONDS);
    }
  }

  return null;
}

/**
 * Normalize and enforce single-translation purity on raw verse results.
 * Drops any entry missing required text/reference fields or belonging to
 * a different translation so translations are never silently mixed.
 */
export function normalizeVerseResults(rawItems, expectedTranslation, translationLabel) {
  if (!Array.isArray(rawItems) || typeof expectedTranslation !== 'string') {
    return { items: [], rejectedTranslationMismatch: 0 };
  }

  const target = expectedTranslation.trim().toLowerCase();
  const displayTranslation = translationLabel || expectedTranslation;
  const items = [];
  const seenIds = new Set();
  let rejectedTranslationMismatch = 0;

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;

    const itemTranslation =
      typeof raw.translation === 'string' ? raw.translation.trim() : '';
    if (!itemTranslation || itemTranslation.toLowerCase() !== target) {
      rejectedTranslationMismatch += 1;
      continue;
    }

    const text = typeof raw.text === 'string' ? raw.text.trim() : '';
    const bookName = typeof raw.bookName === 'string' ? raw.bookName.trim() : '';
    const bookId = typeof raw.bookId === 'string' ? raw.bookId.trim() : '';
    const bookOrder = Number.isInteger(raw.bookOrder) && raw.bookOrder > 0 ? raw.bookOrder : null;
    const chapter = Number.isInteger(raw.chapter) && raw.chapter > 0 ? raw.chapter : null;
    const verse = Number.isInteger(raw.verse) && raw.verse > 0 ? raw.verse : null;
    const verseLabel =
      typeof raw.verseLabel === 'string' && raw.verseLabel.trim()
        ? raw.verseLabel.trim()
        : null;

    if (!text || !bookName || !chapter || !verse) continue;

    const reference =
      typeof raw.reference === 'string' && raw.reference.trim()
        ? raw.reference.trim()
        : formatSingleVerseReference({ bookName, chapter, verse });

    const id =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `${itemTranslation.toLowerCase()}:${bookId || bookName.toLowerCase()}:${chapter}:${verse}`;

    if (seenIds.has(id)) continue;
    seenIds.add(id);

    items.push({
      id,
      bookId,
      bookName,
      bookOrder,
      chapter,
      verse,
      verseLabel,
      reference,
      text,
      translation: expectedTranslation,
      translationLabel: displayTranslation,
    });
  }

  return { items, rejectedTranslationMismatch };
}

function createSanityClientForBible(sanityConfig) {
  return createClient({
    projectId: sanityConfig.projectId,
    dataset: sanityConfig.dataset,
    apiVersion: sanityConfig.apiVersion,
    ...(sanityConfig.token ? { token: sanityConfig.token } : {}),
    useCdn: !sanityConfig.token,
    perspective: 'published',
  });
}

async function runWithTimeout(fn, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return fn(AbortSignal.timeout(timeoutMs));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fn(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Execute a single-translation Bible keyword search via the configured Sanity dataset.
 */
async function executeSanityBibleSearch(
  { config, parsedQuery, pagination },
  { createClientImpl = createSanityClientForBible } = {}
) {
  const client = createClientImpl(config.sanity);
  if (!client || typeof client.fetch !== 'function') {
    const error = new Error('Bible verse data source client could not be initialized.');
    error.code = 'BIBLE_SEARCH_UNAVAILABLE';
    throw error;
  }

  const query = buildBibleVerseSearchQuery({
    page: pagination.page,
    pageSize: pagination.pageSize,
  });

  const params = {
    translation: config.translation,
    pattern: parsedQuery.groqPattern,
  };

  const raw = await runWithTimeout((signal) =>
    client.fetch(query, params, { signal })
  );

  return {
    items: Array.isArray(raw?.items) ? raw.items : [],
    total:
      Number.isInteger(raw?.total) && raw.total >= 0
        ? raw.total
        : Array.isArray(raw?.items)
          ? raw.items.length
          : 0,
  };
}

function buildUnconfiguredResponse(config) {
  const statusInfo = getPublicBibleSearchStatus(config);

  if (config.status === BIBLE_CONFIG_STATUS.ADAPTER_REQUIRED) {
    return jsonResponse(503, {
      ok: false,
      error: {
        code: 'BIBLE_SEARCH_ADAPTER_REQUIRED',
        status: BIBLE_CONFIG_STATUS.ADAPTER_REQUIRED,
        message:
          'Bible verse search is configured for an external API, but an owner-approved provider adapter has not been connected yet.',
      },
      meta: statusInfo,
    });
  }

  if (config.status === BIBLE_CONFIG_STATUS.INVALID_CONFIG) {
    return jsonResponse(503, {
      ok: false,
      error: {
        code: 'BIBLE_SEARCH_INVALID_CONFIG',
        status: BIBLE_CONFIG_STATUS.INVALID_CONFIG,
        message:
          'Bible verse search is temporarily unavailable because the server configuration is incomplete or invalid.',
      },
      meta: statusInfo,
    });
  }

  return jsonResponse(503, {
    ok: false,
    error: {
      code: 'BIBLE_SEARCH_UNCONFIGURED',
      status: BIBLE_CONFIG_STATUS.PENDING_OWNER_APPROVAL,
      message:
        'Bible verse search is not active yet because the owner-approved Bible translation and lawful data source are pending confirmation.',
    },
    meta: statusInfo,
  });
}

function mapUpstreamError(error, statusInfo) {
  const httpStatus =
    typeof error?.statusCode === 'number'
      ? error.statusCode
      : typeof error?.status === 'number'
        ? error.status
        : null;

  if (httpStatus === 429) {
    const retryAfter = parseRetryAfterSeconds(error) || 30;
    return jsonResponse(
      429,
      {
        ok: false,
        error: {
          code: 'RATE_LIMITED',
          message:
            'Bible verse search is receiving too many requests right now. Please wait a moment and try again.',
          retryAfterSeconds: retryAfter,
        },
        meta: statusInfo,
      },
      { cacheControl: 'no-store', retryAfter }
    );
  }

  if (error?.name === 'AbortError' || error?.name === 'TimeoutError' || error?.code === 'ABORT_ERR') {
    return jsonResponse(504, {
      ok: false,
      error: {
        code: 'UPSTREAM_TIMEOUT',
        message: 'Bible verse search took too long to respond. Please try again.',
      },
      meta: statusInfo,
    });
  }

  if (httpStatus === 401 || httpStatus === 403) {
    return jsonResponse(502, {
      ok: false,
      error: {
        code: 'SOURCE_ACCESS_DENIED',
        message: 'Bible verse search source is currently unavailable. Please try again later.',
      },
      meta: statusInfo,
    });
  }

  return jsonResponse(502, {
    ok: false,
    error: {
      code: 'BIBLE_SEARCH_UNAVAILABLE',
      message: 'Unable to search Bible verses right now. Please try again shortly.',
    },
    meta: statusInfo,
  });
}

/**
 * Main handler for `GET /.netlify/functions/search-verses`.
 *
 * Supports:
 * - `?status=1` — returns HTTP 200 with safe public configuration status (never secrets).
 * - `?q=...&page=1&pageSize=10` — validates input, checks approved config, queries
 *   single configured translation with pagination, returns safe normalized JSON.
 */
export async function handleSearchVerses(
  request,
  {
    env = process.env,
    createClientImpl = createSanityClientForBible,
    fetchImpl = globalThis.fetch,
    searchProvider = null,
  } = {}
) {
  if (!request || (request.method || '').toUpperCase() !== 'GET') {
    return jsonResponse(405, {
      ok: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Only GET requests are allowed for Bible verse search.',
      },
    });
  }

  const config = readBibleSearchConfig(env);
  const statusInfo = getPublicBibleSearchStatus(config);

  let url;
  try {
    url = new URL(request.url, 'http://localhost');
  } catch {
    return jsonResponse(400, {
      ok: false,
      error: { code: 'INVALID_REQUEST', message: 'Invalid search request URL.' },
      meta: statusInfo,
    });
  }

  if (url.searchParams.get('status') === '1' && !url.searchParams.has('q')) {
    return jsonResponse(
      200,
      {
        ok: true,
        data: statusInfo,
      },
      { cacheControl: 'no-store' }
    );
  }

  const rawQuery = url.searchParams.get('q') ?? '';
  const parsedQuery = parseBibleSearchInput(rawQuery);
  if (!parsedQuery.ok) {
    return jsonResponse(400, {
      ok: false,
      error: {
        code: parsedQuery.code,
        message: parsedQuery.message,
      },
      meta: statusInfo,
    });
  }

  const pageCheck = parsePositiveIntParam(url.searchParams.get('page'), 1, {
    min: 1,
    max: MAX_POSITIVE_INT,
  });
  if (!pageCheck.ok) {
    return jsonResponse(400, {
      ok: false,
      error: {
        code: 'INVALID_PAGE',
        message: 'Page must be a positive whole number.',
      },
      meta: statusInfo,
    });
  }

  const pageSizeCheck = parsePositiveIntParam(
    url.searchParams.get('pageSize'),
    BIBLE_VERSE_SEARCH_LIMITS.defaultPageSize,
    { min: 1, max: BIBLE_VERSE_SEARCH_LIMITS.maxPageSize }
  );
  if (!pageSizeCheck.ok) {
    return jsonResponse(400, {
      ok: false,
      error: {
        code: 'INVALID_PAGE_SIZE',
        message: `Page size must be between 1 and ${BIBLE_VERSE_SEARCH_LIMITS.maxPageSize}.`,
      },
      meta: statusInfo,
    });
  }

  const pagination = normalizePagination({
    page: pageCheck.value,
    pageSize: pageSizeCheck.value,
    defaultPageSize: BIBLE_VERSE_SEARCH_LIMITS.defaultPageSize,
    maxPageSize: BIBLE_VERSE_SEARCH_LIMITS.maxPageSize,
  });

  if (!config.isConfigured) {
    return buildUnconfiguredResponse(config);
  }

  let upstreamResult;
  try {
    if (typeof searchProvider === 'function') {
      upstreamResult = await runWithTimeout((signal) =>
        searchProvider({ config, parsedQuery, pagination, signal })
      );
    } else if (config.sourceType === BIBLE_SOURCE_TYPES.ESV_API) {
      upstreamResult = await runWithTimeout((signal) =>
        executeEsvBibleSearch({ config, parsedQuery, pagination, signal, fetchImpl })
      );
    } else if (config.sourceType === BIBLE_SOURCE_TYPES.SANITY) {
      upstreamResult = await executeSanityBibleSearch(
        { config, parsedQuery, pagination },
        { createClientImpl }
      );
    } else {
      return buildUnconfiguredResponse(config);
    }
  } catch (error) {
    return mapUpstreamError(error, statusInfo);
  }

  const { items, rejectedTranslationMismatch } = normalizeVerseResults(
    upstreamResult?.items,
    config.translation,
    config.translationLabel
  );

  // If the upstream provider returned ONLY verses from an unapproved/different
  // translation, fail closed instead of silently displaying mixed translations
  // or pretending there were zero matches.
  if (
    Array.isArray(upstreamResult?.items) &&
    upstreamResult.items.length > 0 &&
    rejectedTranslationMismatch > 0 &&
    items.length === 0
  ) {
    return jsonResponse(502, {
      ok: false,
      error: {
        code: 'TRANSLATION_MISMATCH',
        message:
          'Bible verse search returned content that did not match the configured translation.',
      },
      meta: statusInfo,
    });
  }

  const rawTotal =
    Number.isInteger(upstreamResult?.total) && upstreamResult.total >= 0
      ? upstreamResult.total
      : items.length;
  const safeTotal =
    rejectedTranslationMismatch > 0 ? items.length : Math.max(rawTotal, items.length);

  return jsonResponse(
    200,
    {
      ok: true,
      data: {
        query: parsedQuery.query,
        isExactPhrase: parsedQuery.isExactPhrase,
        searchMode: 'keyword',
        translation: config.translation,
        translationLabel: config.translationLabel || config.translation,
        attribution: config.attribution || null,
        items,
        pagination: buildPaginationMeta({
          page: pagination.page,
          pageSize: pagination.pageSize,
          total: safeTotal,
        }),
      },
    },
    { cacheControl: 'public, max-age=60, s-maxage=300' }
  );
}
