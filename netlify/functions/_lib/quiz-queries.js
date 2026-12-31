/**
 * Server-only authoritative quiz queries (Option B).
 *
 * Kept strictly under `netlify/functions/_lib/` so answer-key projections
 * are never imported into or bundled with browser JavaScript.
 */

const PUBLISHED_FILTER = '!(_id in path("drafts.**"))';

const AUTHORITATIVE_QUIZ_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  "questions": questions[] {
    questionId,
    "options": options[] {
      optionId,
      text
    },
    correctOptionId,
    explanation,
    scriptureReference {
      book,
      chapter,
      verses,
      translation,
      note
    }
  }
`;

export const QUIZ_ANSWER_KEY_BY_SLUG_QUERY = /* groq */ `
  *[_type == "quiz" && slug.current == $slug && count(questions) > 0 && ${PUBLISHED_FILTER}][0] {
    ${AUTHORITATIVE_QUIZ_PROJECTION}
  }
`;

export const QUIZ_ANSWER_KEY_BY_ID_QUERY = /* groq */ `
  *[_type == "quiz" && _id == $quizId && count(questions) > 0 && ${PUBLISHED_FILTER}][0] {
    ${AUTHORITATIVE_QUIZ_PROJECTION}
  }
`;
