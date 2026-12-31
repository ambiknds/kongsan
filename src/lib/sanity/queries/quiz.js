import { DEFAULT_QUERY_LIMITS } from '../config.js';
import { normalizePagination } from '../pagination.js';
import { IMAGE_PROJECTION, PUBLISHED_FILTER } from './fragments.js';

/**
 * Public quiz listing projection.
 * Does NOT fetch `questions` at all so answer keys, explanations, and
 * supporting scripture references can never appear in listing payloads.
 */
export const QUIZ_LIST_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  description,
  image {
    ${IMAGE_PROJECTION}
  },
  category,
  difficulty,
  publishedAt,
  featured,
  "questionCount": count(questions)
`;

/**
 * Public quiz-taking projection.
 * Explicitly EXCLUDES `correctOptionId`, `explanation`, and
 * `scriptureReference` (which can reveal the correct answer).
 *
 * SECURITY NOTE: GROQ projection alone cannot protect fields stored in a
 * public Sanity dataset from anonymous direct API requests. Authoritative
 * quiz answer keys must live in a private dataset accessed only by
 * `netlify/functions/submit-quiz.js`.
 */
export const QUIZ_PUBLIC_DETAIL_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  description,
  image {
    ${IMAGE_PROJECTION}
  },
  category,
  difficulty,
  publishedAt,
  featured,
  "questionCount": count(questions),
  "questions": questions[] {
    questionId,
    prompt,
    "options": options[] {
      optionId,
      text
    }
  }
`;

function buildQuizzesFilter({ hasCategory = false, hasDifficulty = false } = {}) {
  const conditions = [
    '_type == "quiz"',
    'defined(slug.current)',
    'count(questions) > 0',
    PUBLISHED_FILTER,
  ];
  if (hasCategory) {
    conditions.push('category == $category');
  }
  if (hasDifficulty) {
    conditions.push('difficulty == $difficulty');
  }
  return conditions.join(' && ');
}

/**
 * Paginated query for published quizzes (metadata only, no answer keys).
 */
export function buildQuizzesListQuery({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.quizzes.default,
  hasCategory = false,
  hasDifficulty = false,
} = {}) {
  const { start, end } = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.quizzes.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.quizzes.max,
  });
  const filter = buildQuizzesFilter({ hasCategory, hasDifficulty });

  return /* groq */ `{
    "items": *[${filter}] | order(featured desc, publishedAt desc, _id asc)[${start}...${end}] {
      ${QUIZ_LIST_PROJECTION}
    },
    "total": count(*[${filter}])
  }`;
}

export const QUIZZES_LIST_QUERY = buildQuizzesListQuery();

/**
 * Featured published quiz for homepage metadata (no answer keys).
 */
export const FEATURED_QUIZ_QUERY = /* groq */ `
  *[${buildQuizzesFilter()}] | order(featured desc, publishedAt desc, _id asc)[0] {
    ${QUIZ_LIST_PROJECTION}
  }
`;

/**
 * Single published quiz by slug with public-safe question projection.
 * Excludes `correctOptionId`, `explanation`, and `scriptureReference`.
 * Requires parameter: `$slug`.
 */
export const QUIZ_BY_SLUG_PUBLIC_QUERY = /* groq */ `
  *[_type == "quiz" && slug.current == $slug && count(questions) > 0 && ${PUBLISHED_FILTER}][0] {
    ${QUIZ_PUBLIC_DETAIL_PROJECTION}
  }
`;
