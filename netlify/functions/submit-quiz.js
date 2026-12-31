import { createPrivateQuizSanityClient } from './_lib/server-sanity.js';
import {
  QUIZ_ANSWER_KEY_BY_ID_QUERY,
  QUIZ_ANSWER_KEY_BY_SLUG_QUERY,
} from './_lib/quiz-queries.js';
import {
  MAX_REQUEST_BODY_BYTES,
  gradeQuizSubmission,
  validateQuizSubmission,
} from './_lib/quiz-grading.js';
import {
  findLegacyQuizById,
  findLegacyQuizBySlug,
} from './_lib/legacy-bible-quiz.js';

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
 * Endpoint: `POST /.netlify/functions/submit-quiz`
 * Body: `{ slug: string, answers: { [questionId]: optionId | null } | [{ questionId, optionId }] }`
 *    or `{ quizId: string, answers: ... }`
 */
export async function handleSubmitQuiz(request, deps = {}) {
  if (!request || request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', {
      Allow: 'POST',
    });
  }

  const contentType = request.headers?.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return errorResponse(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.');
  }

  const declaredLength = Number.parseInt(request.headers?.get('content-length') || '', 10);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BODY_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds the allowed size.');
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse(400, 'INVALID_BODY', 'Unable to read request body.');
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_REQUEST_BODY_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds the allowed size.');
  }

  let parsedPayload;
  try {
    parsedPayload = JSON.parse(rawBody);
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must contain valid JSON.');
  }

  const validation = validateQuizSubmission(parsedPayload);
  if (!validation.ok) {
    return errorResponse(400, validation.code, validation.message);
  }

  const { slug, quizId, scope, answers } = validation.value;

  const getClient = deps.getClient || (() => createPrivateQuizSanityClient(process.env));
  const hasInjectedClient = Boolean(deps.getClient);
  const useLegacyFallback =
    deps.allowLegacyFallback !== undefined ? Boolean(deps.allowLegacyFallback) : !hasInjectedClient;

  const sanityClient = getClient();
  let quizDoc;

  if (!sanityClient) {
    if (!useLegacyFallback) {
      return errorResponse(
        503,
        'QUIZ_GRADING_UNCONFIGURED',
        'Server-side quiz grading is not yet configured. Set server-only SANITY_PROJECT_ID, SANITY_QUIZ_DATASET, and SANITY_API_READ_TOKEN.'
      );
    }

    quizDoc = slug ? findLegacyQuizBySlug(slug) : findLegacyQuizById(quizId);
  } else {
    const query = slug ? QUIZ_ANSWER_KEY_BY_SLUG_QUERY : QUIZ_ANSWER_KEY_BY_ID_QUERY;
    const params = slug ? { slug } : { quizId };

    try {
      quizDoc = await sanityClient.fetch(query, params);
    } catch {
      return errorResponse(502, 'UPSTREAM_ERROR', 'Unable to verify quiz answers right now.');
    }
  }

  if (!quizDoc) {
    return errorResponse(404, 'QUIZ_NOT_FOUND', 'Published quiz not found.');
  }

  const grading = gradeQuizSubmission(quizDoc, answers, { scope });
  if (!grading.ok) {
    return errorResponse(grading.status, grading.code, grading.message);
  }

  return jsonResponse(200, {
    ok: true,
    data: grading.value,
  });
}

export default async function handler(request) {
  return handleSubmitQuiz(request);
}
