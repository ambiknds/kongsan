import imageUrlBuilder from '@sanity/image-url';
import {
  normalizePagination,
  buildPaginationMeta,
} from '../../../src/lib/sanity/pagination.js';
import {
  normalizeQuizCategory,
  normalizeQuizDifficulty,
  normalizeSlug,
  normalizeStableId,
} from '../../../src/lib/sanity/validators.js';

export const QUIZ_LIST_DEFAULT_PAGE_SIZE = 12;
export const QUIZ_LIST_MAX_PAGE_SIZE = 50;

const PUBLISHED_FILTER = '!(_id in path("drafts.**"))';

const PUBLIC_IMAGE_PROJECTION = /* groq */ `
  alt,
  crop,
  hotspot,
  asset-> {
    _id,
    url,
    metadata {
      lqip,
      dimensions {
        width,
        height,
        aspectRatio
      }
    }
  }
`;

const PUBLIC_QUIZ_LIST_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  description,
  image {
    ${PUBLIC_IMAGE_PROJECTION}
  },
  category,
  difficulty,
  publishedAt,
  featured,
  "questionCount": count(questions)
`;

const PUBLIC_QUIZ_DETAIL_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  description,
  image {
    ${PUBLIC_IMAGE_PROJECTION}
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
  if (hasCategory) conditions.push('category == $category');
  if (hasDifficulty) conditions.push('difficulty == $difficulty');
  return conditions.join(' && ');
}

export function buildServerQuizzesListQuery({
  page = 1,
  pageSize = QUIZ_LIST_DEFAULT_PAGE_SIZE,
  hasCategory = false,
  hasDifficulty = false,
} = {}) {
  const { start, end } = normalizePagination({
    page,
    pageSize,
    defaultPageSize: QUIZ_LIST_DEFAULT_PAGE_SIZE,
    maxPageSize: QUIZ_LIST_MAX_PAGE_SIZE,
  });
  const filter = buildQuizzesFilter({ hasCategory, hasDifficulty });

  return /* groq */ `{
    "items": *[${filter}] | order(featured desc, publishedAt desc, _id asc)[${start}...${end}] {
      ${PUBLIC_QUIZ_LIST_PROJECTION}
    },
    "total": count(*[${filter}])
  }`;
}

export const SERVER_QUIZ_BY_SLUG_PUBLIC_QUERY = /* groq */ `
  *[_type == "quiz" && slug.current == $slug && count(questions) > 0 && ${PUBLISHED_FILTER}][0] {
    ${PUBLIC_QUIZ_DETAIL_PROJECTION}
  }
`;

function hasImageAsset(source) {
  if (!source || typeof source !== 'object') return false;
  const asset = source.asset;
  if (!asset || typeof asset !== 'object') return false;
  return Boolean(asset._id || asset._ref || asset.url);
}

/**
 * Build ready-to-render responsive image props on the server so the browser
 * never needs to know or query the private quiz dataset directly.
 */
export function buildServerQuizImage(rawImage, config, { variant = 'card', fallbackAlt = '' } = {}) {
  if (!hasImageAsset(rawImage) || !config?.projectId || !config?.dataset) {
    return null;
  }

  const builder = imageUrlBuilder({
    projectId: config.projectId,
    dataset: config.dataset,
  });

  const isHero = variant === 'hero';
  const widths = isHero ? [480, 768, 1200] : [400, 640, 960];
  const aspectRatio = isHero ? 2 : 1.5;
  const sizes = isHero
    ? '(max-width: 768px) calc(100vw - 2rem), 768px'
    : '(max-width: 768px) calc(100vw - 2rem), (max-width: 1024px) 50vw, 400px';
  const quality = isHero ? 82 : 80;

  const srcSetParts = [];
  for (const width of widths) {
    const height = Math.round(width / aspectRatio);
    const url = builder
      .image(rawImage)
      .width(width)
      .height(height)
      .fit('crop')
      .auto('format')
      .quality(quality)
      .url();
    if (url) {
      srcSetParts.push(`${url} ${width}w`);
    }
  }

  if (srcSetParts.length === 0) return null;

  const defaultWidth = widths[widths.length - 1];
  const defaultHeight = Math.round(defaultWidth / aspectRatio);
  const src = builder
    .image(rawImage)
    .width(defaultWidth)
    .height(defaultHeight)
    .fit('crop')
    .auto('format')
    .quality(quality)
    .url();

  if (!src) return null;

  const rawAlt = typeof rawImage.alt === 'string' ? rawImage.alt.trim() : '';
  const alt = rawAlt || (typeof fallbackAlt === 'string' ? fallbackAlt.trim() : '');
  const lqip =
    typeof rawImage.asset?.metadata?.lqip === 'string' &&
    rawImage.asset.metadata.lqip.startsWith('data:image/')
      ? rawImage.asset.metadata.lqip
      : null;

  return {
    src,
    srcSet: srcSetParts.join(', '),
    sizes,
    alt,
    width: defaultWidth,
    height: defaultHeight,
    lqip,
  };
}

/**
 * Strictly whitelist public quiz listing metadata.
 * Never passes through `questions`, `correctOptionId`, `explanation`, or `scriptureReference`.
 */
export function sanitizeServerQuizListItem(raw, config) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw._id === 'string' && raw._id.startsWith('drafts.')) return null;

  const slug = normalizeSlug(raw.slug);
  if (!slug) return null;

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;

  const questionCount =
    Number.isInteger(raw.questionCount) && raw.questionCount >= 0 ? raw.questionCount : 0;

  return {
    _id: typeof raw._id === 'string' ? raw._id : '',
    title,
    slug,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    image: buildServerQuizImage(raw.image, config, { variant: 'card', fallbackAlt: title }),
    category: normalizeQuizCategory(raw.category) || null,
    difficulty: normalizeQuizDifficulty(raw.difficulty) || null,
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : null,
    featured: Boolean(raw.featured),
    questionCount,
  };
}

/**
 * Strictly whitelist public quiz detail payload.
 * Explicitly constructs new objects with only `questionId`, `prompt`, and
 * `options[{ optionId, text }]` — impossible to leak `correctOptionId`,
 * `explanation`, `scriptureReference`, or any hidden fields.
 */
export function sanitizeServerQuizDetail(raw, config) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw._id === 'string' && raw._id.startsWith('drafts.')) return null;

  const slug = normalizeSlug(raw.slug);
  if (!slug) return null;

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;

  if (!Array.isArray(raw.questions) || raw.questions.length === 0) return null;

  const seenQuestionIds = new Set();
  const safeQuestions = [];

  for (const question of raw.questions) {
    const questionId = normalizeStableId(question?.questionId, 64);
    const prompt = typeof question?.prompt === 'string' ? question.prompt.trim() : '';
    if (!questionId || !prompt || seenQuestionIds.has(questionId)) {
      return null;
    }

    if (!Array.isArray(question?.options) || question.options.length < 2) {
      return null;
    }

    const seenOptionIds = new Set();
    const safeOptions = [];
    for (const option of question.options) {
      const optionId = normalizeStableId(option?.optionId, 32);
      const text = typeof option?.text === 'string' ? option.text.trim() : '';
      if (!optionId || !text || seenOptionIds.has(optionId)) {
        return null;
      }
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
    _id: typeof raw._id === 'string' ? raw._id : '',
    title,
    slug,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    image: buildServerQuizImage(raw.image, config, { variant: 'hero', fallbackAlt: title }),
    category: normalizeQuizCategory(raw.category) || null,
    difficulty: normalizeQuizDifficulty(raw.difficulty) || null,
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : null,
    featured: Boolean(raw.featured),
    questionCount: safeQuestions.length,
    questions: safeQuestions,
  };
}

export function normalizeServerListResult(raw, page, pageSize, config) {
  const rawItems = Array.isArray(raw?.items) ? raw.items : [];
  const items = rawItems
    .map((item) => sanitizeServerQuizListItem(item, config))
    .filter(Boolean);
  const total = Number.isInteger(raw?.total) && raw.total >= 0 ? raw.total : items.length;

  return {
    items,
    pagination: buildPaginationMeta({ page, pageSize, total }),
  };
}

export function parseStrictPositiveIntParam(rawValue, fallback, { min = 1, max = 1000 } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return { ok: true, value: fallback };
  }
  if (!/^\d+$/.test(String(rawValue).trim())) {
    return { ok: false, value: null };
  }
  const parsed = Number.parseInt(String(rawValue).trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return { ok: false, value: null };
  }
  return { ok: true, value: parsed };
}
