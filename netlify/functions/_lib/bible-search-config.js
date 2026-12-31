/**
 * Server-only configuration for Kongsan Bible verse search.
 *
 * Security & licensing rules:
 * - Reads ONLY server-side environment variables (never VITE_*).
 * - Never proxies arbitrary URLs from environment variables (no SSRF surface).
 * - Supports:
 *   1. `esv_api` — explicit allow-listed Crossway ESV API v3 adapter (requires
 *      server-only `BIBLE_API_KEY`; auto-selected when `BIBLE_SEARCH_SOURCE` is
 *      unset and `BIBLE_API_KEY` is provided).
 *   2. `sanity` — Sanity-managed `bibleVerse` dataset (requires explicit
 *      `BIBLE_TRANSLATION`, `SANITY_PROJECT_ID`, and `BIBLE_SANITY_DATASET`).
 *   3. `external_api` — reserved placeholder for any future non-ESV provider
 *      adapter (fails closed with 503 until implemented explicitly).
 * - While unconfigured, reports `pending_owner_approval` and makes zero requests.
 * - Public status metadata never exposes tokens, API keys, project IDs, or dataset names.
 */

import { BIBLE_VERSE_SEARCH_API_VERSION } from '../../../src/lib/sanity/queries/bible-verse.js';
import {
  ESV_DEFAULT_ATTRIBUTION,
  ESV_TRANSLATION_ID,
  ESV_TRANSLATION_LABEL,
} from './esv-search-adapter.js';

export const BIBLE_SOURCE_TYPES = Object.freeze({
  ESV_API: 'esv_api',
  SANITY: 'sanity',
  EXTERNAL_API: 'external_api',
});

export const BIBLE_CONFIG_STATUS = Object.freeze({
  PENDING_OWNER_APPROVAL: 'pending_owner_approval',
  CONFIGURED: 'configured',
  ADAPTER_REQUIRED: 'adapter_required',
  INVALID_CONFIG: 'invalid_config',
});

const PROJECT_ID_PATTERN = /^[a-z0-9-]+$/i;
const DATASET_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const API_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TRANSLATION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/;

function trimEnv(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanOptionalText(value, maxLength = 300) {
  const trimmed = trimEnv(value);
  if (!trimmed) return null;
  return trimmed.replace(/\s+/g, ' ').slice(0, maxLength);
}

/**
 * Read and validate server-only Bible search configuration from `env`.
 */
export function readBibleSearchConfig(env = process.env) {
  const explicitSource = trimEnv(env.BIBLE_SEARCH_SOURCE).toLowerCase();
  const bibleApiKey = trimEnv(env.BIBLE_API_KEY);
  const rawSource =
    explicitSource || (bibleApiKey ? BIBLE_SOURCE_TYPES.ESV_API : '');

  const translation = trimEnv(env.BIBLE_TRANSLATION);
  const translationLabel = cleanOptionalText(env.BIBLE_TRANSLATION_LABEL, 80);
  const attribution = cleanOptionalText(env.BIBLE_ATTRIBUTION, 300);

  if (!rawSource) {
    return Object.freeze({
      isConfigured: false,
      status: BIBLE_CONFIG_STATUS.PENDING_OWNER_APPROVAL,
      sourceType: null,
      translation: null,
      translationLabel: null,
      attribution: null,
      sanity: null,
      esv: null,
      missing: Object.freeze(['BIBLE_SEARCH_SOURCE', 'BIBLE_TRANSLATION']),
      invalid: Object.freeze([]),
    });
  }

  if (rawSource === BIBLE_SOURCE_TYPES.ESV_API) {
    const missing = [];
    const invalid = [];

    if (!bibleApiKey) {
      missing.push('BIBLE_API_KEY');
    }

    const effectiveTranslation = translation || ESV_TRANSLATION_ID;
    if (!TRANSLATION_ID_PATTERN.test(effectiveTranslation)) {
      invalid.push('BIBLE_TRANSLATION');
    } else if (effectiveTranslation.toUpperCase() !== ESV_TRANSLATION_ID) {
      // The ESV API serves ESV only — refuse mismatched translation labels.
      invalid.push('BIBLE_TRANSLATION');
    }

    if (missing.length > 0 || invalid.length > 0) {
      return Object.freeze({
        isConfigured: false,
        status: BIBLE_CONFIG_STATUS.INVALID_CONFIG,
        sourceType: BIBLE_SOURCE_TYPES.ESV_API,
        translation: null,
        translationLabel: null,
        attribution: null,
        sanity: null,
        esv: null,
        missing: Object.freeze(missing),
        invalid: Object.freeze(invalid),
      });
    }

    return Object.freeze({
      isConfigured: true,
      status: BIBLE_CONFIG_STATUS.CONFIGURED,
      sourceType: BIBLE_SOURCE_TYPES.ESV_API,
      translation: ESV_TRANSLATION_ID,
      translationLabel: translationLabel || ESV_TRANSLATION_LABEL,
      attribution: attribution || ESV_DEFAULT_ATTRIBUTION,
      sanity: null,
      esv: Object.freeze({
        apiKey: bibleApiKey,
      }),
      missing: Object.freeze([]),
      invalid: Object.freeze([]),
    });
  }

  const missing = [];
  const invalid = [];

  if (!translation) {
    missing.push('BIBLE_TRANSLATION');
  } else if (!TRANSLATION_ID_PATTERN.test(translation)) {
    invalid.push('BIBLE_TRANSLATION');
  }

  if (rawSource === BIBLE_SOURCE_TYPES.SANITY) {
    const projectId = trimEnv(env.SANITY_PROJECT_ID);
    const dataset = trimEnv(env.BIBLE_SANITY_DATASET);
    const apiVersion = trimEnv(env.SANITY_API_VERSION) || BIBLE_VERSE_SEARCH_API_VERSION;
    const token = trimEnv(env.SANITY_BIBLE_READ_TOKEN) || null;

    if (!projectId) {
      missing.push('SANITY_PROJECT_ID');
    } else if (!PROJECT_ID_PATTERN.test(projectId)) {
      invalid.push('SANITY_PROJECT_ID');
    }

    if (!dataset) {
      missing.push('BIBLE_SANITY_DATASET');
    } else if (!DATASET_PATTERN.test(dataset)) {
      invalid.push('BIBLE_SANITY_DATASET');
    }

    if (!API_VERSION_PATTERN.test(apiVersion)) {
      invalid.push('SANITY_API_VERSION');
    }

    if (missing.length > 0 || invalid.length > 0) {
      return Object.freeze({
        isConfigured: false,
        status: BIBLE_CONFIG_STATUS.INVALID_CONFIG,
        sourceType: BIBLE_SOURCE_TYPES.SANITY,
        translation: invalid.includes('BIBLE_TRANSLATION') || !translation ? null : translation,
        translationLabel,
        attribution,
        sanity: null,
        esv: null,
        missing: Object.freeze(missing),
        invalid: Object.freeze(invalid),
      });
    }

    return Object.freeze({
      isConfigured: true,
      status: BIBLE_CONFIG_STATUS.CONFIGURED,
      sourceType: BIBLE_SOURCE_TYPES.SANITY,
      translation,
      translationLabel: translationLabel || translation,
      attribution,
      sanity: Object.freeze({
        projectId,
        dataset,
        apiVersion,
        token,
      }),
      esv: null,
      missing: Object.freeze([]),
      invalid: Object.freeze([]),
    });
  }

  if (rawSource === BIBLE_SOURCE_TYPES.EXTERNAL_API) {
    return Object.freeze({
      isConfigured: false,
      status: BIBLE_CONFIG_STATUS.ADAPTER_REQUIRED,
      sourceType: BIBLE_SOURCE_TYPES.EXTERNAL_API,
      translation: invalid.includes('BIBLE_TRANSLATION') || !translation ? null : translation,
      translationLabel:
        translationLabel ||
        (translation && !invalid.includes('BIBLE_TRANSLATION') ? translation : null),
      attribution,
      sanity: null,
      esv: null,
      missing: Object.freeze(missing),
      invalid: Object.freeze(invalid),
    });
  }

  return Object.freeze({
    isConfigured: false,
    status: BIBLE_CONFIG_STATUS.INVALID_CONFIG,
    sourceType: null,
    translation: null,
    translationLabel: null,
    attribution: null,
    sanity: null,
    esv: null,
    missing: Object.freeze(missing),
    invalid: Object.freeze(['BIBLE_SEARCH_SOURCE', ...invalid]),
  });
}

/**
 * Return ONLY safe, public-facing status fields suitable for HTTP responses.
 * Never exposes tokens, API keys, Sanity project IDs, or dataset names.
 */
export function getPublicBibleSearchStatus(config) {
  const active = Boolean(config?.isConfigured && config?.translation);
  return Object.freeze({
    configured: active,
    status: config?.status || BIBLE_CONFIG_STATUS.PENDING_OWNER_APPROVAL,
    sourceType: active ? config.sourceType : null,
    translation: active ? config.translation : null,
    translationLabel: active ? config.translationLabel || config.translation : null,
    attribution: active ? config.attribution || null : null,
    searchMode: 'keyword',
  });
}
