import {
  createPrivateQuizSanityClient,
  readPrivateQuizSanityConfig,
} from './_lib/server-sanity.js';
import {
  QUIZ_LIST_DEFAULT_PAGE_SIZE,
  QUIZ_LIST_MAX_PAGE_SIZE,
  buildServerQuizzesListQuery,
  normalizeServerListResult,
  parseStrictPositiveIntParam,
} from './_lib/quiz-public.js';
import { listLegacyQuizzes } from './_lib/legacy-bible-quiz.js';
import {
  normalizeQuizCategory,
  normalizeQuizDifficulty,
} from '../../src/lib/sanity/validators.js';

const BASE_HEADERS = Object.freeze({
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
});

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_HEADERS,
      ...extraHeaders,
    },
  });
}

function errorResponse(status, code, message, extraHeaders = {}) {
  return jsonResponse(
    status,
    {
      ok: false,
      error: { code, message },
    },
    extraHeaders
  );
}

/**
 * Core HTTP handler exported for unit verification alongside Netlify's default export.
 *
 * Endpoint: `GET /.netlify/functions/get-quizzes`
 * Query params: optional `page`, `pageSize`, `category`, `difficulty`.
 *
 * Reads published quiz metadata ONLY from the private server-side dataset.
 * Never returns `questions`, `correctOptionId`, `explanation`, or `scriptureReference`.
 */
export async function handleGetQuizzes(request, deps = {}) {
  if (!request || request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', {
      Allow: 'GET',
    });
  }

  let searchParams;
  try {
    searchParams = new URL(request.url).searchParams;
  } catch {
    return errorResponse(400, 'INVALID_REQUEST_URL', 'Request URL is invalid.');
  }

  const pageResult = parseStrictPositiveIntParam(searchParams.get('page'), 1, {
    min: 1,
    max: 1000,
  });
  if (!pageResult.ok) {
    return errorResponse(400, 'INVALID_PAGE', 'The "page" parameter must be a positive integer.');
  }

  const pageSizeResult = parseStrictPositiveIntParam(
    searchParams.get('pageSize'),
    QUIZ_LIST_DEFAULT_PAGE_SIZE,
    { min: 1, max: QUIZ_LIST_MAX_PAGE_SIZE }
  );
  if (!pageSizeResult.ok) {
    return errorResponse(
      400,
      'INVALID_PAGE_SIZE',
      `The "pageSize" parameter must be an integer between 1 and ${QUIZ_LIST_MAX_PAGE_SIZE}.`
    );
  }

  const rawCategory = searchParams.get('category');
  const category = normalizeQuizCategory(rawCategory || '');
  if (category === undefined) {
    return errorResponse(400, 'INVALID_CATEGORY', 'Invalid quiz category filter.');
  }

  const rawDifficulty = searchParams.get('difficulty');
  const difficulty = normalizeQuizDifficulty(rawDifficulty || '');
  if (difficulty === undefined) {
    return errorResponse(400, 'INVALID_DIFFICULTY', 'Invalid quiz difficulty filter.');
  }

  const getConfig = deps.getConfig || (() => readPrivateQuizSanityConfig(process.env));
  const getClient = deps.getClient || (() => createPrivateQuizSanityClient(process.env));
  const hasInjectedSource = Boolean(deps.getConfig || deps.getClient);
  const useLegacyFallback =
    deps.allowLegacyFallback !== undefined ? Boolean(deps.allowLegacyFallback) : !hasInjectedSource;

  const config = getConfig();
  const sanityClient = getClient();

  if (!config?.isConfigured || !sanityClient) {
    if (!useLegacyFallback) {
      return errorResponse(
        503,
        'QUIZ_SERVICE_UNCONFIGURED',
        'Quiz service is not currently configured.'
      );
    }

    const rawLegacyResult = listLegacyQuizzes({
      page: pageResult.value,
      pageSize: pageSizeResult.value,
      category: category || undefined,
      difficulty: difficulty || undefined,
    });
    const legacyData = normalizeServerListResult(
      rawLegacyResult,
      pageResult.value,
      pageSizeResult.value,
      null
    );
    return jsonResponse(200, {
      ok: true,
      data: legacyData,
    });
  }

  const params = {};
  if (category) params.category = category;
  if (difficulty) params.difficulty = difficulty;

  const query = buildServerQuizzesListQuery({
    page: pageResult.value,
    pageSize: pageSizeResult.value,
    hasCategory: Boolean(category),
    hasDifficulty: Boolean(difficulty),
  });

  let rawResult;
  try {
    rawResult = await sanityClient.fetch(query, params);
  } catch {
    return errorResponse(502, 'UPSTREAM_ERROR', 'Unable to load quizzes right now.');
  }

  const data = normalizeServerListResult(
    rawResult,
    pageResult.value,
    pageSizeResult.value,
    config
  );

  return jsonResponse(200, {
    ok: true,
    data,
  });
}

export default async function handler(request) {
  return handleGetQuizzes(request);
}
