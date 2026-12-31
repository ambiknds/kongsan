# 04 — Kongsan Homepage Implementation

**Phase:** Phase 4 — Homepage matching `design/homepage.png`  
**Status:** Implemented & verified locally (lint, build, secret scan, live Sanity fetchers, SSR component states, and preview HTTP checks passed; interactive Chrome DevTools visual check blocked — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [design/homepage.png](../design/homepage.png)

---

## 1. Goal and Scope

Implement the Kongsan public homepage in the existing **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** application, reproducing the supplied reference screenshot (`design/homepage.png`, `1351x1886`) closely in layout, spacing, proportions, typography, gradients, card backgrounds, shadows, and visual hierarchy.

### Exact Homepage Order
1. Header / navigation (`Header.jsx`)
2. Verse of the Day (`VerseOfTheDay.jsx`) — soft blue-to-pink gradient section, centered title, light-colored verse card, Sanity-managed verse & reference (no hardcoded verse, graceful fallback)
3. Test Your Knowledge / featured quiz (`FeaturedQuiz.jsx`) — pale gradient section, centered heading & subtitle, large image-led quiz card loaded from Sanity (clean empty state when none published)
4. Verse Finder (`VerseFinderSection.jsx`) — pale gradient section, centered heading & subtitle, white search panel with keyword input and Search button routing to `/verse-search?q=...` (no static image)
5. Daily Short Teachings (`DailyTeachingCard.jsx`) — published short teachings from Sanity with the Sanity-uploaded image as the primary visual element, title, short text, optional link to the full teaching post when configured (clean empty state when none published)
6. Latest Teachings (`FeaturedSection.jsx` + `TeachingCard.jsx`) — latest 2 published teaching posts from Sanity, matching the screenshot cleanly
7. Footer (`Footer.jsx`) — preserved minimal `@ Kongsan` slate footer matching the screenshot

### Explicitly Out of Scope
- Migrating to Next.js or TypeScript.
- Redesigning `/teachings`, `/teaching/:slug`, `/quiz`, `/about`, or `/contact` (only minimal compatibility handling in `TeachingCard.jsx` and `?q=` query-param reading in `VerseSearch.jsx`).
- Building a Bible verse search backend or activating `bibleVerse` schema (pending owner translation/licensing approval).
- Moving quiz answer keys to a private dataset or refactoring `Quiz.jsx` (future quiz phase).
- Installing new npm packages, adding animations/decorative effects not in the screenshot, or modifying `package.json`.
- Adding authentication, login/signup links, Clerk, analytics, or AI SDKs.
- Hardcoding fake verses, sample teachings, sample quizzes, or Unsplash image URLs.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full 685 lines — Vite + React + JS + Netlify stack preserved per explicit user instruction).
- Previous phase reports: `prompts/00-repository-audit.md`, `prompts/01-foundation-and-cleanup.md`, `prompts/02-sanity-studio-and-schemas.md`, `prompts/03-sanity-data-access.md`.
- Visual reference: `design/homepage.png` (`1351x1886` desktop capture) and user-uploaded identical screenshot.
- `sanity-best-practices` skill (`SKILL.md`).
- Phase 3 data-access API & schemas: `src/lib/sanity/{index,config,client,image,result,validators,fetchers}.js`, `src/lib/sanity/queries/{teaching,daily-teaching,verse-of-the-day,quiz,bible-verse}.js`, and `sanity-studio/schemaTypes/documents/{verse-of-the-day,daily-teaching,quiz}.js`.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router, not Next.js).

---

## 3. Existing Code, Configuration, and Live Sanity State Inspected

### Key Existing Files
- `src/App.jsx` — routes `/`, `/about`, `/contact`, `/quiz`, `/teachings`, `/teaching/:slug`, `/verse-search`, `*`.
- `src/components/layout/Header.jsx` — white bar, `Kongsan` left, 6 desktop links (`Home`, `About`, `Teachings`, `Quiz`, `Search Verse`, `Contact`), mobile hamburger menu (`lg:hidden`) lacking ARIA labels, Escape close, backdrop close, and prefix active highlighting.
- `src/components/layout/Footer.jsx` — `bg-slate-100`, centered `@ Kongsan` (exact match to screenshot).
- `src/pages/Home.jsx` — previously rendered `RandomVerse` (`bible-api.com`), hardcoded `FEATURED_QUIZ` with Unsplash URL, static `verse-finder.png`, and inline GROQ query for 2 teachings (no `dailyTeaching` section).
- `src/components/home/RandomVerse.jsx` — called `https://bible-api.com/?random=verse` via `axios`; broke on multi-word book names (`1 NaN:9` visible in reference screenshot!).
- `src/components/home/FeaturedQuiz.jsx` — used inactive Tailwind v3 `aspect-w-16 aspect-h-9` classes and hardcoded `/quiz` link.
- `src/components/home/FeaturedSection.jsx` — clean heading + `View more >` wrapper.
- `src/components/home/TeachingCard.jsx` — `opacity-30` image with missing white text color (poor readability/contrast), stray leading `•`, hardcoded Unsplash fallback, unguarded `format(new Date(...))`, and hover lift/scale animations.
- `src/pages/Teachings.jsx` — also renders `TeachingCard`, passing raw `slug: { current }`.
- `src/pages/VerseSearch.jsx` — temporary unavailable notice (no Bible API token or call).

### Live Sanity Dataset Check (`s1n51hwm` / `production`, public, published-only)
- `teaching`: **4** published docs (latest 2 match the screenshot: `10 TYLLI KI DAW KUMNO BAN SHANIAH HA U BLEI` and `KA KHUBOR SHAPHANG HABA PHIM TIP KUMNO BAN LEH`; `imageUrl.asset` present, `imageUrl.alt` currently missing).
- `dailyTeaching`: **0** published docs.
- `verseOfTheDay`: **0** published docs (`active`: 0).
- `quiz`: **0** published docs.
- `bibleVerse`: **0** published docs.

### Screenshot Measurements (`1351x1886`)
- Header height: `~64px` (`bg-white shadow-sm`).
- White space above Verse of the Day: `~96px` (`pt-24` on desktop).
- Verse of the Day band: `y=160..422` (`262px` tall) — `from-indigo-200 via-purple-300 to-pink-500`, `bg-slate-200` inner card (`max-w-2xl`).
- Test Your Knowledge band: `y=438..1048` (`610px` tall) — `from-blue-50 via-indigo-50 to-purple-50`, quiz card inside `max-w-2xl` (~`3:2` ratio on desktop).
- Verse Finder band: `y=1074..1460` (`386px` tall) — `from-purple-50 via-pink-50 to-blue-50`, white search panel inside `max-w-2xl` with `Bible Verse Finder` heading, input, and blue `Search` button.
- Latest Teachings heading: `y=1526..1544`, cards: `y=1574..1782` (`h-48`, 2-column grid).
- Footer: `y=1846..1886` (`40px` tall, `bg-slate-100`, `@ Kongsan`).

---

## 4. Decisions and Assumptions

1. **Header desktop vs. mobile menu:** The uploaded desktop screenshot (`design/homepage.png`) shows the 6 horizontal links (`Home`, `About`, `Teachings`, `Quiz`, `Search Verse`, `Contact`) on the right at desktop width (`>= 1024px`), while mobile/tablet (`< 1024px`) shows the hamburger menu on the right. To honor both *"Match the supplied screenshot on desktop"* and *"Keep the hamburger menu usable"*, desktop retains the exact horizontal nav bar from the screenshot and `< 1024px` renders the accessible hamburger menu drawer. *(Flagged for owner confirmation if a hamburger menu is also desired on desktop.)*
2. **Verse of the Day heading:** Kept as `"Bible Verse for You"` to match the screenshot exactly, rendered as the homepage semantic `<h1>`. Translation identifier is displayed subtly alongside the formatted reference when present so translation remains explicit without inventing one.
3. **Quiz card route:** Links to the existing `/quiz` route in `App.jsx` so visitors never hit a 404. Once the future quiz phase introduces `/quizzes` and `/quizzes/:slug`, update the link to use `quiz.slug`.
4. **Verse Finder submit behavior:** Validates non-empty input inline (no empty jump), then routes to `/verse-search?q=${encodeURIComponent(term)}`. `VerseSearch.jsx` reads `?q=` safely via `useSearchParams()` and displays the searched term as plain React text inside its existing temporary unavailable notice — zero external calls, zero fabricated verses.
5. **Empty states for missing Sanity content:** Since `verseOfTheDay`, `quiz`, and `dailyTeaching` currently have `0` published documents in Sanity, all three sections render clean, understated empty states using the exact section visual style — never fake verses, sample quizzes, sample daily teachings, or Unsplash placeholders.
6. **Daily Short Teachings layout:** Positioned between `Verse Finder` and `Latest Teachings`, matching the `FeaturedSection` heading style and 2-column responsive grid (`grid-cols-1 md:grid-cols-2 gap-6`, up to 4 items via `DEFAULT_QUERY_LIMITS.dailyTeachings.homepage`). Uses full-opacity, hotspot-aware Sanity images (`aspect-[4/3]`) as the primary visual element, followed by date/optional Bible reference, title, short text, and a `"Read full teaching"` link only when `relatedTeaching.slug` is present.
7. **TeachingCard readability & compatibility fix:** Keeps the exact `h-48 rounded-lg shadow-lg` footprint from the screenshot, removes the broken `opacity-30` fade + hardcoded Unsplash URL + stray leading `•` + hover lift/scale animations, adds a high-contrast bottom scrim with crisp white text, guards date formatting, uses `getImageAlt(teaching.imageUrl, teaching.title)` (covering the 4 live docs lacking `imageUrl.alt`), and handles both string `slug` (Phase 3 fetcher) and `{ current }` object `slug` (`Teachings.jsx`).
8. **No animations or extra effects:** Removes hover `scale-105`, `-translate-y-1`, and pulsing skeletons in favor of static visual presentation matching the screenshot.
9. **Remove `RandomVerse.jsx`:** Replaced completely by `VerseOfTheDay.jsx` so `bible-api.com` is no longer called from the homepage. Unused `axios` dependency and `src/assets/verse-finder.png` are left untouched to avoid widening scope beyond the homepage (flagged under `Needs your attention`).
10. **Footer unchanged:** Preserves `@ Kongsan` exactly as shown in `design/homepage.png` without inventing legal identity or links.

---

## 5. Files Changed / Created / Removed

### Created
- `prompts/04-homepage.md` (this file)
- `src/components/home/VerseOfTheDay.jsx`
- `src/components/home/VerseFinderSection.jsx`
- `src/components/home/DailyTeachingCard.jsx`

### Modified
- `src/components/layout/Header.jsx` (a11y, Escape/backdrop/route close, active prefix match, 44px touch targets; preserves exact screenshot layout on desktop)
- `src/components/home/FeaturedQuiz.jsx` (Sanity-backed card with responsive image, `aspect-[4/3] sm:aspect-[3/2]`, loading/empty/error states, no Unsplash/animations)
- `src/components/home/FeaturedSection.jsx` (optional `linkTo`, `headingId` landmark wiring, focus ring)
- `src/components/home/TeachingCard.jsx` (high-contrast overlay, responsive Sanity image, no Unsplash fallback, no stray bullet, safe date & dual slug support, no animations)
- `src/pages/Home.jsx` (parallel Phase 3 fetchers with `AbortController`, exact section order, empty/loading/error states, per-section retry, zero inline GROQ, zero hardcoded content)
- `src/pages/VerseSearch.jsx` (minimal `?q=` query-param display inside the existing temporary unavailable notice)

### Removed
- `src/components/home/RandomVerse.jsx` (unused after replacing with `VerseOfTheDay.jsx`)

---

## 6. Functional and Visual Requirements

- **Header:** White background, `Kongsan` left, screenshot-matching desktop nav links right (`>= 1024px`), accessible hamburger menu drawer right (`< 1024px`), zero login/signup links.
- **Verse of the Day:** Gradient `from-indigo-200 via-purple-300 to-pink-500`, centered `Bible Verse for You` (`<h1>`), `bg-slate-200` card (`max-w-2xl`), displays Sanity verse text + formatted reference (+ translation when present), graceful empty/error/loading states.
- **Test Your Knowledge:** Gradient `from-blue-50 via-indigo-50 to-purple-50`, centered heading & subtitle, `max-w-2xl` image-led card showing Sanity image, title, description, singular/plural question count, and `Take Quiz` link to `/quiz`; clean empty/error/loading states.
- **Verse Finder:** Gradient `from-purple-50 via-pink-50 to-blue-50`, centered heading & subtitle, white panel with `Bible Verse Finder` heading, labeled search input (`Enter words or phrases`), and blue `Search` button routing to `/verse-search?q=...`; inline empty-query hint; real working form (no static PNG).
- **Daily Short Teachings:** Published items from Sanity (max 4), crisp `4:3` Sanity-uploaded image as primary element, optional date + Bible reference, title, short text, and `"Read full teaching"` link only when `relatedTeaching.slug` exists; clean empty/error/loading states.
- **Latest Teachings:** Latest 2 published teaching posts from Sanity via `fetchPublishedTeachings`, `View more >` link to `/teachings`, clean empty/error/loading states.
- **Responsive:** Desktop matches `1351x1886` reference; mobile stacks naturally with `min-h-[44px]` touch targets, readable text, `overflow-x-clip`, and usable hamburger menu.

---

## 7. Security, Privacy, and Content-Licensing Considerations

- Browser-safe tokenless Phase 3 fetchers only (`perspective: 'published'`, `!(_id in path("drafts.**"))`). Zero tokens referenced in any homepage component.
- Zero `bible-api.com`, `api.esv.org`, or external image CDN (Unsplash) calls from the homepage.
- Verse Finder passes user input strictly via `encodeURIComponent` into URL query param `?q=` and renders it safely as plain React text on `/verse-search`.
- Zero `dangerouslySetInnerHTML`, zero auth cookies, zero login/signup links, zero personal data collection.
- Zero fabricated Bible verses or unlicensed translation text.

---

## 8. Acceptance Criteria

- [x] Homepage order verified (SSR & source): Header → Verse of the Day → Test Your Knowledge → Verse Finder → Daily Short Teachings → Latest Teachings → Footer.
- [x] Desktop layout, gradients, spacing, typography, shadows, and card proportions implemented to match `design/homepage.png` *(visual browser comparison pending — see Section 9)*.
- [x] No hardcoded fake verse, Unsplash URL, sample quiz, sample daily teaching, or static `verse-finder.png` remains on the homepage.
- [x] Live Sanity content verified via `fetchPublishedTeachings` for `Latest Teachings` (2 real published posts rendered through `TeachingCard`).
- [x] Clean empty states verified for missing `verseOfTheDay`, `quiz`, and `dailyTeaching` docs.
- [x] Populated, loading, empty, and error states verified via SSR for `VerseOfTheDay`, `FeaturedQuiz`, `DailyTeachingCard` (linked & unlinked), `TeachingCard` (string slug, legacy `{ current }`, missing slug/date/image), `Header`, `Footer`, `VerseFinderSection`, and `VerseSearch` (`?q=` and XSS escaping).
- [x] Header has no login/signup links; accessible mobile hamburger menu drawer implemented (ARIA attributes, `Escape`, backdrop click, route close, 44px touch targets) *(interactive click test pending live browser)*.
- [x] Verse Finder renders a real labeled form (no static image) that validates empty input inline and routes non-empty queries to `/verse-search?q=...` *(interactive submit pending live browser)*.
- [ ] Live Chrome DevTools check across desktop (`1351px`), tablet (`768px`), and mobile (`390px`) for horizontal overflow and visual screenshot match — blocked because Chrome remote debugging (`DevToolsActivePort`) was unavailable in this session.
- [x] `npm run lint` and `npm run build` pass with 0 errors; `dist/` secret scan finds 0 leaked tokens.

---

## 9. Checks Run & Actual Results

| Check | Exact Command / Method | Actual Result |
| --- | --- | --- |
| ESLint | `npm run lint` | **PASS (exit 0)** — 0 errors, 1 pre-existing warning (`src/pages/Quiz.jsx:60`, `react-hooks/exhaustive-deps`) |
| Production build | `npm run build` | **PASS (exit 0)** — 2,075 modules transformed, built in 14.67s (`dist/index.html` 0.47 kB, `dist/assets/index-BR5L2FxL.css` 24.82 kB, `dist/assets/index-2ZaeLDJh.js` 361.15 kB / gzip 112.52 kB) |
| Secret & legacy scan (`src/` & `dist/`) | PowerShell `Select-String` | **PASS** — `bible-api.com => 0`, `unsplash => 0`, `VITE_SANITY_TOKEN => 0`, `VITE_BIBLE_TOKEN => 0`, `SANITY_API_READ_TOKEN => 0`, `SANITY_API_WRITE_TOKEN => 0`, `SANITY_QUIZ_DATASET => 0`, `api.esv.org => 0`, `sk[A-Za-z0-9]{60,} => 0`, `LITERAL_LOCAL_TOKEN_IN_DIST => 0`. `dist/` has `0` hits for `correctOptionId` and `verse-finder.png`. (`src/` hits: `verse-finder-heading` ID/aria-labelledby in `VerseFinderSection.jsx` and JSDoc comments in `queries/quiz.js`.) |
| Live Sanity fetchers | Bundled `src/lib/sanity/index.js` queried `s1n51hwm/production` (`published`) | **PASS** — `verse: 'empty'`, `quiz: 'empty'`, `daily: 'empty'`, `teachings: ['10-tylli-ki-daw-kumno-ban-shaniah-ha-u-blei', 'ka-khubor-shaphang-haba-phim-tip-kumno-ban-leh']` |
| SSR component state tests | `esbuild` + `react-dom/server` `renderToStaticMarkup` | **PASS** — Verified live `TeachingCard` rendering + loading/empty/error/populated states for `VerseOfTheDay` (`1 Thessalonians 4:9-10 (TEST)`), `FeaturedQuiz` (`1 Question`, `5 Questions`, no-image), `DailyTeachingCard` (linked & unlinked, invalid date), `TeachingCard` (string slug, legacy `{ current }`, missing slug/date/image), `Header` (no login/signup, active `/teachings` prefix match), `Footer` (`@ Kongsan`), `VerseFinderSection` (form, no `<img>`), `VerseSearch` (`?q=grace` and escaped `<script>`), and `Home` exact section order. |
| Vite preview HTTP smoke test | `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` + Node `fetch` | **PASS** — `/` (`200`), built JS chunk (`200`), built CSS chunk (`200`); preview server stopped cleanly afterward. |
| Interactive Chrome DevTools visual & responsive audit | `browser` subagent via `chrome_devtools` | **BLOCKED** — `DevToolsActivePort` missing at `C:\Users\localhp\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` (`ENOENT`). No screenshots captured; manual check steps remain below. |

---

## 10. Exact Manual Test Steps

1. Run `npm run dev` and open `/` signed out at `~1351px` desktop width.
2. Compare visually against `design/homepage.png`: verify Header, `Bible Verse for You` gradient banner & light card, `Test Your Knowledge` pale gradient section, `Verse Finder` pale gradient section & white search panel, `Daily Short Teachings`, `Latest Teachings` (2 real Sanity posts), and `@ Kongsan` footer.
3. Confirm no login/signup links, no fake verse, no Unsplash image, and no `verse-finder.png`.
4. Submit `Verse Finder` empty → verify inline hint; enter `"grace"` and press Enter or click `Search` → verify navigation to `/verse-search?q=grace` displaying `"grace"` in the temporary notice.
5. Click `View more >` in `Latest Teachings` → verify navigation to `/teachings` and teaching cards still render properly.
6. Click a teaching card → verify navigation to `/teaching/:slug` and `Teachings` stays highlighted in the header.
7. Resize to `768px` (tablet) and `390px` (mobile): verify zero horizontal overflow, stacked cards, touch-friendly controls, and working hamburger menu (open, press `Escape`, reopen and click backdrop, reopen and navigate).
8. Publish one `verseOfTheDay` (`status: 'active'`), one `quiz` (with image & questions), and two `dailyTeaching` docs (one with `relatedTeaching`, one without) in Sanity Studio → reload `/` and confirm all three populate with Sanity images and data, drafts stay hidden, and the daily teaching with `relatedTeaching` links to `/teaching/:slug`.
