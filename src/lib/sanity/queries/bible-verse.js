/**
 * Bible verse search data-access interface and query builder.
 *
 * OWNER DECISION STATUS: PENDING APPROVAL
 * - No `bibleVerse` schema is registered in `sanity-studio/schemaTypes/index.js` yet.
 * - Live `s1n51hwm/production` contains 0 `bibleVerse` documents.
 * - Approved Bible translation, licensing terms, and storage/API source
 *   are NOT confirmed yet. Do NOT silently default to any translation or API.
 * - Do NOT import, scrape, or invent Bible verse text.
 *
 * `isBibleVerseSearchEnabled` remains `false` until the owner approves a
 * translation and lawful source. When approved as a Sanity-managed dataset,
 * `buildBibleVerseSearchQuery` provides a parameterized, single-translation,
 * published-only GROQ query using `text::query($pattern)` (API version >= 2025-02-19)
 * that never fetches the entire Bible dataset.
 */

import { normalizePagination } from '../pagination.js';
import { normalizeSearchTerm } from '../validators.js';

export const BIBLE_VERSE_SEARCH_STATUS = 'pending_owner_approval';
export const APPROVED_BIBLE_TRANSLATION = null;
export const APPROVED_BIBLE_SOURCE = null;
export const isBibleVerseSearchEnabled = false;

export const BIBLE_VERSE_SEARCH_LIMITS = Object.freeze({
  defaultPageSize: 10,
  maxPageSize: 25,
  minQueryLength: 2,
  maxQueryLength: 100,
  maxTokens: 8,
});

export const BIBLE_VERSE_SEARCH_API_VERSION = '2025-02-19';

const PUBLISHED_FILTER = '!(_id in path("drafts.**"))';
const CONTROL_CHAR_PATTERN = /\p{Cc}/u;

export const BIBLE_VERSE_PROJECTION = /* groq */ `
  "id": _id,
  bookId,
  bookName,
  bookOrder,
  chapter,
  verse,
  text,
  translation
`;

function sanitizeWordToken(rawToken) {
  if (typeof rawToken !== 'string') return '';
  return rawToken
    .replace(/[^\p{L}\p{N}'’-]/gu, '')
    .replace(/^-+|-+$/g, '')
    .trim();
}

/**
 * Normalize and validate a visitor's verse search input for both client UI
 * and server-side keyword/phrase matching.
 *
 * Supports:
 * - Single keyword: `grace`
 * - Multi-word query (all terms required): `living water`
 * - Quoted exact phrase (contiguous order): `"love one another"`
 *
 * Always performs lexical keyword matching — never semantic/theological search.
 */
export function parseBibleSearchInput(
  rawValue,
  {
    minLength = BIBLE_VERSE_SEARCH_LIMITS.minQueryLength,
    maxLength = BIBLE_VERSE_SEARCH_LIMITS.maxQueryLength,
    maxTokens = BIBLE_VERSE_SEARCH_LIMITS.maxTokens,
  } = {}
) {
  if (typeof rawValue !== 'string') {
    return {
      ok: false,
      code: 'EMPTY_QUERY',
      message: 'Please enter a word or phrase to search.',
    };
  }

  const collapsed = rawValue.replace(/\s+/g, ' ').trim();
  if (!collapsed) {
    return {
      ok: false,
      code: 'EMPTY_QUERY',
      message: 'Please enter a word or phrase to search.',
    };
  }

  if (CONTROL_CHAR_PATTERN.test(collapsed)) {
    return {
      ok: false,
      code: 'INVALID_QUERY',
      message: 'Search input contains invalid characters.',
    };
  }

  if (collapsed.length > maxLength) {
    return {
      ok: false,
      code: 'QUERY_TOO_LONG',
      message: `Please keep your search under ${maxLength} characters.`,
    };
  }

  const isExactPhrase =
    collapsed.length >= 2 &&
    ((collapsed.startsWith('"') && collapsed.endsWith('"')) ||
      (collapsed.startsWith('“') && collapsed.endsWith('”')));

  const innerText = isExactPhrase ? collapsed.slice(1, -1).trim() : collapsed;
  if (!innerText) {
    return {
      ok: false,
      code: 'EMPTY_QUERY',
      message: 'Please enter a word or phrase to search.',
    };
  }

  const normalizedInner = normalizeSearchTerm(innerText, { minLength, maxLength });

  if (!normalizedInner) {
    return {
      ok: false,
      code: 'QUERY_TOO_SHORT',
      message: `Please enter at least ${minLength} characters to search.`,
    };
  }

  const tokens = normalizedInner
    .split(' ')
    .map(sanitizeWordToken)
    .filter((token) => token.length > 0 && /[\p{L}\p{N}]/u.test(token))
    .slice(0, maxTokens);

  if (tokens.length === 0) {
    return {
      ok: false,
      code: 'INVALID_QUERY',
      message: 'Please enter at least one word containing letters or numbers.',
    };
  }

  const joinedTokens = tokens.join(' ');
  if (joinedTokens.length < minLength) {
    return {
      ok: false,
      code: 'QUERY_TOO_SHORT',
      message: `Please enter at least ${minLength} characters to search.`,
    };
  }
  const displayQuery = isExactPhrase ? `"${joinedTokens}"` : joinedTokens;

  // Build a safe parameter string for Sanity GROQ `text::query($pattern)`.
  // Exact phrase wraps sanitized words in quotes so word order matters.
  // Unquoted keywords require every token prefix to match (case-insensitive AND).
  const groqPattern = isExactPhrase
    ? `"${joinedTokens}"`
    : tokens.map((token) => `${token}*`).join(' ');

  return {
    ok: true,
    query: displayQuery,
    terms: tokens,
    isExactPhrase,
    groqPattern,
  };
}

/**
 * Build a parameterized, single-translation, published-only GROQ query
 * for the planned Sanity `bibleVerse` document schema.
 *
 * Always pass `{ translation, pattern }` as query parameters.
 * Orders canonically (`bookOrder`, `chapter`, `verse`, `_id`) before slicing
 * and returns `{ items, total }` in one round-trip for pagination.
 */
export function buildBibleVerseSearchQuery({
  page = 1,
  pageSize = BIBLE_VERSE_SEARCH_LIMITS.defaultPageSize,
} = {}) {
  const { start, end } = normalizePagination({
    page,
    pageSize,
    defaultPageSize: BIBLE_VERSE_SEARCH_LIMITS.defaultPageSize,
    maxPageSize: BIBLE_VERSE_SEARCH_LIMITS.maxPageSize,
  });

  const filter = `${PUBLISHED_FILTER} && _type == "bibleVerse" && translation == $translation && text match text::query($pattern)`;

  return /* groq */ `{
    "items": *[${filter}] | order(bookOrder asc, chapter asc, verse asc, _id asc)[${start}...${end}] {
      ${BIBLE_VERSE_PROJECTION}
    },
    "total": count(*[${filter}])
  }`;
}

/**
 * Format an unambiguous Bible verse reference from structured verse fields.
 */
export function formatSingleVerseReference(verse) {
  if (!verse || typeof verse !== 'object') return '';
  const bookName = typeof verse.bookName === 'string' ? verse.bookName.trim() : '';
  const chapter = Number.isInteger(verse.chapter) && verse.chapter > 0 ? verse.chapter : null;
  const verseNumber = Number.isInteger(verse.verse) && verse.verse > 0 ? verse.verse : null;

  if (!bookName) return '';
  if (!chapter) return bookName;
  if (!verseNumber) return `${bookName} ${chapter}`;
  return `${bookName} ${chapter}:${verseNumber}`;
}
