/**
 * Lightweight client-side head metadata helper for Kongsan's Vite + React Router SPA.
 *
 * Manages <title>, meta description, robots, canonical URL, Open Graph, Twitter
 * card tags, and accurate JSON-LD structured data tagged with
 * `data-kongsan-seo="true"`, restoring neutral site defaults on route exit so
 * subsequent pages never inherit stale metadata or duplicate tags.
 *
 * Note: Because this is a client-rendered Vite SPA without SSR, JavaScript-executing
 * crawlers and browsers see updated metadata, while non-JS scrapers receive the
 * static defaults from `index.html`.
 */

import { buildPresetImageUrl, getImageAlt } from './sanity';

const SEO_ATTR = 'data-kongsan-seo';
const DEFAULT_SITE_NAME = 'Kongsan';
const DEFAULT_TITLE = 'Kongsan — Bible Teachings, Quizzes & Verse Search';
const DEFAULT_DESCRIPTION =
  'Read Bible teachings and daily short devotionals, test your knowledge with public Bible quizzes, and search Bible verses on Kongsan.';
const DEFAULT_OG_IMAGE_PATH = '/og-default.png';
const DEFAULT_OG_IMAGE_ALT =
  'Kongsan — Bible teachings, daily short devotionals, public Bible quizzes, and verse search';
const MAX_DESCRIPTION_LENGTH = 160;

/**
 * Read only the explicit public-safe `VITE_SITE_URL` env var.
 * Never access bare `import.meta.env` (Vite bundles every `VITE_*` key if referenced bare).
 */
function getConfiguredSiteUrl() {
  try {
    const raw = import.meta.env.VITE_SITE_URL;
    if (typeof raw !== 'string' || !raw.trim()) return '';
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function resolveSiteOrigin(origin) {
  if (typeof origin === 'string' && origin.trim()) {
    try {
      const parsed = new URL(origin.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin.replace(/\/+$/, '');
      }
    } catch {
      return '';
    }
  }

  const configured = getConfiguredSiteUrl();
  if (configured) return configured;

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  return '';
}

export function buildSeoTitle(rawTitle, siteName = DEFAULT_SITE_NAME) {
  const cleaned = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  if (!cleaned) return siteName;
  if (cleaned.toLowerCase().includes(siteName.toLowerCase())) {
    return cleaned;
  }
  return `${cleaned} | ${siteName}`;
}

export function buildCanonicalUrl(pathname, origin) {
  const resolvedOrigin = resolveSiteOrigin(origin);
  if (!resolvedOrigin) return '';
  const safePath =
    typeof pathname === 'string' && pathname.startsWith('/')
      ? pathname
      : `/${pathname || ''}`;
  return `${resolvedOrigin}${safePath}`;
}

export function buildDefaultOgImageUrl(origin) {
  return buildCanonicalUrl(DEFAULT_OG_IMAGE_PATH, origin);
}

function normalizeDescription(value, fallback = '') {
  const candidate =
    typeof value === 'string' && value.trim()
      ? value
      : typeof fallback === 'string'
        ? fallback
        : '';
  const collapsed = candidate.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= MAX_DESCRIPTION_LENGTH) {
    return collapsed;
  }
  const sliced = collapsed.slice(0, MAX_DESCRIPTION_LENGTH - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced;
  return `${trimmed.replace(/[,;:\-–—\s]+$/, '')}…`;
}

function normalizePublishedTime(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

function safeJsonLdStringify(data) {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

export function buildWebSiteJsonLd({ origin, description = DEFAULT_DESCRIPTION } = {}) {
  const siteUrl = resolveSiteOrigin(origin);
  if (!siteUrl) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: DEFAULT_SITE_NAME,
    url: `${siteUrl}/`,
    description: normalizeDescription(description, DEFAULT_DESCRIPTION),
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/verse-search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(items = [], { origin } = {}) {
  const siteUrl = resolveSiteOrigin(origin);
  if (!siteUrl || !Array.isArray(items) || items.length === 0) return null;

  const list = items
    .map((item, index) => {
      const name = typeof item?.name === 'string' ? item.name.trim() : '';
      const path = typeof item?.path === 'string' ? item.path.trim() : '';
      if (!name || !path) return null;
      return {
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: buildCanonicalUrl(path, siteUrl),
      };
    })
    .filter(Boolean);

  if (list.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: list,
  };
}

export function buildArticleJsonLd(teaching, { origin } = {}) {
  if (!teaching || typeof teaching !== 'object') return null;
  const siteUrl = resolveSiteOrigin(origin);
  const slug = typeof teaching.slug === 'string' ? teaching.slug.trim() : '';
  const headline = typeof teaching.title === 'string' ? teaching.title.trim() : '';
  if (!siteUrl || !slug || !headline) return null;

  const url = buildCanonicalUrl(`/teaching/${slug}`, siteUrl);
  const description = normalizeDescription(teaching.seo?.description, teaching.description);
  const datePublished = normalizePublishedTime(teaching.publishedAt);
  const imageUrl = teaching.imageUrl
    ? buildPresetImageUrl(teaching.imageUrl, 'ogImage') || ''
    : '';
  const authorName = typeof teaching.author === 'string' ? teaching.author.trim() : '';

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    isPartOf: {
      '@type': 'WebSite',
      name: DEFAULT_SITE_NAME,
      url: `${siteUrl}/`,
    },
  };

  if (description) schema.description = description;
  if (imageUrl) schema.image = imageUrl;
  if (datePublished) schema.datePublished = datePublished;
  // Include author name only when present in Sanity; never invent credentials or URLs.
  if (authorName) {
    schema.author = {
      '@type': 'Person',
      name: authorName,
    };
  }

  return schema;
}

export function buildTeachingSeoData(teaching, { origin } = {}) {
  if (!teaching || typeof teaching !== 'object') {
    return {
      title: buildSeoTitle('Teaching Not Found'),
      description: 'The requested teaching could not be found or is not currently published.',
      canonicalUrl: '',
      ogType: 'website',
      ogImageUrl: '',
      ogImageAlt: '',
      ogImageWidth: null,
      ogImageHeight: null,
      publishedTime: '',
      noindex: true,
      jsonLd: null,
    };
  }

  const rawTitle = teaching.seo?.title || teaching.title || '';
  const description = normalizeDescription(teaching.seo?.description, teaching.description);
  const slug =
    typeof teaching.slug === 'string' && teaching.slug.trim()
      ? teaching.slug.trim()
      : '';
  const canonicalUrl = slug ? buildCanonicalUrl(`/teaching/${slug}`, origin) : '';
  const customImageUrl = teaching.imageUrl
    ? buildPresetImageUrl(teaching.imageUrl, 'ogImage') || ''
    : '';
  const ogImageUrl = customImageUrl || buildDefaultOgImageUrl(origin);
  const ogImageAlt = customImageUrl
    ? getImageAlt(teaching.imageUrl, teaching.title || '')
    : ogImageUrl
      ? DEFAULT_OG_IMAGE_ALT
      : '';

  const articleJsonLd = buildArticleJsonLd(teaching, { origin });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Teachings', path: '/teachings' },
      ...(teaching.title && slug ? [{ name: teaching.title, path: `/teaching/${slug}` }] : []),
    ],
    { origin }
  );
  const jsonLd = [articleJsonLd, breadcrumbJsonLd].filter(Boolean);

  return {
    title: buildSeoTitle(rawTitle),
    description,
    canonicalUrl,
    ogType: 'article',
    ogImageUrl,
    ogImageAlt,
    ogImageWidth: ogImageUrl ? 1200 : null,
    ogImageHeight: ogImageUrl ? 630 : null,
    publishedTime: normalizePublishedTime(teaching.publishedAt),
    noindex: false,
    jsonLd: jsonLd.length > 0 ? jsonLd : null,
  };
}

export function buildQuizSeoData(quiz, { origin } = {}) {
  if (!quiz || typeof quiz !== 'object') {
    return {
      title: buildSeoTitle('Quiz Not Found'),
      description: 'The requested Bible quiz could not be found or is not currently published.',
      canonicalUrl: '',
      ogType: 'website',
      ogImageUrl: '',
      ogImageAlt: '',
      ogImageWidth: null,
      ogImageHeight: null,
      publishedTime: '',
      noindex: true,
      jsonLd: null,
    };
  }

  const rawTitle = quiz.title || '';
  const description = normalizeDescription(
    quiz.description,
    'Test your Bible knowledge with this public quiz from Kongsan.'
  );
  const slug = typeof quiz.slug === 'string' && quiz.slug.trim() ? quiz.slug.trim() : '';
  const canonicalUrl = slug ? buildCanonicalUrl(`/quiz/${slug}`, origin) : '';
  const customImageUrl =
    typeof quiz.image?.src === 'string' && quiz.image.src.trim()
      ? quiz.image.src.trim()
      : quiz.image
        ? buildPresetImageUrl(quiz.image, 'ogImage') || ''
        : '';
  const ogImageUrl = customImageUrl || buildDefaultOgImageUrl(origin);
  const ogImageAlt = customImageUrl
    ? typeof quiz.image?.alt === 'string' && quiz.image.alt.trim()
      ? quiz.image.alt.trim()
      : getImageAlt(quiz.image, quiz.title || '')
    : ogImageUrl
      ? DEFAULT_OG_IMAGE_ALT
      : '';

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Quizzes', path: '/quizzes' },
      ...(quiz.title && slug ? [{ name: quiz.title, path: `/quiz/${slug}` }] : []),
    ],
    { origin }
  );

  return {
    title: buildSeoTitle(rawTitle),
    description,
    canonicalUrl,
    ogType: 'website',
    ogImageUrl,
    ogImageAlt,
    ogImageWidth: customImageUrl ? (quiz.image?.width || 1200) : ogImageUrl ? 1200 : null,
    ogImageHeight: customImageUrl ? (quiz.image?.height || 630) : ogImageUrl ? 630 : null,
    publishedTime: '',
    noindex: false,
    jsonLd: breadcrumbJsonLd,
  };
}

function removeManagedSeoTags(doc) {
  const existing = doc.head.querySelectorAll(`[${SEO_ATTR}="true"]`);
  existing.forEach((node) => node.remove());
}

function appendMeta(doc, attribute, key, content) {
  if (!content && content !== 0) return;
  const meta = doc.createElement('meta');
  meta.setAttribute(attribute, key);
  meta.setAttribute('content', String(content));
  meta.setAttribute(SEO_ATTR, 'true');
  doc.head.appendChild(meta);
}

function appendCanonical(doc, href) {
  if (!href) return;
  const link = doc.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  link.setAttribute(SEO_ATTR, 'true');
  doc.head.appendChild(link);
}

function appendJsonLd(doc, data) {
  if (!data) return;
  const entries = Array.isArray(data) ? data.filter(Boolean) : [data];
  for (const entry of entries) {
    const script = doc.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute(SEO_ATTR, 'true');
    script.textContent = safeJsonLdStringify(entry);
    doc.head.appendChild(script);
  }
}

export function applyPageSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  canonicalUrl = '',
  ogType = 'website',
  ogImageUrl,
  ogImageAlt,
  ogImageWidth = null,
  ogImageHeight = null,
  publishedTime = '',
  noindex = false,
  jsonLd = null,
} = {}) {
  if (typeof document === 'undefined' || !document.head) return;

  removeManagedSeoTags(document);

  const safeTitle = buildSeoTitle(title);
  document.title = safeTitle;

  const cleanDescription = normalizeDescription(description);
  appendMeta(document, 'name', 'description', cleanDescription);

  if (noindex) {
    appendMeta(document, 'name', 'robots', 'noindex');
  }

  appendCanonical(document, canonicalUrl);

  const resolvedOgImageUrl =
    ogImageUrl === ''
      ? ''
      : typeof ogImageUrl === 'string' && ogImageUrl.trim()
        ? ogImageUrl.trim()
        : noindex
          ? ''
          : buildDefaultOgImageUrl();
  const resolvedOgImageAlt = resolvedOgImageUrl
    ? ogImageAlt || DEFAULT_OG_IMAGE_ALT
    : '';
  const resolvedWidth = resolvedOgImageUrl
    ? ogImageWidth ?? (resolvedOgImageUrl.endsWith(DEFAULT_OG_IMAGE_PATH) ? 1200 : null)
    : null;
  const resolvedHeight = resolvedOgImageUrl
    ? ogImageHeight ?? (resolvedOgImageUrl.endsWith(DEFAULT_OG_IMAGE_PATH) ? 630 : null)
    : null;

  appendMeta(document, 'property', 'og:site_name', DEFAULT_SITE_NAME);
  appendMeta(document, 'property', 'og:type', ogType);
  appendMeta(document, 'property', 'og:title', safeTitle);
  appendMeta(document, 'property', 'og:description', cleanDescription);
  appendMeta(document, 'property', 'og:url', canonicalUrl);
  appendMeta(document, 'property', 'og:image', resolvedOgImageUrl);
  if (resolvedWidth) {
    appendMeta(document, 'property', 'og:image:width', resolvedWidth);
  }
  if (resolvedHeight) {
    appendMeta(document, 'property', 'og:image:height', resolvedHeight);
  }
  if (resolvedOgImageUrl && resolvedOgImageAlt) {
    appendMeta(document, 'property', 'og:image:alt', resolvedOgImageAlt);
  }
  if (ogType === 'article' && publishedTime) {
    appendMeta(document, 'property', 'article:published_time', publishedTime);
  }

  appendMeta(
    document,
    'name',
    'twitter:card',
    resolvedOgImageUrl ? 'summary_large_image' : 'summary'
  );
  appendMeta(document, 'name', 'twitter:title', safeTitle);
  appendMeta(document, 'name', 'twitter:description', cleanDescription);
  appendMeta(document, 'name', 'twitter:image', resolvedOgImageUrl);

  appendJsonLd(document, jsonLd);
}

export function resetPageSeo() {
  if (typeof document === 'undefined' || !document.head) return;
  applyPageSeo({
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    canonicalUrl: '',
    ogType: 'website',
  });
}
