# 05 — Public Teaching Listing and Detail Pages

**Phase:** Phase 5 — Public `/teachings` and `/teaching/:slug` Experience  
**Status:** Implemented & verified locally (lint, build, secret scan, live Sanity queries, SSR/component tests, and Vite preview HTTP smoke checks passed; interactive Chrome DevTools visual check blocked — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [04-homepage.md](./04-homepage.md)

---

## 1. Goal and Scope

Implement the complete public teaching listing (`/teachings`) and teaching detail (`/teaching/:slug`) experience in Kongsan's existing **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** application, reusing and updating the existing `TeachingCard` and `TeachingDetail` components instead of duplicating them.

Kongsan contains teaching posts only — no separate blog system, courses, learner accounts, comments, or login flows are added.

### Included in This Phase
1. Install `@portabletext/react@6.2.0` (latest release supporting React 18 `^18.2 || ^19` and Node 22).
2. Enhance teaching list GROQ query/fetcher (`src/lib/sanity/queries/teaching.js`, `src/lib/sanity/fetchers.js`, `src/lib/sanity/validators.js`) with safe parameterized `$search` matching so search works cleanly across paginated results without fetching `content`/`body`.
3. Add a lightweight, dependency-free DOM SEO helper (`src/lib/seo.js`) for page title, meta description, canonical URL, Open Graph metadata, Twitter card metadata, and `noindex` on not-found teaching pages (with cleanup on unmount/route change).
4. Add focused reusable teaching detail components:
   - `src/components/teaching/YouTubeEmbed.jsx` (validates supported YouTube URLs only, extracts 11-char ID, renders responsive `aspect-video` `youtube-nocookie.com` iframe with accessible `title` and `strict-origin-when-cross-origin` referrer policy, rejects iframe HTML).
   - `src/components/teaching/TeachingPortableText.jsx` (stable module-scope `@portabletext/react` component map supporting headings `h2`–`h4` + downgraded `h1`, paragraphs, bold, italic, underline, code, bullet & numbered lists, blockquotes, safe links, inline Bible reference annotations, inline `teachingImage` blocks, and structured `scriptureQuote` blocks).
5. Update `src/components/home/TeachingCard.jsx`:
   - Preserve default `variant="overlay"` so the homepage (`Home.jsx`) remains visually matched to `design/homepage.png`.
   - Add `variant="listing"` for `/teachings` and related teachings on `/teaching/:slug`, showing the crisp unobstructed featured image, category, publication date, title, excerpt, optional author, and tags when available.
6. Update `src/pages/Teachings.jsx`:
   - Use Phase 3 `fetchPublishedTeachings` (published-only, never drafts, no body over-fetching).
   - Clean URL-synced search (`?q=`), category filter (`?category=`), and active tag filter (`?tag=`) with accessible labels and clear-filters control.
   - Server-side `Load more teachings` pagination (`pageSize: 9`) with remaining count and non-destructive error/retry handling.
   - Distinct loading, empty (no published teachings vs. no matches for filters), and error (with Retry) states.
   - Page SEO metadata (`Teachings | Kongsan`, description, canonical, OG tags).
7. Update `src/pages/TeachingDetail.jsx`:
   - Use Phase 3 `fetchTeachingBySlug` (published-only, validates slug, never exposes drafts).
   - Display back-to-teachings link, optional category/tags linking into `/teachings` filters, `<h1>` title, formatted publication date, optional author (no stray separator or invented credentials), excerpt, natural-ratio responsive featured image, optional validated `YouTubeEmbed`, complete Portable Text `body` (with full legacy plain-text `content` fallback for the 4 existing live teachings), readable line width (`max-w-[68ch]`) and generous line height (`leading-[1.75]`), optional related Bible verses, and optional related teachings (reusing `TeachingCard variant="listing"`).
   - Distinct loading, not-found (for missing, malformed, or draft/unpublished slugs, with `noindex`), and error (with Retry) states.
   - Page SEO metadata from `seo.title`/`title`, `seo.description`/`description`, canonical `/teaching/:slug`, Open Graph `article` tags, and featured `og:image` (`1200x630`).

### Explicitly Out of Scope
- Migrating to Next.js or TypeScript.
- Creating a separate `/blog` system or changing the existing `/teachings` and `/teaching/:slug` route paths.
- Adding authentication, Clerk, learner progress, comments, or analytics.
- Building Bible verse search backend or modifying quiz pages.
- Editing Sanity Studio schemas or modifying live Sanity documents.
- Inventing author credentials, publisher identity, or organization contact/legal details.
- Adding dynamic server-side SSR/prerendering for crawlers that do not execute JavaScript (documented as a known Vite SPA limitation).

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full 685 lines — Vite + React + JS + Netlify preserved per repo structure and user request).
- Previous phase reports: `prompts/00-repository-audit.md`, `prompts/01-foundation-and-cleanup.md`, `prompts/02-sanity-studio-and-schemas.md`, `prompts/03-sanity-data-access.md`, `prompts/04-homepage.md`.
- `sanity-best-practices` skill + `references/portable-text.md`, `references/image.md`, `references/groq.md`, `references/seo.md`.
- `portable-text-serialization` skill + `rules/react.md` (module-scope stable `components` object, `onMissingComponent`, safe annotations/custom blocks).
- `seo-aeo-best-practices` skill + `references/technical-seo.md` (title, description, canonical, Open Graph).
- Sanity Studio schemas: `sanity-studio/schemaTypes/documents/teaching.js`, `blocks/teaching-image.js`, `blocks/scripture-quote.js`, `objects/bible-reference.js`, `objects/seo.js`, `shared/youtube.js`.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router, not Next.js).

---

## 3. Existing Code and Live Sanity Data Inspected

- `src/pages/Teachings.jsx`: previously ran inline GROQ over-fetching `content`, collapsed errors into the empty state, had no pagination, no `<label>` on inputs, no tags display, and no URL-synced filter state.
- `src/pages/TeachingDetail.jsx`: previously ran inline GROQ, rendered plain-text `content` only (no Portable Text), used inactive Tailwind classes (`aspect-w-16 aspect-h-9`, `prose prose-lg`), had commented-out category & description, unguarded `format(new Date(...))`, no YouTube embed, no related verses/teachings, no back link, no error state, and only set `document.title`.
- `src/components/home/TeachingCard.jsx`: overlay card matching `design/homepage.png` (`h-48`, dark bottom scrim, responsive Sanity image, dual string/`{ current }` slug support); did not render `tags` or offer a clean unobstructed listing layout.
- `src/lib/sanity/queries/teaching.js` & `fetchers.js`: already provide `TEACHING_CARD_PROJECTION`, `TEACHING_DETAIL_PROJECTION` (including `body[]` expansion, legacy `content`, `videoUrl`/`videoTitle`/`videoDescription`, `tags`, `relatedVerses`, `relatedTeachings` excluding self and drafts, `seo`), `fetchPublishedTeachings`, and `fetchTeachingBySlug`.
- `src/lib/sanity/validators.js`: already provides `extractYouTubeVideoId`, `getSafeYouTubeEmbedUrl`, `getSafeHref`, `formatBibleReference`, `TEACHING_CATEGORIES`, `normalizeSlug`, `normalizeTag`, `normalizeTeachingCategory`.
- Live Sanity `s1n51hwm/production` (`perspective=published`):
  - **4** published `teaching` documents (all currently use legacy plain-text `content` 1,065–4,313 chars, `hasBody: false`, `hasAlt: false`, `videoUrl: null`, `tags: null`, `relatedVerses: null`, `relatedTeachings: null`, `seo: null`).
  - Banner images are `1200x550` (`aspectRatio ~2.18`), so `TeachingDetail` preserves natural aspect ratio with `fit: 'max'` to avoid clipping text/logos at the edges.
  - Categories currently in live data: `Grace` (2), `Spiritual Growth` (2).
  - Package check: `@portabletext/react@8.0.3` requires React 19; **`@portabletext/react@6.2.0`** is the newest version supporting React 18 (`^18.2 || ^19`) and Node 22.

---

## 4. Decisions and Assumptions

1. **Preserve `/teachings` and `/teaching/:slug`:** Matches existing `App.jsx` routes and links from `Home.jsx`, `DailyTeachingCard.jsx`, `Header.jsx`, and `TeachingCard.jsx`.
2. **Use `@portabletext/react@6.2.0` (not v8):** Required for compatibility with the project's React `18.3.1` peer dependency.
3. **Update `TeachingCard.jsx` in place with `variant` prop:** `variant="overlay"` (default) keeps `Home.jsx` visually faithful to `design/homepage.png`, while `variant="listing"` gives `/teachings` and related teachings crisp unobstructed images and room for category, date, excerpt, author, and tags.
4. **Support both Portable Text `body` and legacy `content`:** All 4 live teachings currently store plain-text `content`. Rendering `body` via `@portabletext/react` when non-empty and falling back cleanly to paragraph-split plain-text `content` ensures zero content loss before migration.
5. **Parameterized server-side listing search:** With 4 live posts today (and growing later), adding optional `search` (`$search` parameter with `match`) to `buildTeachingsListQuery` keeps search accurate across paginated pages without fetching `body`/`content`.
6. **Natural aspect ratio for `TeachingDetail` featured image:** Prevents cropping banner text/logos on the existing `1200x550` Sanity images while still supporting standard `16:9` / `4:3` photos.
7. **YouTube privacy-enhanced embed:** `youtube-nocookie.com/embed/{id}` with `referrerPolicy="strict-origin-when-cross-origin"` (required by modern YouTube embeds to avoid Error 153) and `loading="lazy"`.
8. **Client-side Vite SEO tags:** `src/lib/seo.js` manages title, description, canonical (`window.location.origin + path`), Open Graph, Twitter cards, and `noindex` tags cleanly and resets them on route exit. No fake author credentials or organization JSON-LD are invented.
9. **No static blog fallback or invented content:** Empty/missing/draft posts show clear states rather than placeholder text.

---

## 5. Expected Files Changed and Created

### Created
- `prompts/05-teaching-pages.md` (this file)
- `src/lib/seo.js`
- `src/components/teaching/YouTubeEmbed.jsx`
- `src/components/teaching/TeachingPortableText.jsx`

### Modified
- `package.json` & `package-lock.json` (`@portabletext/react@6.2.0`)
- `index.html` (minimal neutral default meta description)
- `src/lib/sanity/validators.js` (safe `buildGroqMatchPattern` helper if needed)
- `src/lib/sanity/queries/teaching.js` (optional parameterized `hasSearch` condition)
- `src/lib/sanity/fetchers.js` (optional `search` param in `fetchPublishedTeachings`)
- `src/lib/sanity/index.js` (export `buildGroqMatchPattern` if added)
- `src/components/home/TeachingCard.jsx` (`variant="overlay" | "listing"`, tags display, no duplication)
- `src/pages/Teachings.jsx` (Phase 3 fetcher, URL-synced filters/search, load-more pagination, loading/empty/error states, SEO)
- `src/pages/TeachingDetail.jsx` (Phase 3 fetcher, Portable Text + legacy fallback, validated `YouTubeEmbed`, related verses/teachings, back link, not-found/error states, SEO)

---

## 6. Functional and Visual Requirements

- Match Kongsan's calm, soft visual language established on the homepage (`white` cards, pale slate/indigo gradients/accents, rounded corners, subtle shadows, crisp contrast, `min-h-[44px]` touch targets, visible focus rings, no decorative animations, no horizontal overflow on mobile/tablet/desktop).
- `/teachings`: hero header, clean search + category dropdown (+ active tag filter chip when filtering by tag), clear result count, responsive 1/2/3-column card grid using `TeachingCard variant="listing"`, load-more button when additional pages exist, distinct loading / empty-site / empty-filter / error+retry states.
- `/teaching/:slug`: back link to `/teachings`, category & tag filter links, `<h1>` title, date + optional author, excerpt, responsive featured image, optional `YouTubeEmbed`, readable full body (`max-w-[68ch]`, `leading-[1.75]`), optional related Bible verses list, optional related teachings grid (`TeachingCard variant="listing"`), bottom back link, clean not-found (`noindex`) and error+retry states.

---

## 7. Security, Privacy, and Content-Licensing Considerations

- Public read-only tokenless Sanity client only (`perspective: 'published'` + `!(_id in path("drafts.**"))`); drafts and unpublished posts never render on `/teachings`, `/teaching/:slug`, or `relatedTeachings`.
- Zero `dangerouslySetInnerHTML`.
- All Portable Text `link` hrefs validated via `getSafeHref` (`javascript:`, `data:`, `vbscript:`, and `//` blocked).
- All YouTube URLs validated via `extractYouTubeVideoId` / `getSafeYouTubeEmbedUrl` (supported YouTube hosts and 11-char IDs only; raw `<iframe>` HTML rejected; privacy-enhanced `youtube-nocookie.com` embed domain).
- Search terms normalized and passed strictly as GROQ `$search` parameters (never interpolated into query syntax).
- No invented Bible verses, author credentials, or publisher/organization legal details.
- Zero tokens exposed in `src/` or `dist/`.

---

## 8. Acceptance Criteria

- [x] `/teachings` queries published posts only, displays featured image, title, excerpt, publication date, and category/tags when available, links to `/teaching/:slug`, supports clean search/category/tag filtering and load-more pagination, and renders distinct loading, empty, and error states.
- [x] `/teaching/:slug` fetches published post by slug only, displays title, date, optional author, featured image, excerpt, optional validated YouTube embed, complete Portable Text body (all requested styles/marks/blocks) or legacy plain-text fallback, optional related Bible verses and related teachings, and back link to `/teachings`.
- [x] Draft, unpublished, malformed, and missing slugs render a useful not-found state (with `noindex`) and never expose draft content.
- [x] Supported YouTube URL formats render a responsive privacy-enhanced embed with accessible title; invalid URLs, non-YouTube URLs, and raw `<iframe>` HTML are rejected while keeping the written teaching complete and usable.
- [x] Posts without a video render cleanly with zero empty video container.
- [x] Page `<title>`, `<meta name="description">`, canonical URL, and Open Graph metadata update dynamically from teaching content without inventing author credentials or organization details, and clean up on route change.
- [x] Existing `TeachingCard` and `TeachingDetail` components are updated without duplicating them.
- [x] `npm run lint` and `npm run build` pass with 0 errors; secret scan finds 0 leaked tokens.
- [ ] Interactive Chrome DevTools visual/DOM verification across desktop and mobile — blocked by missing `DevToolsActivePort` (see Section 9).

---

## 9. Checks Run & Actual Results

| Check | Exact Command / Method | Actual Result |
| --- | --- | --- |
| Package install | `npm install @portabletext/react@6.2.0 --no-audit --no-fund` | **PASS (exit 0)** — added 3 packages (React 18 `^18.2 \|\| ^19` compatible; note: npm warned `esbuild@0.21.5` postinstall script was blocked by `allowScripts`) |
| ESLint | `npm run lint` | **PASS (exit 0)** — 0 errors, 1 pre-existing warning (`src/pages/Quiz.jsx:60`, `react-hooks/exhaustive-deps`) |
| Production build | `npm run build` | **PASS (exit 0)** — 2,080 modules transformed, built in 14.27s (`dist/index.html` 0.56 kB, `dist/assets/index-CI5g4fT6.css` 29.66 kB, `dist/assets/index-CA6LAFo2.js` 397.43 kB / gzip 121.89 kB) |
| Phase 5 automated verification suite | `node .../scratch/verify-phase5.mjs` (bundled via `esbuild`) | **PASS (exit 0)** — `ALL_PHASE_5_VERIFICATIONS_PASSED`: live Sanity published list (`4`), pagination (`pageSize=2`, page 1/2 disjoint), category `Grace` (`2`), multi-word search `shaniah blei` (`1`), non-matching search (`empty`), invalid category/search (`INVALID_INPUT`), existing live legacy detail (`2,342` chars, no video), missing slug (`empty`), draft-prefixed slug (`INVALID_INPUT`), mock unpublished-draft slug (`empty`, draft filter verified), 9 valid YouTube URL formats -> `youtube-nocookie.com` embeds with `aspect-video` + `title` + `referrerPolicy`, 9 invalid/iframe/non-YouTube inputs rejected (`""`), full Portable Text (`h1` downgraded to `h2`, `h2`–`h4`, `normal`, `strong`, `em`, `underline`, `code`, internal & external links, `javascript:` blocked, inline Bible ref deduplication, `blockquote`, bullet/number lists, `teachingImage`, `scriptureQuote`, unknown block skipped), `TeachingCard` (`overlay` & `listing`, tags + `+1`, missing slug/date), SSR shells for `Teachings` & `TeachingDetail`, and `seo.js` full tag lifecycle (`title`, `description`, `canonical`, `og:image`, `article:published_time`, `noindex`, reset cleanup `0`) |
| Secret & legacy scan (`src/` & `dist/`) | PowerShell `Select-String` + literal local `.env` token check | **PASS** — `VITE_SANITY_TOKEN => 0`, `VITE_BIBLE_TOKEN => 0`, `SANITY_API_READ_TOKEN => 0`, `SANITY_API_WRITE_TOKEN => 0`, `SANITY_QUIZ_DATASET => 0`, `api\.esv\.org => 0`, `bible-api\.com => 0`, `unsplash => 0`, `sk[A-Za-z0-9]{60,} => 0`, `aspect-w-16 => 0`, `LITERAL_LOCAL_TOKEN_IN_DIST => 0`. `dangerouslySetInnerHTML => 0` in `src/` (4 matches are React runtime internals in `dist/`); `prose-lg => 2` (`src/pages/About.jsx:51`, untouched). |
| Vite preview HTTP smoke test | `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` + Node `fetch` | **PASS** — `/`, `/teachings`, `/teaching/10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei`, `/teaching/does-not-exist` all returned `200` with `id="root"` and `meta name="description"`; built JS & CSS assets returned `200`. Preview server stopped afterward. |
| Interactive Chrome DevTools QA | `browser` subagent via `chrome_devtools` | **BLOCKED** — `DevToolsActivePort` missing at `C:\Users\localhp\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` (`ENOENT`). Manual browser verification steps remain below. |

---

## 10. Exact Manual Test Steps

1. Run `npm run dev` and open `/teachings` signed out.
2. Confirm the 4 published teachings load with crisp unobstructed images, category, date, title, excerpt, and author (and tags when added in Studio).
3. Filter by category (`Grace`, `Spiritual Growth`), search a keyword (e.g., `"shaniah"`), test a non-matching term (confirm empty filter state + `Clear filters`), and check URL query params persist on refresh.
4. Click a teaching card to open `/teaching/:slug`. Verify back link, category link, title, publication date, author, excerpt, uncropped featured image, and full readable written teaching body.
5. Check browser DevTools Elements `<head>` on `/teaching/:slug` to verify dynamic `<title>`, `<meta name="description">`, `<link rel="canonical">`, `og:*`, and `twitter:*` tags; navigate back to `/` and confirm stale teaching meta tags are cleared.
6. Visit `/teaching/does-not-exist` and `/teaching/draft-example` — confirm the Teaching Not Found state renders with link back to `/teachings` and `<meta name="robots" content="noindex">`.
7. In Sanity Studio, test publishing (or temporarily viewing via test post) a teaching with full Portable Text (headings, bold, italic, bullet & numbered lists, blockquote, link, inline image, inline Bible reference, scripture quote), related verses, related teachings, and a valid YouTube URL — verify responsive `youtube-nocookie.com` embed and complete rendering. Repeat with no video URL and confirm no video box appears.
8. Resize to `390px` (mobile), `768px` (tablet), and `1280px+` (desktop) — confirm zero horizontal overflow, clean spacing, readable line length, and keyboard focusability.
