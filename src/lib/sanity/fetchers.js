import { client as defaultClient } from './client.js';
import { DEFAULT_QUERY_LIMITS } from './config.js';
import { buildPaginationMeta, clampLimit, normalizePagination } from './pagination.js';
import {
  ERROR_CODES,
  SanityDataError,
  createErrorResult,
  executeReadQuery,
} from './result.js';
import {
  buildFeaturedTeachingsQuery,
  buildTeachingSlugsQuery,
  buildTeachingsListQuery,
  TEACHING_BY_SLUG_QUERY,
} from './queries/teaching.js';
import {
  buildDailyTeachingsListQuery,
  DAILY_TEACHING_BY_SLUG_QUERY,
} from './queries/daily-teaching.js';
import {
  ACTIVE_VERSE_OF_THE_DAY_QUERY,
  VERSE_OF_THE_DAY_BY_DATE_QUERY,
} from './queries/verse-of-the-day.js';
import {
  buildQuizzesListQuery,
  FEATURED_QUIZ_QUERY,
  QUIZ_BY_SLUG_PUBLIC_QUERY,
} from './queries/quiz.js';
import {
  BIBLE_VERSE_SEARCH_STATUS,
  isBibleVerseSearchEnabled,
} from './queries/bible-verse.js';
import {
  buildGroqMatchPattern,
  normalizeIsoDate,
  normalizeQuizCategory,
  normalizeQuizDifficulty,
  normalizeSearchTerm,
  normalizeSlug,
  normalizeTag,
  normalizeTeachingCategory,
} from './validators.js';

function createEmptyListData(page, pageSize) {
  return {
    items: [],
    pagination: buildPaginationMeta({ page, pageSize, total: 0 }),
  };
}

function normalizeListResponse(raw, page, pageSize) {
  const items = Array.isArray(raw?.items) ? raw.items : [];
  const total = Number.isInteger(raw?.total) && raw.total >= 0 ? raw.total : items.length;
  return {
    items,
    pagination: buildPaginationMeta({ page, pageSize, total }),
  };
}

/**
 * Strip any privileged question fields as defense-in-depth on public quiz reads.
 */
function sanitizePublicQuiz(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const safeQuestions = Array.isArray(raw.questions)
    ? raw.questions.map((question) => ({
        questionId: question?.questionId ?? '',
        prompt: question?.prompt ?? '',
        options: Array.isArray(question?.options)
          ? question.options.map((option) => ({
              optionId: option?.optionId ?? '',
              text: option?.text ?? '',
            }))
          : [],
      }))
    : undefined;

  const base = {
    _id: raw._id,
    title: raw.title,
    slug: raw.slug,
    description: raw.description,
    image: raw.image ?? null,
    category: raw.category ?? null,
    difficulty: raw.difficulty ?? null,
    publishedAt: raw.publishedAt ?? null,
    featured: Boolean(raw.featured),
    questionCount: Number.isInteger(raw.questionCount)
      ? raw.questionCount
      : safeQuestions?.length ?? 0,
  };

  if (safeQuestions !== undefined) {
    base.questions = safeQuestions;
  }

  return base;
}

/**
 * Fetch paginated published teaching posts.
 */
export async function fetchPublishedTeachings({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.teachings.default,
  category,
  tag,
  search,
  featuredOnly = false,
  signal,
  clientInstance = defaultClient,
} = {}) {
  const paging = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.teachings.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.teachings.max,
  });

  const normalizedCategory = normalizeTeachingCategory(category);
  if (normalizedCategory === undefined) {
    return createErrorResult(
      new SanityDataError('Invalid teaching category filter.', {
        code: ERROR_CODES.INVALID_INPUT,
      }),
      createEmptyListData(paging.page, paging.pageSize)
    );
  }

  const normalizedTag = normalizeTag(tag);
  if (normalizedTag === undefined) {
    return createErrorResult(
      new SanityDataError('Invalid teaching tag filter.', {
        code: ERROR_CODES.INVALID_INPUT,
      }),
      createEmptyListData(paging.page, paging.pageSize)
    );
  }

  const hasRawSearch = typeof search === 'string' && search.trim().length > 0;
  const searchPattern = hasRawSearch ? buildGroqMatchPattern(search) : null;
  if (hasRawSearch && !searchPattern) {
    return createErrorResult(
      new SanityDataError('Enter a search word or phrase (2–100 characters).', {
        code: ERROR_CODES.INVALID_INPUT,
      }),
      createEmptyListData(paging.page, paging.pageSize)
    );
  }

  const params = {};
  if (normalizedCategory) params.category = normalizedCategory;
  if (normalizedTag) params.tag = normalizedTag;
  if (searchPattern) params.search = searchPattern;

  const query = buildTeachingsListQuery({
    page: paging.page,
    pageSize: paging.pageSize,
    hasCategory: Boolean(normalizedCategory),
    hasTag: Boolean(normalizedTag),
    hasSearch: Boolean(searchPattern),
    featuredOnly: Boolean(featuredOnly),
  });

  return executeReadQuery({
    clientInstance,
    query,
    params,
    signal,
    fallbackData: createEmptyListData(paging.page, paging.pageSize),
    transform: (raw) => normalizeListResponse(raw, paging.page, paging.pageSize),
    isEmpty: (data) => data.items.length === 0,
    meta: { queryName: 'fetchPublishedTeachings' },
  });
}

/**
 * Fetch a bounded list of featured published teaching posts.
 */
export async function fetchFeaturedTeachings({
  limit = DEFAULT_QUERY_LIMITS.teachings.featured,
  signal,
  clientInstance = defaultClient,
} = {}) {
  const safeLimit = clampLimit(
    limit,
    DEFAULT_QUERY_LIMITS.teachings.featured,
    DEFAULT_QUERY_LIMITS.teachings.max
  );

  return executeReadQuery({
    clientInstance,
    query: buildFeaturedTeachingsQuery(safeLimit),
    signal,
    fallbackData: [],
    transform: (raw) => (Array.isArray(raw) ? raw : []),
    isEmpty: (data) => data.length === 0,
    meta: { queryName: 'fetchFeaturedTeachings', limit: safeLimit },
  });
}

/**
 * Fetch one published teaching post by slug (includes Portable Text body and
 * read-only legacy `content` fallback for pre-migration live documents).
 */
export async function fetchTeachingBySlug(
  slug,
  { signal, clientInstance = defaultClient } = {}
) {
  const normalizedSlug = normalizeSlug(slug);
  if (!normalizedSlug) {
    return createErrorResult(
      new SanityDataError('Invalid teaching slug.', { code: ERROR_CODES.INVALID_INPUT }),
      null,
      { queryName: 'fetchTeachingBySlug' }
    );
  }

  return executeReadQuery({
    clientInstance,
    query: TEACHING_BY_SLUG_QUERY,
    params: { slug: normalizedSlug },
    signal,
    fallbackData: null,
    transform: (raw) => raw || null,
    isEmpty: (data) => data === null,
    meta: { queryName: 'fetchTeachingBySlug', slug: normalizedSlug },
  });
}

/**
 * Fetch paginated published teaching slugs for sitemap or route validation.
 */
export async function fetchTeachingSlugs({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.sitemapSlugs.default,
  signal,
  clientInstance = defaultClient,
} = {}) {
  const paging = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.sitemapSlugs.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.sitemapSlugs.max,
  });

  return executeReadQuery({
    clientInstance,
    query: buildTeachingSlugsQuery({ page: paging.page, pageSize: paging.pageSize }),
    signal,
    fallbackData: createEmptyListData(paging.page, paging.pageSize),
    transform: (raw) => normalizeListResponse(raw, paging.page, paging.pageSize),
    isEmpty: (data) => data.items.length === 0,
    meta: { queryName: 'fetchTeachingSlugs' },
  });
}

/**
 * Fetch paginated published daily short teachings.
 */
export async function fetchPublishedDailyTeachings({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.dailyTeachings.default,
  signal,
  clientInstance = defaultClient,
} = {}) {
  const paging = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.dailyTeachings.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.dailyTeachings.max,
  });

  return executeReadQuery({
    clientInstance,
    query: buildDailyTeachingsListQuery({ page: paging.page, pageSize: paging.pageSize }),
    signal,
    fallbackData: createEmptyListData(paging.page, paging.pageSize),
    transform: (raw) => normalizeListResponse(raw, paging.page, paging.pageSize),
    isEmpty: (data) => data.items.length === 0,
    meta: { queryName: 'fetchPublishedDailyTeachings' },
  });
}

/**
 * Fetch one published daily short teaching by slug.
 */
export async function fetchDailyTeachingBySlug(
  slug,
  { signal, clientInstance = defaultClient } = {}
) {
  const normalizedSlug = normalizeSlug(slug);
  if (!normalizedSlug) {
    return createErrorResult(
      new SanityDataError('Invalid daily teaching slug.', { code: ERROR_CODES.INVALID_INPUT }),
      null,
      { queryName: 'fetchDailyTeachingBySlug' }
    );
  }

  return executeReadQuery({
    clientInstance,
    query: DAILY_TEACHING_BY_SLUG_QUERY,
    params: { slug: normalizedSlug },
    signal,
    fallbackData: null,
    transform: (raw) => raw || null,
    isEmpty: (data) => data === null,
    meta: { queryName: 'fetchDailyTeachingBySlug', slug: normalizedSlug },
  });
}

/**
 * Fetch the active published Verse of the Day from Sanity.
 * Never fabricates a verse when none is published.
 *
 * If `displayDate` (`YYYY-MM-DD`) is explicitly supplied by the caller
 * (resolved in the owner-confirmed publishing timezone), queries that date first
 * and optionally falls back to the active verse when `allowFallbackToActive` is true.
 */
export async function fetchActiveVerseOfTheDay({
  displayDate,
  allowFallbackToActive = false,
  signal,
  clientInstance = defaultClient,
} = {}) {
  const normalizedDate = normalizeIsoDate(displayDate);
  if (normalizedDate === undefined) {
    return createErrorResult(
      new SanityDataError('displayDate must use YYYY-MM-DD format.', {
        code: ERROR_CODES.INVALID_INPUT,
      }),
      null,
      { queryName: 'fetchActiveVerseOfTheDay' }
    );
  }

  if (normalizedDate) {
    const datedResult = await executeReadQuery({
      clientInstance,
      query: VERSE_OF_THE_DAY_BY_DATE_QUERY,
      params: { displayDate: normalizedDate },
      signal,
      fallbackData: null,
      transform: (raw) => raw || null,
      isEmpty: (data) => data === null,
      meta: { queryName: 'fetchActiveVerseOfTheDay', displayDate: normalizedDate },
    });

    if (!allowFallbackToActive || datedResult.status !== 'empty') {
      return datedResult;
    }
  }

  return executeReadQuery({
    clientInstance,
    query: ACTIVE_VERSE_OF_THE_DAY_QUERY,
    signal,
    fallbackData: null,
    transform: (raw) => raw || null,
    isEmpty: (data) => data === null,
    meta: { queryName: 'fetchActiveVerseOfTheDay' },
  });
}

/**
 * Fetch paginated published quiz metadata (never includes questions or answer keys).
 */
export async function fetchPublishedQuizzes({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.quizzes.default,
  category,
  difficulty,
  signal,
  clientInstance = defaultClient,
} = {}) {
  const paging = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.quizzes.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.quizzes.max,
  });

  const normalizedCategory = normalizeQuizCategory(category);
  if (normalizedCategory === undefined) {
    return createErrorResult(
      new SanityDataError('Invalid quiz category filter.', { code: ERROR_CODES.INVALID_INPUT }),
      createEmptyListData(paging.page, paging.pageSize)
    );
  }

  const normalizedDifficulty = normalizeQuizDifficulty(difficulty);
  if (normalizedDifficulty === undefined) {
    return createErrorResult(
      new SanityDataError('Invalid quiz difficulty filter.', { code: ERROR_CODES.INVALID_INPUT }),
      createEmptyListData(paging.page, paging.pageSize)
    );
  }

  const params = {};
  if (normalizedCategory) params.category = normalizedCategory;
  if (normalizedDifficulty) params.difficulty = normalizedDifficulty;

  const query = buildQuizzesListQuery({
    page: paging.page,
    pageSize: paging.pageSize,
    hasCategory: Boolean(normalizedCategory),
    hasDifficulty: Boolean(normalizedDifficulty),
  });

  return executeReadQuery({
    clientInstance,
    query,
    params,
    signal,
    fallbackData: createEmptyListData(paging.page, paging.pageSize),
    transform: (raw) => {
      const normalized = normalizeListResponse(raw, paging.page, paging.pageSize);
      return {
        items: normalized.items.map(sanitizePublicQuiz).filter(Boolean),
        pagination: normalized.pagination,
      };
    },
    isEmpty: (data) => data.items.length === 0,
    meta: { queryName: 'fetchPublishedQuizzes' },
  });
}

/**
 * Fetch featured published quiz metadata (never includes questions or answer keys).
 */
export async function fetchFeaturedQuiz({ signal, clientInstance = defaultClient } = {}) {
  return executeReadQuery({
    clientInstance,
    query: FEATURED_QUIZ_QUERY,
    signal,
    fallbackData: null,
    transform: sanitizePublicQuiz,
    isEmpty: (data) => data === null,
    meta: { queryName: 'fetchFeaturedQuiz' },
  });
}

/**
 * Fetch a single published quiz by slug with answer keys, explanations,
 * and supporting scripture references excluded.
 */
export async function fetchPublicQuizBySlug(
  slug,
  { signal, clientInstance = defaultClient } = {}
) {
  const normalizedSlug = normalizeSlug(slug);
  if (!normalizedSlug) {
    return createErrorResult(
      new SanityDataError('Invalid quiz slug.', { code: ERROR_CODES.INVALID_INPUT }),
      null,
      { queryName: 'fetchPublicQuizBySlug' }
    );
  }

  return executeReadQuery({
    clientInstance,
    query: QUIZ_BY_SLUG_PUBLIC_QUERY,
    params: { slug: normalizedSlug },
    signal,
    fallbackData: null,
    transform: sanitizePublicQuiz,
    isEmpty: (data) => data === null,
    meta: { queryName: 'fetchPublicQuizBySlug', slug: normalizedSlug },
  });
}

/**
 * Disabled Bible verse search gate until the owner confirms the approved
 * Bible translation, licensing terms, and storage/API source.
 * Makes zero network calls and returns zero fabricated verses.
 */
export async function searchBibleVerses(searchTerm) {
  if (!isBibleVerseSearchEnabled) {
    return createErrorResult(
      new SanityDataError(
        'Bible verse search is disabled until an approved, licensed Bible translation and source are confirmed.',
        { code: ERROR_CODES.UNAVAILABLE, retryable: false }
      ),
      { items: [], translation: null },
      { queryName: 'searchBibleVerses', status: BIBLE_VERSE_SEARCH_STATUS }
    );
  }

  const normalizedTerm = normalizeSearchTerm(searchTerm);
  if (!normalizedTerm) {
    return createErrorResult(
      new SanityDataError('Enter a search word or phrase (2–100 characters).', {
        code: ERROR_CODES.INVALID_INPUT,
      }),
      { items: [], translation: null },
      { queryName: 'searchBibleVerses' }
    );
  }

  return createErrorResult(
    new SanityDataError('Bible verse search query is not configured.', {
      code: ERROR_CODES.UNAVAILABLE,
      retryable: false,
    }),
    { items: [], translation: null },
    { queryName: 'searchBibleVerses' }
  );
}
