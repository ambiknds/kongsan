import { createClient } from '@sanity/client';

const DEFAULT_API_VERSION = '2024-01-01';
const PROJECT_ID_PATTERN = /^[a-z0-9-]+$/i;
const DATASET_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const API_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function trimEnv(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Read server-only Sanity configuration for privileged operations
 * (Option B — e.g., reading authoritative quiz answer keys from a private dataset).
 *
 * Security rules:
 * - Reads ONLY server-side environment variables (never VITE_*).
 * - Requires an explicit private `SANITY_QUIZ_DATASET` (no silent fallback to public `production`).
 * - Requires `SANITY_API_READ_TOKEN` (minted with narrowest role: `viewer-published`).
 * - Uses `useCdn: false` and `perspective: 'published'`.
 */
export function readPrivateQuizSanityConfig(env = process.env) {
  const projectId = trimEnv(env.SANITY_PROJECT_ID);
  const dataset = trimEnv(env.SANITY_QUIZ_DATASET);
  const apiVersion = trimEnv(env.SANITY_API_VERSION) || DEFAULT_API_VERSION;
  const token = trimEnv(env.SANITY_API_READ_TOKEN);

  const missing = [];
  const invalid = [];

  if (!projectId) {
    missing.push('SANITY_PROJECT_ID');
  } else if (!PROJECT_ID_PATTERN.test(projectId)) {
    invalid.push('SANITY_PROJECT_ID');
  }

  if (!dataset) {
    missing.push('SANITY_QUIZ_DATASET');
  } else if (!DATASET_PATTERN.test(dataset)) {
    invalid.push('SANITY_QUIZ_DATASET');
  }

  if (!API_VERSION_PATTERN.test(apiVersion)) {
    invalid.push('SANITY_API_VERSION');
  }

  if (!token) {
    missing.push('SANITY_API_READ_TOKEN');
  }

  return Object.freeze({
    projectId,
    dataset,
    apiVersion,
    token,
    isConfigured: missing.length === 0 && invalid.length === 0,
    missing: Object.freeze(missing),
    invalid: Object.freeze(invalid),
  });
}

export function createPrivateQuizSanityClient(env = process.env) {
  const config = readPrivateQuizSanityConfig(env);
  if (!config.isConfigured) {
    return null;
  }

  return createClient({
    projectId: config.projectId,
    dataset: config.dataset,
    apiVersion: config.apiVersion,
    token: config.token,
    useCdn: false,
    perspective: 'published',
  });
}
