/**
 * Shared input validators and safe reference formatters aligned with
 * sanity-studio/schemaTypes/. Pure JavaScript with zero browser-only globals
 * so both Vite browser code and Netlify Functions can reuse them.
 */

export const TEACHING_CATEGORIES = Object.freeze([
  'Grace',
  'Faith',
  'Prayer',
  'Worship',
  'Purpose',
  'Spiritual Growth',
]);

export const QUIZ_CATEGORIES = Object.freeze([
  'Bible Overview',
  'Old Testament',
  'New Testament',
  'Gospels',
  'Psalms & Wisdom',
  'Grace',
  'Faith',
  'Prayer',
  'Worship',
  'Purpose',
  'Spiritual Growth',
]);

export const QUIZ_DIFFICULTIES = Object.freeze([
  'beginner',
  'intermediate',
  'advanced',
]);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const STABLE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const CONTROL_CHAR_PATTERN = /\p{Cc}/u;
const YOUTUBE_VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

const TEACHING_CATEGORY_SET = new Set(TEACHING_CATEGORIES);
const QUIZ_CATEGORY_SET = new Set(QUIZ_CATEGORIES);
const QUIZ_DIFFICULTY_SET = new Set(QUIZ_DIFFICULTIES);

export function normalizeSlug(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 96 || !SLUG_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function normalizeTeachingCategory(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return TEACHING_CATEGORY_SET.has(trimmed) ? trimmed : undefined;
}

export function normalizeQuizCategory(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return QUIZ_CATEGORY_SET.has(trimmed) ? trimmed : undefined;
}

export function normalizeQuizDifficulty(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  return QUIZ_DIFFICULTY_SET.has(trimmed) ? trimmed : undefined;
}

export function normalizeTag(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 60 || CONTROL_CHAR_PATTERN.test(trimmed)) return undefined;
  return trimmed;
}

export function normalizeIsoDate(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!ISO_DATE_PATTERN.test(trimmed)) return undefined;

  const [year, month, day] = trimmed.split('-').map((n) => Number.parseInt(n, 10));
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return undefined;
  }
  return trimmed;
}

export function normalizeStableId(value, maxLength = 64) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength || !STABLE_ID_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function normalizeSearchTerm(value, { minLength = 2, maxLength = 100 } = {}) {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length < minLength || normalized.length > maxLength) {
    return null;
  }
  if (CONTROL_CHAR_PATTERN.test(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Convert a validated search string into a safe GROQ `match` prefix pattern
 * (e.g., `"trust God"` -> `"trust* God*"`). Strips wildcard/syntax characters
 * while preserving Unicode letters and digits. Always pass via `$search`.
 */
export function buildGroqMatchPattern(value, { minLength = 2, maxLength = 100 } = {}) {
  const normalized = normalizeSearchTerm(value, { minLength, maxLength });
  if (!normalized) return null;

  const tokens = normalized
    .split(' ')
    .map((token) => token.replace(/[^\p{L}\p{N}-]/gu, '').trim())
    .filter((token) => token.length > 0 && /[\p{L}\p{N}]/u.test(token))
    .slice(0, 8);

  if (tokens.length === 0) return null;
  return tokens.map((token) => `${token}*`).join(' ');
}

/**
 * Validate a YouTube URL and return a safe privacy-enhanced embed descriptor.
 * Rejects arbitrary iframe markup and non-YouTube domains.
 */
export function extractYouTubeVideoId(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /<|>|iframe/i.test(trimmed)) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let videoId = '';
  if (host === 'youtu.be') {
    videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
  } else if (parsed.pathname === '/watch') {
    videoId = parsed.searchParams.get('v') || '';
  } else {
    const match = /^\/(?:embed|shorts|live)\/([^/]+)/.exec(parsed.pathname);
    videoId = match ? match[1] : '';
  }

  if (!YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) {
    return null;
  }

  return videoId;
}

export function getSafeYouTubeEmbedUrl(rawUrl) {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}

/**
 * Validate Portable Text link hrefs (blocks javascript:, data:, vbscript:, //).
 */
export function getSafeHref(rawHref) {
  if (typeof rawHref !== 'string') return null;
  const trimmed = rawHref.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) return null;

  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? null : trimmed;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const allowedProtocols = new Set(['https:', 'http:', 'mailto:', 'tel:']);
  return allowedProtocols.has(parsed.protocol) ? trimmed : null;
}

/**
 * Convert kebab-case Sanity Bible book IDs (e.g., `1-corinthians`,
 * `song-of-solomon`) into display titles without bundling Studio config.
 */
const SMALL_WORDS = new Set(['of']);

export function formatBibleBookTitle(bookId) {
  if (typeof bookId !== 'string' || !bookId.trim()) return '';
  return bookId
    .trim()
    .split('-')
    .map((part, index) => {
      const lower = part.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      if (/^\d+$/.test(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function formatBibleReference(reference) {
  if (!reference || typeof reference !== 'object') return '';
  const book = formatBibleBookTitle(reference.book);
  const chapter = Number.isInteger(reference.chapter) && reference.chapter > 0 ? reference.chapter : null;
  const verses = typeof reference.verses === 'string' ? reference.verses.trim() : '';

  if (!book && !chapter && !verses) return '';
  if (!chapter) return book;
  if (!verses) return `${book} ${chapter}`;
  return `${book} ${chapter}:${verses}`;
}
