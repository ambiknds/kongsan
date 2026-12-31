import { PUBLISHED_FILTER } from './fragments.js';

export const VERSE_OF_THE_DAY_PROJECTION = /* groq */ `
  _id,
  book,
  chapter,
  verses,
  text,
  translation,
  displayDate,
  status
`;

/**
 * Active published Verse of the Day selected explicitly in Sanity Studio.
 * Dated active entries sort ahead of undated entries (because GROQ places
 * `null` first in `desc` order), then newest `displayDate`, then `_updatedAt`.
 * Returns null when no active verse is published; never fabricates a verse.
 */
export const ACTIVE_VERSE_OF_THE_DAY_QUERY = /* groq */ `
  *[_type == "verseOfTheDay" && status == "active" && ${PUBLISHED_FILTER}]
    | order(defined(displayDate) desc, displayDate desc, _updatedAt desc)[0] {
      ${VERSE_OF_THE_DAY_PROJECTION}
    }
`;

/**
 * Published Verse of the Day matching an explicit caller-supplied ISO date
 * (`YYYY-MM-DD`). Callers must resolve the date in the owner-confirmed
 * publishing timezone rather than assuming the server timezone.
 * Requires parameter: `$displayDate`.
 */
export const VERSE_OF_THE_DAY_BY_DATE_QUERY = /* groq */ `
  *[
    _type == "verseOfTheDay" &&
    displayDate == $displayDate &&
    status in ["active", "scheduled"] &&
    ${PUBLISHED_FILTER}
  ] | order(status asc, _updatedAt desc)[0] {
    ${VERSE_OF_THE_DAY_PROJECTION}
  }
`;
