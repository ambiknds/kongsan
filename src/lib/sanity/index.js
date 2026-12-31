export {
  DEFAULT_QUERY_LIMITS,
  DEFAULT_SANITY_API_VERSION,
  DEFAULT_SANITY_DATASET,
  PUBLISHED_FILTER,
  readPublicSanityConfig,
  sanityConfig,
  validatePublicSanityConfig,
} from './config.js';

export {
  client,
  createPublicSanityClient,
  isSanityConfigured,
} from './client.js';

export {
  IMAGE_PRESETS,
  buildImageUrl,
  buildPresetImageUrl,
  buildResponsiveImageProps,
  createImageHelpers,
  getImageAlt,
  getImageDimensions,
  getImageLqip,
  urlFor,
} from './image.js';

export {
  DATA_STATUS,
  ERROR_CODES,
  SanityDataError,
  createAsyncState,
  createEmptyResult,
  createErrorResult,
  createInitialAsyncState,
  createSuccessResult,
  executeReadQuery,
  normalizeSanityError,
} from './result.js';

export {
  buildPaginationMeta,
  clampLimit,
  normalizePagination,
} from './pagination.js';

export {
  QUIZ_CATEGORIES,
  QUIZ_DIFFICULTIES,
  TEACHING_CATEGORIES,
  buildGroqMatchPattern,
  extractYouTubeVideoId,
  formatBibleBookTitle,
  formatBibleReference,
  getSafeHref,
  getSafeYouTubeEmbedUrl,
  normalizeIsoDate,
  normalizeQuizCategory,
  normalizeQuizDifficulty,
  normalizeSearchTerm,
  normalizeSlug,
  normalizeStableId,
  normalizeTag,
  normalizeTeachingCategory,
} from './validators.js';

export {
  buildFeaturedTeachingsQuery,
  buildTeachingSlugsQuery,
  buildTeachingsListQuery,
  FEATURED_TEACHINGS_QUERY,
  TEACHING_BY_SLUG_QUERY,
  TEACHING_CARD_PROJECTION,
  TEACHING_DETAIL_PROJECTION,
  TEACHINGS_LIST_QUERY,
} from './queries/teaching.js';

export {
  buildDailyTeachingsListQuery,
  DAILY_TEACHING_BY_SLUG_QUERY,
  DAILY_TEACHING_PROJECTION,
  DAILY_TEACHINGS_LIST_QUERY,
} from './queries/daily-teaching.js';

export {
  ACTIVE_VERSE_OF_THE_DAY_QUERY,
  VERSE_OF_THE_DAY_BY_DATE_QUERY,
  VERSE_OF_THE_DAY_PROJECTION,
} from './queries/verse-of-the-day.js';

export {
  buildQuizzesListQuery,
  FEATURED_QUIZ_QUERY,
  QUIZ_BY_SLUG_PUBLIC_QUERY,
  QUIZ_LIST_PROJECTION,
  QUIZ_PUBLIC_DETAIL_PROJECTION,
  QUIZZES_LIST_QUERY,
} from './queries/quiz.js';

export {
  APPROVED_BIBLE_SOURCE,
  APPROVED_BIBLE_TRANSLATION,
  BIBLE_VERSE_PROJECTION,
  BIBLE_VERSE_SEARCH_API_VERSION,
  BIBLE_VERSE_SEARCH_LIMITS,
  BIBLE_VERSE_SEARCH_STATUS,
  buildBibleVerseSearchQuery,
  formatSingleVerseReference,
  isBibleVerseSearchEnabled,
  parseBibleSearchInput,
} from './queries/bible-verse.js';

export {
  fetchActiveVerseOfTheDay,
  fetchDailyTeachingBySlug,
  fetchFeaturedQuiz,
  fetchFeaturedTeachings,
  fetchPublicQuizBySlug,
  fetchPublishedDailyTeachings,
  fetchPublishedQuizzes,
  fetchPublishedTeachings,
  fetchTeachingBySlug,
  fetchTeachingSlugs,
  searchBibleVerses,
} from './fetchers.js';
