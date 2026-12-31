import {
  createPrivateQuizSanityClient,
  readPrivateQuizSanityConfig,
} from './_lib/server-sanity.js';
import {
  SERVER_QUIZ_BY_SLUG_PUBLIC_QUERY,
  sanitizeServerQuizDetail,
} from './_lib/quiz-public.js';
import { findLegacyQuizBySlug } from './_lib/legacy-bible-quiz.js';
import { normalizeSlug } from '../../src/lib/sanity/validators.js';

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
 * Endpoint: `GET /.netlify/functions/get-quiz?slug=<quiz-slug>`
 *
 * Reads a single published quiz ONLY from the private server-side dataset and
 * returns a strictly whitelisted payload excluding `correctOptionId`,
 * `explanation`, `scriptureReference`, and any hidden fields.
 */
export async function handleGetQuiz(request, deps = {}) {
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

  const rawSlug = searchParams.get('slug');
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    return errorResponse(400, 'INVALID_SLUG', 'Provide a valid published quiz slug.');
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

    const legacyQuiz = findLegacyQuizBySlug(slug);
    if (!legacyQuiz) {
      return errorResponse(404, 'QUIZ_NOT_FOUND', 'Published quiz not found.');
    }

    const safeLegacyQuiz = sanitizeServerQuizDetail(legacyQuiz, null);
    if (!safeLegacyQuiz) {
      return errorResponse(500, 'MALFORMED_QUIZ', 'Quiz configuration is invalid on the server.');
    }

    return jsonResponse(200, {
      ok: true,
      data: safeLegacyQuiz,
    });
  }

  let rawQuiz;
  try {
    rawQuiz = await sanityClient.fetch(SERVER_QUIZ_BY_SLUG_PUBLIC_QUERY, { slug });
  } catch {
    return errorResponse(502, 'UPSTREAM_ERROR', 'Unable to load this quiz right now.');
  }

  if (!rawQuiz) {
    return errorResponse(404, 'QUIZ_NOT_FOUND', 'Published quiz not found.');
  }

  const safeQuiz = sanitizeServerQuizDetail(rawQuiz, config);
  if (!safeQuiz) {
    return errorResponse(500, 'MALFORMED_QUIZ', 'Quiz configuration is invalid on the server.');
  }

  return jsonResponse(200, {
    ok: true,
    data: safeQuiz,
  });
}

export default async function handler(request) {
  return handleGetQuiz(request);
}
