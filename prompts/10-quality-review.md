# 10 — Quality Review (SEO, Accessibility, Performance & Responsive Pass)

**Phase:** Phase 10 — Focused Public Website Quality Pass (no redesign, no unrelated features)  
**Status:** Completed & verified locally (ESLint, production build, sitemap/robots generation, secret/obsolete scans, and real headless Chrome CDP checks across desktop, tablet, and mobile all passed — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [04-homepage.md](./04-homepage.md), [05-teaching-pages.md](./05-teaching-pages.md), [06-public-quiz.md](./06-public-quiz.md), [07-bible-verse-search.md](./07-bible-verse-search.md), [08-daily-devotional-content.md](./08-daily-devotional-content.md), [09-navigation-and-scope-cleanup.md](./09-navigation-and-scope-cleanup.md), [design/homepage.png](../design/homepage.png)

---

## 1. Goal and Scope

Execute a focused, non-destructive quality pass across the Kongsan public website inside the preserved **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** architecture — covering **SEO**, **Accessibility**, **Performance**, and **Responsive review** — without redesigning the UI or adding unrelated features.

### Included in This Pass
- **SEO:** Meaningful per-page titles and descriptions (with word-boundary truncation to `<= 160` chars), canonical URLs (deduplicated, query-string-safe on `/verse-search`), default Open Graph & Twitter card tags plus a neutral `1200x630` social image (`public/og-default.png`), build-time `dist/sitemap.xml` for published teaching posts and active public routes (excluding drafts and hidden/removed routes), `robots.txt` (`public/robots.txt` + synced `dist/robots.txt`), accurate JSON-LD structured data (`WebSite` + `SearchAction`, `Article`, `BreadcrumbList` with zero invented credentials or organization details), and `noindex` on 404, missing, and error states.
- **Accessibility:** Skip-to-main-content link (`#main-content`), mobile drawer `Tab`/`Shift+Tab` keyboard focus trap, WCAG AA contrast fixes (`placeholder:text-gray-500`, `text-gray-700` on `bg-slate-100`, `text-gray-600` small metadata), logical heading hierarchy verification, non-color cue (`AlertCircle` + `missing answer`) on Quiz validation jump buttons, `min-h-[44px]` touch-target consistency on Quiz controls, reliable once-only `<= 30s` timer screen-reader announcement, global `@media (prefers-reduced-motion: reduce)` rule + `motion-safe:animate-spin`, and verified `title` attributes on `YouTubeEmbed`.
- **Performance:** Route-level code splitting (`React.lazy` + `<Suspense>`) keeping `Home` eager (reducing initial homepage JS bundle by `~91.5 kB` raw / `~18.9 kB` gzip), eliminating redundant initial `?status=1` call on deep-linked `/verse-search?q=...` loads, tightening desktop `sizes` on `TeachingCard` (`overlay`) and `DailyTeachingCard`, verifying responsive Sanity image sizing and lazy loading (and zero videos on the homepage), and adding caching & security headers in `netlify.toml`.
- **Responsive & Visual Fix:** Verified real headless Chrome renders across desktop (`1351x900` / `1280x800`), tablet (`768x1024`), and mobile (`390x844`); compared homepage against `design/homepage.png`; caught and fixed a real Chromium `<legend>` border-overlap rendering defect on `Quiz.jsx`'s question card.

### Explicitly Out of Scope
- Redesigning the UI, altering Kongsan's visual direction, or modifying `sanity-studio/`.
- Adding authentication, Clerk, analytics, courses, learner accounts, comments, or new features.
- Inventing author credentials, organization legal identity, contact details, Privacy Policy, or Terms.
- Deleting preserved files (`src/pages/About.jsx`, `src/pages/Contact.jsx`, `src/data/bibleQuiz.json`, `src/assets/verse-finder.png`, `src/components/home/VerseOfTheDay.jsx`), modifying `d:\projects\kongsan\.env`, or replacing `public/logo.svg` (`OCRM`).
- Removing `axios` (actively used by `RandomVerse.jsx`) or `@emailjs/browser` (imported only by preserved unrouted `Contact.jsx`, `0` bytes in `dist/`).

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full 685 lines — Vite + React + JS + Netlify stack preserved per repository structure and prior phases).
- All previous phase reports: `prompts/00-repository-audit.md` through `prompts/09-navigation-and-scope-cleanup.md`.
- Visual reference: `design/homepage.png`.
- `seo-aeo-best-practices` skill + `references/technical-seo.md` and `references/structured-data.md`.
- `sanity-best-practices` skill (`SKILL.md`).
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router + Netlify, not Next.js).

---

## 3. Existing Code, Configuration, and Live Sanity State Inspected

- Inspected `index.html`, `package.json`, `eslint.config.js`, `netlify.toml`, `vite.config.js`, `tailwind.config.js`, `src/index.css`, `src/main.jsx`, `src/App.jsx`, `public/logo.svg`, `.env.example`, and `.env` key names only (values never printed: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`).
- Inspected all active pages (`Home`, `Teachings`, `TeachingDetail`, `DailyTeachings`, `Quizzes`, `Quiz`, `VerseSearch`, `NotFound`), all active components (`Header`, `Footer`, `RandomVerse`, `FeaturedQuiz`, `FeaturedSection`, `VerseFinderSection`, `DailyTeachingCard`, `TeachingCard`, `VerseResultCard`, `QuizCard`, `QuizResults`, `TeachingPortableText`, `YouTubeEmbed`), `src/lib/seo.js`, `src/lib/quiz-api.js`, `src/lib/sanity/{config,image,fetchers,validators,queries/*}.js`, and `netlify/functions/{get-quizzes,get-quiz}.js` + `_lib/quiz-public.js`.
- Verified live Sanity `s1n51hwm/production` (`perspective=published`):
  - `teaching`: **4** published docs (all `1200x550`, `hasAlt: false`, `hasSeo: false`, `hasVideo: false`).
  - `dailyTeaching`: **0**, `verseOfTheDay`: **0**, `quiz`: **0**.
  - Verified Sanity `apicdn.sanity.io` CORS: `http://localhost:5173` → `HTTP 200`, `https://kongsan.online` → `HTTP 200`, ephemeral `http://127.0.0.1:52336` → `HTTP 403` (expected CORS allowlist behavior).
- Ran recursive scans for motion classes, low-contrast candidates, `<img>` loading attributes, `<iframe>`/`<video>`, and heading tags across `src/`.
- Computed exact WCAG contrast ratios in Node for 25 color pairs before changing classes:
  - **Caught failures:** `gray-500` on `slate-100` (`4.41:1`, failed AA — `TeachingCard.jsx` `+{extraTagCount}`) and `gray-400` placeholder on white (`2.54:1` — `VerseFinderSection.jsx`, `VerseSearch.jsx`).
  - **Verified passing:** `gray-900` on `indigo-200` (`11.89:1`), `purple-300` (`10.04:1`), `pink-500` (`5.03:1`); `indigo-700` on `slate-200` (`6.41:1`); `blue-300` on `black/80` (`7.01:1`); `gray-300` on `black/90` (`11.81:1`); `gray-600` on `slate-100` (`6.90:1`); `indigo-600` on `slate-50` (`6.01:1`); `blue-600` bg + white (`5.17:1`); `indigo-600` bg + white (`6.29:1`); `emerald-800` on `emerald-50` (`7.29:1`); `amber-900` on `amber-50` (`8.75:1`).

---

## 4. Decisions and Assumptions

1. **Default site origin `https://kongsan.online`:** Confirmed in Sanity CORS list (`prompts/03-sanity-data-access.md`). Configurable via `SITE_URL` / `VITE_SITE_URL` for `sitemap.xml`, `robots.txt`, `dist/index.html`, and browser canonicals; falls back to `window.location.origin` in the browser when `VITE_SITE_URL` is unset. Flagged for owner confirmation.
2. **Neutral typographic `public/og-default.png` (`1200x630`):** Social scrapers ignore SVG `og:image`, and `public/logo.svg` still renders `OCRM`. Created a clean neutral PNG using Kongsan's existing indigo-purple-pink gradient and plain typography (no invented emblem/legal text). Flagged for owner replacement if an official brand card is preferred.
3. **Tag baseline `index.html` meta tags with `data-kongsan-seo="true"`:** Allows `src/lib/seo.js` to replace them cleanly on navigation with zero duplicate `<meta name="description">` or `og:*` tags, while non-JS scrapers still receive full defaults from `index.html`.
4. **No `Organization` legal/contact schema or invented author credentials:** JSON-LD includes only `WebSite` + `SearchAction` (`/`), `Article` (`author.name` only when present in Sanity; no jobTitle/credentials/URL/publisher logo), and `BreadcrumbList` (1-based accurate paths).
5. **Preserve `axios` & `@emailjs/browser`:** `axios` powers `RandomVerse.jsx` (restored per owner instruction in Phase 8 Addendum); `@emailjs/browser` is used only by preserved unrouted `Contact.jsx` and is completely tree-shaken out of `dist/` (`0` hits).
6. **Leave React Router v6 future-flag warnings untouched:** Harmless informational warnings (`v7_startTransition`, `v7_relativeSplatPath`), `0` console errors.
7. **Build-time sitemap (`dist/sitemap.xml` + `dist/robots.txt`):** Runs automatically via `npm run build` (`vite build && node scripts/generate-sitemap.mjs`). Queries published-only Sanity `teaching` slugs (and private quiz dataset slugs if server env vars are set; otherwise the 3 public quiz slugs from `legacy-bible-quiz.js`). Excludes drafts and removed/hidden routes.

---

## 5. Files Created and Modified

### Created
- `public/robots.txt` — crawler directives disallowing `/.netlify/functions/` + `Sitemap:` reference.
- `public/og-default.png` — `1200x630` (`149,419` bytes) neutral Kongsan Open Graph social preview card.
- `scripts/generate-sitemap.mjs` — zero-dependency build-time generator for `dist/sitemap.xml`, `dist/robots.txt`, and `SITE_URL` replacement in `dist/index.html`.
- `prompts/10-quality-review.md` (this report).

### Modified
- `package.json` — `"build": "vite build && node scripts/generate-sitemap.mjs"` and `"sitemap"` helper script.
- `eslint.config.js` — added `'scripts/**/*.mjs'` to Node ESLint block.
- `.env.example` — documented optional commented `VITE_SITE_URL` and `SITE_URL`.
- `index.html` — baseline title, `theme-color`, description, Open Graph (`1200x630` `og-default.png`), and Twitter card tags tagged `data-kongsan-seo="true"`.
- `netlify.toml` — added security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) and cache headers (`/assets/*` immutable, `/sitemap.xml` & `/robots.txt` 1 hour).
- `src/lib/seo.js` — explicit `VITE_SITE_URL` handling (never bare `import.meta.env`), word-boundary description truncation (`<= 160` chars), default `/og-default.png` fallback + dimensions, safe JSON-LD serialization & generators (`buildWebSiteJsonLd`, `buildBreadcrumbJsonLd`, `buildArticleJsonLd`), and `resetPageSeo` restoring defaults.
- `src/index.css` — global `@media (prefers-reduced-motion: reduce)` rule.
- `src/App.jsx` — `"Skip to main content"` link + `<main id="main-content" tabIndex={-1}>`, plus `React.lazy` + `<Suspense>` code splitting for secondary routes (`Home` kept eager).
- `src/components/layout/Header.jsx` — `Tab`/`Shift+Tab` keyboard focus trap inside the open mobile navigation dialog drawer.
- `src/components/home/TeachingCard.jsx` — fixed `+{extraTagCount}` contrast (`text-gray-500` → `text-gray-700`, `4.41:1` → `9.41:1`) and tightened desktop overlay `sizes` (`608px`).
- `src/components/home/DailyTeachingCard.jsx` — tightened desktop `sizes` (`608px`) and bumped metadata text (`text-gray-500` → `text-gray-600`).
- `src/components/home/VerseFinderSection.jsx` — fixed input placeholder contrast (`placeholder:text-gray-400` → `placeholder:text-gray-500`, `2.54:1` → `4.83:1`).
- `src/components/teaching/TeachingPortableText.jsx` — bumped inline image credit contrast (`text-gray-500` → `text-gray-600`).
- `src/pages/Home.jsx` — added `applyPageSeo` + `WebSite` (`SearchAction`) JSON-LD.
- `src/pages/Teachings.jsx` — updated title (`Bible Teachings | Kongsan`) + `BreadcrumbList` JSON-LD.
- `src/pages/DailyTeachings.jsx` — added `BreadcrumbList` JSON-LD.
- `src/pages/Quizzes.jsx` — added `BreadcrumbList` JSON-LD.
- `src/pages/TeachingDetail.jsx` — added `noindex: true` on `DATA_STATUS.ERROR` (alongside existing `Article` + `BreadcrumbList` via `buildTeachingSeoData`).
- `src/pages/Quiz.jsx` — fixed `<legend>` border-overlap defect in Chromium (`float-left` + `clear-both`), `motion-safe:animate-spin`, non-color `AlertCircle` + `missing answer` cue on question jump strip, `min-h-[44px]` touch targets on jump/retry/error buttons, reliable once-only `<= 30s` screen-reader announcement, and helper text `text-gray-600`.
- `src/pages/VerseSearch.jsx` — added `BreadcrumbList` JSON-LD, skipped redundant initial `?status=1` call when landing on a valid `?q=...` URL, fixed placeholder contrast (`placeholder:text-gray-500`), hero empty icon (`text-indigo-600`), and attribution text (`text-gray-600`).

---

## 6. Functional and Visual Requirements Review

- **Homepage vs `design/homepage.png`:** Visually inspected full-page desktop (`1351x900`), tablet (`768x1024`), and mobile (`390x844`) captures. Preserves exact layout order, soft blue-to-pink Verse of the Day band (now showing real `Ephesians 2:13 (World English Bible)` with zero `1 NaN:9` bug), pale gradient `Test Your Knowledge` card (clean fallback graphic until a quiz image is uploaded), pale gradient `Verse Finder` real search form (no static PNG), `Daily Short Teachings` empty state + `View more >`, high-contrast `Latest Teachings` overlay cards (major legibility improvement over the old faded screenshot), and minimal `© 2027 Kongsan` footer with 5 public links.
- **Teaching pages:** Crisp 3-column `/teachings` grid with labeled search/category controls; `/teaching/:slug` preserves natural `1200x550` hero aspect ratio, readable body line length (`max-w-[68ch]`), and clean mobile spacing.
- **Quiz pages:** `/quizzes` displays 3 public quizzes; `/quiz/:slug` now cleanly contains its `<legend>` question text inside the rounded card on both desktop and mobile (defect caught & fixed during visual review), with `44x44` jump buttons and non-color missing-answer cues.
- **Verse Search:** Clean mobile stacked layout, `Translation: ESV (English Standard Version)` badge, working `X` clear button without overlapping input text, single request on direct `?q=grace` load, and zero overflow.

---

## 7. Security, Privacy, and Content-Licensing Considerations

- `dist/` scan confirmed **`0` hits** for `VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `SANITY_API_READ_TOKEN`, `SANITY_QUIZ_DATASET`, `BIBLE_API_KEY`, `legacy-bible-quiz`, `bibleQuiz`, `api.esv.org`, `emailjs`, `clerk`, and **`0` occurrences of literal local `.env` token values**.
- `scripts/generate-sitemap.mjs` reads only explicitly named keys, uses `perspective=published` + `!(_id in path("drafts.**"))`, and never logs token values or emits quiz answer keys.
- `src/lib/seo.js` references only explicit `import.meta.env.VITE_SITE_URL` (never bare `import.meta.env`) and escapes `<`, `>`, `&`, `\u2028`, `\u2029` inside JSON-LD `<script>` tags.
- `netlify.toml` adds `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`.

---

## 8. Acceptance Criteria

- [x] Meaningful page titles, descriptions (`<= 160` chars), canonical URLs, OG/Twitter metadata, `og-default.png`, `sitemap.xml` (published-only, 12 URLs), `robots.txt`, and accurate JSON-LD implemented with zero duplicate head tags and zero invented author/org details.
- [x] Drafts, `/admin`, `/videos`, `/about`, `/contact`, and `/quiz` redirect excluded from `sitemap.xml`; 404/missing/error pages emit `noindex`.
- [x] Semantic HTML, logical heading hierarchy (`h1Count: 1`, `headingJump: false` on all loaded routes), skip-to-content link, labeled inputs (`unlabeledInputs: 0`), mobile drawer focus trap + Escape + focus return, visible focus rings, AA contrast fixes, non-color Quiz cues (`AlertCircle` + text/ARIA), accessible YouTube `title`, and reduced-motion rules verified.
- [x] Responsive Sanity image sizing (`auto=format`, verified `naturalW: 608` desktop / `384` tablet / `358` mobile on Home, `422` on Teachings, `896` desktop / `357` mobile on TeachingDetail), lazy loading below the fold, zero videos on Homepage, route code splitting (`-91.5 kB` raw / `-18.9 kB` gzip initial JS), and duplicate `/verse-search?q=...` status request eliminated.
- [x] Real headless Chrome audit: `0` console errors, `0` failed requests, `0` horizontal overflow across all 13 route/viewport checks.
- [x] `npm run lint` (`0` errors, `0` warnings) and `npm run build` (`sitemap.xml` + `robots.txt` generated) pass cleanly.
- [x] `prompts/10-quality-review.md` created.

---

## 9. Checks Run & Actual Results

| Check | Command / Method | Actual Result |
| --- | --- | --- |
| ESLint | `npm run lint` | **PASS (`LINT_EXIT=0`)** — 0 errors, 0 warnings |
| Production build + sitemap/robots | `npm run build` (`vite build && node scripts/generate-sitemap.mjs`) | **PASS (`BUILD_EXIT=0`)** — `2,115` modules transformed in `12.27s`. Initial `dist/assets/index-*.js`: `398.37 kB` (`126.85 kB` gzip), down from `489.86 kB` (`145.72 kB` gzip) in Phase 9. `dist/sitemap.xml`: **12 published URLs** (5 public pages + 4 published teachings with `_updatedAt` `<lastmod>` + 3 public quiz slugs). `dist/robots.txt` written. |
| Secret & obsolete-content scan (`dist/`) | PowerShell `Select-String` + literal local `.env` token checks | **PASS** — `0` hits across all 18 checks including `LITERAL_VITE_SANITY_TOKEN_IN_DIST => 0` and `LITERAL_VITE_BIBLE_TOKEN_IN_DIST => 0`. |
| WCAG contrast calculations | Node luminance script (25 pairs) | **PASS** — 2 failing pairs fixed (`4.41:1` → `9.41:1`, `2.54:1` → `4.83:1`); all checked active pairs pass AA. |
| Sanity `apicdn.sanity.io` CORS | `Invoke-WebRequest` with `Origin` headers | **PASS** — `http://localhost:5173 => HTTP 200`, `https://kongsan.online => HTTP 200`, ephemeral `http://127.0.0.1:52336 => HTTP 403` (expected). |
| Real headless Chrome CDP audit (`verify-quality.mjs`) | Spawned `chrome.exe --headless=new` against `dist/` + real Netlify Function handlers (forwarding `apicdn.sanity.io` with CORS header strictly inside the test session, zero edits to remote Sanity or local port `5173` which was already occupied) | **PASS (exit 0)** — Across all 13 checks (`/`, `1351x900`, `768x1024`, `390x844`; `/teachings`; `/teaching/:slug` desktop & mobile; `/daily-teachings`; `/quizzes`; `/quiz/bible-knowledge-quiz` desktop & mobile; `/verse-search?q=grace` desktop & mobile; `/does-not-exist`): `consoleErrors: []`, `failedRequests: []`, `overflowX: false`, `h1Count: 1`, `headingJump: false`, `unlabeledInputs: 0`, `descCount: 1`, `ogTitleCount: 1`, `hasSkipLink: true`, `hasMainId: true`. Verified `WebSite`, `BreadcrumbList`, `Article`, and `noindex` tags; verified `VerseSearch?q=grace` makes **1** function call (no duplicate `?status=1`); verified mobile drawer (`openOk: true`, `closedOk: true`, focus returned, `tabTrapCheck: wrappedForward: true, wrappedBack: true`); verified Quiz missing-answer cue (`hasAlert: true`, `missingAriaLabel: "Question 1, unanswered, missing answer"`, `hasMissingIcon: true`). Only console warnings: 2 React Router v6 future-flag notices. |
| Visual screenshot inspection | `read_file` on captured PNGs vs `design/homepage.png` | **PASS** — Caught and fixed `Quiz.jsx` `<legend>` border-overlap defect in Chromium; re-captured and confirmed clean on both `quiz-desktop.png` and `quiz-mobile.png`. |
| Sanity Studio checks | Not re-run | `sanity-studio/` was untouched in Phase 10 (last verified `0 errors, 0 warnings` in Phase 9). |

### Known Test Gaps (Cannot Be Exercised Without Owner Content)
- No published Sanity `teaching` currently has a `videoUrl`, so live `YouTubeEmbed.jsx` iframe rendering in Chromium was verified via code inspection and prior Phase 5 tests rather than a live post.
- `dailyTeaching`, `verseOfTheDay`, and Sanity `quiz` documents currently have `0` published entries in `s1n51hwm/production` (quizzes currently use the 3 cleaned server-side quizzes with gradient fallback cards).

---

## 10. Issues That Cannot Be Fixed Without Owner Input

1. **Replace `public/logo.svg` (`OCRM`) and optionally `public/og-default.png`:** Provide official Kongsan favicon/logo and brand social preview graphic.
2. **Confirm production canonical domain (`https://kongsan.online`):** Confirm or set `SITE_URL` and `VITE_SITE_URL` in Netlify build settings so `sitemap.xml`, `robots.txt`, `index.html`, and canonical URLs match the live domain.
3. **Add Sanity `alt` text (and optional `seo` fields) to the 4 published teachings:** All 4 currently have `hasAlt: false` and `hasSeo: false` (falling back to the teaching title/excerpt).
4. **Rotate/clean local & Netlify secrets:** Remove `VITE_SANITY_TOKEN` and rename `VITE_BIBLE_TOKEN` → server-only `BIBLE_API_KEY` in `d:\projects\kongsan\.env` and Netlify; revoke/rotate the `viewer` token `video-example` (`g-gDJw18Q5XCco`) and remove the stale WebContainer CORS origin in Sanity Manage; confirm Crossway ESV non-commercial terms apply to Kongsan.
5. **Provision private Sanity quiz dataset & quiz cover images:** Create a private dataset + `viewer-published` token (`SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_READ_TOKEN`) and upload quiz cover images if moving quizzes into Sanity Studio.
6. **Confirm `dailyTeaching` / `verseOfTheDay` publishing & timezone:** Publish real `dailyTeaching` entries (so the homepage and `/daily-teachings` populate) and confirm whether to keep `RandomVerse` (`bible-api.com` WEB) or switch to Sanity-managed `VerseOfTheDay` (and confirm official timezone if daily rotation is wanted).
7. **Review preserved unrouted files & legacy Sanity docs:** Decide whether to supply real copy for `About.jsx` / `Contact.jsx` (or delete them and uninstall `@emailjs/browser`), delete unimported `src/assets/verse-finder.png` / `src/data/bibleQuiz.json`, and review/archive the 3 published `video` docs in Sanity `production`.
8. **Optional SSR / prerendering for non-JS social scrapers:** Because Kongsan is a Vite SPA (no SSR/SSG), crawlers that do not execute JavaScript see the static defaults in `index.html` for all routes. Decide later if route-level prerendering or Netlify Edge metadata injection is needed for per-teaching WhatsApp/Facebook link previews.
9. **Optional dependency cleanup:** `axios` (`~35 kB` gzip) is used only in `RandomVerse.jsx` and could be replaced with native `fetch` later if desired.

---

## 11. Exact Manual Test Steps

1. Run `npm run build` and confirm `dist/sitemap.xml` (12 URLs), `dist/robots.txt`, and `dist/og-default.png` are generated cleanly.
2. Deploy or run locally on `http://localhost:5173` (or `https://kongsan.online`) and inspect `<head>` on `/`, `/teachings`, `/teaching/10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei`, `/daily-teachings`, `/quizzes`, `/quiz/bible-knowledge-quiz`, `/verse-search?q=grace`, and `/does-not-exist`: confirm single `<meta name="description">`, single `og:title`, valid `canonical`, `og:image`, JSON-LD (`WebSite` / `Article` / `BreadcrumbList`), and `noindex` on `/does-not-exist`.
3. Press `Tab` immediately on page load and confirm the **"Skip to main content"** link appears visibly and jumps focus to `#main-content`.
4. At mobile width (`390x844`), open the hamburger menu, press `Tab` past the last link and `Shift+Tab` past the close button to confirm focus stays trapped inside the drawer, then press `Escape` to verify focus returns to the menu button.
5. Open `/quiz/bible-knowledge-quiz` on desktop and mobile: confirm the question text sits cleanly inside the rounded white card (not cutting the top border), jump to Question 5, click **Submit Quiz** unanswered, and verify the alert box plus `!` icon + `missing answer` ARIA label on unanswered jump buttons.
6. Verify `/verse-search?q=grace` fires only one `/.netlify/functions/search-verses?q=grace&page=1&pageSize=10` request in the Network tab (no redundant `?status=1`).
7. Turn on OS **Reduce Motion** preference, submit a quiz, and confirm the spinner does not animate (`motion-safe:animate-spin`).
8. Verify `/robots.txt` and `/sitemap.xml` load directly on the deployed Netlify site with no SPA HTML fallback.
