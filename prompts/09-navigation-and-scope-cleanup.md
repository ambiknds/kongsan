# 09 — Navigation, Footer, Routes & Scope Cleanup

**Phase:** Phase 9 — Public Navigation, Footer, Route Scope, About/Contact Review & Helpful 404 Page  
**Status:** Implemented & verified locally (ESLint, production build, Sanity Studio schema validation & lint, SSR route/header/footer/404 checks, Netlify-compatible SPA fallback simulation for 18 direct refreshes + static assets, live `vite dev` route & Netlify Function checks, and secret/obsolete-content scans all passed; interactive Chrome DevTools visual/mobile check blocked by missing `DevToolsActivePort` — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [04-homepage.md](./04-homepage.md), [05-teaching-pages.md](./05-teaching-pages.md), [06-public-quiz.md](./06-public-quiz.md), [07-bible-verse-search.md](./07-bible-verse-search.md), [08-daily-devotional-content.md](./08-daily-devotional-content.md)

---

## 1. Goal and Scope

Audit and tighten Kongsan's complete public navigation, footer, routes, and existing pages inside the preserved **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** architecture so the final site focuses strictly on Bible teachings, daily short teachings, public quizzes, and Bible verse search — with zero auth/accounts, zero courses/learner features, zero obsolete Videos/Podcasts or public `/admin` routes, a simple relevant footer, a helpful 404 page, and preserved `About.jsx`/`Contact.jsx` draft files pending owner review.

### Included in This Phase
1. Full review of every route, `<Link to=...>`, `navigate(...)`, `Header.jsx`, `Footer.jsx`, `NotFound.jsx`, `About.jsx` (including git history), `Contact.jsx` (including git history), `netlify.toml`, `README.md`, `SANITY_SETUP.md`, and standalone `sanity-studio/`.
2. Confirmed standalone Sanity Studio (`sanity-studio/`) validates (`0 errors, 0 warnings`), lints (`0 errors, 0 warnings`), has a built `dist/` bundle, and remains untouched as the content management interface.
3. Tightened `Header.jsx`:
   - Keeps the clean white top bar, `Kongsan` brand link on the left, desktop horizontal nav on `>= 1024px`, and accessible mobile hamburger menu drawer on `< 1024px`.
   - Focused links: **Home** (`/`), **Teachings** (`/teachings`), **Quizzes** (`/quizzes`), **Search Verse** (`/verse-search`).
   - Removed unconfirmed `About` and `Contact` links from public navigation pending owner-provided content/details.
   - Highlighted `Teachings` when viewing `/teachings`, `/teaching/:slug`, **and** `/daily-teachings`.
   - Added `whitespace-nowrap` on desktop links, mobile drawer body scroll lock (`overflow: hidden` with cleanup), and `matchMedia('(min-width: 1024px)')` auto-close so resizing to desktop never leaves an open drawer stuck in state.
4. Upgraded `Footer.jsx`:
   - Simple, low-height slate bar (`border-t border-slate-200 bg-slate-100`).
   - Replaced `@ Kongsan` with `© ${currentYear} Kongsan` (no invented legal entity suffix).
   - Added 5 working public links (`Home`, `Teachings`, `Daily Teachings`, `Quizzes`, `Bible Verse Search`) with `min-h-[44px]` mobile tap targets and visible focus rings.
5. Updated `App.jsx`:
   - Removed `/about` and `/contact` from public routes (source files preserved untouched on disk — see Section 4).
   - Kept all working public routes: `/`, `/teachings`, `/teaching/:slug`, `/daily-teachings`, `/quizzes`, `/quiz/:slug`, `/quiz` (`-> /quizzes` redirect), `/verse-search`, and `*` (`NotFound`).
   - Added `ScrollToTop` so route changes scroll cleanly back to the top when navigating from the footer or cards.
6. Replaced `NotFound.jsx` with a useful Kongsan-styled 404 page:
   - `noindex` SEO metadata (`applyPageSeo` / `resetPageSeo`).
   - Clear `404` label, `<h1>Page Not Found</h1>`, helpful description, primary `Back to Home` link (`/`), and 4 quick links (`Teachings`, `Daily Teachings`, `Quizzes`, `Bible Verse Search`).
   - Removed the `navigate(-1)` (`Go Back`) button that could trap visitors or send them off-site.
7. Updated `README.md` and `SANITY_SETUP.md` concisely so documentation points to the active `sanity-studio/` workspace and reflects the actual public routes and scope status.

### Explicitly Out of Scope
- Deleting `src/pages/About.jsx`, `src/pages/Contact.jsx`, `src/data/bibleQuiz.json`, `src/assets/verse-finder.png`, or `src/components/home/VerseOfTheDay.jsx`.
- Deleting or modifying `sanity-studio/`, live Sanity documents (`video`, `teaching`, etc.), or `D:\projects\kongsan_old\studio-kongsan-database`.
- Inventing Kongsan organization bio, email, phone, address, legal entity name, Privacy Policy, or Terms of Service.
- Replacing `public/logo.svg` (`OCRM` favicon — awaits owner logo asset).
- Modifying `package.json`, `netlify.toml`, `netlify/functions/`, or `d:\projects\kongsan\.env`.
- Adding login, signup, Clerk, analytics, courses, modules, instructors, learner dashboards, or progress tracking.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full 685 lines — Vite + React + JS + Netlify stack preserved per repository structure and prior phases).
- All previous phase reports: `prompts/00-repository-audit.md` through `prompts/08-daily-devotional-content.md`.
- Visual reference: `design/homepage.png` (`1351x1886`).
- Sanity Studio docs/config: `sanity-studio/package.json`, `sanity-studio/sanity.config.js`, `sanity-studio/sanity.cli.js`, `sanity-studio/schemaTypes/index.js`, `sanity-studio/README.md`.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router + Netlify, not Next.js).

---

## 3. Complete Audit of Navigation, Footer, Routes, Pages & Dependencies

### A. Existing Pages & Scope Review

| File / Route | Owner Content? | Status After Phase 9 |
| --- | --- | --- |
| `src/pages/Home.jsx` (`/`) | Sanity-driven (+ `bible-api.com` random verse per Phase 8 Addendum) | **Active** — in Header & Footer |
| `src/pages/Teachings.jsx` (`/teachings`) | Sanity-driven (4 published) | **Active** — in Header, Footer & 404 |
| `src/pages/TeachingDetail.jsx` (`/teaching/:slug`) | Sanity-driven (4 published) | **Active** — linked from Home, Teachings, Daily Teachings |
| `src/pages/DailyTeachings.jsx` (`/daily-teachings`) | Sanity-driven (0 published) | **Active** — linked from Home (`View more >`), Footer & 404; highlights `Teachings` in Header |
| `src/pages/Quizzes.jsx` (`/quizzes`) | Server-side quiz API (3 quizzes) | **Active** — in Header, Footer & 404 |
| `src/pages/Quiz.jsx` (`/quiz/:slug`; `/quiz` redirects to `/quizzes`) | Server-side quiz API (strictly graded on server) | **Active** — linked from Home & Quizzes |
| `src/pages/VerseSearch.jsx` (`/verse-search`) | Server-side Crossway ESV adapter | **Active** — in Header, Footer & 404 |
| `src/pages/NotFound.jsx` (`*`) | N/A | **Updated** — helpful 404 with `Back to Home`, quick links & `noindex` |
| `src/pages/About.jsx` (`/about`) | **No confirmed owner-specific Kongsan content** (generic Christian resources template copy from initial commit `1304bfa`; never mentions "Kongsan"; contains typo `"our platform community of believers"`; uses `<h2>` instead of `<h1>`, inactive `prose prose-lg`, no SEO) | **Preserved on disk (NOT deleted)**, hidden from Header, Footer & public routes pending owner review |
| `src/pages/Contact.jsx` (`/contact`) | **No owner-provided contact details** (`support@christianresources.com`, `+1 (555) 123-4567`, `123 Faith Street, Spiritual City, SC 12345`, generic hours; broken EmailJS placeholders `YOUR_SERVICE_ID`, `YOUR_TEMPLATE_ID`, `YOUR_PUBLIC_KEY`; unstyled borderless inputs; `<h2>` instead of `<h1>`; no SEO) | **Preserved on disk (NOT deleted)**, hidden from Header, Footer & public routes so visitors never see fake details or a broken form |
| `src/pages/Admin.jsx` (`/admin`) | Out of scope & critical token risk | **Already removed in Phase 1**; verified 0 files/routes/links remain |
| `src/pages/Videos.jsx` (`/videos`) | Out of scope standalone videos | **Already removed in Phase 1**; verified 0 files/routes/links remain |
| `src/pages/VideoPlayer.jsx` (`/video/:slug`) | Out of scope standalone videos | **Already removed in Phase 1**; verified 0 files/routes/links remain |
| `src/components/home/FeaturedVideo.jsx` | Out of scope standalone videos | **Already removed in Phase 1**; verified 0 files/links remain |
| Podcasts UI / routes | Out of scope | **Confirmed absent** (0 routes/pages/components in `src/`) |
| Login / Signup / Clerk / Courses / Modules / Instructors / Dashboard / Progress | Out of scope | **Confirmed absent** (0 packages, env vars, routes, links, or UI; `Quizzes.jsx:208` says `"No sign-in required."`, which is accurate) |
| Privacy Policy / Terms | Not requested, no legal details provided | **Omitted** — see Section 7 |

### B. Sanity Studio Confirmation (`sanity-studio/`)
- Standalone **Sanity Studio v7.1.0** (JavaScript/ESM) is **preserved intact** in `d:\projects\kongsan\sanity-studio\`.
- Active schemas (`schemaTypes/index.js`): `teaching`, `dailyTeaching`, `verseOfTheDay`, `quiz` (+ objects `bibleReference`, `seo`, `quizOption`, `quizQuestion` and blocks `teachingImage`, `scriptureQuote`). Standalone `video`, `podcast`, and `post` are unregistered; `bibleVerse` remains deferred pending licensing decision.
- `sanity schemas validate`: **0 errors, 0 warnings** (`STUDIO_VALIDATE_EXIT=0`).
- `npm --prefix sanity-studio run lint`: **0 errors, 0 warnings** (`STUDIO_LINT_EXIT=0`).
- Prebuilt `sanity-studio/dist/` present (`index.html`, `favicon.ico`, `static/`, `vendor/`).
- Legacy external Studio backup `D:\projects\kongsan_old\studio-kongsan-database` remains untouched.

### C. Obsolete / Unreferenced Assets & Dependencies Flagged (Not Deleted)
- `src/assets/verse-finder.png` (`4,713` bytes) — unimported anywhere in `src/` (replaced in Phase 4).
- `src/data/bibleQuiz.json` (`13,700` bytes) — unimported anywhere in `src/` (cleaned and moved server-side in Phase 6).
- `@emailjs/browser` (`package.json`) — imported **only** by preserved unrouted `src/pages/Contact.jsx` (`0` bytes in `dist/`).
- `public/logo.svg` (`710` bytes) — still renders `"OCRM"` (leftover branding from another project; awaits owner logo/favicon asset).
- `src/components/home/VerseOfTheDay.jsx` — preserved intentionally per Phase 8 Addendum for optional future switch from `RandomVerse` back to Sanity-managed Verse of the Day.
- Sanity `production` still holds **3 published `video` documents** (untouched for owner review/export/migration).
- Note on `YouTubeEmbed.jsx` & `validateYouTubeUrl`: **in-scope** (optional YouTube embeds inside published `teaching` posts, not standalone Videos pages) — kept intact.

### D. Netlify Routing Configuration (`netlify.toml`)
```toml
[[redirects]]
from = "/*"
to = "/index.html"
status = 200

[build]
command = "npm run build"
publish = "dist"

[build.environment]
NODE_VERSION = "22"

[functions]
directory = "netlify/functions"
node_bundler = "esbuild"
```
- `force` is **not** set, so Netlify serves real static files (`dist/assets/*`, `dist/logo.svg`) and `/.netlify/functions/*` first, falling back to `/index.html` (`200`) for every SPA route and direct browser refresh.

---

## 4. Decisions and Assumptions

1. **Preserve `About.jsx` and `Contact.jsx` on disk, hide from public navigation & routes:** Because neither file contains confirmed owner-provided Kongsan content (and `Contact.jsx` contains fake US `555` phone/address placeholders plus broken EmailJS IDs), hiding them prevents serving misleading information or dead forms while honoring *"Do not delete existing About or Contact content without reviewing it first."* Re-enable either route in `App.jsx`, `Header.jsx`, and `Footer.jsx` as soon as the owner provides confirmed copy/details.
2. **Concise header labels matching the screenshot:** `Home`, `Teachings`, `Quizzes`, `Search Verse` — keeps the header simple and faithful to `design/homepage.png`, updates `Quiz` → `Quizzes` to match the `/quizzes` listing route, and highlights `Teachings` on `/daily-teachings` as well as `/teaching/:slug`.
3. **Simple relevant footer:** `© <year> Kongsan` + `Home`, `Teachings`, `Daily Teachings`, `Quizzes`, `Bible Verse Search`. Gives direct site-wide access to the `/daily-teachings` archive without crowding the top header, and avoids inventing any legal suffix or unrequested legal links.
4. **Do not add Privacy Policy or Terms yet:** Actual runtime functionality has zero accounts, cookies, local/session storage, analytics, newsletter signups, payments, or active contact form (see Section 7).
5. **Keep `axios` (used by `RandomVerse.jsx`) and `@emailjs/browser` (used by preserved `Contact.jsx`):** Neither breaks builds, and `@emailjs/browser` is tree-shaken completely out of `dist/` (`0` hits) now that `Contact.jsx` is unrouted.
6. **Helpful 404 page (`noindex`):** Replaces `navigate(-1)` with `Back to Home` and 4 section links. Note that on a Netlify SPA, unknown paths return HTTP `200` with `index.html` and React Router renders the 404 page with `<meta name="robots" content="noindex">`.

---

## 5. Files Modified and Created

### Modified
- `src/components/layout/Header.jsx` — focused 4-link nav (`Home`, `Teachings`, `Quizzes`, `Search Verse`), `/daily-teachings` active highlight under `Teachings`, `whitespace-nowrap`, mobile drawer scroll lock & `>= 1024px` resize auto-close.
- `src/components/layout/Footer.jsx` — `© <year> Kongsan` + 5 working public links (`Home`, `Teachings`, `Daily Teachings`, `Quizzes`, `Bible Verse Search`).
- `src/pages/NotFound.jsx` — Kongsan-styled 404 page with `noindex`, `Back to Home`, and 4 quick links (removed `navigate(-1)`).
- `src/App.jsx` — removed `/about` and `/contact` from active `<Routes>` (files preserved on disk) and added `ScrollToTop`.
- `README.md` — updated Studio path, public route table, and current scope status.
- `SANITY_SETUP.md` — updated active Studio path to `sanity-studio/` (noting `D:\projects\kongsan_old\studio-kongsan-database` as legacy backup) and updated schema status.

### Created
- `prompts/09-navigation-and-scope-cleanup.md` (this file).

### Preserved Untouched
- `src/pages/About.jsx`, `src/pages/Contact.jsx`, `sanity-studio/**`, `netlify.toml`, `netlify/functions/**`, `package.json`, `public/logo.svg`, `src/data/bibleQuiz.json`, `src/assets/verse-finder.png`, `src/components/home/VerseOfTheDay.jsx`, `d:\projects\kongsan\.env`.

---

## 6. Functional, Visual, and Accessibility Requirements

- **Header:** Simple white top bar, `Kongsan` wordmark left, 4 clean links right on desktop (`>= 1024px`), accessible hamburger menu button (`aria-label`, `aria-expanded`, `aria-controls`) and slide-over dialog drawer (`Escape`, backdrop click, close button, route change, resize auto-close, body scroll lock, focus restoration) on mobile/tablet (`< 1024px`).
- **Footer:** Subtle top border, `bg-slate-100`, `© <year> Kongsan`, 5 wrapped working links, `min-h-[44px]` mobile tap targets, visible focus rings, stacks cleanly on narrow viewports with no overflow.
- **404 Page:** Calm white card on pale slate gradient, `404` label, `<h1>Page Not Found</h1>`, plain-language message, `Back to Home` button (`/`), 4 quick links (`Teachings`, `Daily Teachings`, `Quizzes`, `Bible Verse Search`), `<meta name="robots" content="noindex">`.
- **Every link tested:** Every link in `Header`, `Footer`, and `NotFound` maps strictly to an active route in `App.jsx`.

---

## 7. Security, Privacy, and Content-Licensing Considerations

### Privacy Policy / Terms Assessment (Based on Actual Site Behavior)
- **Data collected by Kongsan:** None (no accounts, no login, no cookies, no `localStorage`/`sessionStorage`, no analytics, no payments, no newsletter, no active contact form).
- **Third-party runtime connections made by the public site:**
  1. **Sanity Content CDN** (`s1n51hwm`, read-only published teachings/devotionals/images).
  2. **`bible-api.com`** (anonymous random verse `GET` on Homepage — World English Bible, public domain).
  3. **`youtube-nocookie.com`** (only when a published teaching includes a YouTube embed, `loading="lazy"`).
  4. **Netlify Functions** (`/.netlify/functions/{get-quizzes,get-quiz,submit-quiz,search-verses}` — stateless; `search-verses` proxies keywords server-side to Crossway ESV API without storing or forwarding user identifiers).
- **Verdict:** No Privacy Policy or Terms page is fabricated or added because none is required by current data collection and no owner legal identity/address/contact details exist. Add owner-reviewed Privacy Policy / Terms pages if an active contact form, analytics, newsletter, or legal request is introduced later.

### Security Hygiene Verified
- Zero `VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`, `BIBLE_API_KEY`, `christianresources`, `YOUR_SERVICE_ID`, `YOUR_TEMPLATE_ID`, `YOUR_PUBLIC_KEY`, `123 Faith Street`, `(555) 123-4567`, `emailjs`, `bibleQuiz`, `legacy-bible-quiz`, `api.esv.org`, `verse-finder.png`, or `clerk` strings in `dist/` (and `0` literal local `.env` token occurrences in `dist/`).
- Old unauthenticated `/admin` write surface remains removed; `sanity-studio/` remains separate.

---

## 8. Acceptance Criteria

- [x] Kongsan brand and simple header preserved from screenshot (`Home`, `Teachings`, `Quizzes`, `Search Verse`).
- [x] Mobile hamburger menu remains functional with keyboard, backdrop, scroll-lock, focus restore, and resize auto-close handling *(interactive browser tap test pending manual check — see Section 9)*.
- [x] Zero login/signup links, zero Clerk, zero public-site authentication.
- [x] Zero courses, modules, instructors, learner dashboards, or progress pages.
- [x] Obsolete Videos and Podcasts navigation, routes, and pages confirmed removed (existing Sanity `video` docs untouched; teaching YouTube embeds preserved).
- [x] Old custom `/admin` editor confirmed removed; standalone `sanity-studio/` confirmed valid and preserved.
- [x] Footer kept simple, clean, and relevant (`© <year> Kongsan` + 5 working public links).
- [x] No fabricated Privacy Policy, Terms, About, or Contact details published; `About.jsx` and `Contact.jsx` preserved on disk for owner review.
- [x] Every Header, Footer, and 404 link verified to point to a working route.
- [x] Useful 404 page added (`Back to Home`, 4 quick links, `noindex`).
- [x] Direct route refreshes verified on Netlify-compatible `/* -> /index.html 200` SPA routing and live `vite dev`.
- [x] `npm run lint` and `npm run build` pass with 0 errors and 0 warnings.

---

## 9. Checks Run & Actual Results

| Check | Command / Method | Actual Result |
| --- | --- | --- |
| Sanity Studio schema validation | `npm --prefix d:\projects\kongsan\sanity-studio run schemas:validate` | **PASS (`STUDIO_VALIDATE_EXIT=0`)** — `0 errors`, `0 warnings` |
| Sanity Studio lint | `npm --prefix d:\projects\kongsan\sanity-studio run lint` | **PASS (`STUDIO_LINT_EXIT=0`)** — `0 errors`, `0 warnings` |
| Root ESLint | `npm run lint` | **PASS (`LINT_EXIT=0`)** — `0 errors`, `0 warnings` |
| Production build | `npm run build` | **PASS (`BUILD_EXIT=0`)** — `2,115` modules transformed in `12.36s` (`dist/index.html` `0.56 kB`, `dist/assets/index-D3h-d37c.css` `35.22 kB`, `dist/assets/index-DUirstLo.js` `489.79 kB` / gzip `145.72 kB` — `8.03 kB` smaller than Phase 8 after unrouting `Contact.jsx` / `@emailjs/browser`) |
| Phase 9 automated suite (`verify-phase9.mjs`) | `NODE_PATH=d:\projects\kongsan\node_modules node ".../scratch/verify-phase9.mjs"` | **PASS (exit 0)** — `ALL_PHASE_9_VERIFICATIONS_PASSED`: `netlify.toml` valid (no `force = true`), `App.jsx` exact 9 route declarations, `Header` SSR + link scope + mobile button a11y + all 9 active-state checks, `Footer` SSR + `© <year> Kongsan` + 5 valid links, `NotFound` SSR + `<h1>Page Not Found</h1>` + `Back to Home` + 4 quick links (no `Go Back`), 23 route-match & removed-route 404 checks (including `/admin`, `/videos`, `/video/sample`, `/podcasts`, `/about`, `/contact`, `/login`, `/signup`, `/courses`, `/modules`, `/instructors`, `/dashboard`, `/progress`, `/privacy-policy`, `/terms`), Netlify SPA fallback (`/* -> /index.html 200`) across 18 direct refreshes + static JS/CSS/SVG MIME checks, and file preservation/deletion assertions. |
| Security & obsolete-content scan (`dist/`) | PowerShell `Select-String` + literal local `.env` token check | **PASS** — `0` hits across all 19 patterns and `0` hits for `LITERAL_VITE_SANITY_TOKEN` and `LITERAL_VITE_BIBLE_TOKEN`. |
| Live `vite dev` route & Netlify Function check (`127.0.0.1:5183`) | `vite` dev server + `Invoke-WebRequest` | **PASS (exit 0)** — All 14 direct route refreshes (`/`, `/teachings`, `/teaching/10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei`, `/daily-teachings`, `/quizzes`, `/quiz`, `/quiz/bible-knowledge-quiz`, `/verse-search`, `/verse-search?q=grace`, `/admin`, `/videos`, `/about`, `/contact`, `/nonexistent`) returned `HTTP 200 hasRoot=True`; `/.netlify/functions/get-quizzes` => `200 count=3`; `get-quiz?slug=bible-knowledge-quiz` => `200 leakedAnswerOrExp=False`; `search-verses?status=1` => `200 configured=True translation=ESV`. Server stopped cleanly. |
| Interactive Chrome DevTools desktop/mobile QA | `Test-Path "$env:LOCALAPPDATA\Google\Chrome\User Data\DevToolsActivePort"` | **BLOCKED (`False`)** — No Chrome debugging session available; manual browser verification steps below. |

---

## 10. Exact Manual Test Steps

1. Run `npm run dev` (or deploy/preview on Netlify) and open `/` while signed out.
2. **Desktop header (`>= 1024px`):** Verify `Kongsan` on the left and 4 links on the right (`Home`, `Teachings`, `Quizzes`, `Search Verse`) with zero `About`, `Contact`, `Videos`, `Podcasts`, `Admin`, `Login`, or `Sign Up` links. Click every link and confirm each navigates cleanly and scrolls to the top.
3. **Active states:** Visit `/teachings`, `/teaching/10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei`, and `/daily-teachings` — confirm `Teachings` stays highlighted; visit `/quizzes` and `/quiz/bible-knowledge-quiz` — confirm `Quizzes` stays highlighted; visit `/verse-search` — confirm `Search Verse` stays highlighted.
4. **Mobile hamburger menu (`390px` & `768px`):** Open menu, confirm body cannot scroll behind the drawer, test `Escape`, reopen and click backdrop, reopen and click every link, and test resizing the browser from `< 1024px` to `>= 1024px` while open (drawer should auto-close cleanly).
5. **Footer:** Scroll to the bottom on `/` and other pages. Verify `© <year> Kongsan` and all 5 links (`Home`, `Teachings`, `Daily Teachings`, `Quizzes`, `Bible Verse Search`) work and stack neatly on mobile with zero horizontal overflow.
6. **Direct browser refreshes (Netlify / SPA routing):** Press F5 directly on `/`, `/teachings`, `/teaching/10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei`, `/daily-teachings`, `/quizzes`, `/quiz` (confirm redirect to `/quizzes`), `/quiz/bible-knowledge-quiz`, and `/verse-search?q=grace` — confirm every route loads cleanly with zero server 404.
7. **Removed routes & 404 page:** Visit `/admin`, `/videos`, `/video/sample`, `/podcasts`, `/about`, `/contact`, `/login`, `/courses`, and `/does-not-exist` — confirm each renders the Kongsan `404 Page Not Found` page with working `Back to Home` and 4 quick links, and `<meta name="robots" content="noindex">` in `<head>`.
8. **Separate Sanity Studio:** Confirm `cd sanity-studio && npm run dev` still starts cleanly (with owner project access) without affecting the public website.
