/**
 * Explicit, allow-listed server-side adapter for the Crossway ESV API v3
 * (`/v3/passage/search/`), replacing the insecure legacy browser fetch in
 * `HEAD:src/pages/VerseSearch.jsx`.
 *
 * Security & licensing notes:
 * - Hardcoded allow-listed endpoint (`https://api.esv.org/v3/passage/search/`).
 *   Never proxies arbitrary URLs from env or query params.
 * - Reads token strictly server-side (`Authorization: Token <BIBLE_API_KEY>`).
 *   Never exposes the token to browser code or responses.
 * - Respects Crossway free-tier terms: non-commercial use only, max 60 req/min,
 *   1,000 req/hour, 5,000 req/day, no bulk local storage (>500 verses or >1/2 book).
 * - Preserves required ESV copyright attribution on all displayed results.
 */

export const ESV_API_ENDPOINT = 'https://api.esv.org/v3/passage/search/';
export const ESV_TRANSLATION_ID = 'ESV';
export const ESV_TRANSLATION_LABEL = 'ESV (English Standard Version)';
export const ESV_DEFAULT_ATTRIBUTION =
  'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.';

const BOOK_ORDER_ENTRIES = [
  ['genesis', 1],
  ['exodus', 2],
  ['leviticus', 3],
  ['numbers', 4],
  ['deuteronomy', 5],
  ['joshua', 6],
  ['judges', 7],
  ['ruth', 8],
  ['1 samuel', 9],
  ['2 samuel', 10],
  ['1 kings', 11],
  ['2 kings', 12],
  ['1 chronicles', 13],
  ['2 chronicles', 14],
  ['ezra', 15],
  ['nehemiah', 16],
  ['esther', 17],
  ['job', 18],
  ['psalm', 19],
  ['psalms', 19],
  ['proverbs', 20],
  ['ecclesiastes', 21],
  ['song of solomon', 22],
  ['song of songs', 22],
  ['isaiah', 23],
  ['jeremiah', 24],
  ['lamentations', 25],
  ['ezekiel', 26],
  ['daniel', 27],
  ['hosea', 28],
  ['joel', 29],
  ['amos', 30],
  ['obadiah', 31],
  ['jonah', 32],
  ['micah', 33],
  ['nahum', 34],
  ['habakkuk', 35],
  ['zephaniah', 36],
  ['haggai', 37],
  ['zechariah', 38],
  ['malachi', 39],
  ['matthew', 40],
  ['mark', 41],
  ['luke', 42],
  ['john', 43],
  ['acts', 44],
  ['romans', 45],
  ['1 corinthians', 46],
  ['2 corinthians', 47],
  ['galatians', 48],
  ['ephesians', 49],
  ['philippians', 50],
  ['colossians', 51],
  ['1 thessalonians', 52],
  ['2 thessalonians', 53],
  ['1 timothy', 54],
  ['2 timothy', 55],
  ['titus', 56],
  ['philemon', 57],
  ['hebrews', 58],
  ['james', 59],
  ['1 peter', 60],
  ['2 peter', 61],
  ['1 john', 62],
  ['2 john', 63],
  ['3 john', 64],
  ['jude', 65],
  ['revelation', 66],
];

const BOOK_ORDER_MAP = new Map(BOOK_ORDER_ENTRIES);
const SINGLE_CHAPTER_BOOKS = new Set([
  'obadiah',
  'philemon',
  '2 john',
  '3 john',
  'jude',
]);

function toBookId(bookName) {
  return bookName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Parse an ESV search result reference (e.g. "Esther 2:17", "1 Kings 11:2",
 * "Psalm 91:14", "Song of Solomon 4:15", "John 3:16-17", "Jude 3").
 */
export function parseEsvReference(rawReference) {
  if (typeof rawReference !== 'string') {
    return {
      reference: '',
      bookId: '',
      bookName: '',
      bookOrder: null,
      chapter: null,
      verse: null,
      verseLabel: null,
    };
  }

  const reference = rawReference.replace(/\s+/g, ' ').trim();
  const match = /^(.+?)\s+(\d+)(?::(\d+(?:[-–]\d+)?))?$/.exec(reference);

  if (!match) {
    return {
      reference,
      bookId: toBookId(reference),
      bookName: reference,
      bookOrder: BOOK_ORDER_MAP.get(reference.toLowerCase()) ?? null,
      chapter: null,
      verse: null,
      verseLabel: null,
    };
  }

  const bookName = match[1].trim();
  const lowerBook = bookName.toLowerCase();
  const firstNumber = Number.parseInt(match[2], 10);
  const rawVersePart = match[3] ? match[3].replace('–', '-') : null;

  let chapter = firstNumber;
  let verseLabel = rawVersePart;

  if (!rawVersePart && SINGLE_CHAPTER_BOOKS.has(lowerBook)) {
    chapter = 1;
    verseLabel = String(firstNumber);
  }

  const verse = verseLabel ? Number.parseInt(verseLabel.split('-')[0], 10) : null;

  return {
    reference,
    bookId: toBookId(bookName),
    bookName,
    bookOrder: BOOK_ORDER_MAP.get(lowerBook) ?? null,
    chapter: Number.isInteger(chapter) && chapter > 0 ? chapter : null,
    verse: Number.isInteger(verse) && verse > 0 ? verse : null,
    verseLabel: verseLabel || null,
  };
}

/**
 * Execute a keyword or quoted-phrase search against the Crossway ESV API v3.
 * Maps the ESV payload (`{ page, total_results, total_pages, results }`)
 * into Kongsan's normalized single-translation verse list shape.
 */
export async function executeEsvBibleSearch({
  config,
  parsedQuery,
  pagination,
  signal,
  fetchImpl = globalThis.fetch,
}) {
  if (typeof fetchImpl !== 'function') {
    const error = new Error('HTTP client is not available.');
    error.code = 'BIBLE_SEARCH_UNAVAILABLE';
    throw error;
  }

  const token = config?.esv?.apiKey;
  if (!token) {
    const error = new Error('ESV API key is not configured.');
    error.statusCode = 401;
    throw error;
  }

  const params = new URLSearchParams({
    q: parsedQuery.query,
    'page-size': String(pagination.pageSize),
    page: String(pagination.page),
  });

  const response = await fetchImpl(`${ESV_API_ENDPOINT}?${params.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Token ${token}`,
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    const error = new Error(`ESV API returned HTTP ${response.status}`);
    error.statusCode = response.status;
    error.headers = response.headers;
    throw error;
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    const error = new Error('ESV API returned an unreadable response.');
    error.statusCode = 502;
    throw error;
  }

  const rawResults = Array.isArray(payload?.results) ? payload.results : [];
  const translation = config.translation || ESV_TRANSLATION_ID;
  const translationLabel = config.translationLabel || ESV_TRANSLATION_LABEL;

  const items = rawResults
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const text =
        typeof entry.content === 'string'
          ? entry.content.replace(/\s+/g, ' ').trim()
          : '';
      const parsed = parseEsvReference(entry.reference);
      if (!text || !parsed.reference) return null;

      return {
        id: `${translation.toLowerCase()}:${parsed.reference.toLowerCase().replace(/\s+/g, '-')}`,
        bookId: parsed.bookId,
        bookName: parsed.bookName,
        bookOrder: parsed.bookOrder,
        chapter: parsed.chapter,
        verse: parsed.verse,
        verseLabel: parsed.verseLabel,
        reference: parsed.reference,
        text,
        translation,
        translationLabel,
      };
    })
    .filter(Boolean);

  const total =
    Number.isInteger(payload?.total_results) && payload.total_results >= 0
      ? payload.total_results
      : items.length;

  return { items, total };
}
