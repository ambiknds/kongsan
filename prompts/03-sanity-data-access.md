# 03 — Sanity Data-Access Layer

**Phase:** Phase 3 — Sanity Data-Access Layer (no UI changes)  
**Status:** Implemented & verified locally (see Section 9 for exact command results)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md)

---

## 1. Goal and Scope

Implement a secure, reusable, read-only Sanity data-access layer for Kongsan’s existing **Vite 5 + React 18 + JavaScript + Netlify** application without modifying UI components or exposing privileged tokens in browser code.

### Implemented in This Phase
1. Live inspection of Sanity dataset visibility (`s1n51hwm` / `production`), CLI permissions, CORS origins, and project API tokens.
2. Documented hybrid architecture (**Option A** for public published reads + **Option B** Netlify Function for privileged quiz grading).
3. Consistent Sanity project configuration (`src/lib/sanity/config.js`).
4. Tokenless, browser-safe read-only Sanity client (`src/lib/sanity/client.js`).
5. Reusable, hotspot-aware image URL and responsive-prop helpers (`src/lib/sanity/image.js`).
6. Safe integer pagination and limit helpers (`src/lib/sanity/pagination.js`).
7. Standardized loading, empty, success, and error handling conventions (`src/lib/sanity/result.js`).
8. Shared pure-JS input validators and safe reference/URL formatters (`src/lib/sanity/validators.js`).
9. Parameterized GROQ queries and read-only fetchers for:
   - Published teaching posts (paginated list, category/tag/featured filters, featured slice, bounded slugs list).
   - Single published teaching post by slug (with Portable Text expansion + legacy plain-text `content` fallback).
   - Published daily short teachings (paginated list + single by slug).
   - Active Verse of the Day (plus explicit caller-timezone date lookup).
   - Published quizzes (listing metadata + public detail strictly excluding `correctOptionId`, `explanation`, and `scriptureReference`).
   - Disabled Bible verse search gate (explicitly pending owner translation/licensing approval — zero active GROQ query, zero network calls).
10. Server-side Netlify Function for quiz answer evaluation (`netlify/functions/submit-quiz.js` + `_lib/`).
11. Backwards-compatible `src/lib/sanity.js` barrel so existing pages build and run without UI edits.
12. Updated `.env.example`, `netlify.toml`, and `eslint.config.js`.

### Explicitly Out of Scope (No UI Built)
- No edits to `src/pages/**`, `src/components/**`, `src/App.jsx`, `src/index.css`, or `public/logo.svg`.
- No Bible verse search GROQ query or `bibleVerse` schema activation (pending owner translation/licensing decision).
- No remote Sanity changes (no tokens revoked, no datasets created/altered, no CORS origins edited, no Studio deployed).
- No database services, authentication, Clerk, analytics, or AI SDKs.
- No modifications to local `d:\projects\kongsan\.env`.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full rules — preserving existing Vite + React + JavaScript + Netlify stack per user request).
- Previous phase reports: `prompts/00-repository-audit.md`, `prompts/01-foundation-and-cleanup.md`, `prompts/02-sanity-studio-and-schemas.md`.
- `sanity-best-practices` skill + reference guides:
  - `references/security.md` (public vs. private datasets, `viewer` vs. `viewer-published`, never placing tokens in `VITE_*` or browser code, token labeling/expiry).
  - `references/groq.md` (parameterized `$params`, order before slice, integer-only slice bounds, explicit projections, `_ref` vs. `->`, `count()`).
  - `references/image.md` (hotspot/crop, `auto('format')`, explicit `metadata { lqip, dimensions }` queries).
- All active schemas in `sanity-studio/schemaTypes/` (`teaching.js`, `daily-teaching.js`, `verse-of-the-day.js`, `quiz.js`, `quiz-question.js`, `quiz-option.js`, `bible-reference.js`, `seo.js`, `teaching-image.js`, `scripture-quote.js`, `bible-books.js`).
- Installed package metadata: `@sanity/client@7.12.0`, `@sanity/image-url@1.2.0`, `globals@15.9.0`.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + Netlify, not Next.js).

---

## 3. Dataset Visibility, Sanity Permissions, and Existing Code Inspected

### Live Sanity Inspection (`s1n51hwm`)

| Check | Result |
| --- | --- |
| CLI authenticated identity (`sanity whoami`) | `Ambition Kyndiah` (`ambikndsjobz@gmail.com`, ID `gLF497Fy7`) — now has project access (updated since Phase 2) |
| Dataset list (`sanity datasets list`) | `production` (only dataset currently provisioned; no private dataset exists yet) |
| Dataset visibility (`sanity datasets visibility get production`) | **`public`** |
| Anonymous HTTP query check (`perspective=published`) | HTTP `200` — `teaching: 4`, `video: 3`, `dailyTeaching: 0`, `verseOfTheDay: 0`, `quiz: 0`, `bibleVerse: 0`, `podcast: 0`, `post: 0`, `draftsVisibleAnonymously: 0` |
| Anonymous HTTP query check (`perspective=raw`) | HTTP `200` — `draftsVisibleAnonymously: 0` (Sanity does not serve drafts anonymously) |
| Existing API tokens (`sanity tokens list` — metadata only, no secret printed) | **1 token:** Label `video-example`, ID `g-gDJw18Q5XCco`, Role **`viewer`**, Expires **`Never`**, Created by `user:g1kupZYZ7` |
| Configured CORS origins (`sanity cors list`) | `http://localhost:3333`, `https://kongsan.sanity.studio`, `https://kongsan.online`, `http://localhost:5173`, `https://kongsan-etsf--5173--96435430.local-credentialless.webcontainer.io` |
| Existing live `teaching` documents (4) | All 4 have `title`, `slug.current`, `description`, `imageUrl` (no `alt` yet), legacy plain-text `content` (1,065–4,313 chars), `category` (`Grace` / `Spiritual Growth`), `author`, `publishedAt`; `hasBody: false`, `hasVideoUrl: false`, `featured: null` |

### Existing Code Inspected
- `src/lib/sanity.js` (and every consumer: `Home.jsx`, `Teachings.jsx`, `TeachingDetail.jsx`, `TeachingCard.jsx`).
- `src/pages/Quiz.jsx` & `src/data/bibleQuiz.json` (read-only; untouched in this phase).
- `package.json`, `netlify.toml`, `eslint.config.js`, `vite.config.js`, `.env.example`, `README.md`, `SANITY_SETUP.md`.
- Local `.env` key names only (values never printed): `VITE_SANITY_PROJECT_ID=s1n51hwm`, `VITE_SANITY_DATASET=production`, `VITE_SANITY_TOKEN=<REDACTED len=180>`.

---

## 4. Chosen Architecture: Hybrid Option A + Option B

| Data / Operation | Approach | Why |
| --- | --- | --- |
| Published `teaching`, `dailyTeaching`, `verseOfTheDay`, and public non-secret quiz metadata | **Option A** — browser-safe, tokenless read-only `@sanity/client` (`useCdn: true`, `perspective: 'published'`, plus `!(_id in path("drafts.**"))`) | `s1n51hwm/production` is confirmed `public` and contains only public teaching/devotional content. Zero tokens are needed or allowed in the browser. |
| Authoritative quiz answer evaluation (`POST /.netlify/functions/submit-quiz`) | **Option B** — Netlify Function reading a **private** dataset (`SANITY_QUIZ_DATASET`) with server-only `SANITY_API_READ_TOKEN` (role `viewer-published`, `useCdn: false`, `perspective: 'published'`) | Answer keys, explanations, and supporting scripture references must never reach the browser before submission and cannot be protected by GROQ projection alone on a public dataset. |
| Bible verse search | **Disabled gate** (`pending_owner_approval`) | No `bibleVerse` schema exists yet and translation/licensing approval is pending owner confirmation. |

### Key Decisions & Assumptions
1. **No extra npm dependencies installed.** `zod` and `groq` are absent from `package.json`; lightweight pure-JS validators and `/* groq */` tagged template literals provide strict validation with zero bundle bloat.
2. **Preserve backwards compatibility with existing UI pages.** `src/lib/sanity.js` re-exports `client`, `isSanityConfigured`, `urlFor`, and all new helpers so existing pages continue building without UI changes.
3. **Preserve legacy `teaching.content` fallback.** `TEACHING_DETAIL_PROJECTION` returns both `body` (Portable Text) and deprecated `content` alongside `hasBody` and `isLegacyContent` so the 4 live pre-migration teachings stay fully readable.
4. **Public quiz projections also exclude `scriptureReference`.** In `quiz-question.js`, `scriptureReference` supports the answer explanation and can reveal the answer (e.g., `Genesis 6:14` reveals “Noah”). Both the GROQ projection and a defense-in-depth JS sanitizer (`sanitizePublicQuiz`) strip `correctOptionId`, `explanation`, and `scriptureReference`.
5. **Authoritative grading query lives exclusively under `netlify/functions/_lib/`.** It is never imported by `src/` and never bundled into `dist/`.
6. **No silent fallback to public `production` in `submit-quiz`.** `readPrivateQuizSanityConfig` requires explicit server-only `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, and `SANITY_API_READ_TOKEN` (and never reads `VITE_*`), returning HTTP `503` until configured.
7. **Deterministic `Verse of the Day` lookup with no hidden server timezone assumption.** `fetchActiveVerseOfTheDay()` returns the published `status == "active"` verse (or `empty` / `null` — never fabricates a verse). An optional `displayDate` (`YYYY-MM-DD`) must be explicitly resolved by the caller in the owner-confirmed timezone.
8. **Note on future private quiz delivery:** If full `quiz` documents (with answer keys) are stored solely in a separate private dataset, Phase 6 should also add a thin Netlify Function (e.g., `get-quiz`) that reuses `QUIZZES_LIST_QUERY` / `QUIZ_BY_SLUG_PUBLIC_QUERY` server-side so the browser never needs the private dataset token.
9. **Node/Netlify bundling note:** `netlify.toml` sets `directory = "netlify/functions"` and `node_bundler = "esbuild"`. No extra public-content proxy functions were added.

---

## 5. Files Created and Modified

### Created — Browser-Safe Sanity Data-Access Layer (`src/lib/sanity/`)
- `src/lib/sanity/config.js` — `DEFAULT_SANITY_DATASET`, `DEFAULT_SANITY_API_VERSION`, `PUBLISHED_FILTER`, `DEFAULT_QUERY_LIMITS`, `validatePublicSanityConfig`, `readPublicSanityConfig`, `sanityConfig`, `isSanityConfigured`.
- `src/lib/sanity/client.js` — `createPublicSanityClient` (rejects any `token`), `client`, `isSanityConfigured`, `sanityConfig`.
- `src/lib/sanity/image.js` — `IMAGE_PRESETS`, `getImageDimensions`, `getImageLqip`, `getImageAlt`, `createImageHelpers`, `urlFor`, `buildImageUrl`, `buildPresetImageUrl`, `buildResponsiveImageProps`.
- `src/lib/sanity/result.js` — `DATA_STATUS`, `ERROR_CODES`, `SanityDataError`, `normalizeSanityError`, `createSuccessResult`, `createEmptyResult`, `createErrorResult`, `createAsyncState`, `createInitialAsyncState`, `executeReadQuery`.
- `src/lib/sanity/pagination.js` — `clampLimit`, `normalizePagination`, `buildPaginationMeta`.
- `src/lib/sanity/validators.js` — `TEACHING_CATEGORIES`, `QUIZ_CATEGORIES`, `QUIZ_DIFFICULTIES`, `normalizeSlug`, `normalizeTeachingCategory`, `normalizeQuizCategory`, `normalizeQuizDifficulty`, `normalizeTag`, `normalizeIsoDate`, `normalizeStableId`, `normalizeSearchTerm`, `extractYouTubeVideoId`, `getSafeYouTubeEmbedUrl`, `getSafeHref`, `formatBibleBookTitle`, `formatBibleReference`.
- `src/lib/sanity/queries/fragments.js` — `IMAGE_PROJECTION`, `IMAGE_NO_ALT_PROJECTION` (for `dailyTeaching.image` and `teachingImage.image`), `BIBLE_REFERENCE_PROJECTION`, `SEO_PROJECTION`, `PORTABLE_TEXT_BODY_PROJECTION`.
- `src/lib/sanity/queries/teaching.js` — `TEACHING_CARD_PROJECTION`, `TEACHING_DETAIL_PROJECTION`, `buildTeachingsListQuery`, `TEACHINGS_LIST_QUERY`, `buildFeaturedTeachingsQuery`, `FEATURED_TEACHINGS_QUERY`, `TEACHING_BY_SLUG_QUERY`, `buildTeachingSlugsQuery`.
- `src/lib/sanity/queries/daily-teaching.js` — `DAILY_TEACHING_PROJECTION`, `buildDailyTeachingsListQuery`, `DAILY_TEACHINGS_LIST_QUERY`, `DAILY_TEACHING_BY_SLUG_QUERY`.
- `src/lib/sanity/queries/verse-of-the-day.js` — `VERSE_OF_THE_DAY_PROJECTION`, `ACTIVE_VERSE_OF_THE_DAY_QUERY`, `VERSE_OF_THE_DAY_BY_DATE_QUERY`.
- `src/lib/sanity/queries/quiz.js` — `QUIZ_LIST_PROJECTION`, `QUIZ_PUBLIC_DETAIL_PROJECTION`, `buildQuizzesListQuery`, `QUIZZES_LIST_QUERY`, `FEATURED_QUIZ_QUERY`, `QUIZ_BY_SLUG_PUBLIC_QUERY`.
- `src/lib/sanity/queries/bible-verse.js` — disabled gate (`BIBLE_VERSE_SEARCH_STATUS = 'pending_owner_approval'`).
- `src/lib/sanity/fetchers.js` — high-level read-only fetchers with input validation, pagination, abort support, and defense-in-depth quiz sanitization.
- `src/lib/sanity/index.js` — clean barrel export.

### Created — Server-Only Quiz Evaluation Function (`netlify/functions/`)
- `netlify/functions/_lib/server-sanity.js` — server-only private Sanity config & client (`useCdn: false`, `perspective: 'published'`, requires `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_READ_TOKEN`; never reads `VITE_*`).
- `netlify/functions/_lib/quiz-queries.js` — server-only `QUIZ_ANSWER_KEY_BY_SLUG_QUERY` and `QUIZ_ANSWER_KEY_BY_ID_QUERY`.
- `netlify/functions/_lib/quiz-grading.js` — strict input validator (no extra fields/GROQ, no draft IDs, no prototype-pollution keys, no duplicate `questionId`s, payload/answer caps) and authoritative grader.
- `netlify/functions/submit-quiz.js` — Netlify Functions v2 `POST /.netlify/functions/submit-quiz` handler (`405`, `415`, `413`, `400`, `503`, `404`, `502`, `500`, `200` with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`).

### Modified
- `src/lib/sanity.js` — re-exports `./sanity/index.js`.
- `.env.example` — browser-safe `VITE_*` placeholders + server-only `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_VERSION`, `SANITY_API_READ_TOKEN` (and commented future `BIBLE_API_KEY`).
- `netlify.toml` — added `[functions]` (`directory = "netlify/functions"`, `node_bundler = "esbuild"`).
- `eslint.config.js` — scoped `src/**/*.{js,jsx}` to `globals.browser` and `netlify/functions/**/*.js` + `*.config.js` to `globals.node`.

### Created Documentation
- `prompts/03-sanity-data-access.md` (this file).

---

## 6. Loading, Empty, Error, and Pagination Conventions

Every fetcher returns a frozen result envelope:

```js
{ ok: boolean, status: 'idle' | 'loading' | 'success' | 'empty' | 'error', data, error, meta }
```

- **Loading / Async state:** Use `createInitialAsyncState()` and `createAsyncState(DATA_STATUS.LOADING, prevData, null)` in future React hooks; pass `AbortController.signal` into every fetcher to cancel stale requests on unmount.
- **Empty:** Returned with `{ ok: true, status: 'empty', error: null }` when no matching published documents exist (`[]` / `{ items: [], pagination }` for lists, `null` for single documents). Never fabricates verses, teachings, or quizzes.
- **Error:** Normalized via `normalizeSanityError` into `{ code, message, status, retryable }` with safe user-facing messages (`NOT_CONFIGURED`, `INVALID_INPUT`, `NOT_FOUND`, `NETWORK_ERROR`, `QUERY_ERROR`, `ABORTED`, `UNAVAILABLE`). Never exposes tokens, raw headers, or stack traces.
- **Limits & Pagination:**
  - `teachings`: default `12`, max `50`, featured `4`.
  - `dailyTeachings`: default `6`, max `24`, homepage `4`.
  - `quizzes`: default `12`, max `50`.
  - `relatedTeachings`: capped at `6`.
  - `sitemapSlugs`: default `200`, max `1000`.
  - All GROQ `[start...end]` slice bounds are validated positive integers — never `$params`.
  - List queries return `{ items, total }` in one round-trip for consistent pagination snapshots.

---

## 7. Security, Privacy, and Content-Licensing Considerations

1. **Critical Catch & Fix — Vite bare `import.meta.env` leak prevented:**
   - Initial `src/lib/sanity/config.js` passed `import.meta.env` (and then `import.meta.env?.VITE_*`) to a helper. Vite 5 replaces any bare or optional-chained `import.meta.env` expression with an object literal containing **every `VITE_*` key in `.env`**, which bundled the owner's uncleaned local `VITE_SANITY_TOKEN` into `dist/` during the first build!
   - **Fixed** by accessing only the three explicit properties (`import.meta.env.VITE_SANITY_PROJECT_ID`, `import.meta.env.VITE_SANITY_DATASET`, `import.meta.env.VITE_SANITY_API_VERSION`) inside a `try/catch` block. Re-scan confirmed `VITE_SANITY_TOKEN => 0`, `sk[A-Za-z0-9]{60,} => 0`, and `LITERAL_LOCAL_TOKEN_IN_DIST => 0`.
   - **Rule going forward:** Never reference bare `import.meta.env` or `import.meta.env?.KEY` anywhere in `src/`.
2. **Existing `viewer` token still present in Sanity & local `.env`:**
   - Sanity Manage currently holds token `video-example` (ID `g-gDJw18Q5XCco`, role `viewer`, expiry `Never`). A `viewer` token can read drafts, release versions, dot-prefixed documents, and export entire datasets.
   - Local `d:\projects\kongsan\.env` still contains `VITE_SANITY_TOKEN` (length 180; value never printed).
   - Owner must remove `VITE_SANITY_TOKEN` from `.env` and Netlify, confirm nothing else relies on `video-example`, then revoke it in Sanity Manage. If quiz grading requires a server-side token, mint a **new** `viewer-published` token with an expiry and traceable label (e.g., `kongsan-quiz-prod (Netlify env)`).
3. **Stale CORS origin:** `https://kongsan-etsf--5173--96435430.local-credentialless.webcontainer.io` appears in `sanity cors list`. Recommend reviewing/removing unused origins in Sanity Manage.
4. **No arbitrary GROQ from browser:** All queries are static strings/builders with `$params` for user-supplied values and validated integer slice bounds only. `submit-quiz` rejects unexpected fields such as `query`, `dataset`, or client-supplied scores.
5. **No write token or write paths:** Zero `create`/`patch`/`delete`/`assets.upload` calls exist in `src/` or `netlify/`.
6. **Bible translation licensing:** No Bible verses are queried, stored, scraped, or fabricated until the owner confirms the approved translation and source.
7. **No unnecessary services / no user accounts:** Zero databases, auth providers, Clerk, cookies, or analytics added.

---

## 8. Acceptance Criteria

- [x] Dataset visibility and Sanity CLI permissions inspected and documented (`s1n51hwm/production` is `public`; Option A + Option B hybrid documented).
- [x] Consistent config, read-only client, image URL helpers, pagination/limits, and loading/empty/error conventions implemented.
- [x] GROQ queries implemented for published teachings list, teaching by slug, published daily short teachings, active Verse of the Day, and public quizzes excluding answer keys, explanations, and supporting scripture references.
- [x] Bible verse search intentionally held disabled pending approved translation/source.
- [x] Server-side Netlify Function implemented for quiz answer evaluation with strict input validation and zero fallback to public dataset.
- [x] `.env.example` updated with variable names and placeholders only.
- [x] Zero UI files modified.
- [x] Zero tokens, `VITE_SANITY_TOKEN`, `SANITY_API_READ_TOKEN`, `SANITY_QUIZ_DATASET`, or `correctOptionId` in `dist/`.
- [x] `npm run lint` and `npm run build` pass with 0 errors.

---

## 9. Verification Results (Actual Command Outputs)

| Check | Result |
| --- | --- |
| Sanity CLI (`whoami`, `datasets visibility get production`, `datasets list`, `cors list`, `tokens list`) | **PASS (exit 0)** — `ambikndsjobz@gmail.com` (`gLF497Fy7`), `production` is **`public`**, 1 token (`video-example`, `viewer`, `Never`), 5 CORS origins |
| Anonymous HTTP check (`perspective=published` and `perspective=raw`) | **PASS (HTTP 200)** — `teaching: 4`, `video: 3`, others `0`, `draftsVisibleAnonymously: 0` |
| Full Node verification script (all config, client token-rejection, image presets/responsive/LQIP/dimensions/alt, pagination, validators, YouTube/href safety, error normalization, public quiz projection leak check + sanitizer, disabled Bible search gate, **all live read-only Sanity queries**, and `submit-quiz` HTTP 405/415/413/400/503/404/500/200 tests) | **PASS (exit 0)** — `ALL_DATA_LAYER_AND_FUNCTION_VERIFICATIONS_PASSED` |
| Server-only quiz GROQ syntax check (`QUIZ_ANSWER_KEY_BY_SLUG_QUERY`, `QUIZ_ANSWER_KEY_BY_ID_QUERY`) | **PASS (exit 0)** — `SERVER_QUIZ_QUERIES_SYNTAX_VERIFIED` |
| Node ESM import safety (`src/lib/sanity/config.js`) | **PASS (exit 0)** — `isSanityConfigured: false`, zero crash without Vite |
| `npm run lint` | **PASS (exit 0)** — 0 errors, 1 pre-existing warning (`src/pages/Quiz.jsx:60`, `react-hooks/exhaustive-deps`) |
| `npm run build` | **PASS (exit 0)** — 2,124 modules transformed, built in 16.62s (`dist/assets/index-axxA19mI.js`, 376.43 kB / gzip 121.75 kB) |
| Post-fix secret & leak scan (`dist/`, `src/`, `netlify/`) | **PASS** — `VITE_SANITY_TOKEN => 0`, `VITE_BIBLE_TOKEN => 0`, `SANITY_API_READ_TOKEN => 0`, `SANITY_API_WRITE_TOKEN => 0`, `SANITY_QUIZ_DATASET => 0`, `QUIZ_ANSWER_KEY => 0`, `correctOptionId => 0`, `api\.esv\.org => 0`, `sk[A-Za-z0-9]{60,} => 0`, `LITERAL_LOCAL_TOKEN_IN_DIST => 0`, `PUBLIC_PROJECT_ID_IN_DIST => 1`, `VITE_IN_NETLIFY_FUNCTIONS => 0` |

---

## 10. Per-Query Verification Procedure & Manual Test Steps

Run from `d:\projects\kongsan` (or via Sanity Vision inside `sanity-studio` against `production`):

| # | Query / Fetcher | Test / Verification Procedure | Expected Result |
| --- | --- | --- | --- |
| 1 | `fetchPublishedTeachings({ page: 1, pageSize: 2 })` / `buildTeachingsListQuery` | Pass `page: 1, pageSize: 2`, then filter `category: 'Grace'`, then pass `category: 'Invalid'`. | Page 1 returns `status: 'success'`, `items.length === 2`, `pagination.total === 4`, `totalPages === 2`, `hasNextPage === true`, expanded `imageUrl.asset.metadata.lqip`; `Grace` returns `2`; `Invalid` returns `INVALID_INPUT` without calling Sanity. |
| 2 | `fetchFeaturedTeachings({ limit: 2 })` | Call with `limit: 2` and `limit: 999`. | Returns at most `2` (or clamped to max `50`), ordered `featured desc, publishedAt desc, _id asc`, published only. |
| 3 | `fetchTeachingBySlug(slug)` | Call with `'10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei'`, `'does-not-exist-xyz'`, and `'BAD SLUG" || true'`. | Existing slug returns `status: 'success'` (`isLegacyContent: true`, full `content`, `imageUrl.asset.url`); missing slug returns `status: 'empty'` / `null`; malformed slug returns `INVALID_INPUT`. |
| 4 | `fetchTeachingSlugs({ page: 1, pageSize: 10 })` | Call with `page: 1, pageSize: 10`. | Returns 4 `{ slug, publishedAt, _updatedAt }` entries with `pagination.total === 4`. |
| 5 | `fetchPublishedDailyTeachings({ page: 1, pageSize: 4 })` | Call now (0 docs), and again after publishing 1+ `dailyTeaching` doc (plus 1 draft). | Now returns `status: 'empty'`, `items: []`, `total: 0`. Once populated: published items include `image`, `imageAlt`, `summary`, `bibleReference`, `relatedTeaching` (null if draft/unpublished); drafts never appear. |
| 6 | `fetchDailyTeachingBySlug(slug)` | Call with nonexistent slug, then a published slug and a draft slug. | Nonexistent/draft returns `status: 'empty'` / `null`; published returns the document with `image` + `imageAlt`. |
| 7 | `fetchActiveVerseOfTheDay({ displayDate?, allowFallbackToActive? })` | Call with no args, with `displayDate: '2026-12-31'`, and with `displayDate: '2025-02-30'`. | Currently returns `status: 'empty'` / `null` (no fabricated verse); invalid calendar date returns `INVALID_INPUT`. Once a `verseOfTheDay` doc is published with `status: 'active'`, returns `{ _id, book, chapter, verses, text, translation, displayDate, status }`. |
| 8 | `fetchPublishedQuizzes` & `fetchFeaturedQuiz` | Call now (0 docs), and inspect query string & response once quizzes exist. | Currently returns `status: 'empty'`. Query omits `questions` completely and returns `questionCount` only. |
| 9 | `fetchPublicQuizBySlug(slug)` | Verify regex on query string (`!/correctOptionId\|explanation\|scriptureReference/`), test defense-in-depth sanitizer with a mock leaky response, and test live with a published slug. | Public payload contains only `questionId`, `prompt`, and `options[{ optionId, text }]`. Never returns `correctOptionId`, `explanation`, or `scriptureReference`. |
| 10 | `searchBibleVerses(term)` | Call `searchBibleVerses('grace')`. | Returns `{ ok: false, status: 'error', error: { code: 'UNAVAILABLE' } }` with zero network requests until the owner approves the translation and source. |
| 11 | `POST /.netlify/functions/submit-quiz` | Run `netlify dev` (once `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, and `SANITY_API_READ_TOKEN` point to a private dataset containing a published quiz): send `GET`, non-JSON, `>64 KB`, extra `query` field, `drafts.*` ID, valid answers, unknown `questionId`, invalid `optionId`. | Returns `405`, `415`, `413`, `400`, `400`, `200` (with `Cache-Control: no-store`, score, percentage, `correctOptionId`, `explanation`, `scriptureReference`), `400`, `400` respectively; returns `503` when server env vars are unset. |

### Owner Cleanup Checklist Before Next Phase
1. Remove `VITE_SANITY_TOKEN` from `d:\projects\kongsan\.env` and from Netlify site environment variables (if set).
2. Confirm what uses Sanity token `video-example` (`g-gDJw18Q5XCco`, role `viewer`, no expiry), then revoke it in Sanity Manage.
3. Review and remove the unused WebContainer CORS origin (`https://kongsan-etsf--5173--96435430.local-credentialless.webcontainer.io`) in Sanity Manage.
4. Decide on the **private dataset** setup for live quiz grading (e.g., `quiz-private` with a fresh `viewer-published` token stored only in Netlify server env vars) before publishing real quiz answer keys.
5. Confirm the approved **Bible translation & licensing source** before creating `bibleVerse` schema/queries.
