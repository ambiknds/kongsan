import { DEFAULT_QUERY_LIMITS } from '../config.js';
import { normalizePagination } from '../pagination.js';
import {
  BIBLE_REFERENCE_PROJECTION,
  IMAGE_NO_ALT_PROJECTION,
  PUBLISHED_FILTER,
} from './fragments.js';

export const DAILY_TEACHING_PROJECTION = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  summary,
  image {
    ${IMAGE_NO_ALT_PROJECTION}
  },
  imageAlt,
  bibleReference {
    ${BIBLE_REFERENCE_PROJECTION}
  },
  "relatedTeaching": select(
    defined(relatedTeaching._ref) => *[
      _type == "teaching" &&
      _id == ^.relatedTeaching._ref &&
      defined(slug.current) &&
      ${PUBLISHED_FILTER}
    ][0] {
      _id,
      title,
      "slug": slug.current
    },
    null
  ),
  publishedAt
`;

/**
 * Paginated query for published daily short teachings plus total count.
 * Only validated integer bounds are interpolated into the slice.
 */
export function buildDailyTeachingsListQuery({
  page = 1,
  pageSize = DEFAULT_QUERY_LIMITS.dailyTeachings.default,
} = {}) {
  const { start, end } = normalizePagination({
    page,
    pageSize,
    defaultPageSize: DEFAULT_QUERY_LIMITS.dailyTeachings.default,
    maxPageSize: DEFAULT_QUERY_LIMITS.dailyTeachings.max,
  });
  const filter = `_type == "dailyTeaching" && defined(slug.current) && ${PUBLISHED_FILTER}`;

  return /* groq */ `{
    "items": *[${filter}] | order(defined(publishedAt) desc, publishedAt desc, _id asc)[${start}...${end}] {
      ${DAILY_TEACHING_PROJECTION}
    },
    "total": count(*[${filter}])
  }`;
}

export const DAILY_TEACHINGS_LIST_QUERY = buildDailyTeachingsListQuery();

/**
 * Query for a single published daily short teaching by slug.
 * Requires parameter: `$slug`.
 */
export const DAILY_TEACHING_BY_SLUG_QUERY = /* groq */ `
  *[_type == "dailyTeaching" && slug.current == $slug && ${PUBLISHED_FILTER}][0] {
    ${DAILY_TEACHING_PROJECTION}
  }
`;
