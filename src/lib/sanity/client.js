import { createClient } from '@sanity/client';
import {
  sanityConfig,
  isSanityConfigured,
  validatePublicSanityConfig,
} from './config.js';
import { ERROR_CODES, SanityDataError } from './result.js';

/**
 * Create a browser-safe, tokenless, read-only Sanity client (Option A).
 *
 * - Always uses `useCdn: true` and `perspective: 'published'`.
 * - Never sends credentials or cookies.
 * - Explicitly refuses any token option so privileged tokens cannot
 *   accidentally be wired into browser code.
 */
export function createPublicSanityClient(rawConfig = sanityConfig) {
  if (rawConfig && typeof rawConfig === 'object' && 'token' in rawConfig && rawConfig.token) {
    throw new SanityDataError(
      'Tokens are forbidden in the browser-safe Sanity client. Use a server-side Netlify Function instead.',
      { code: ERROR_CODES.INVALID_INPUT }
    );
  }

  const validated = validatePublicSanityConfig(rawConfig);
  if (!validated.isConfigured || !validated.isValid) {
    return null;
  }

  return createClient({
    projectId: validated.projectId,
    dataset: validated.dataset,
    apiVersion: validated.apiVersion,
    useCdn: true,
    perspective: 'published',
  });
}

export const client = isSanityConfigured ? createPublicSanityClient(sanityConfig) : null;
export { isSanityConfigured, sanityConfig };
