import imageUrlBuilder from '@sanity/image-url';
import { client } from './client.js';

/**
 * Named image sizing presets matching Kongsan content surfaces.
 */
export const IMAGE_PRESETS = Object.freeze({
  teachingCard: Object.freeze({ width: 640, height: 360, fit: 'crop', quality: 80 }),
  teachingHero: Object.freeze({ width: 1200, height: 675, fit: 'crop', quality: 85 }),
  teachingInline: Object.freeze({ width: 960, fit: 'max', quality: 82 }),
  dailyTeachingCard: Object.freeze({ width: 640, height: 480, fit: 'crop', quality: 80 }),
  quizCard: Object.freeze({ width: 640, height: 400, fit: 'crop', quality: 80 }),
  quizHero: Object.freeze({ width: 1200, height: 600, fit: 'crop', quality: 85 }),
  ogImage: Object.freeze({ width: 1200, height: 630, fit: 'crop', quality: 80 }),
});

const ASSET_REF_DIMENSIONS_PATTERN = /^image-[a-z0-9]+-(\d+)x(\d+)-[a-z0-9]+$/i;
const VALID_FIT_MODES = new Set(['clip', 'crop', 'fill', 'fillmax', 'max', 'scale', 'min']);

function isPositiveInt(value) {
  return Number.isInteger(value) && value > 0;
}

function clampInt(value, min, max) {
  if (!Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function hasImageAsset(source) {
  if (!source || typeof source !== 'object') return false;
  const asset = source.asset;
  if (!asset) return false;
  if (typeof asset === 'string') return asset.trim().length > 0;
  return Boolean(asset._ref || asset._id || asset.url);
}

/**
 * Extract pixel dimensions from expanded asset metadata or an asset `_ref` / `_id`.
 */
export function getImageDimensions(source) {
  if (!source || typeof source !== 'object') return null;

  const metaDims = source.asset?.metadata?.dimensions;
  if (
    metaDims &&
    Number.isFinite(metaDims.width) &&
    metaDims.width > 0 &&
    Number.isFinite(metaDims.height) &&
    metaDims.height > 0
  ) {
    return {
      width: Math.round(metaDims.width),
      height: Math.round(metaDims.height),
      aspectRatio: metaDims.aspectRatio || metaDims.width / metaDims.height,
    };
  }

  const ref = source.asset?._ref || source.asset?._id || '';
  const match = typeof ref === 'string' ? ASSET_REF_DIMENSIONS_PATTERN.exec(ref) : null;
  if (match) {
    const width = Number.parseInt(match[1], 10);
    const height = Number.parseInt(match[2], 10);
    if (width > 0 && height > 0) {
      return { width, height, aspectRatio: width / height };
    }
  }

  return null;
}

/**
 * Extract Low-Quality Image Placeholder (base64 data URI) when queried.
 */
export function getImageLqip(source) {
  const lqip = source?.asset?.metadata?.lqip;
  return typeof lqip === 'string' && lqip.startsWith('data:image/') ? lqip : null;
}

/**
 * Resolve accessible alt text from an image object (e.g., `imageUrl.alt`)
 * or an explicit fallback (e.g., `dailyTeaching.imageAlt`).
 */
export function getImageAlt(source, fallbackAlt = '') {
  if (typeof source?.alt === 'string' && source.alt.trim()) {
    return source.alt.trim();
  }
  if (typeof fallbackAlt === 'string' && fallbackAlt.trim()) {
    return fallbackAlt.trim();
  }
  return '';
}

/**
 * Create reusable image URL helpers bound to a given Sanity client or config.
 */
export function createImageHelpers(clientOrConfig) {
  const builder = clientOrConfig ? imageUrlBuilder(clientOrConfig) : null;

  function urlFor(source) {
    if (!builder || !hasImageAsset(source)) {
      return null;
    }
    return builder.image(source);
  }

  function buildImageUrl(source, options = {}) {
    const imageBuilder = urlFor(source);
    if (!imageBuilder) return null;

    const {
      width,
      height,
      fit,
      quality,
      auto = 'format',
      dpr,
      blur,
    } = options;

    let current = imageBuilder;

    const hasWidth = isPositiveInt(width);
    const hasHeight = isPositiveInt(height);
    if (hasWidth) current = current.width(width);
    if (hasHeight) current = current.height(height);

    const resolvedFit = fit || (hasWidth && hasHeight ? 'crop' : 'max');
    if (VALID_FIT_MODES.has(resolvedFit)) {
      current = current.fit(resolvedFit);
    }

    if (auto === 'format') {
      current = current.auto('format');
    }

    if (quality !== undefined) {
      const clampedQuality = clampInt(quality, 1, 100);
      if (clampedQuality !== null) current = current.quality(clampedQuality);
    }

    if (dpr !== undefined) {
      const clampedDpr = clampInt(dpr, 1, 3);
      if (clampedDpr !== null) current = current.dpr(clampedDpr);
    }

    if (blur !== undefined) {
      const clampedBlur = clampInt(blur, 1, 100);
      if (clampedBlur !== null) current = current.blur(clampedBlur);
    }

    return current.url();
  }

  function buildPresetImageUrl(source, presetName, overrides = {}) {
    const preset = IMAGE_PRESETS[presetName];
    if (!preset) return buildImageUrl(source, overrides);
    return buildImageUrl(source, { ...preset, ...overrides });
  }

  function buildResponsiveImageProps(source, options = {}) {
    if (!hasImageAsset(source) || !builder) return null;

    const {
      widths = [400, 800, 1200],
      aspectRatio,
      fit = aspectRatio ? 'crop' : 'max',
      sizes = '100vw',
      alt = '',
      quality = 80,
      priority = false,
    } = options;

    const validWidths = Array.from(
      new Set(widths.filter((w) => isPositiveInt(w)).sort((a, b) => a - b))
    );
    if (validWidths.length === 0) return null;

    const hasAspectRatio = Number.isFinite(aspectRatio) && aspectRatio > 0;
    const srcSetParts = [];
    for (const width of validWidths) {
      const height = hasAspectRatio ? Math.round(width / aspectRatio) : undefined;
      const url = buildImageUrl(source, { width, height, fit, quality });
      if (url) srcSetParts.push(`${url} ${width}w`);
    }

    if (srcSetParts.length === 0) return null;

    const defaultWidth = validWidths[validWidths.length - 1];
    const defaultHeight = hasAspectRatio
      ? Math.round(defaultWidth / aspectRatio)
      : getImageDimensions(source)
        ? Math.round(defaultWidth / getImageDimensions(source).aspectRatio)
        : undefined;

    const src = buildImageUrl(source, {
      width: defaultWidth,
      height: hasAspectRatio ? defaultHeight : undefined,
      fit,
      quality,
    });

    if (!src) return null;

    return {
      src,
      srcSet: srcSetParts.join(', '),
      sizes,
      alt: getImageAlt(source, alt),
      width: defaultWidth,
      height: defaultHeight,
      lqip: getImageLqip(source),
      loading: priority ? 'eager' : 'lazy',
      decoding: 'async',
    };
  }

  return {
    urlFor,
    buildImageUrl,
    buildPresetImageUrl,
    buildResponsiveImageProps,
  };
}

const defaultHelpers = createImageHelpers(client);

export const urlFor = defaultHelpers.urlFor;
export const buildImageUrl = defaultHelpers.buildImageUrl;
export const buildPresetImageUrl = defaultHelpers.buildPresetImageUrl;
export const buildResponsiveImageProps = defaultHelpers.buildResponsiveImageProps;
