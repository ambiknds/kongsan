# 07 — Bible Verse Search

**Phase:** Phase 7 — Bible Verse Search UI, Data-Access Interface & Server Endpoint  
**Status:** Implemented & verified locally (unit/handler tests, live Sanity GROQ syntax check, live `vite dev` middleware tests, SSR checks, Vite preview HTTP smoke test, secret/API scans, ESLint, and production build passed; live Bible results remain disabled pending owner translation/source approval; interactive Chrome DevTools mobile check blocked by missing `DevToolsActivePort` — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [04-homepage.md](./04-homepage.md), [05-teaching-pages.md](./05-teaching-pages.md), [06-public-quiz.md](./06-public-quiz.md)

---

## 1. Goal and Scope

Implement Kongsan's **Bible verse search** UI, client API wrapper, parameterized Sanity GROQ query builder, server-side Netlify Function endpoint (`GET /.netlify/functions/search-verses`), and homepage Verse Finder integration inside the existing **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** architecture.

**Bible Translation & Lawful Data Source Decision: PENDING OWNER APPROVAL.**  
No Bible translation was silently changed, defaulted, scraped, imported, or invented. No copyrighted API (`api.esv.org`) or unapproved free API (`bible-api.com`) is called. Search stays cleanly gated (`503 BIBLE_SEARCH_UNCONFIGURED`, `status: 'pending_owner_approval'`) until the owner explicitly approves a single Bible translation, verifies licensing/attribution requirements, and configures the server-side source.

### Included in This Phase
1. Full inspection of both current `src/pages/VerseSearch.jsx` and historical `HEAD:src/pages/VerseSearch.jsx` (documented in Section 3).
2. Pure-JS query parser, input validator, and parameterized single-translation GROQ builder (`src/lib/sanity/queries/bible-verse.js`), keeping `isBibleVerseSearchEnabled = false`, `APPROVED_BIBLE_TRANSLATION = null`, and `APPROVED_BIBLE_SOURCE = null`.
3. Server-only configuration reader (`netlify/functions/_lib/bible-search-config.js`) supporting future `sanity` (preferred) or `external_api` (adapter-required, no arbitrary URL proxy/SSRF) without `VITE_*` secrets or silent defaults.
4. Server-side search service (`netlify/functions/_lib/bible-search-service.js`) and Netlify Functions v2 entry point (`netlify/functions/search-verses.js`) with single-translation enforcement, canonical ordering, pagination, timeout handling, HTTP `429` (`Retry-After`) propagation, safe error normalization, and `?status=1` non-secret configuration check.
5. Dev-only Vite middleware route registration in `vite.config.js` so `npm run dev` routes `/.netlify/functions/search-verses` through the real server handler.
6. Browser-safe API wrapper (`src/lib/bible-search-api.js`) with defense-in-depth single-translation filtering, non-JSON/network/429/503 handling, and zero browser storage.
7. Accessible result card component (`src/components/bible/VerseResultCard.jsx`) displaying verse text, unambiguous reference, book/chapter/verse metadata, and translation badge.
8. Updated `src/pages/VerseSearch.jsx` with labeled search form (Enter + Search click), clear button, URL `?q=` sync, inline validation, honest keyword-matching disclosure, pending-approval notice, loading/no-results/unconfigured/rate-limited/error states, Load More pagination, optional attribution footer, SEO metadata, and mobile-first layout.
9. Consistent validation wiring in `src/components/home/VerseFinderSection.jsx` preserving the exact visual style of `design/homepage.png`.
10. Documented optional server-only Bible search environment variables in `.env.example`.

### Explicitly Out of Scope
- Selecting, importing, scraping, storing, or inventing any Bible verse text or translation.
- Registering `bibleVerse` in `sanity-studio/schemaTypes/index.js` before owner approval (kept deferred per `prompts/02-sanity-studio-and-schemas.md`).
- Adding AI/semantic/theological search, Gemini, or embeddings.
- Proxying arbitrary external API URLs from environment variables (SSRF risk) or calling `api.esv.org` / `bible-api.com`.
- Migrating to Next.js or TypeScript, adding authentication/Clerk, or adding analytics.
- Modifying `d:\projects\kongsan\.env`.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full rules — Bible verse search, licensing, no invented verses, Vite + React + JS + Netlify stack preservation).
- All previous phase reports: `prompts/00-repository-audit.md` through `prompts/06-public-quiz.md`.
- `sanity-best-practices` skill + `references/groq.md`.
- Official Sanity GROQ documentation verified via web search and live `s1n51hwm/production` checks: `text::query($pattern)` supports exact contiguous phrases (`'"word1 word2"'`), unquoted multi-word AND (`'word1* word2*'`), and prefix wildcards (`'word*'`); requires API version `2025-02-19` or later for modern text-search semantics.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router + Netlify, not Next.js).

---

## 3. Inspection of Current & Historical `VerseSearch.jsx`

### A. Current `src/pages/VerseSearch.jsx` (before this phase, post-Phase 1 & Phase 4)
- **Lines:** 33 lines (`export default function VerseSearch()`).
- **Source / API behavior:** None. Zero `fetch` or Sanity calls.
- **Translation:** None configured or displayed.
- **Behavior:** Read `?q=` from `useSearchParams()` (trimmed, sliced to 100 chars), echoed the query inside a static `"Bible verse search is temporarily unavailable while the owner-approved, licensed Bible translation source is being configured."` card with a `Browse Teachings` link.
- **Limitations:** No interactive search form, no Enter/Search submission, no validation/error feedback, no loading/empty/rate-limit/pagination states, no data-access interface or server endpoint, no SEO tags, and no translation/attribution display.

### B. Original `HEAD:src/pages/VerseSearch.jsx` (inspected via `git show`)
- **Source / endpoint:** `GET https://api.esv.org/v3/passage/search/?q=${encodeURIComponent(query)}&page-size=10` called directly from the browser with `Authorization: Token ${import.meta.env.VITE_BIBLE_TOKEN}`.
- **Translation:** **ESV (English Standard Version)** — **copyrighted** (Crossway). Not displayed in the UI and not documented with owner licensing approval or required copyright notice.
- **Mixed-source issue (historical):** Removed `RandomVerse.jsx` and `README.md` also referenced `https://bible-api.com/?random=verse` with no translation parameter, mixing two disconnected sources without displaying translations.
- **Limitations found:**
  1. **Critical secret leak:** `VITE_BIBLE_TOKEN` bundled into client JS and sent in browser `Authorization` headers.
  2. **Licensing / translation opacity:** Used copyrighted ESV without displaying the translation or copyright notice.
  3. **No loading state** during fetch.
  4. **No pagination / Load More** (`page-size=10` hardcoded).
  5. **No input normalization or length checks** (whitespace-only input passed HTML `required`).
  6. **No `<label>`** on the input (placeholder only).
  7. **Empty results rendered as a red error** (`'No matching verses found.'`).
  8. **No `response.ok` or HTTP status handling** (`401`/`403`/`429`/`5xx`).
  9. **No URL `?q=` sync** or homepage handoff.
  10. **No `AbortController`** cancellation (stale responses could overwrite newer queries).
  11. **Array index used as React `key`**.
  12. **No structured book / chapter / verse / translation fields** displayed.
  13. **No page SEO metadata.**
  14. **Did not match Kongsan's homepage visual design.**

### C. Live Sanity Check (`s1n51hwm/production`, anonymous `perspective=published`)
- `bibleVerse`: **0** documents (schema intentionally not registered yet).
- `verseOfTheDay`: **0** documents.
- `sanity-studio/schemaTypes/index.js`: explicitly defers `bibleVerse` pending owner confirmation.
- Local `d:\projects\kongsan\.env` key names only (values never read/printed): `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_TOKEN`. No `VITE_BIBLE_TOKEN` or `BIBLE_*` env vars exist locally.

---

## 4. Translation & Source Status + Required Configuration

> **Decision Status: PENDING OWNER APPROVAL**  
> Kongsan currently has **no approved Bible translation or lawful data source** confirmed in the repo or previous phase reports. Do **not** import, scrape, or enable a Bible text source until the owner explicitly confirms one option below.

### Option A — Sanity-Managed `bibleVerse` Dataset (Preferred by `AGENTS.md`)
1. Confirm the specific **single Bible translation**, its lawful license/public-domain status, and any required attribution wording.
2. Register `sanity-studio/schemaTypes/documents/bible-verse.js` (planned fields from `prompts/02`: `bookId`, `bookName`, `bookOrder`, `chapter`, `verse`, `text`, `translation`).
3. Import the verified, lawfully obtained single-translation dataset into the explicit target Sanity dataset (`BIBLE_SANITY_DATASET`).
4. Set **server-only** environment variables in Netlify (and local `.env` for dev, **NO `VITE_` prefix**):
   - `BIBLE_SEARCH_SOURCE=sanity`
   - `BIBLE_TRANSLATION=<translation-id>` (e.g., owner-approved code)
   - `BIBLE_TRANSLATION_LABEL=<display-name>`
   - `BIBLE_ATTRIBUTION=<optional-license-or-copyright-notice>`
   - `SANITY_PROJECT_ID=<project-id>`
   - `BIBLE_SANITY_DATASET=<explicit-dataset-name>` (no silent fallback to `production`)
   - `SANITY_API_VERSION=2025-02-19`
   - `SANITY_BIBLE_READ_TOKEN=<viewer-published-token>` (only if the dataset is private)

### Option B — Owner-Approved External Licensed Bible API
1. Confirm the specific API provider, translation, licensing terms, copyright/attribution requirements, caching rules, and rate limits.
2. Implement an explicit, allow-listed provider adapter inside `netlify/functions/_lib/bible-search-service.js` (deliberately no generic env URL proxy, preventing SSRF).
3. Set **server-only** environment variables (`NO VITE_ prefix`):
   - `BIBLE_SEARCH_SOURCE=external_api`
   - `BIBLE_TRANSLATION=<translation-id>`
   - `BIBLE_TRANSLATION_LABEL=<display-name>`
   - `BIBLE_ATTRIBUTION=<required-attribution-notice>`
   - `BIBLE_API_KEY=<server-only-key>` (and any adapter-specific key)

---

## 5. Key Decisions and Assumptions

1. **Unified server-side endpoint (`/.netlify/functions/search-verses`):** Works cleanly for both future Sanity reads (public or private) and future external licensed APIs without ever exposing tokens or API keys to browser JS.
2. **No `503` noise on initial page load:** `GET ?status=1` returns `HTTP 200` with safe non-secret configuration status (`configured`, `status`, `translation`, `translationLabel`, `attribution`, `searchMode: 'keyword'`), while actual searches (`GET ?q=...`) return `HTTP 503 BIBLE_SEARCH_UNCONFIGURED` when unconfigured.
3. **Strict lexical keyword matching (no semantic/AI claim):** Supports single keyword (`word`), multi-word AND (`word1 word2`), and double-quoted exact contiguous phrase (`"word1 word2"`). Clearly states in the UI that it is keyword matching only — not semantic or theological search.
4. **Input hygiene & GROQ safety:** `parseBibleSearchInput` collapses whitespace, enforces `2–100` chars, rejects control chars, strips wildcards/quotes/colons/operators and leading/trailing hyphens (preventing accidental GROQ `-negation` while preserving internal hyphens like `long-suffering`), checks post-sanitization length (`"a!"` rejected), caps at 8 tokens, and passes `$pattern` & `$translation` strictly as GROQ parameters.
5. **Strict single-translation purity (fail-closed):** Both the server (`normalizeVerseResults`) and client (`sanitizeVerseList`) reject any verse whose `translation` differs from the configured single translation. If an upstream response returns only mismatched translations, the server fails closed with `502 TRANSLATION_MISMATCH`.
6. **Pagination without fetching the full dataset:** `buildBibleVerseSearchQuery` filters first, orders canonically (`bookOrder`, `chapter`, `verse`, `_id`), slices `[start...end]` using validated integers (`defaultPageSize: 10`, `maxPageSize: 25`), and returns `{ items, total }` in a single round-trip.
7. **Rate limits & provider terms:** Propagates upstream `HTTP 429` and valid `Retry-After` headers (capped safely at `300s`), applies a `10s` timeout (`504 UPSTREAM_TIMEOUT`), caches only `200` keyword responses briefly (`public, max-age=60, s-maxage=300`), and sets `Cache-Control: no-store` on status/errors.
8. **Homepage visual fidelity:** `VerseFinderSection.jsx` keeps the exact reference layout, gradient, heading, input, and button styling from `design/homepage.png`, adding only shared `normalizeVerseSearchInput` validation before navigating to `/verse-search?q=...`.

---

## 6. Files Created and Modified

### Created
- `netlify/functions/_lib/bible-search-config.js`
- `netlify/functions/_lib/bible-search-service.js`
- `netlify/functions/search-verses.js`
- `src/lib/bible-search-api.js`
- `src/components/bible/VerseResultCard.jsx`
- `prompts/07-bible-verse-search.md` (this file)

### Modified
- `src/lib/sanity/queries/bible-verse.js` (kept disabled gate + added `parseBibleSearchInput`, `buildBibleVerseSearchQuery`, `formatSingleVerseReference`, `BIBLE_VERSE_PROJECTION`, `BIBLE_VERSE_SEARCH_LIMITS`, `BIBLE_VERSE_SEARCH_API_VERSION`)
- `src/lib/sanity/index.js` (re-exported pure query/parser helpers)
- `src/components/home/VerseFinderSection.jsx` (shared normalization/validation before routing to `/verse-search?q=...`)
- `src/pages/VerseSearch.jsx` (full Bible Verse Finder UI & state handling)
- `vite.config.js` (registered `/.netlify/functions/search-verses` in dev-only middleware)
- `.env.example` (documented commented server-only Bible search env vars, pending approval)

*(Zero edits to `sanity-studio/`, `d:\projects\kongsan\.env`, `src/lib/sanity/fetchers.js`, `src/App.jsx`, or `package.json`.)*

---

## 7. Functional, Visual, and Accessibility Requirements

- Visible `<label htmlFor="verse-search-input">`, `type="search"`, `text-base` (avoids iOS zoom), `min-h-[44px]` touch targets, clear button (`X`), `Enter` + `Search` button submission.
- Keyword-only disclosure and single-translation badge (plus optional owner attribution footer when configured).
- Soft purple-to-pink-to-blue gradient search card matching the homepage reference, white rounded `VerseResultCard` items showing verse text, formatted reference, structured `Book · Chapter · Verse`, and translation badge.
- Distinct states: `idle` (pending-approval banner vs ready prompt), `loading` (`role="status"`), `success` (`Showing X of Y verses` + `Load more verses`), `empty` (neutral no-matches card with search tips + `Clear search`), `unconfigured` (echoes searched query safely as plain text + `Browse Teachings`), `rate_limited` (`Retry-After` guidance + `Try again`), `error` (`role="alert"` + `Try again`).
- Responsive mobile layout (`overflow-x-clip`, `flex-col sm:flex-row`, `break-words`, stacked controls, zero fixed-width overflows).

---

## 8. Security, Privacy, and Content-Licensing Considerations

- Zero Bible API keys, Sanity tokens, project IDs, or dataset names exposed in browser JS, `dist/`, or `?status=1`.
- Zero unapproved external API calls (`api.esv.org`, `bible-api.com`).
- Zero SSRF surface (`external_api` requires an explicit coded adapter).
- Zero `dangerouslySetInnerHTML`, zero cookies, zero `localStorage`/`sessionStorage`, zero login/signup, zero analytics.
- Zero invented, scraped, or imported Bible verse text.

---

## 9. Acceptance Criteria & Actual Verification Results

| Check | Command / Method | Actual Result |
| --- | --- | --- |
| ESLint | `npm run lint` | **PASS (exit 0)** — 0 errors, 0 warnings |
| Production build | `npm run build` | **PASS (exit 0)** — `2086 modules transformed`, built in `14.59s` (`dist/index.html` `0.56 kB`, `dist/assets/index-iZxKEuYF.css` `35.45 kB`, `dist/assets/index-C45-rHbw.js` `457.09 kB` / gzip `132.31 kB`) |
| Automated unit, handler, GROQ, client API & SSR suite | `node ".../scratch/verify-bible-search.mjs"` (synthetic fixtures only; zero real Bible text) | **PASS (exit 0)** — `ALL_BIBLE_VERSE_SEARCH_TESTS_PASSED`: esbuild Node bundle clean (zero `import.meta.env` / `VITE_`), keyword (`alpha`), multi-word (`alpha beta`), exact phrase (`"alpha beta"`, curly quotes), hyphenated word preservation (`long-suffering`), operator stripping (`*`, `"`, leading `-`, `:`), empty/whitespace/short/`a!`/punctuation-only/control-char/overlong rejection, live Sanity Content Lake GROQ syntax check (`2025-02-19`, `{ items: [], total: 0 }`), `405` POST reject, `?status=1` (`200`, pending & configured without leaking token/projectId/dataset), `503` unconfigured / `adapter_required` / invalid config, `400` invalid page/pageSize, paginated keyword (`2` of `3` + page 2 `1` of `3`), no-matches (`200`, `[]`, `0`), mixed-translation drop + all-mismatch `502`, network/401 `502`, `429` `Retry-After: 45`, timeout `504`, client API wrapper (unconfigured, empty, HTML fallback, `429`, mixed drop, status), and SSR renders (`VerseFinderSection`, `VerseResultCard`, `VerseSearch` idle & XSS-escaped `<script>`). *(Bug caught & fixed during testing: `sanitizeWordToken` now strips leading/trailing hyphens to block accidental GROQ `-negation`.)* |
| Live `text::query()` phrase behavior check | Anonymous read-only query against `s1n51hwm/production` (`2025-02-19`) | **PASS** — `"tylli ki"` => `1`, `"ki tylli"` => `0`, `shaniah blei` => `1`, `daw*` => `1` |
| Live `vite dev` middleware check | Node script against `127.0.0.1:5181` | **PASS (exit 0)** — `LIVE_VITE_DEV_MIDDLEWARE_PASSED`: `?status=1` (`200`, `pending_owner_approval`), `?q=grace` (`503 BIBLE_SEARCH_UNCONFIGURED`, `Cache-Control: no-store`), `?q="living water"` (`503`), `?q=` (`400 EMPTY_QUERY`), `?q=a` (`400 QUERY_TOO_SHORT`), `POST` (`405`), `/verse-search` (`200`, `hasRoot=true`). Server stopped cleanly. |
| Vite preview HTTP smoke test | `vite preview` on `127.0.0.1:4175` | **PASS (exit 0)** — `/`, `/verse-search`, `/verse-search?q=grace`, `/teachings` all `200` with `id="root"`. Server stopped cleanly. |
| Secret & unapproved API scan | PowerShell `Select-String` across `dist/` & `src/` + literal local `.env` token check | **PASS** — `0` hits for `VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`, `SANITY_BIBLE_READ_TOKEN`, `BIBLE_API_KEY`, `BIBLE_SANITY_DATASET`, `api.esv.org`, `bible-api.com`, `sk[A-Za-z0-9]{60,}`, `SAMPLE-TEST`, `SYNTHETIC_FIXTURES`, `LITERAL_LOCAL_TOKEN_IN_DIST`, `dangerouslySetInnerHTML`, `localStorage`, `sessionStorage`. |
| Interactive Chrome DevTools desktop/mobile visual test | `Test-Path "$env:LOCALAPPDATA\Google\Chrome\User Data\DevToolsActivePort"` | **BLOCKED** — `DevToolsActivePort` returned `False`. Manual mobile/desktop browser verification steps remain below. |

---

## 10. Exact Manual Test Steps

1. Run `npm run dev` and open `/` signed out.
2. In **Verse Finder**:
   - Click `Search` with empty/whitespace input → confirm inline error, no navigation.
   - Enter `"a"` and press `Enter` → confirm inline min-2-character error, no navigation.
   - Enter `"grace"` and press `Enter` (or click `Search`) → confirm navigation to `/verse-search?q=grace`.
3. On `/verse-search` (before owner approval):
   - Visit `/verse-search` with no query → confirm calm **Bible translation & source pending approval** banner, honest keyword-only disclosure, zero console errors, zero `503` on initial load, and zero external Bible API calls in DevTools Network.
   - Search `"grace"` and `"\"living water\""` → confirm `?q=` updates in URL, `/.netlify/functions/search-verses` returns `503 BIBLE_SEARCH_UNCONFIGURED`, and the UI shows a clear unavailable message echoing the query safely.
   - Submit empty input and `"a"` → confirm inline validation errors.
4. On `/verse-search` (once owner approves & configures Option A or B):
   - Search a common keyword → confirm loading indicator, matching verse text, `Book · Chapter · Verse`, translation badge, attribution notice (if set), and `Load more verses` when total > 10.
   - Search a multi-word phrase (unquoted AND double-quoted exact phrase) → confirm accurate matches.
   - Search a nonsense term → confirm neutral **No matching verses found** empty state (not red error text) and working `Clear search`.
   - Simulate offline/unavailable backend → confirm recoverable error state with `Try again`.
5. Test **mobile layout** (`390×844` and `768×1024`) on both `/` and `/verse-search`: confirm stacked input/button, `>= 44px` tap targets, readable text, no zoom on input focus, no horizontal overflow, and clean header hamburger menu.


---

## 11. Addendum — Server-Side Crossway ESV API Adapter (Matching Legacy Search Securely)

After adding `VITE_BIBLE_TOKEN` (40-char Crossway ESV API token) to local `d:\projects\kongsan\.env`, the owner requested analyzing the added Bible search source and rewriting the logic per the old search (`HEAD:src/pages/VerseSearch.jsx`).

### Analysis of What Was Added & Old Search Behavior
- **Local `.env` keys inspected (values never printed):** `VITE_SANITY_PROJECT_ID=s1n51hwm`, `VITE_SANITY_DATASET=production`, `VITE_SANITY_TOKEN=<REDACTED len=180>`, **`VITE_BIBLE_TOKEN=<REDACTED len=40>`**.
- **Sanity dataset check (`s1n51hwm`):** Still contains only `production` with `bibleVerse: 0`. No Sanity Bible dataset was added.
- **Old search (`HEAD:src/pages/VerseSearch.jsx`):** Called `https://api.esv.org/v3/passage/search/?q=...&page-size=10` directly from the browser with `Authorization: Token ${import.meta.env.VITE_BIBLE_TOKEN}`.
- **Live ESV API verification (`HTTP 200`):** Returns `{ page, total_results, total_pages, results: [{ reference, content }] }` (e.g., `grace` → `122` total results, `Esther 2:17`, `Acts 6:8`; `"in love"` → `20`; `living water` → `9`; `zzzznoesvmatchterm` → `0`, `results: []`).
- **ESV API terms & limits (Crossway docs):**
  - Free tier is strictly non-commercial (personal, church, Christian ministry use).
  - Rate limits: `60 req/min`, `1,000 req/hour`, `5,000 req/day`.
  - Local storage cap: max `500` verses or `1/2` of any book (so ESV data must **not** be imported/stored in Sanity; only brief transient HTTP caching `public, max-age=60, s-maxage=300` is used).
  - Required attribution: Crossway ESV copyright notice displayed beneath results.

### What Was Changed
- **Created [esv-search-adapter.js](../netlify/functions/_lib/esv-search-adapter.js):** Explicit, hardcoded allow-listed server-side adapter (`https://api.esv.org/v3/passage/search/`), `parseEsvReference` (handles all 66 books including `1 Kings`, `Psalm`/`Psalms`, `Song of Solomon`, verse ranges like `John 3:16-17`, and single-chapter books like `Jude 3`), `Authorization: Token <BIBLE_API_KEY>` sent strictly server-side, and default Crossway ESV copyright attribution.
- **Updated [bible-search-config.js](../netlify/functions/_lib/bible-search-config.js) & [bible-search-service.js](../netlify/functions/_lib/bible-search-service.js):** Added `esv_api` source type (auto-selected when server-only `BIBLE_API_KEY` is present and `BIBLE_SEARCH_SOURCE` is unset; rejects mismatched `BIBLE_TRANSLATION`; **never** reads `VITE_BIBLE_TOKEN` in production Netlify Functions), wired `executeEsvBibleSearch`, and preserved optional `verseLabel` for verse ranges.
- **Updated [bible-search-api.js](../src/lib/bible-search-api.js) & [VerseResultCard.jsx](../src/components/bible/VerseResultCard.jsx):** Preserved `verseLabel` and rendered `Verse N` vs `Verses N-M`.
- **Updated [vite.config.js](../vite.config.js):** Loads `.env` via Vite `loadEnv` strictly inside Node-only `configureServer` middleware (`apply: 'serve'`); temporarily maps `VITE_BIBLE_TOKEN` → `BIBLE_API_KEY` only for local dev with a console warning telling the owner to rename it to `BIBLE_API_KEY`.
- **Updated [.env.example](../.env.example):** Documented `BIBLE_SEARCH_SOURCE=esv_api` and server-only `BIBLE_API_KEY` alongside Option 2 (Sanity `bibleVerse`).

### Verification Results (Actual Command Outputs)
- **ESV unit + mocked error + live `vite dev` middleware test:** **PASS** — `ALL_ESV_SEARCH_TESTS_PASSED`:
  - `parseEsvReference` verified (`Esther 2:17`, `1 Kings 11:2`, `Song of Solomon 4:15`, `Psalm 91:14`, `John 3:16-17`, `Jude 3`).
  - Production config verified to ignore `VITE_BIBLE_TOKEN`, reject mismatched `KJV` with `esv_api`, propagate `429 Retry-After: 20`, and never leak token on `401`/`502`.
  - Live `vite dev` (`127.0.0.1:5182`): `?status=1` → `200 configured: true, sourceType: esv_api, translation: ESV`; `grace` p1 → `10/122` (`Esther 2:17`, `public, max-age=60, s-maxage=300`); `grace` p2 → `10` (`Acts 6:8`); `"in love"` → `10/20` (`Deuteronomy 10:15`); `living water` → `9/9` (`Nehemiah 3:26`); `zzzznoesvmatchterm` → `0/0`; empty & 1-char → `400`; `POST` → `405`; security warning emitted on dev stderr; zero token in any response.
- **Server bundle check (`esbuild`):** **PASS** — `SERVER_BUNDLE_CLEAN` (`0` hits for `import.meta.env`, `VITE_BIBLE_TOKEN`, `VITE_SANITY_TOKEN`).
- **SSR range check:** **PASS** — `RANGE_CARD_SSR_PASSED` (`John 3:16-17`, `Verses 16-17`).
- **ESLint:** `npm run lint` standalone — **PASS** (`exit 0`, 0 errors, 0 warnings). *(Initial parallel run hit transient `ENOENT` on `vite.config.js.timestamp-*.mjs` while `vite dev` ran simultaneously.)*
- **Production build:** `npm run build` — **PASS** (`exit 0`, `2086 modules transformed`, built in `16.44s`; `dist/assets/index-hhXClsMy.js` `457.30 kB` / gzip `132.37 kB`).
- **Literal secret & API scan (`dist/` & `src/`):** **PASS** — `LITERAL_VITE_SANITY_TOKEN_IN_DIST => 0`, `LITERAL_VITE_BIBLE_TOKEN_IN_DIST => 0`, `0` hits for `api.esv.org`, `VITE_BIBLE_TOKEN`, `VITE_SANITY_TOKEN`, `BIBLE_API_KEY` in both `dist/` and `src/`.
