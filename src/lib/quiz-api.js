import {
  buildResponsiveImageProps,
  getImageAlt,
  normalizeQuizCategory,
  normalizeQuizDifficulty,
  normalizeSlug,
  normalizeStableId,
} from './sanity';

export const QUIZ_QUESTIONS_PER_ATTEMPT = 5;
export const QUIZ_DURATION_SECONDS = 120;

export const QUIZ_API_ENDPOINTS = Object.freeze({
  list: '/.netlify/functions/get-quizzes',
  detail: '/.netlify/functions/get-quiz',
  submit: '/.netlify/functions/submit-quiz',
});

export const QUIZ_STATUS = Object.freeze({
  LOADING: 'loading',
  SUCCESS: 'success',
  EMPTY: 'empty',
  UNCONFIGURED: 'unconfigured',
  ERROR: 'error',
});

export const DIFFICULTY_LABELS = Object.freeze({
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
});

export function formatQuizDifficulty(value) {
  if (typeof value !== 'string') return '';
  return DIFFICULTY_LABELS[value.trim().toLowerCase()] || '';
}

export function formatQuestionCount(count) {
  const safeCount = Number.isInteger(count) && count >= 0 ? count : 0;
  return `${safeCount} ${safeCount === 1 ? 'Question' : 'Questions'}`;
}

export function formatAttemptCount(poolCount, maxPerAttempt = QUIZ_QUESTIONS_PER_ATTEMPT) {
  const safePool = Number.isInteger(poolCount) && poolCount >= 0 ? poolCount : 0;
  const attemptCount = Math.min(maxPerAttempt, safePool);
  return formatQuestionCount(attemptCount);
}

export function formatTimer(totalSeconds) {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationLabel(totalSeconds = QUIZ_DURATION_SECONDS) {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  if (seconds === 0) return `${minutes} min`;
  return formatTimer(clamped);
}

/**
 * Resolve responsive image props from either a server-built image descriptor
 * (returned by Netlify Functions) or a raw Sanity image object.
 */
export function resolveQuizImageProps(image, fallbackAlt = '', sanityOptions = {}) {
  if (!image || typeof image !== 'object') return null;

  if (typeof image.src === 'string' && image.src.trim()) {
    return {
      src: image.src,
      srcSet: typeof image.srcSet === 'string' ? image.srcSet : undefined,
      sizes: typeof image.sizes === 'string' ? image.sizes : undefined,
      alt:
        typeof image.alt === 'string' && image.alt.trim()
          ? image.alt.trim()
          : fallbackAlt,
      width: Number.isInteger(image.width) && image.width > 0 ? image.width : undefined,
      height: Number.isInteger(image.height) && image.height > 0 ? image.height : undefined,
      lqip: typeof image.lqip === 'string' && image.lqip.startsWith('data:image/') ? image.lqip : null,
    };
  }

  return buildResponsiveImageProps(image, {
    alt: getImageAlt(image, fallbackAlt),
    ...sanityOptions,
  });
}

function sanitizeImageDescriptor(image) {
  if (!image || typeof image !== 'object') return null;
  if (typeof image.src === 'string' && image.src.trim()) {
    return {
      src: image.src,
      srcSet: typeof image.srcSet === 'string' ? image.srcSet : '',
      sizes: typeof image.sizes === 'string' ? image.sizes : '',
      alt: typeof image.alt === 'string' ? image.alt : '',
      width: Number.isInteger(image.width) && image.width > 0 ? image.width : null,
      height: Number.isInteger(image.height) && image.height > 0 ? image.height : null,
      lqip:
        typeof image.lqip === 'string' && image.lqip.startsWith('data:image/')
          ? image.lqip
          : null,
    };
  }
  return null;
}

/**
 * Defense-in-depth client whitelist so answer keys or hidden fields can never
 * be stored in React state even if a server response were unexpectedly broad.
 */
function sanitizeQuizListItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const slug = normalizeSlug(raw.slug);
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!slug || !title) return null;

  return {
    _id: typeof raw._id === 'string' ? raw._id : '',
    title,
    slug,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    image: sanitizeImageDescriptor(raw.image),
    category: normalizeQuizCategory(raw.category) || null,
    difficulty: normalizeQuizDifficulty(raw.difficulty) || null,
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : null,
    featured: Boolean(raw.featured),
    questionCount:
      Number.isInteger(raw.questionCount) && raw.questionCount >= 0 ? raw.questionCount : 0,
  };
}

function sanitizeQuizDetail(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = sanitizeQuizListItem(raw);
  if (!base || !Array.isArray(raw.questions) || raw.questions.length === 0) return null;

  const safeQuestions = [];
  const seenQuestionIds = new Set();

  for (const question of raw.questions) {
    const questionId = normalizeStableId(question?.questionId, 64);
    const prompt = typeof question?.prompt === 'string' ? question.prompt.trim() : '';
    if (!questionId || !prompt || seenQuestionIds.has(questionId)) return null;
    if (!Array.isArray(question?.options) || question.options.length < 2) return null;

    const safeOptions = [];
    const seenOptionIds = new Set();
    for (const option of question.options) {
      const optionId = normalizeStableId(option?.optionId, 32);
      const text = typeof option?.text === 'string' ? option.text.trim() : '';
      if (!optionId || !text || seenOptionIds.has(optionId)) return null;
      seenOptionIds.add(optionId);
      safeOptions.push({ optionId, text });
    }

    seenQuestionIds.add(questionId);
    safeQuestions.push({
      questionId,
      prompt,
      options: safeOptions,
    });
  }

  return {
    ...base,
    questionCount: safeQuestions.length,
    questions: safeQuestions,
  };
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

function makeEmptyPagination(page = 1, pageSize = 9) {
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
 * Fetch published quizzes via the server-side Netlify Function.
 * Never falls back to a public Sanity dataset so answer keys cannot accidentally leak.
 * Never stores personal quiz history in browser storage or cookies.
 */
export async function fetchQuizzesFromApi({
  page = 1,
  pageSize = 9,
  category,
  difficulty,
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  const emptyData = {
    items: [],
    pagination: makeEmptyPagination(page, pageSize),
  };

  const normalizedCategory = normalizeQuizCategory(category);
  if (normalizedCategory === undefined) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: emptyData,
      error: { code: 'INVALID_CATEGORY', message: 'Invalid quiz category filter.', retryable: false },
    };
  }

  const normalizedDifficulty = normalizeQuizDifficulty(difficulty);
  if (normalizedDifficulty === undefined) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: emptyData,
      error: { code: 'INVALID_DIFFICULTY', message: 'Invalid quiz difficulty filter.', retryable: false },
    };
  }

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  if (normalizedCategory) params.set('category', normalizedCategory);
  if (normalizedDifficulty) params.set('difficulty', normalizedDifficulty);

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: emptyData,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to load quizzes right now. Please try again later.',
        retryable: true,
      },
    };
  }

  let response;
  try {
    response = await fetchImpl(`${QUIZ_API_ENDPOINTS.list}?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      return {
        ok: false,
        status: QUIZ_STATUS.ERROR,
        data: emptyData,
        error: { code: 'ABORTED', message: 'Request was cancelled.', retryable: true },
      };
    }
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: emptyData,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the quiz service. Check your connection and try again.',
        retryable: true,
      },
    };
  }

  const parsed = await readJsonSafely(response);
  if (!parsed.ok) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: emptyData,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to reach the quiz service right now. Please try again later.',
        retryable: true,
      },
    };
  }

  if (response.status === 503 && parsed.payload?.error?.code === 'QUIZ_SERVICE_UNCONFIGURED') {
    return {
      ok: false,
      status: QUIZ_STATUS.UNCONFIGURED,
      data: emptyData,
      error: {
        code: 'QUIZ_SERVICE_UNCONFIGURED',
        message: 'Quizzes are being set up and will be available soon.',
        retryable: false,
      },
    };
  }

  if (!response.ok || !parsed.payload?.ok) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: emptyData,
      error: {
        code: parsed.payload?.error?.code || 'QUERY_ERROR',
        message:
          parsed.payload?.error?.message ||
          'Unable to load quizzes right now. Please try again later.',
        retryable: response.status >= 500 || response.status === 429,
      },
    };
  }

  const rawItems = Array.isArray(parsed.payload.data?.items) ? parsed.payload.data.items : [];
  const items = rawItems.map(sanitizeQuizListItem).filter(Boolean);
  const pagination = parsed.payload.data?.pagination || makeEmptyPagination(page, pageSize);

  if (items.length === 0) {
    return {
      ok: true,
      status: QUIZ_STATUS.EMPTY,
      data: { items: [], pagination },
      error: null,
    };
  }

  return {
    ok: true,
    status: QUIZ_STATUS.SUCCESS,
    data: { items, pagination },
    error: null,
  };
}

/**
 * Fetch the single featured published quiz for the homepage.
 */
export async function fetchFeaturedQuizFromApi({ signal, fetchImpl } = {}) {
  const result = await fetchQuizzesFromApi({
    page: 1,
    pageSize: 1,
    signal,
    fetchImpl,
  });

  if (result.status === QUIZ_STATUS.SUCCESS) {
    const first = result.data.items[0] || null;
    if (!first) {
      return { ok: true, status: QUIZ_STATUS.EMPTY, data: null, error: null };
    }
    return { ok: true, status: QUIZ_STATUS.SUCCESS, data: first, error: null };
  }

  return {
    ok: result.ok,
    status: result.status,
    data: null,
    error: result.error,
  };
}

/**
 * Fetch a single published quiz by slug via the server-side Netlify Function.
 * Never returns or stores correct answers, explanations, or scripture references.
 */
export async function fetchQuizBySlugFromApi(
  slug,
  { signal, fetchImpl = globalThis.fetch } = {}
) {
  const normalizedSlug = normalizeSlug(slug);
  if (!normalizedSlug) {
    return {
      ok: true,
      status: QUIZ_STATUS.EMPTY,
      data: null,
      error: null,
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: null,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to load this quiz right now. Please try again later.',
        retryable: true,
      },
    };
  }

  let response;
  try {
    response = await fetchImpl(
      `${QUIZ_API_ENDPOINTS.detail}?slug=${encodeURIComponent(normalizedSlug)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      }
    );
  } catch (error) {
    if (isAbortError(error)) {
      return {
        ok: false,
        status: QUIZ_STATUS.ERROR,
        data: null,
        error: { code: 'ABORTED', message: 'Request was cancelled.', retryable: true },
      };
    }
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the quiz service. Check your connection and try again.',
        retryable: true,
      },
    };
  }

  const parsed = await readJsonSafely(response);
  if (!parsed.ok) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: null,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to reach the quiz service right now. Please try again later.',
        retryable: true,
      },
    };
  }

  if (response.status === 404) {
    return {
      ok: true,
      status: QUIZ_STATUS.EMPTY,
      data: null,
      error: null,
    };
  }

  if (response.status === 503 && parsed.payload?.error?.code === 'QUIZ_SERVICE_UNCONFIGURED') {
    return {
      ok: false,
      status: QUIZ_STATUS.UNCONFIGURED,
      data: null,
      error: {
        code: 'QUIZ_SERVICE_UNCONFIGURED',
        message: 'Quizzes are being set up and will be available soon.',
        retryable: false,
      },
    };
  }

  if (!response.ok || !parsed.payload?.ok) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: null,
      error: {
        code: parsed.payload?.error?.code || 'QUERY_ERROR',
        message:
          parsed.payload?.error?.message ||
          'Unable to load this quiz right now. Please try again later.',
        retryable: response.status >= 500 || response.status === 429,
      },
    };
  }

  const quiz = sanitizeQuizDetail(parsed.payload.data);
  if (!quiz) {
    return {
      ok: false,
      status: QUIZ_STATUS.ERROR,
      data: null,
      error: {
        code: 'MALFORMED_QUIZ',
        message: 'This quiz could not be loaded cleanly. Please try again later.',
        retryable: false,
      },
    };
  }

  return {
    ok: true,
    status: QUIZ_STATUS.SUCCESS,
    data: quiz,
    error: null,
  };
}

/**
 * Submit selected answers (strictly `{ slug, scope, answers: [{ questionId, optionId }] }`)
 * to the server-side grading endpoint. Never sends scores, correct answers, or array positions.
 *
 * When `attemptQuestionIds` is supplied, sends `scope: 'attempt'` with an entry
 * for every question in the attempt (`null` for unanswered questions on timeout).
 */
export async function submitQuizAnswersToApi({
  slug,
  answersByQuestionId,
  attemptQuestionIds,
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  const normalizedSlug = normalizeSlug(slug);
  if (!normalizedSlug) {
    return {
      ok: false,
      error: {
        code: 'INVALID_SLUG',
        message: 'Unable to submit because the quiz identifier is invalid.',
      },
    };
  }

  const isAttemptMode = Array.isArray(attemptQuestionIds) && attemptQuestionIds.length > 0;
  const answers = [];
  const entries = isAttemptMode
    ? attemptQuestionIds.map((rawId) => [rawId, answersByQuestionId?.[rawId] ?? null])
    : answersByQuestionId && typeof answersByQuestionId === 'object'
      ? Object.entries(answersByQuestionId)
      : [];

  for (const [rawQuestionId, rawOptionId] of entries) {
    const questionId = normalizeStableId(rawQuestionId, 64);
    const hasOption =
      rawOptionId !== null && rawOptionId !== undefined && rawOptionId !== '';
    const optionId = hasOption ? normalizeStableId(rawOptionId, 32) : null;

    if (!questionId || (hasOption && !optionId)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_ANSWER_ID',
          message: 'One of your selected answers could not be validated. Please reload the quiz.',
        },
      };
    }
    answers.push({ questionId, optionId });
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to submit your quiz right now. Please try again later.',
      },
    };
  }

  const requestBody = isAttemptMode
    ? { slug: normalizedSlug, scope: 'attempt', answers }
    : { slug: normalizedSlug, answers };

  let response;
  try {
    response = await fetchImpl(QUIZ_API_ENDPOINTS.submit, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      return {
        ok: false,
        error: { code: 'ABORTED', message: 'Submission was cancelled.' },
      };
    }
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to submit your answers. Check your connection and try again.',
      },
    };
  }

  const parsed = await readJsonSafely(response);
  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        code: 'UNAVAILABLE',
        message: 'Unable to reach the quiz grading service right now. Please try again later.',
      },
    };
  }

  if (!response.ok || !parsed.payload?.ok || !parsed.payload?.data) {
    return {
      ok: false,
      status: response.status,
      error: {
        code: parsed.payload?.error?.code || 'SUBMISSION_ERROR',
        message:
          parsed.payload?.error?.message ||
          'Unable to grade your quiz right now. Please try again.',
      },
    };
  }

  return {
    ok: true,
    data: parsed.payload.data,
    error: null,
  };
}
