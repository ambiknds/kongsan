/**
 * Consistent, browser-safe Sanity project configuration for Kongsan.
 *
 * Security rule: NEVER read or expose Sanity API tokens, Bible API keys,
 * or any non-public secret in VITE_* variables or browser modules.
 * Privileged reads (e.g., quiz answer keys in a private dataset) belong
 * exclusively in server-side Netlify Functions under netlify/functions/.
 */

export const DEFAULT_SANITY_DATASET = 'production';
export const DEFAULT_SANITY_API_VERSION = '2024-01-01';

/**
 * Defense-in-depth GROQ filter used alongside `perspective: 'published'`.
 * Ensures draft documents are excluded in every public query.
 */
export const PUBLISHED_FILTER = '!(_id in path("drafts.**"))';

/**
 * Sensible default and maximum limits for public read queries.
 */
export const DEFAULT_QUERY_LIMITS = Object.freeze({
  teachings: Object.freeze({
    default: 12,
    max: 50,
    featured: 4,
  }),
  dailyTeachings: Object.freeze({
    default: 6,
    max: 24,
    homepage: 4,
  }),
  quizzes: Object.freeze({
    default: 12,
    max: 50,
  }),
  relatedTeachings: 6,
  sitemapSlugs: Object.freeze({
    default: 200,
    max: 1000,
  }),
});

const PROJECT_ID_PATTERN = /^[a-z0-9-]+$/i;
const DATASET_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const API_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Explicitly pick ONLY the three public-safe Vite environment variables.
 * Never return or pass the bare `import.meta.env` object — Vite replaces a
 * bare `import.meta.env` reference with ALL `VITE_*` keys from `.env`, which
 * would accidentally bundle an uncleaned local `VITE_*` secret into `dist/`.
 */
function getPublicViteEnv() {
  try {
    return {
      VITE_SANITY_PROJECT_ID: import.meta.env.VITE_SANITY_PROJECT_ID,
      VITE_SANITY_DATASET: import.meta.env.VITE_SANITY_DATASET,
      VITE_SANITY_API_VERSION: import.meta.env.VITE_SANITY_API_VERSION,
    };
  } catch {
    return {};
  }
}

function trimString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Validate public Sanity identifiers without throwing.
 * Rejects malformed projectId, dataset, or apiVersion values.
 */
export function validatePublicSanityConfig(input = {}) {
  const projectId = trimString(input.projectId);
  const rawDataset = trimString(input.dataset);
  const rawApiVersion = trimString(input.apiVersion);

  const dataset = rawDataset || DEFAULT_SANITY_DATASET;
  const apiVersion = rawApiVersion || DEFAULT_SANITY_API_VERSION;
  const issues = [];

  if (!projectId) {
    issues.push('VITE_SANITY_PROJECT_ID is not set.');
  } else if (!PROJECT_ID_PATTERN.test(projectId)) {
    issues.push('VITE_SANITY_PROJECT_ID contains invalid characters.');
  }

  if (!DATASET_PATTERN.test(dataset)) {
    issues.push('VITE_SANITY_DATASET is not a valid Sanity dataset name.');
  }

  if (!API_VERSION_PATTERN.test(apiVersion)) {
    issues.push('VITE_SANITY_API_VERSION must use YYYY-MM-DD format.');
  }

  const isConfigured = Boolean(projectId);
  const isValid = issues.length === 0;

  return Object.freeze({
    projectId,
    dataset,
    apiVersion,
    useCdn: true,
    perspective: 'published',
    isConfigured,
    isValid,
    issues: Object.freeze(issues),
  });
}

/**
 * Read public-safe Sanity config from a Vite-like environment object.
 * Intentionally ignores any token-like variable.
 */
export function readPublicSanityConfig(env = getPublicViteEnv()) {
  return validatePublicSanityConfig({
    projectId: env.VITE_SANITY_PROJECT_ID,
    dataset: env.VITE_SANITY_DATASET,
    apiVersion: env.VITE_SANITY_API_VERSION,
  });
}

export const sanityConfig = readPublicSanityConfig();
export const isSanityConfigured = sanityConfig.isConfigured && sanityConfig.isValid;
