import {
  normalizeSlug,
  normalizeStableId,
} from '../../../src/lib/sanity/validators.js';

export const MAX_REQUEST_BODY_BYTES = 64 * 1024;
export const MAX_SUBMITTED_ANSWERS = 100;
export const QUESTIONS_PER_ATTEMPT = 5;

const ALLOWED_TOP_LEVEL_KEYS = new Set(['slug', 'quizId', 'answers', 'scope']);
const ALLOWED_ANSWER_ENTRY_KEYS = new Set(['questionId', 'optionId']);
const ALLOWED_SCOPES = new Set(['attempt', 'full']);
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const PUBLISHED_SANITY_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function normalizePublishedQuizId(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('drafts.') || !PUBLISHED_SANITY_ID_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Validate an incoming quiz submission payload.
 * Rejects arbitrary fields (e.g., GROQ queries, dataset overrides, client scores),
 * draft document IDs, prototype-pollution keys, duplicates, and malformed IDs.
 */
export function validateQuizSubmission(payload) {
  if (!isPlainObject(payload)) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      message: 'Request body must be a JSON object.',
    };
  }

  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key) || !ALLOWED_TOP_LEVEL_KEYS.has(key)) {
      return {
        ok: false,
        code: 'UNEXPECTED_FIELD',
        message: 'Request contains an unsupported field.',
      };
    }
  }

  const hasSlug = payload.slug !== undefined && payload.slug !== null && payload.slug !== '';
  const hasQuizId = payload.quizId !== undefined && payload.quizId !== null && payload.quizId !== '';

  if (hasSlug === hasQuizId) {
    return {
      ok: false,
      code: 'INVALID_QUIZ_IDENTIFIER',
      message: 'Provide exactly one of "slug" or "quizId".',
    };
  }

  const slug = hasSlug ? normalizeSlug(payload.slug) : null;
  const quizId = hasQuizId ? normalizePublishedQuizId(payload.quizId) : null;

  if ((hasSlug && !slug) || (hasQuizId && !quizId)) {
    return {
      ok: false,
      code: 'INVALID_QUIZ_IDENTIFIER',
      message: 'Quiz identifier is invalid.',
    };
  }

  const rawAnswers = payload.answers;
  const answers = new Map();

  if (Array.isArray(rawAnswers)) {
    if (rawAnswers.length > MAX_SUBMITTED_ANSWERS) {
      return {
        ok: false,
        code: 'TOO_MANY_ANSWERS',
        message: `At most ${MAX_SUBMITTED_ANSWERS} answers may be submitted.`,
      };
    }

    for (const entry of rawAnswers) {
      if (!isPlainObject(entry)) {
        return {
          ok: false,
          code: 'INVALID_ANSWER_ENTRY',
          message: 'Each answer entry must be an object with questionId and optionId.',
        };
      }

      for (const entryKey of Object.keys(entry)) {
        if (FORBIDDEN_OBJECT_KEYS.has(entryKey) || !ALLOWED_ANSWER_ENTRY_KEYS.has(entryKey)) {
          return {
            ok: false,
            code: 'UNEXPECTED_FIELD',
            message: 'Answer entry contains an unsupported field.',
          };
        }
      }

      const questionId = normalizeStableId(entry.questionId, 64);
      if (!questionId) {
        return {
          ok: false,
          code: 'INVALID_QUESTION_ID',
          message: 'Submitted questionId is invalid.',
        };
      }

      if (answers.has(questionId)) {
        return {
          ok: false,
          code: 'DUPLICATE_QUESTION_ID',
          message: 'Duplicate answers for the same question are not allowed.',
        };
      }

      if (entry.optionId === null || entry.optionId === undefined || entry.optionId === '') {
        answers.set(questionId, null);
        continue;
      }

      const optionId = normalizeStableId(entry.optionId, 32);
      if (!optionId) {
        return {
          ok: false,
          code: 'INVALID_OPTION_ID',
          message: 'Submitted optionId is invalid.',
        };
      }

      answers.set(questionId, optionId);
    }
  } else if (isPlainObject(rawAnswers)) {
    const keys = Object.keys(rawAnswers);
    if (keys.length > MAX_SUBMITTED_ANSWERS) {
      return {
        ok: false,
        code: 'TOO_MANY_ANSWERS',
        message: `At most ${MAX_SUBMITTED_ANSWERS} answers may be submitted.`,
      };
    }

    for (const rawKey of keys) {
      if (FORBIDDEN_OBJECT_KEYS.has(rawKey)) {
        return {
          ok: false,
          code: 'INVALID_QUESTION_ID',
          message: 'Submitted questionId is invalid.',
        };
      }

      const questionId = normalizeStableId(rawKey, 64);
      if (!questionId) {
        return {
          ok: false,
          code: 'INVALID_QUESTION_ID',
          message: 'Submitted questionId is invalid.',
        };
      }

      const rawValue = rawAnswers[rawKey];
      if (rawValue === null || rawValue === undefined || rawValue === '') {
        answers.set(questionId, null);
        continue;
      }

      const optionId = normalizeStableId(rawValue, 32);
      if (!optionId) {
        return {
          ok: false,
          code: 'INVALID_OPTION_ID',
          message: 'Submitted optionId is invalid.',
        };
      }

      answers.set(questionId, optionId);
    }
  } else {
    return {
      ok: false,
      code: 'INVALID_ANSWERS',
      message: '"answers" must be an object map or an array of { questionId, optionId }.',
    };
  }

  const scope = payload.scope === undefined || payload.scope === null ? 'full' : payload.scope;
  if (typeof scope !== 'string' || !ALLOWED_SCOPES.has(scope)) {
    return {
      ok: false,
      code: 'INVALID_SCOPE',
      message: 'Submission scope must be "attempt" or "full".',
    };
  }

  return {
    ok: true,
    value: {
      slug,
      quizId,
      scope,
      answers,
    },
  };
}

/**
 * Grade validated answers against the authoritative quiz document fetched
 * server-side from Sanity (or the server-side legacy bank).
 *
 * When `scope === 'attempt'`, enforces exact count
 * `Math.min(QUESTIONS_PER_ATTEMPT, totalPool)` so clients cannot cherry-pick a
 * single question to inflate scores, and grades/returns ONLY the attempted IDs.
 */
export function gradeQuizSubmission(quizDoc, answersMap, { scope = 'full' } = {}) {
  if (!quizDoc || !Array.isArray(quizDoc.questions) || quizDoc.questions.length === 0) {
    return {
      ok: false,
      status: 500,
      code: 'MALFORMED_QUIZ',
      message: 'Quiz configuration is invalid on the server.',
    };
  }

  if (typeof quizDoc._id === 'string' && quizDoc._id.startsWith('drafts.')) {
    return {
      ok: false,
      status: 404,
      code: 'QUIZ_NOT_FOUND',
      message: 'Published quiz not found.',
    };
  }

  const questionLookup = new Map();
  for (const question of quizDoc.questions) {
    const questionId = normalizeStableId(question?.questionId, 64);
    const correctOptionId = normalizeStableId(question?.correctOptionId, 32);
    const validOptionIds = new Set();
    const optionTextById = new Map();

    if (Array.isArray(question?.options)) {
      for (const opt of question.options) {
        const optionId = normalizeStableId(opt?.optionId, 32);
        if (optionId) {
          validOptionIds.add(optionId);
          optionTextById.set(
            optionId,
            typeof opt?.text === 'string' ? opt.text.trim() : ''
          );
        }
      }
    }

    if (
      !questionId ||
      !correctOptionId ||
      validOptionIds.size < 2 ||
      !validOptionIds.has(correctOptionId) ||
      questionLookup.has(questionId)
    ) {
      return {
        ok: false,
        status: 500,
        code: 'MALFORMED_QUIZ',
        message: 'Quiz answer key integrity check failed.',
      };
    }

    questionLookup.set(questionId, {
      questionId,
      validOptionIds,
      optionTextById,
      correctOptionId,
      explanation: typeof question.explanation === 'string' ? question.explanation : '',
      scriptureReference: question.scriptureReference || null,
    });
  }

  for (const [submittedQuestionId, submittedOptionId] of answersMap.entries()) {
    const authoritative = questionLookup.get(submittedQuestionId);
    if (!authoritative) {
      return {
        ok: false,
        status: 400,
        code: 'UNKNOWN_QUESTION_ID',
        message: 'Submitted answers reference an unknown question.',
      };
    }
    if (submittedOptionId !== null && !authoritative.validOptionIds.has(submittedOptionId)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_OPTION_ID',
        message: 'Submitted answers reference an invalid option.',
      };
    }
  }

  if (scope === 'attempt') {
    const expectedCount = Math.min(QUESTIONS_PER_ATTEMPT, questionLookup.size);
    if (answersMap.size !== expectedCount) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ATTEMPT_SIZE',
        message: `Each quiz attempt must include exactly ${expectedCount} ${
          expectedCount === 1 ? 'question' : 'questions'
        }.`,
      };
    }
  }

  let score = 0;
  let answeredCount = 0;
  const results = [];

  const questionsToGrade =
    scope === 'attempt'
      ? Array.from(answersMap.keys()).map((id) => questionLookup.get(id))
      : Array.from(questionLookup.values());

  for (const question of questionsToGrade) {
    const selectedOptionId = answersMap.has(question.questionId)
      ? answersMap.get(question.questionId)
      : null;

    if (selectedOptionId !== null) {
      answeredCount += 1;
    }

    const isCorrect = selectedOptionId !== null && selectedOptionId === question.correctOptionId;
    if (isCorrect) {
      score += 1;
    }

    results.push({
      questionId: question.questionId,
      selectedOptionId,
      selectedOptionText:
        selectedOptionId !== null ? question.optionTextById.get(selectedOptionId) || '' : null,
      isCorrect,
      correctOptionId: question.correctOptionId,
      correctOptionText: question.optionTextById.get(question.correctOptionId) || '',
      explanation: question.explanation,
      scriptureReference: question.scriptureReference,
    });
  }

  const totalQuestions = results.length;
  const percentage = Math.round((score / totalQuestions) * 100);

  return {
    ok: true,
    value: {
      quizId: quizDoc._id,
      slug: quizDoc.slug || null,
      title: quizDoc.title || '',
      score,
      totalQuestions,
      answeredCount,
      percentage,
      results,
    },
  };
}
