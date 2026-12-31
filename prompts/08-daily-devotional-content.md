# 08 — Daily Devotional Content (Verse of the Day, Daily Short Teachings & Archive)

**Phase:** Phase 8 — Sanity-Powered Devotional Content Sections & `/daily-teachings` Archive  
**Status:** Implemented & verified locally (all 6 devotional scenarios, live Sanity GROQ scoping/sort checks, SSR renders, ESLint, production build, secret/fixture scans, and Vite preview HTTP smoke tests passed; interactive Chrome DevTools visual check blocked — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [04-homepage.md](./04-homepage.md), [05-teaching-pages.md](./05-teaching-pages.md), [06-public-quiz.md](./06-public-quiz.md), [07-bible-verse-search.md](./07-bible-verse-search.md)

---

## 1. Goal and Scope

Complete Kongsan's Sanity-powered devotional content sections inside the existing **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** application without adding accounts, authentication, courses, hardcoded devotional content, or a complicated calendar/scheduling system.

### Included in This Phase
1. **A. Verse of the Day**
   - Fetch the active published `verseOfTheDay` document from Sanity (`fetchActiveVerseOfTheDay` / `ACTIVE_VERSE_OF_THE_DAY_QUERY`).
   - Display verse text, formatted book/chapter/verse (or verse range) reference, and explicit translation identifier.
   - Zero random verse selection and zero invented verses in frontend code.
   - Graceful empty state when no active verse is published (including when `text` is blank/whitespace-only).
   - Fixed a subtle GROQ ordering bug caught against live Sanity (`null` sorts **first** in `desc` order): added `defined(displayDate) desc` so undated active entries never outrank dated active entries.
   - Editable directly through Sanity Studio (`Kongsan Content` → `Verse of the Day`).
   - Documented current selection rules and optional date-specific timezone requirements below and in [sanity-studio/README.md](../sanity-studio/README.md).
2. **B. Daily Short Teachings**
   - Fetch published `dailyTeaching` documents from Sanity (`fetchPublishedDailyTeachings` / `DAILY_TEACHINGS_LIST_QUERY`).
   - Prominently display the Sanity-uploaded image (`aspect-[4/3]`, `object-cover`, hotspot/crop aware, responsive `srcSet`/`sizes` with `auto=format`, `loading="lazy"`, `decoding="async"`) and meaningful alt text (`imageAlt`).
   - Display title, short teaching text (`summary`), optional publication date (`showDate` prop, enabled where useful), optional Bible reference (including `bibleReference.translation` when configured), and optional link to the related full teaching post (`/teaching/:slug`) validated via `normalizeSlug`.
   - Enforce published-only filtering (`perspective: 'published'` and `!(_id in path("drafts.**"))`) on both `dailyTeaching` and its referenced `relatedTeaching` (a reference pointing to a draft teaching resolves to `null`).
   - Zero hardcoded images or devotional text in React components.
3. **C. `/daily-teachings` Archive Page**
   - Added a clean, focused `/daily-teachings` archive page (`src/pages/DailyTeachings.jsx`) matching the existing visual language of `/teachings` and `/quizzes`.
   - Displays published items newest-first (`order(defined(publishedAt) desc, publishedAt desc, _id asc)`) with server-side `Load more daily teachings` pagination (`pageSize: 9`).
   - Linked from the homepage **Daily Short Teachings** section header (`View more >` → `/daily-teachings`) without altering the screenshot-matched 6-link desktop header.
   - No calendar widget, date picker, or complex scheduling UI added.

### Explicitly Out of Scope
- Migrating to Next.js or TypeScript.
- Enabling automated daily Verse of the Day rotation (pending owner timezone confirmation).
- Editing Sanity Studio schemas (existing `verseOfTheDay` and `dailyTeaching` schemas are already validated with `0 errors, 0 warnings`) or modifying live Sanity documents (`s1n51hwm/production` remains untouched).
- Adding a `/daily-teachings/:slug` individual detail route (not requested).
- Adding a calendar, editorial workflow, authentication, Clerk, analytics, or AI features.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full 685 lines — Vite + React + JS + Netlify stack preserved per repository structure and prior phases).
- All previous phase reports: `prompts/00-repository-audit.md` through `prompts/07-bible-verse-search.md`.
- `sanity-best-practices` skill (`SKILL.md`).
- Existing Sanity schemas: `sanity-studio/schemaTypes/documents/verse-of-the-day.js`, `sanity-studio/schemaTypes/documents/daily-teaching.js`, `sanity-studio/schemaTypes/shared/validation.js`, `sanity-studio/schemaTypes/shared/bible-books.js`, `sanity-studio/structure/index.js`.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router, not Next.js).

---

## 3. Existing Code, Configuration, and Live Sanity State Inspected

### Existing Code Inspected
- `src/pages/Home.jsx` — already loads `fetchActiveVerseOfTheDay` and `fetchPublishedDailyTeachings({ page: 1, pageSize: DEFAULT_QUERY_LIMITS.dailyTeachings.homepage })` (4 items); `Daily Short Teachings` `FeaturedSection` lacked a `linkTo` pointing to `/daily-teachings`.
- `src/components/home/VerseOfTheDay.jsx` — rendered Sanity verse text, `formatBibleReference(verse)`, and `translation`; checked `!verse` but not whitespace-only `verse.text`.
- `src/components/home/DailyTeachingCard.jsx` — rendered responsive Sanity image (`aspect-[4/3]`, `400/640/800w`), `imageAlt`, `publishedAt`, `bibleReference`, `title`, `summary`, and optional `Read full teaching` link; did not validate `relatedTeaching.slug` with `normalizeSlug`, did not display `bibleReference.translation` when configured, lacked `headingLevel`/`sizes`/`showDate` props for archive reuse, and lacked descriptive `aria-label` on repeated `"Read full teaching"` links.
- `src/lib/sanity/queries/verse-of-the-day.js` — ordered `displayDate desc, _updatedAt desc` (without `defined(displayDate) desc`, which caused `null` dates to sort first in GROQ `desc` order).
- `src/lib/sanity/queries/daily-teaching.js` — ordered `publishedAt desc, _id asc` (without `defined(publishedAt) desc`); `relatedTeaching` subquery using `select(defined(relatedTeaching._ref) => *[... _id == ^.relatedTeaching._ref && defined(slug.current) && !(_id in path("drafts.**"))][0]{...}, null)` verified working against live Sanity.
- `src/App.jsx`, `src/components/layout/Header.jsx`, `src/components/layout/Footer.jsx`, `src/pages/Teachings.jsx`, `src/pages/Quizzes.jsx`, `src/lib/seo.js`.

### Live Sanity Dataset Check (`s1n51hwm` / `production`, `perspective=published`)
- `verseOfTheDay`: **0** published documents (**0** active).
- `dailyTeaching`: **0** published documents.
- `teaching`: **4** published documents.
- Anonymous `perspective=raw` draft check for `dailyTeaching` & `verseOfTheDay`: **0** drafts visible anonymously.
- Live GROQ ordering checks confirmed:
  - `[{"d": "2026-12-30"}, {"d": null}, {"d": "2026-12-31"}] | order(d desc)` → `[{"d": null}, {"d": "2026-12-31"}, {"d": "2026-12-30"}]` (**confirmed bug fixed!**).
  - `order(defined(d) desc, d desc, u desc)` → dated entries first (newest date first, tie-broken by `_updatedAt desc`), undated entries last (most recently updated first).
  - `order(s asc)` on `["scheduled", "active"]` → `["active", "scheduled"]`.
  - `order(defined(p) desc, p desc, id asc)` → newest `publishedAt` first, `null` last.

---

## 4. Selection Rules, Timezone Policy, Decisions & Assumptions

### Verse of the Day Selection Rules & Timezone
- **Current live behavior (manual active selection):**
  - `Home.jsx` calls `fetchActiveVerseOfTheDay({ signal })` with **no** `displayDate` parameter.
  - `ACTIVE_VERSE_OF_THE_DAY_QUERY` selects published `verseOfTheDay` documents with `status == "active"` and `!(_id in path("drafts.**"))`, ordered by `defined(displayDate) desc, displayDate desc, _updatedAt desc`, taking `[0]`.
  - Dated active entries take precedence over undated active entries; if multiple active entries share the same `displayDate` (or both omit it), the most recently updated published entry wins.
  - If no published active entry exists (or `text` is blank), the UI renders `"No Verse of the Day has been published yet. Please check back soon."` — never a random verse or fabricated text.
- **Optional date-specific scheduling (`displayDate` + `status: "scheduled"`):**
  - Schema field `displayDate` stores a plain ISO calendar date (`YYYY-MM-DD`) with **no timezone offset**.
  - Helper `VERSE_OF_THE_DAY_BY_DATE_QUERY` matches `displayDate == $displayDate && status in ["active", "scheduled"] && !(_id in path("drafts.**"))`, preferring `active` over `scheduled` (`status asc`), then `_updatedAt desc`.
  - **Automated daily rotation is NOT enabled yet** because the owner has not confirmed the official publishing timezone. Do not use server UTC or visitor local browser time to switch the daily verse automatically.
  - When the owner confirms an IANA timezone (e.g., `Asia/Kolkata` or `UTC`), callers should format the target date explicitly with `Intl.DateTimeFormat('en-CA', { timeZone: '<OWNER_TZ>' })` and pass it as `displayDate` to `fetchActiveVerseOfTheDay`.

### Daily Short Teachings Rules & Assumptions
- **Editing & ordering:** Managed in Sanity Studio under `Kongsan Content` → `Daily Short Teachings`. Required Studio fields: `title`, `slug`, `summary`, `image` (with hotspot), `imageAlt`, `publishedAt`. Optional: `bibleReference` (with optional `translation` and `note`), `relatedTeaching` (reference to `teaching`).
- **Date order:** Ordered newest first (`defined(publishedAt) desc, publishedAt desc, _id asc`). Homepage displays up to `4` items (`DEFAULT_QUERY_LIMITS.dailyTeachings.homepage`); `/daily-teachings` displays paginated pages of `9`.
- **Publication date display:** Displayed subtly alongside the optional Bible reference using `MMM d, yyyy` (`<time dateTime={teaching.publishedAt}>`), as dates give useful context for daily devotionals and chronological archive sorting. `DailyTeachingCard` also accepts `showDate={false}` if ever needed without a date.
- **Related full teaching link:** Validated with `normalizeSlug`. GROQ resolves `relatedTeaching` to `null` if the referenced teaching is a draft, unpublished, or missing a slug. When present, renders `Read full teaching` with WCAG 2.5.3-compliant `aria-label="Read full teaching: <title>"`.
- **Header navigation unchanged:** Desktop header keeps the exact 6 links matching `design/homepage.png` (`Home`, `About`, `Teachings`, `Quiz`, `Search Verse`, `Contact`). `/daily-teachings` is linked from the homepage **Daily Short Teachings** `View more >` link. *(Flagged for owner confirmation if a top-nav link is also desired.)*
- **`defined(slug.current)` filter:** Retained on `DAILY_TEACHINGS_LIST_QUERY` to match Sanity Studio's required `slug` field and Phase 3 contract.

---

## 5. Files Created and Modified

### Created
- `src/pages/DailyTeachings.jsx` — `/daily-teachings` archive page (published-only, newest first, `pageSize: 9`, Load More pagination, loading/empty/error+retry states, SEO metadata).
- `prompts/08-daily-devotional-content.md` (this file).

### Modified
- `src/lib/sanity/queries/verse-of-the-day.js` — fixed `ACTIVE_VERSE_OF_THE_DAY_QUERY` ordering (`defined(displayDate) desc, displayDate desc, _updatedAt desc`) so undated active docs never outrank dated active docs.
- `src/lib/sanity/queries/daily-teaching.js` — guarded `DAILY_TEACHINGS_LIST_QUERY` ordering with `defined(publishedAt) desc, publishedAt desc, _id asc`.
- `src/components/home/VerseOfTheDay.jsx` — treated blank/whitespace-only `verse.text` as empty state and trimmed displayed text/translation.
- `src/components/home/DailyTeachingCard.jsx` — added `headingLevel`, `sizes`, and `showDate` props; validated `relatedTeaching.slug` via `normalizeSlug`; displayed optional `bibleReference.translation`; added descriptive `aria-label` on `Read full teaching`.
- `src/pages/Home.jsx` — added `linkTo="/daily-teachings"` on the `Daily Short Teachings` `FeaturedSection`.
- `src/App.jsx` — registered `<Route path="/daily-teachings" element={<DailyTeachings />} />`.
- `sanity-studio/README.md` — documented exact `verseOfTheDay` selection rules, timezone policy, and `dailyTeaching` ordering.

*(Zero changes to `sanity-studio/schemaTypes/`, `package.json`, `netlify/functions/`, or `d:\projects\kongsan\.env`.)*

---

## 6. Functional, Visual, and Accessibility Requirements

- **Verse of the Day:** Preserves exact `design/homepage.png` soft blue-to-pink gradient band (`<h1>Bible Verse for You</h1>`) and `bg-slate-200` card; displays quote, `– Book Chapter:Verse`, and `(translation)` when active, or calm empty state otherwise.
- **Daily Short Teachings (Home & Archive):** Crisp full-opacity `4:3` Sanity-uploaded image at the top of every white rounded card, responsive `srcSet` (`400w`, `640w`, `800w`, `auto=format`), meaningful `alt`, subtle date + optional Bible reference (with translation if set), title (`h3` on Home under `h2`, `h2` on `/daily-teachings` under `h1`), short teaching text, and optional `Read full teaching` link (`min-h-[44px]`).
- **Archive (`/daily-teachings`):** Calm header matching `/teachings`, `Back to Home` link, result count, responsive `1 / 2 / 3`-column grid, `Load more daily teachings` pagination with duplicate-ID merge guard, distinct loading / empty / error+retry states, dynamic SEO tags (`title`, `description`, `canonical`, `og:*`) cleaned up on unmount, zero horizontal overflow.

---

## 7. Security, Privacy, and Content-Licensing Considerations

- Public read-only tokenless Sanity client only (`perspective: 'published'` + `!(_id in path("drafts.**"))`).
- Draft `verseOfTheDay`, draft `dailyTeaching`, and `relatedTeaching` references pointing to draft `teaching` documents are excluded.
- `relatedTeaching.slug` validated with `normalizeSlug` (blocks `javascript:` or malformed paths).
- React plain-text escaping verified against `<script>` and HTML tags in verse text and translation fields.
- Zero `dangerouslySetInnerHTML`, zero cookies, zero `localStorage`/`sessionStorage`, zero auth/Clerk, zero hardcoded images or fabricated Bible verses.
- Zero tokens or test fixtures in `src/` or `dist/`.

---

## 8. Acceptance Criteria

- [x] Active Verse of the Day fetched from Sanity, displaying text, book/chapter/verse reference, and translation.
- [x] No random verse selection and no invented verse when none is published.
- [x] Graceful empty state verified when no active verse is published (and when `text` is blank/whitespace).
- [x] Editable through Sanity Studio (`Kongsan Content` → `Verse of the Day`) with timezone & selection rules documented.
- [x] Published daily short teachings fetched from Sanity with prominent responsive Sanity image, `imageAlt`, title, short text, optional date, optional Bible reference (with optional translation), and optional validated link to full teaching.
- [x] Draft daily short teachings and draft `relatedTeaching` targets excluded.
- [x] Zero hardcoded devotional text or images in React components.
- [x] `/daily-teachings` archive page added with sensible newest-first date ordering and simple Load More pagination (no complex calendar/scheduling).
- [x] All 6 requested test scenarios verified (see Section 9).
- [x] `npm run lint` and `npm run build` pass with 0 errors and 0 warnings.
- [ ] Live signed-out browser test with real published Sanity `verseOfTheDay` & `dailyTeaching` documents + interactive Chrome DevTools visual check across desktop/tablet/mobile — pending owner publishing content in Sanity Studio and Chrome `DevToolsActivePort` availability.

---

## 9. Checks Run & Actual Results

| Check | Command / Method | Actual Result |
| --- | --- | --- |
| Live Sanity devotional counts & GROQ semantics | `Invoke-RestMethod` + Node live queries against `s1n51hwm/production` (`published` & `raw`) | **PASS** — `votd_pub: 0`, `votd_active: 0`, `daily_pub: 0`, `teachings_count: 4`, anonymous drafts `0`; verified `select(... _id == ^.relatedTeaching._ref ...)` scoping, caught & verified fix for `null`-first GROQ `desc` sorting, confirmed `status asc` (`active` before `scheduled`). |
| Phase 8 automated suite (all 6 required scenarios + pagination + XSS + SEO + live Sanity) | `node ".../scratch/verify-devotional.mjs"` (bundled via `esbuild` with real React components, fetchers, and synthetic fixtures) | **PASS (exit 0)** — `ALL_PHASE_8_DEVOTIONAL_TESTS_PASSED`:<br>• `SCENARIO_1_ONE_ACTIVE_VOTD`: dated active beats undated active, excludes draft & archived, renders `1 Corinthians 13:4-7 (TEST-TR)` and verse text; single-date lookup & invalid calendar date guard passed.<br>• `SCENARIO_2_NO_ACTIVE_VOTD`: returns `empty`/`null`, renders calm empty state, ignores drafts/archived, handles whitespace-only text without empty quotes.<br>• `SCENARIO_3_MULTIPLE_PUBLISHED_DAILY`: returns 3 published items ordered newest-first (`dt-linked`, `dt-unlinked`, `dt-draft-ref`); pagination `pageSize=2` disjoint (`2` + `1`).<br>• `SCENARIO_4_DRAFT_DAILY_EXCLUDED`: draft daily teaching excluded from query and pagination total.<br>• `SCENARIO_5_NO_RELATED_TEACHING`: unlinked item AND item pointing to a draft teaching both resolve `relatedTeaching: null` and omit `Read full teaching` link; responsive `srcSet` (`400w/640w/800w`, `auto=format`), `loading="lazy"`, and `imageAlt` verified.<br>• `SCENARIO_6_LINKED_TO_FULL_TEACHING`: renders `/teaching/fixture-full-teaching` with WCAG 2.5.3 `aria-label`, `John 3:16-17 (TEST-TR)`, rejects malformed `javascript:` slug, `showDate={false}` omits `<time>`.<br>• `XSS`, `Home` section order + `/daily-teachings` link, `DailyTeachings` archive SSR, `seo.js` title/canonical, and `LIVE_SANITY_CHECK` (`votd=empty, daily=empty, 0 errors`) all passed. |
| ESLint | `npm run lint` | **PASS (exit 0)** — `LINT_EXIT=0` (0 errors, 0 warnings). |
| Production build | `npm run build` | **PASS (exit 0)** — `BUILD_EXIT=0`, `2087 modules transformed`, built in `11.81s` (`dist/index.html` `0.56 kB`, `dist/assets/index-HjcRFwHS.css` `35.48 kB`, `dist/assets/index-DNQXiY_N.js` `463.74 kB` / gzip `133.03 kB`). |
| Secret, fixture & storage scan (`src/` & `dist/`) | PowerShell `Select-String` + literal local `.env` token check | **PASS** — `0` hits in both `src/` and `dist/` for `VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`, `BIBLE_API_KEY`, `bible-api\.com`, `api\.esv\.org`, `unsplash`, `sk[A-Za-z0-9]{60,}`, `FIXTURE_`, `TEST-TR`, `Fixture verse`, `LITERAL_VITE_SANITY_TOKEN_IN_DIST`, `LITERAL_VITE_BIBLE_TOKEN_IN_DIST`, plus `0` hits in `src/` for `dangerouslySetInnerHTML`, `localStorage`, `sessionStorage`, `clerk`. |
| Vite preview HTTP smoke test | `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4176 --strictPort` + `Invoke-WebRequest` | **PASS** — `/`, `/daily-teachings`, `/teachings`, `/quizzes`, `/verse-search` all returned `HTTP 200` with `hasRoot=True`; preview server stopped cleanly. |
| Chrome DevTools availability check | `Test-Path "$env:LOCALAPPDATA\Google\Chrome\User Data\DevToolsActivePort"` | **BLOCKED (`False`)** — Interactive visual/responsive browser audit could not run; manual steps below. |

---

## 10. Exact Manual Test Steps (Live Sanity Studio + Public Site)

1. Run `npm run dev` and open `/` signed out (currently before publishing devotional docs):
   - Confirm **Bible Verse for You** shows `"No Verse of the Day has been published yet. Please check back soon."` (no random verse).
   - Confirm **Daily Short Teachings** shows `"No daily short teachings have been published yet. Please check back soon."` and a working `View more >` link to `/daily-teachings`.
   - Click `View more >` → confirm `/daily-teachings` renders cleanly with `Back to Home` and `"No daily short teachings available yet"`.
2. **One active Verse of the Day:** In Sanity Studio (`sanity-studio`, `npm run dev` → `http://localhost:3333`), create and **Publish** one `verseOfTheDay` entry with `status: "active"`, approved translation identifier, verse text, book, chapter, and verse/range. Reload `/` → confirm text, reference, and `(translation)` render inside the gradient card.
3. **No active Verse of the Day:** Change that entry's `status` to `"archived"` and **Publish** (or unpublish). Reload `/` → confirm the calm empty state returns immediately.
4. **Multiple published short teachings:** In Sanity Studio, create and **Publish** 2+ `dailyTeaching` items with uploaded images, meaningful `imageAlt`, titles, summaries, distinct `publishedAt` dates, and one with a `bibleReference`.
   - Reload `/` → confirm images render prominently at full opacity (responsive Sanity CDN URLs in DevTools Network), newest first, with alt text, title, summary, date, and Bible reference.
   - Open `/daily-teachings` → confirm all published items appear newest first.
5. **Draft short teaching:** Create a `dailyTeaching` in Studio and **leave it unpublished (Draft)**. Reload `/` and `/daily-teachings` → confirm the draft does **not** appear.
6. **Item with no related full teaching:** Leave `relatedTeaching` empty on one published daily teaching → confirm no `Read full teaching` link appears on its card.
7. **Item linked to a full teaching:** Set `relatedTeaching` on a second published daily teaching to a **published** `teaching` post → confirm `Read full teaching` appears and navigates to `/teaching/:slug`. *(Optional check: point to a draft teaching → confirm no link renders.)*
8. Check responsive layouts at `390px` (mobile), `768px` (tablet), and `1280px+` (desktop) for zero horizontal overflow, clean card stacking, `>= 44px` tap targets, and visible keyboard focus rings.


---

## 11. Addendum — Restored Old Random Verse Logic for Homepage "Bible Verse for You"

Per explicit owner instruction (*"use the old logic for the bible verse fotr you section in homepage"*):

- **Restored [RandomVerse.jsx](../src/components/home/RandomVerse.jsx)** using the original endpoint (`https://bible-api.com/?random=verse`, `axios.get`, public domain World English Bible, zero API key required, CORS `Access-Control-Allow-Origin: *`).
- **Fixed the legacy reference-parsing bug (`1 NaN:9`):** Uses `response.data.reference` directly instead of fragile `split(" ")` / `split(":")` parsing, so numbered books (`1 Corinthians 1:9`), multi-word books (`Song of Solomon 2:1`), single-chapter books (`Jude 3`), and verse ranges (`Romans 8:28-29`) render accurately.
- **Improved robustness & transparency:** Normalizes whitespace/newlines in verse text, displays the translation returned by the API (`translation_name`, falling back to uppercase `translation_id`), adds `AbortController` cancellation (safe under React 18 `<StrictMode>` double-mount), `10s` timeout, accessible loading (`role="status"`), error (`role="alert"`) + `Try again` retry button (`min-h-[44px]`), and keeps zero hardcoded fallback verses.
- **Updated [Home.jsx](../src/pages/Home.jsx):** Renders `<RandomVerse />` at the top of the homepage in the exact `design/homepage.png` section position and styling, removing the unused `verseState`, `loadVerse`, `VerseOfTheDay`, and `fetchActiveVerseOfTheDay` imports.
- **Preserved Sanity schema & component:** `sanity-studio/schemaTypes/documents/verse-of-the-day.js`, `src/lib/sanity/queries/verse-of-the-day.js`, and `src/components/home/VerseOfTheDay.jsx` remain intact if you later want to switch back to Sanity-managed Verse of the Day.
- **Translation note:** Homepage **Bible Verse for You** displays **World English Bible (WEB, Public Domain)** from `bible-api.com`, while `/verse-search` uses **ESV** via the server-side Crossway API adapter. Each surface displays its own translation explicitly.

### Addendum Verification Results
- **SSR, parser & live API check:** **PASS** — `RandomVerse` SSR (`Bible Verse for You`, `Loading Bible verse...`, no `NaN`), `Home` section order (`Bible Verse for You` → `Test Your Knowledge` → `Bible Verse Finder` → `Daily Short Teachings` → `Latest Teachings`), `/daily-teachings` link present, all 6 `parseRandomVerseResponse` edge cases (`1 Corinthians 1:9`, `Song of Solomon 2:1`, `Romans 8:28-29`, `Jude 3`, whitespace-only, `null`), and live `axios.get('https://bible-api.com/?random=verse')` returned `Genesis 19:29 (World English Bible)` (`HTTP 200`, `ACAO: *`).
- **ESLint:** `npm run lint` — **PASS** (`LINT_EXIT=0`, 0 errors, 0 warnings).
- **Production build:** `npm run build` — **PASS** (`BUILD_EXIT=0`, `2137 modules transformed`, built in `15.00s`; `dist/assets/index-2U8w0CLv.js` `497.82 kB` / gzip `147.34 kB`).
