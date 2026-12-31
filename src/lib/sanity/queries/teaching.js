import { DEFAULT_QUERY_LIMITS } from '../config.js';
import { clampLimit, normalizePagination } from '../pagination.js';
import {
  BIBLE_REFERENCE_PROJECTION,
  IMAGE_PROJECTION,
  PORTABLE_TEXT_BODY_PROJECTION,
  PUBLISHED_FILTER,
  SEO_PROJECTION,
} from './fragments.js';

export const TEACHING_CARD_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  description,
  imageUrl {
    ${IMAGE_PROJECTION}
  },
  category,
  tags,
  author,
  publishedAt,
  featured,
  "hasBody": defined(body),
  "isLegacyContent": !defined(body) && defined(content)
`;

export const TEACHING_DETAIL_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  description,
  ${PORTABLE_TEXT_BODY_PROJECTION},
  content,
  "hasBody": defined(body),
  "isLegacyContent": !defined(body) && defined(content),
  imageUrl {
    ${IMAGE_PROJECTION}
  },
  videoUrl,
  videoTitle,
  videoDescription,
  category,
  tags,
  relatedVerses[] {
    ${BIBLE_REFERENCE_PROJECTION}
  },
  "relatedTeachings": (relatedTeachings[@._ref != ^._id]->)[
    defined(slug.current) && ${PUBLISHED_FILTER}
  ][0...${DEFAULT_QUERY_LIMITS.relatedTeachings}] {
    _id,
    title,
    "slug": slug.current,
    description,
    imageUrl {
      ${IMAGE_PROJECTION}
    },
    category,
    author,
    publishedAt
  },
  author,
  publishedAt,
  featured,
  seo {
    ${SEO_PROJECTION}
  }
`;

function buildTeachingsFilter({
  hasCategory = false,
  hasTag = false,
  hasSearch = false,
  featuredOnly = false,
} = {}) {
  const conditions = [
    '_type == "teaching"',
    'defined(slug.current)',
    PUBLISHED_FILTER,
  ];
  if (hasCategory) {
    conditions.push('category == $category');
  }
  if (hasTag) {
    conditions.push('$tag in tags');
  }
  if (hasSearch) {
    conditions.push('[title, description, author] match $search');
  }
  if (featuredOnly) {
    conditions.push('featured == true');
  }
  return conditions.join(' && ');
}

/**
 * Paginated query for published teaching posts plus total count in one request.
 * Only validated integer bounds are interpolated into the slice.
 */
export function buildTeachingsListQuery({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.teachings.default,
  hasCategory = false,
  hasTag = false,
  hasSearch = false,
  featuredOnly = false,
} = {}) {
  const { start, end } = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.teachings.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.teachings.max,
  });
  const filter = buildTeachingsFilter({ hasCategory, hasTag, hasSearch, featuredOnly });

  return /* groq */ `{
    "items": *[${filter}] | order(publishedAt desc, _id asc)[${start}...${end}] {
      ${TEACHING_CARD_PROJECTION}
    },
    "total": count(*[${filter}])
  }`;
}

export const TEACHINGS_LIST_QUERY = buildTeachingsListQuery();

/**
 * Query for featured published teachings (with deterministic fallback ordering).
 */
export function buildFeaturedTeachingsQuery(limit = DEFAULT_QUERY_LIMITS.teachings.featured) {
  const safeLimit = clampLimit(
    limit,
    DEFAULT_QUERY_LIMITS.teachings.featured,
    DEFAULT_QUERY_LIMITS.teachings.max
  );
  const filter = buildTeachingsFilter();

  return /* groq */ `*[${filter}] | order(featured desc, publishedAt desc, _id asc)[0...${safeLimit}] {
    ${TEACHING_CARD_PROJECTION}
  }`;
}

export const FEATURED_TEACHINGS_QUERY = buildFeaturedTeachingsQuery();

/**
 * Query for a single published teaching post by slug.
 * Requires parameter: `$slug` (validated via `normalizeSlug`).
 */
export const TEACHING_BY_SLUG_QUERY = /* groq */ `
  *[_type == "teaching" && slug.current == $slug && ${PUBLISHED_FILTER}][0] {
    ${TEACHING_DETAIL_PROJECTION}
  }
`;

/**
 * Bounded query for published teaching slugs (e.g., sitemap or route checks).
 */
export function buildTeachingSlugsQuery({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.sitemapSlugs.default,
} = {}) {
  const { start, end } = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.sitemapSlugs.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.sitemapSlugs.max,
  });
  const filter = buildTeachingsFilter();

  return /* groq */ `{
    "items": *[${filter}] | order(publishedAt desc, _id asc)[${start}...${end}] {
      "slug": slug.current,
      publishedAt,
      _updatedAt
    },
    "total": count(*[${filter}])
  }`;
}
