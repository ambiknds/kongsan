import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listLegacyQuizzes } from '../netlify/functions/_lib/legacy-bible-quiz.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const DEFAULT_SITE_URL = 'https://kongsan.online';
const DEFAULT_DATASET = 'production';
const DEFAULT_API_VERSION = '2024-01-01';
const PAGE_SIZE = 200;
const MAX_PAGES = 5;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROJECT_ID_PATTERN = /^[a-z0-9-]+$/i;
const DATASET_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const API_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const STATIC_PUBLIC_ROUTES = [
  '/',
  '/teachings',
  '/daily-teachings',
  '/quizzes',
  '/verse-search',
];

function parseDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function getBuildEnv() {
  const fileEnv = parseDotEnv(path.join(ROOT_DIR, '.env'));
  // Only pick explicit keys needed for sitemap generation; never log secret values.
  return {
    SITE_URL: process.env.SITE_URL || fileEnv.SITE_URL || '',
    VITE_SITE_URL: process.env.VITE_SITE_URL || fileEnv.VITE_SITE_URL || '',
    VITE_SANITY_PROJECT_ID:
      process.env.VITE_SANITY_PROJECT_ID || fileEnv.VITE_SANITY_PROJECT_ID || '',
    VITE_SANITY_DATASET:
      process.env.VITE_SANITY_DATASET || fileEnv.VITE_SANITY_DATASET || DEFAULT_DATASET,
    VITE_SANITY_API_VERSION:
      process.env.VITE_SANITY_API_VERSION ||
      fileEnv.VITE_SANITY_API_VERSION ||
      DEFAULT_API_VERSION,
    SANITY_PROJECT_ID: process.env.SANITY_PROJECT_ID || fileEnv.SANITY_PROJECT_ID || '',
    SANITY_QUIZ_DATASET: process.env.SANITY_QUIZ_DATASET || fileEnv.SANITY_QUIZ_DATASET || '',
    SANITY_API_VERSION:
      process.env.SANITY_API_VERSION || fileEnv.SANITY_API_VERSION || DEFAULT_API_VERSION,
    SANITY_API_READ_TOKEN:
      process.env.SANITY_API_READ_TOKEN || fileEnv.SANITY_API_READ_TOKEN || '',
  };
}

function resolveSiteUrl(env) {
  const candidate = (env.SITE_URL || env.VITE_SITE_URL || DEFAULT_SITE_URL).trim();
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Unsupported protocol');
    }
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    console.warn(
      `[sitemap] Invalid SITE_URL/VITE_SITE_URL value; falling back to ${DEFAULT_SITE_URL}.`
    );
    return DEFAULT_SITE_URL;
  }
}

function isValidSlug(slug) {
  return typeof slug === 'string' && slug.length > 0 && slug.length <= 96 && SLUG_PATTERN.test(slug);
}

function normalizeLastMod(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString();
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

async function fetchPublishedSanitySlugs({
  projectId,
  dataset,
  apiVersion,
  docType,
  extraFilter = '',
  token = '',
}) {
  if (
    !PROJECT_ID_PATTERN.test(projectId) ||
    !DATASET_PATTERN.test(dataset) ||
    !API_VERSION_PATTERN.test(apiVersion)
  ) {
    return [];
  }

  const host = token ? `${projectId}.api.sanity.io` : `${projectId}.apicdn.sanity.io`;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const entries = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const start = page * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    const filter = [
      `_type == "${docType}"`,
      'defined(slug.current)',
      '!(_id in path("drafts.**"))',
      extraFilter,
    ]
      .filter(Boolean)
      .join(' && ');

    const query = `{"items":*[${filter}]|order(publishedAt desc,_id asc)[${start}...${end}]{"slug":slug.current,publishedAt,_updatedAt},"total":count(*[${filter}])}`;
    const url = `https://${host}/v${apiVersion}/data/query/${dataset}?perspective=published&query=${encodeURIComponent(query)}`;

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw new Error(`Sanity returned HTTP ${response.status} for ${docType}`);
    }

    const payload = await response.json();
    const items = Array.isArray(payload?.result?.items) ? payload.result.items : [];
    const total = Number.isInteger(payload?.result?.total) ? payload.result.total : items.length;

    for (const item of items) {
      if (!isValidSlug(item?.slug)) continue;
      entries.push({
        slug: item.slug,
        lastmod: normalizeLastMod(item._updatedAt || item.publishedAt),
      });
    }

    if (end >= total || items.length < PAGE_SIZE) {
      break;
    }
  }

  return entries;
}

function buildSitemapXml(entries) {
  const urlNodes = entries.map((entry) => {
    const loc = `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>`;
    if (!entry.lastmod) {
      return `${loc}\n  </url>`;
    }
    return `${loc}\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes.join('\n')}\n</urlset>\n`;
}

function buildRobotsTxt(siteUrl) {
  return `User-agent: *\nAllow: /\nDisallow: /.netlify/functions/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

function updateDistIndexSiteUrl(siteUrl) {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath) || siteUrl === DEFAULT_SITE_URL) return;
  const html = fs.readFileSync(indexPath, 'utf8');
  const updated = html.replaceAll(DEFAULT_SITE_URL, siteUrl);
  if (updated !== html) {
    fs.writeFileSync(indexPath, updated, 'utf8');
  }
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory does not exist. Run vite build first.');
  }

  const env = getBuildEnv();
  const siteUrl = resolveSiteUrl(env);
  const seen = new Set();
  const entries = [];

  const addEntry = (routePath, lastmod = '') => {
    const loc = `${siteUrl}${routePath}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push({ loc, lastmod });
  };

  for (const route of STATIC_PUBLIC_ROUTES) {
    addEntry(route);
  }

  if (env.VITE_SANITY_PROJECT_ID) {
    try {
      const teachings = await fetchPublishedSanitySlugs({
        projectId: env.VITE_SANITY_PROJECT_ID,
        dataset: env.VITE_SANITY_DATASET,
        apiVersion: env.VITE_SANITY_API_VERSION,
        docType: 'teaching',
      });
      for (const teaching of teachings) {
        addEntry(`/teaching/${teaching.slug}`, teaching.lastmod);
      }
      console.log(`[sitemap] Added ${teachings.length} published teaching URLs.`);
    } catch (err) {
      console.warn(
        `[sitemap] Could not fetch published teaching slugs (${err?.message || 'unknown error'}). Continuing with static routes.`
      );
    }
  } else {
    console.warn('[sitemap] VITE_SANITY_PROJECT_ID is unset; teaching URLs skipped.');
  }

  const hasPrivateQuizConfig = Boolean(
    env.SANITY_PROJECT_ID && env.SANITY_QUIZ_DATASET && env.SANITY_API_READ_TOKEN
  );
  if (hasPrivateQuizConfig) {
    try {
      const quizzes = await fetchPublishedSanitySlugs({
        projectId: env.SANITY_PROJECT_ID,
        dataset: env.SANITY_QUIZ_DATASET,
        apiVersion: env.SANITY_API_VERSION,
        docType: 'quiz',
        extraFilter: 'count(questions) > 0',
        token: env.SANITY_API_READ_TOKEN,
      });
      for (const quiz of quizzes) {
        addEntry(`/quiz/${quiz.slug}`, quiz.lastmod);
      }
      console.log(`[sitemap] Added ${quizzes.length} published quiz URLs from private dataset.`);
    } catch (err) {
      console.warn(
        `[sitemap] Could not fetch published quiz slugs (${err?.message || 'unknown error'}). Continuing without private quiz URLs.`
      );
    }
  } else {
    const legacyList = listLegacyQuizzes({ page: 1, pageSize: 50 });
    const legacyItems = Array.isArray(legacyList?.items) ? legacyList.items : [];
    let added = 0;
    for (const quiz of legacyItems) {
      if (!isValidSlug(quiz?.slug)) continue;
      addEntry(`/quiz/${quiz.slug}`);
      added += 1;
    }
    console.log(`[sitemap] Added ${added} public quiz URLs.`);
  }

  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), buildSitemapXml(entries), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), buildRobotsTxt(siteUrl), 'utf8');
  updateDistIndexSiteUrl(siteUrl);

  console.log(`[sitemap] Wrote dist/sitemap.xml (${entries.length} URLs) and dist/robots.txt for ${siteUrl}.`);
}

main().catch((err) => {
  console.error('[sitemap] Failed:', err?.message || err);
  process.exit(1);
});
