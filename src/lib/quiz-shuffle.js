/**
 * Pure shuffling helpers for quiz attempts.
 *
 * Security & correctness rule:
 * - Always preserves stable `questionId` and `optionId` values.
 * - Never mutates source arrays.
 * - Never attaches or relies on displayed array positions for grading.
 */

export const DEFAULT_MAX_QUESTIONS = 5;

export function shuffleArray(items, rng = Math.random) {
  if (!Array.isArray(items)) return [];
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sameIdOrder(a, b, idKey) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]?.[idKey] !== b[i]?.[idKey]) return false;
  }
  return true;
}

function shuffleWithDifferentOrder(items, previousItems, idKey, rng, maxAttempts = 6) {
  if (!Array.isArray(items) || items.length < 2) {
    return Array.isArray(items) ? [...items] : [];
  }

  let candidate = shuffleArray(items, rng);
  if (!previousItems || previousItems.length !== items.length) {
    return candidate;
  }

  let attempts = 1;
  while (sameIdOrder(candidate, previousItems, idKey) && attempts < maxAttempts) {
    candidate = shuffleArray(items, rng);
    attempts += 1;
  }

  if (sameIdOrder(candidate, previousItems, idKey)) {
    [candidate[0], candidate[1]] = [candidate[1], candidate[0]];
  }

  return candidate;
}

/**
 * Build a fresh shuffled attempt of up to `maxQuestions` (default 5).
 *
 * - Draws unseen questions first (shuffled) when `seenQuestionIds` is supplied,
 *   cycling cleanly once the full pool has been seen.
 * - Ensures the question order differs from `previousQuestions` whenever 2+
 *   questions are selected.
 * - Shuffles every question's options while preserving stable IDs.
 */
export function buildQuizAttempt(
  questions,
  {
    maxQuestions = DEFAULT_MAX_QUESTIONS,
    previousQuestions = null,
    seenQuestionIds = null,
    rng = Math.random,
  } = {}
) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  const targetCount = Math.min(
    Math.max(1, Number.isInteger(maxQuestions) ? maxQuestions : DEFAULT_MAX_QUESTIONS),
    questions.length
  );

  const previousOptionsByQuestionId = new Map();
  const previousIds = new Set();
  if (Array.isArray(previousQuestions)) {
    for (const prev of previousQuestions) {
      if (prev?.questionId) {
        previousIds.add(prev.questionId);
        if (Array.isArray(prev.options)) {
          previousOptionsByQuestionId.set(prev.questionId, prev.options);
        }
      }
    }
  }

  let selectedPool;
  if (seenQuestionIds instanceof Set && questions.length > targetCount) {
    const unseen = questions.filter((q) => !seenQuestionIds.has(q.questionId));
    if (unseen.length >= targetCount) {
      selectedPool = shuffleArray(unseen, rng).slice(0, targetCount);
    } else {
      // Finish remaining unseen questions first, then draw non-repeating questions from pool
      const remainingNeeded = targetCount - unseen.length;
      const unseenIds = new Set(unseen.map((q) => q.questionId));
      const nonPreviousSeen = questions.filter(
        (q) => !unseenIds.has(q.questionId) && !previousIds.has(q.questionId)
      );
      const fallbackSeen = questions.filter(
        (q) => !unseenIds.has(q.questionId) && previousIds.has(q.questionId)
      );
      const refillCandidates = [
        ...shuffleArray(nonPreviousSeen, rng),
        ...shuffleArray(fallbackSeen, rng),
      ].slice(0, remainingNeeded);

      selectedPool = [...unseen, ...refillCandidates];
    }
  } else {
    selectedPool = shuffleArray(questions, rng).slice(0, targetCount);
  }

  const orderedQuestions = shuffleWithDifferentOrder(
    selectedPool,
    previousQuestions,
    'questionId',
    rng
  );

  return orderedQuestions.map((question) => {
    const previousOptions = previousOptionsByQuestionId.get(question.questionId) || null;
    const shuffledOptions = shuffleWithDifferentOrder(
      question.options,
      previousOptions,
      'optionId',
      rng
    );

    return {
      questionId: question.questionId,
      prompt: question.prompt,
      options: shuffledOptions.map((option) => ({
        optionId: option.optionId,
        text: option.text,
      })),
    };
  });
}
