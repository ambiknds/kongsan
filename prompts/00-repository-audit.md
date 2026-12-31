# 00 — Kongsan Repository Audit Report

**Audit Date:** 2026-12-31  
**Repository:** `d:\projects\kongsan` (`https://github.com/ambiknds/kongsan.git`)  
**HEAD Commit:** `71f2e9c` (`added agent.md file`)  
**Scope:** Read-only repository and external Sanity Studio audit. No application code was modified.

---

## Executive Summary & Critical Findings

1. **Architecture preservation vs. `AGENT.md` conflict:** The repository is a **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** single-page application (SPA), **not** Next.js or TypeScript. Per explicit project instruction, this architecture is preserved (do **not** migrate to Next.js or TypeScript). `AGENT.md` (note: named `AGENT.md` at the repo root, not `AGENTS.md`, though its internal heading is `# AGENTS.md`) assumes Next.js App Router + TypeScript + `next-sanity`. That document should be reconciled with the preserved Vite + Netlify architecture before implementation.
2. **Critical Security Risk — Browser Sanity Editor Token & Unauthenticated `/admin`:** `src/lib/sanity.js` passes `import.meta.env.VITE_SANITY_TOKEN` into the browser Sanity client. `SANITY_SETUP.md` instructs setting that token to an **Editor** (read/write) token. Any `VITE_*` variable is bundled into client-side JavaScript. Combined with the unauthenticated `/admin` route (`src/pages/Admin.jsx`) calling `client.assets.upload` and `client.create`, any deployed build using an Editor token exposes full dataset write/draft-read access to the public.
3. **Critical Security Risk — Browser ESV API Token:** `src/pages/VerseSearch.jsx` sends `Authorization: Token ${import.meta.env.VITE_BIBLE_TOKEN}` directly from the browser to `https://api.esv.org/v3/passage/search/`, exposing the key in the JS bundle and Network tab.
4. **Quiz Answer Keys Exposed to the Browser:** `src/pages/Quiz.jsx` imports `src/data/bibleQuiz.json` directly into the client bundle, shipping all 50 questions, `correctAnswer` indices, and `explanation` text to the browser before submission. Scoring is performed entirely client-side.
5. **External Sanity Studio Located:** A separate Sanity v4 Studio exists outside this repository at `D:\projects\kongsan_old\studio-kongsan-database` (Sanity `4.10.2`, `projectId: 's1n51hwm'`, `dataset: 'production'`). It is **not** committed to a git remote and has uncommitted/untracked schema files. (By contrast, `D:\projects\kongsan_old\kongsan-studio` is an older Appwrite-based React app, not a Sanity Studio.)
6. **Mixed Bible APIs & Unresolved Licensing:** `RandomVerse.jsx` (and `README.md`) uses `https://bible-api.com/?random=verse`, while `VerseSearch.jsx` uses the copyrighted ESV API (`api.esv.org`). Neither displays the active translation to users.
7. **Broken Local Tooling:** `node_modules/` is not installed in `d:\projects\kongsan`, so `npm run lint` and `npm run build` fail right now. Additionally, `eslint.config.js` imports `typescript-eslint` (not in `package.json` or `package-lock.json`) and targets `**/*.{ts,tsx}` instead of `.js`/`.jsx`.
8. **Missing Homepage Screenshot:** The uploaded homepage screenshot referenced as the visual source of truth is **not** present in the repository or attached to this audit request. It must be provided before visual implementation begins.

---

## Important Decisions & Scope Constraints

- **No Clerk, no login, no signup, no public user accounts.** (Verified: zero Clerk packages, env vars, middleware, or auth UI currently exist.)
- **No courses, modules, lessons, instructors, learner dashboards, subscriptions, payments, or progress tracking.**
- **Sanity Studio remains separate** from the public website (not embedded inside the SPA).
- **No Sanity write token or privileged read token in browser code.** Server-side operations (e.g., quiz grading, Bible API proxying if an external API is kept, or private dataset reads) must run server-side (on Netlify, via Netlify Functions) rather than in Vite client code.
- **Bible translation and licensing must remain explicit** and owner-approved before importing or publishing any Bible text.
- **Uploaded homepage screenshot** is the visual source of truth (currently not present in the repo — **must be supplied by owner**).
- **Preserve Vite + React + JavaScript + React Router + Tailwind + Netlify.** Do not migrate to Next.js or TypeScript.

---

## 1. Current Architecture and Folder Structure

### Confirmed Stack & Versions

| Layer | Technology | `package.json` Range | `package-lock.json` Locked | Notes |
| --- | --- | --- | --- | --- |
| Package metadata | `vite-react-starter` | `0.0.0` | `lockfileVersion: 3` (329 entries) | Placeholder name/version; `"type": "module"` |
| Runtime | Node.js / npm (local env) | — | — | `node v22.22.2`, `npm 12.1.0` |
| Framework / Bundler | Vite + `@vitejs/plugin-react` | `^5.4.2` / `^4.3.1` | `5.4.8` / `4.3.2` | `optimizeDeps.exclude: ['lucide-react']` |
| UI Library | React / React DOM | `^18.3.1` / `^18.3.1` | `18.3.1` / `18.3.1` | JS/JSX only (no TypeScript) |
| Routing | `react-router-dom` | `^6.22.3` | `6.28.0` | `<BrowserRouter>` SPA routing |
| Styling | Tailwind CSS / PostCSS / Autoprefixer | `^3.4.1` / `^8.4.35` / `^10.4.18` | `3.4.18` / `8.4.47` / `10.4.20` | `plugins: []` (no typography or aspect-ratio plugins) |
| CMS Client | `@sanity/client` / `@sanity/image-url` | `^7.12.0` / `^1.2.0` | `7.12.0` / `1.2.0` | Browser client with token (security issue) |
| HTTP Client | `axios` | `^1.7.9` | `1.7.9` | Used only in `RandomVerse.jsx` (`VerseSearch.jsx` uses `fetch`) |
| Email | `@emailjs/browser` | `^4.3.3` | `4.4.1` | Placeholder IDs in `Contact.jsx` |
| Dates | `date-fns` | `^4.1.0` | `4.1.0` | Used in `TeachingCard.jsx`, `TeachingDetail.jsx` |
| Icons | `lucide-react` | `^0.344.0` | `0.344.0` | Used across header, pages, cards |
| Utility | `clsx` | `^2.1.0` | `2.1.1` | **Unused** anywhere in `src/` |
| Linting | ESLint + plugins | `^9.9.1` | `9.12.0` | `eslint.config.js` broken (missing `typescript-eslint`) |
| Hosting | Netlify | — | — | `netlify.toml` present |

**Confirmed absent (not in `package.json` or `package-lock.json`):** `next`, `next-sanity`, `@portabletext/react`, `zod`, `typescript`, `typescript-eslint`, `@tailwindcss/typography`, `@tailwindcss/aspect-ratio`, `@clerk/clerk-react`, `posthog-js`.

### Repository Directory Tree (`d:\projects\kongsan`)

Excluding `.git/` (and noting `node_modules/` does not exist):

```text
kongsan/
├── .agents/skills/                  # Sanity Context skills (installed via skills-lock.json)
│   ├── create-agent-with-sanity-context/   # (includes reference ecommerce Next.js/Studio examples; not app code)
│   ├── dial-your-context/
│   └── shape-your-agent/
├── .claude/skills/                  # Mirrors the 3 Sanity Context skills
├── prompts/                         # Empty prior to this report
├── public/
│   └── logo.svg                     # Favicon — still renders "OCRM" (old branding)
├── src/
│   ├── assets/
│   │   └── verse-finder.png         # Static screenshot of VerseSearch form used on Home
│   ├── components/
│   │   ├── home/
│   │   │   ├── FeaturedQuiz.jsx
│   │   │   ├── FeaturedSection.jsx
│   │   │   ├── FeaturedVideo.jsx    # Out of scope (standalone videos)
│   │   │   ├── MyMessage.jsx        # Unused hardcoded Christmas message
│   │   │   ├── NewYearMessage.jsx   # Unused hardcoded New Year message
│   │   │   ├── RandomVerse.jsx      # Calls bible-api.com client-side
│   │   │   └── TeachingCard.jsx
│   │   └── layout/
│   │       ├── Footer.jsx
│   │       └── Header.jsx
│   ├── data/
│   │   ├── bibleQuiz.json           # 50 quiz questions WITH answers/explanations (exposed)
│   │   └── sampleData.js            # Unused MESSAGES & TEACHINGS arrays (Unsplash URLs)
│   ├── lib/
│   │   └── sanity.js                # @sanity/client + urlFor helper (passes VITE_SANITY_TOKEN)
│   ├── pages/
│   │   ├── About.jsx
│   │   ├── Admin.jsx                # Unauthenticated browser Sanity uploader (critical risk)
│   │   ├── Contact.jsx
│   │   ├── Home.jsx
│   │   ├── NotFound.jsx
│   │   ├── Quiz.jsx
│   │   ├── TeachingDetail.jsx
│   │   ├── Teachings.jsx
│   │   ├── VerseSearch.jsx
│   │   ├── VideoPlayer.jsx          # Out of scope (standalone videos)
│   │   └── Videos.jsx               # Out of scope (standalone videos)
│   ├── App.jsx                      # Routes & layout shell
│   ├── index.css                    # Tailwind base/components/utilities directives only
│   └── main.jsx                     # React StrictMode root mount
├── .gitignore                       # Ignores .env and *.local (does NOT ignore .env.* like .env.production)
├── AGENT.md                         # Project instructions (named AGENT.md, heading # AGENTS.md)
├── eslint.config.js                 # Broken TS-only flat config
├── index.html                       # Title "Kongsan", favicon /logo.svg
├── netlify.toml                     # SPA redirect + build command
├── package.json
├── package-lock.json
├── postcss.config.js
├── README.md                        # "# kongsan" + "https://bible-api.com/"
├── SANITY_SETUP.md                  # Outdated setup guide advising Editor token in VITE_SANITY_TOKEN
├── skills-lock.json
├── tailwind.config.js
└── vite.config.js
```

### External Sanity Studio Found Outside Repository

Found in sibling folder `D:\projects\kongsan_old\`:

| Folder | What It Actually Is | Notes |
| --- | --- | --- |
| `D:\projects\kongsan_old\studio-kongsan-database` | **Real Sanity Studio v4** | `sanity: ^4.10.2` (locked `4.10.2`), `@sanity/vision: 4.10.2`, React `19.2.0`, TypeScript `5.9.3`, ESLint `9.37.0`, `@sanity/eslint-config-studio: 5.0.2`. `dist/` exists locally. |
| `D:\projects\kongsan_old\kongsan-studio` | Older Vite + React 19 + **Appwrite** app (`appwrite: ^16.1.0`) | **Not** a Sanity Studio despite the folder name. |
| `D:\projects\kongsan_old\kongsan-main` | Older copy of `ambiknds/kongsan` | Same git remote; contains a local `.env` file (key names checked only — see Section 10). |
| `D:\projects\kongsan_old\kongsan-initial` | Older TypeScript Vite starter | No git remote configured. |

**Details of `studio-kongsan-database`:**
- `sanity.config.ts`: `name: 'default'`, `title: 'kongsan-database'`, `projectId: 's1n51hwm'`, `dataset: 'production'`, plugins: `structureTool()`, `visionTool()`.
- `sanity.cli.ts`: `projectId: 's1n51hwm'`, `dataset: 'production'`, `deployment.appId: 'jte8cyf6ketwmz6k1z5we8ng'`, `autoUpdates: true`.
- **Git status:** Only 1 commit (`66f38d5 feat: bootstrap sanity studio`), **no remote configured**, uncommitted modifications (`M sanity.cli.ts`, `M schemaTypes/index.ts`), and 4 untracked schema files (`podcast.ts`, `postType.ts`, `teaching.ts`, `video.ts`).
- **Whether the Studio is currently deployed to `*.sanity.studio`:** **Unknown** (cannot be verified offline from files alone; presence of `dist/` only proves a local build ran at some point).

---

## 2. Existing Working Pages and Reusable Components

*(Note: "Working" reflects static code review of implemented routes/components; live runtime rendering could not be executed because `node_modules/` and `.env` are absent.)*

### Routes (`src/App.jsx`)

| Route | Component | Status / Issues Found |
| --- | --- | --- |
| `/` | `src/pages/Home.jsx` | Renders `RandomVerse`, hardcoded `FEATURED_QUIZ` card (`questionsCount: 5`, Unsplash image), static `verse-finder.png` image linking to `/verse-search`, latest 2 `teaching` docs, latest 2 `video` docs. Duplicate `slug` field in teaching GROQ projection. No daily short teachings section. No explicit published-only filter (`perspective: 'published'`). |
| `/teachings` | `src/pages/Teachings.jsx` | Queries all `teaching` docs including full `content` body (over-fetching). Client-side search (title/description/author) and category dropdown. No pagination/load-more. Error state collapses into empty state ("No teachings available yet."). |
| `/teaching/:slug` | `src/pages/TeachingDetail.jsx` | Singular path (vs. `/teachings/[slug]` in `AGENT.md`). Queries `*[_type == "teaching" && slug.current == $slug][0]`. Renders plain `whitespace-pre-line` text (not Portable Text). Uses inactive `aspect-w-16 aspect-h-9` and `prose prose-lg` classes. No YouTube embed, related verses, related teachings, back link, or meta description/OG tags. Unguarded `format(new Date(teaching.publishedAt), ...)`. Category and description JSX are commented out. |
| `/quiz` | `src/pages/Quiz.jsx` | Single randomized 5-question quiz from client-bundled `bibleQuiz.json` (answer keys exposed). 30s per-question timer with stale-closure risk on `useEffect([quizState.timeLeft])`. Immediate answer reveal on click. Option rows on results rely on green/red background/border alone. No listing page or `/quizzes/[slug]` route. |
| `/verse-search` | `src/pages/VerseSearch.jsx` | Calls `api.esv.org` directly from browser with `VITE_BIBLE_TOKEN` (exposed secret). No loading state, no translation label, no input `<label>`, treats empty results as an error message, fixed `page-size=10` with no pagination. |
| `/about` | `src/pages/About.jsx` | Generic template copy ("our platform community of believers..."), not verified owner-provided Kongsan content. Uses inactive `prose prose-lg` class. |
| `/contact` | `src/pages/Contact.jsx` | EmailJS form wired to placeholder strings (`YOUR_SERVICE_ID`, `YOUR_TEMPLATE_ID`, `YOUR_PUBLIC_KEY`). Placeholder contact details (`support@christianresources.com`, `+1 (555) 123-4567`, `123 Faith Street, Spiritual City, SC 12345`, generic office hours). |
| `/videos` | `src/pages/Videos.jsx` | **Out of scope.** Lists `video` docs. Contains leftover `console.log(data)`, unused `handleVideoClick`, and unguarded `video.slug.current` (crashes because `video` schema lacks `slug`). |
| `/video/:slug` | `src/pages/VideoPlayer.jsx` | **Out of scope.** Embeds raw `video.videoUrl` directly into `<iframe src>` (no YouTube validation or embed URL conversion). Uses inactive `aspect-w-16 aspect-h-9`. |
| `/admin` | `src/pages/Admin.jsx` | **Critical security risk.** Unauthenticated client-side uploader for `video`, `podcast`, `teaching` using `client.assets.upload` and `client.create`. Omits `slug` on all 3 types. Ignores `dataType` arg in `handleImageUpload`. Doesn't reset file input DOM values. Not linked from Header. |
| `*` | `src/pages/NotFound.jsx` | Uses `navigate(-1)` ("Go Back"), which may leave the user on a different site if opened directly. |

### Reusable Components

| File | Used By | Notes / Issues |
| --- | --- | --- |
| `src/components/layout/Header.jsx` | `App.jsx` | White bar, "Kongsan" text link, 7 desktop links, mobile slide-over menu. Missing `aria-label`, `aria-expanded`, Escape close, backdrop close. |
| `src/components/layout/Footer.jsx` | `App.jsx` | Minimal bar showing `@ Kongsan` only. |
| `src/components/home/RandomVerse.jsx` | `Home.jsx` | Calls `bible-api.com/?random=verse`. Breaks on multi-word book names (e.g., `1 John 3:16` → `chapter: NaN`) and verse ranges (`8:28-29`). Empty loading `<p>`. Doesn't display translation. |
| `src/components/home/FeaturedQuiz.jsx` | `Home.jsx` | Image-led overlay card linking to `/quiz`. Uses inactive `aspect-w-16 aspect-h-9`. |
| `src/components/home/FeaturedSection.jsx` | `Home.jsx` | Reusable section header + `View more` link wrapper. Clean and keepable. |
| `src/components/home/TeachingCard.jsx` | `Home.jsx`, `Teachings.jsx` | Image set to `opacity-30` with no explicit text color on dark gradient overlay (poor contrast/readability). Commented-out category pill leaves leading `•`. Unguarded `format(new Date(...))`. Falls back to `_id` in URL while `TeachingDetail.jsx` queries `slug.current` only. |
| `src/components/home/FeaturedVideo.jsx` | `Home.jsx` | **Out of scope** (standalone video card). |
| `src/components/home/MyMessage.jsx` | Unused | Hardcoded Christmas message (dead code). |
| `src/components/home/NewYearMessage.jsx` | Unused | Hardcoded New Year message (dead code). |

### Data & Lib Files

- `src/lib/sanity.js`: Exports `client` (`@sanity/client`) and `urlFor` (`@sanity/image-url`). Hardcodes `apiVersion: '2024-01-01'`, uses `useCdn: true` alongside `token: import.meta.env.VITE_SANITY_TOKEN`, and has no guard if `VITE_SANITY_PROJECT_ID` is missing.
- `src/data/bibleQuiz.json`: 50 Bible trivia objects (`id`, `question`, `options`, `correctAnswer`, `explanation`). **Data quality issues found:**
  - 4 normalized duplicate pairs: IDs `3` & `21` (lions' den), `5` & `47` (strongest man), `6` & `38` (shortest verse), `7` & `39` (Judas / 30 pieces of silver).
  - 3 near-duplicate pairs: IDs `1` & `33` (ark), `4` & `29` (denied Jesus 3×), `15` & `37` (first woman).
  - ID `13` (`"What is the Bible's primary language?"`) marks only `Hebrew` correct while the explanation says OT = Hebrew and NT = Greek.
- `src/data/sampleData.js`: Unused `MESSAGES` and `TEACHINGS` arrays with Unsplash image URLs.

---

## 3. Existing Teaching Content Fields and Sanity Document Types

### Comparison: App Queries vs. `SANITY_SETUP.md` vs. External Studio Schemas

#### A. `teaching` document

| Field | Used in App (`Home`, `Teachings`, `TeachingDetail`, `TeachingCard`) | Written by `Admin.jsx` | `SANITY_SETUP.md` | `studio-kongsan-database/schemaTypes/teaching.ts` | Gap vs. `AGENT.md` |
| --- | --- | --- | --- | --- | --- |
| `title` | Yes | Yes | `string` (req) | `string` (req) | — |
| `slug` | Yes (`slug.current`) | **Missing** | **Missing** | `slug` (source: `title`, req) | OK in Studio; broken for `Admin.jsx` docs |
| `description` | Yes (excerpt) | Yes | `text` (req) | `text` (req) | Rename/clarify as excerpt if desired |
| `content` | Yes (plain text `whitespace-pre-line`) | Yes (`textarea`) | `text` (10 rows) | `text` (10 rows) | **Must migrate to Portable Text (`array` of `block` + inline image/scripture)** |
| `imageUrl` | Yes (Sanity image ref) | Yes (image upload) | `image` (hotspot, req) | `image` (hotspot, req) | Missing `alt` text field (keep field name or plan migration if live docs exist) |
| `category` | Queried/filtered; hidden in card & detail UI | Yes (6 hardcoded opts) | `string` (list of 6, req) | `string` (list of 6, req) | Optional in `AGENT.md`; keep if helpful |
| `author` | Yes | Yes | `string` (req) | `string` (req) | Optional in `AGENT.md` |
| `publishedAt` | Yes (`order`, `format`) | Yes (ISO string) | `datetime` | `datetime` | Add explicit `status` / rely cleanly on Sanity drafts+publish |
| YouTube URL/ID + video title/desc | **Missing** | No | No | No | **Required optional fields** |
| Related Bible verses | **Missing** | No | No | No | **Required optional field** |
| Related teaching posts | **Missing** | No | No | No | **Required optional field** |
| SEO title / description | **Missing** | No | No | No | **Required optional fields** |
| Featured / pinned flag | **Missing** | No | No | No | **Required optional field** |

#### B. Other Existing Sanity Document Types in `studio-kongsan-database`

| Type | Fields | Status in App | Alignment with New Scope |
| --- | --- | --- | --- |
| `video` | `title`, `description`, `thumbnail` (image), `duration`, `videoUrl`, `publishedAt` (**no `slug`!**) | Queried by `Home.jsx`, `Videos.jsx`, `VideoPlayer.jsx`; written by `Admin.jsx` | **Out of scope** as standalone type (videos become optional YouTube references on `teaching`) |
| `podcast` | `title`, `slug`, `description`, `imageUrl`, `duration`, `audioUrl`, `publishedAt` | Written by `Admin.jsx` only (no public read page!) | **Out of scope** |
| `post` (`postType.ts`) | `title`, `slug`, `publishedAt`, `image`, `body` (Portable Text array of `block`) | Not queried anywhere | Unused Sanity CLI starter schema |

#### C. Sanity Document Types Required by `AGENT.md` but Completely Missing

- **`dailyTeaching`** (daily short teaching): image, alt text, title, optional slug, short text/summary, publication date, optional reference to full `teaching`, optional Bible verse reference.
- **`verseOfTheDay`**: Bible book, chapter, verse/range, verse text, translation identifier, display date (with explicit timezone rule), active/published status.
- **`bibleVerse`** (if Sanity-managed verse library is chosen): book ID/name, book order, chapter, verse, verse text, translation identifier.
- **`quiz`**: title, slug, description, featured image, question list (stable IDs, prompt, option IDs/text, correct answer ID, explanation), optional category/difficulty.

> **Note:** Actual live documents inside Sanity project `s1n51hwm` / dataset `production` (counts, whether `teaching` docs already exist, whether `video`/`podcast`/`post` contain data, whether dataset is public or private) are **unknown** from local files alone. Do not delete or rename fields like `imageUrl` or `content` until live dataset contents are inspected or a migration is planned.

---

## 4. Existing Bible Verse Search Source and How It Currently Works

There are **two different, disconnected Bible APIs** referenced in the repo:

1. **Verse Search (`src/pages/VerseSearch.jsx`):**
   - Endpoint: `GET https://api.esv.org/v3/passage/search/?q=${encodeURIComponent(query)}&page-size=10`
   - Auth: `Authorization: Token ${import.meta.env.VITE_BIBLE_TOKEN}` sent **directly from the browser**.
   - Translation: **ESV (English Standard Version)** — **copyrighted** (Crossway). The UI does **not** display the translation name.
   - Behavior: maps `data.results` to `{ text: result.content, reference: result.reference }`. Displays `'No matching verses found.'` or `'An error occurred while fetching the verses.'` as red error text. No loading state, no pagination, no query trimming/length checks, no `<label>` on the input.
   - Homepage entry point: `Home.jsx` renders a static image (`src/assets/verse-finder.png`, literally a screenshot of the `VerseSearch` form) linking to `/verse-search` — not a real interactive search control.

2. **Random Verse (`src/components/home/RandomVerse.jsx` and `README.md`):**
   - Endpoint: `GET https://bible-api.com/?random=verse` via `axios` (no auth token, no explicit `translation` query param).
   - Translation: **Not specified in request and not displayed in UI** (exact live default response from `bible-api.com` is not verified in this offline audit).
   - Parsing bug: splits `response.data.reference` on `" "` and `":"`, breaking on multi-word book names (`1 John`, `2 Corinthians`, `Song of Solomon`) and verse ranges (`8:28-29`).

**Licensing & Source Conflict:** `AGENT.md` requires a **single configured translation** (no silent mixing), **explicit licensing verification**, and prefers a **Sanity-managed, properly licensed verse dataset** (unless the owner explicitly approves a different source/API). This decision must be finalized before implementing Verse Search and Verse of the Day.

---

## 5. Existing Quiz Implementation and Answer-Key Exposure

- **Location:** `src/pages/Quiz.jsx` reading `src/data/bibleQuiz.json` via static ES import.
- **Are answer keys exposed to the browser?** **YES — completely exposed.** Because `bibleQuiz.json` is imported directly into the Vite frontend bundle, every question's `correctAnswer` index and `explanation` string are shipped in plaintext JavaScript before any question is answered.
- **Evaluation:** 100% client-side (`quizState.selectedAnswer === currentQuestion.correctAnswer`).
- **Additional issues:**
  - Only 5 randomly sampled questions per session (matching hardcoded `questionsCount: 5` in `Home.jsx`).
  - Immediate reveal on click (whereas `AGENT.md` specifies submitting the quiz and returning score/correctness/explanations from the server after submission).
  - Duplicate/near-duplicate questions and inaccurate ID 13 answer key in `bibleQuiz.json` (detailed in Section 2).
  - Stale-closure risk in the 30s countdown `useEffect`.
  - Uses `findIndex` on option text after shuffling (fragile if two options share identical text).
  - Option buttons during the quiz and option rows on the results screen rely on color (green/red) without non-color indicators (results screen does show `Correct`/`Incorrect` text badges per question).
- **Architectural note for preserving Vite + Netlify:** Because a static Vite SPA has no built-in server route, **server-side quiz evaluation without exposing answer keys requires a serverless endpoint** (e.g., Netlify Functions) plus a non-public answer-key store (e.g., private Sanity dataset read with a server-only env var, or server-side quiz document read not exposed publicly — note that if a Sanity dataset is **public**, anyone knowing the `projectId` can query `quiz` docs directly via the Sanity API unless the answer key is kept in a separate private dataset or non-public document/server-side source!). This is a critical design decision for the Quiz phase.

---

## 6. Existing Admin Page Behavior and Browser Sanity Token Usage

- **Location:** `src/pages/Admin.jsx` (route `/admin` in `src/App.jsx`, not linked in `Header.jsx`).
- **Does it use a Sanity token in browser code?** **YES.** It imports `client` from `src/lib/sanity.js`, which initializes `@sanity/client` with `token: import.meta.env.VITE_SANITY_TOKEN`.
- **Operations performed directly from the browser:**
  - `client.assets.upload('image', file, { filename: file.name })` (line 37)
  - `client.create({ _type: 'video', ... })` (line 58)
  - `client.create({ _type: 'podcast', ... })` (line 95)
  - `client.create({ _type: 'teaching', ... })` (line 132)
- **Authentication / access control:** **None.** Any visitor who navigates to `/admin` (or extracts `VITE_SANITY_TOKEN` from the compiled JS bundle) can upload image assets and create documents in the dataset.
- **Additional defects:** None of the 3 create calls generate a `slug` field (breaking `TeachingDetail.jsx` and `Videos.jsx` slug-based routing); `teaching.content` is plain text instead of Portable Text; `dataType` argument in `handleImageUpload` is unused; `<input type="file">` is not cleared after submission.
- **Target behavior:** Remove `/admin` (`src/pages/Admin.jsx`), remove its route in `App.jsx`, remove `VITE_SANITY_TOKEN` from `src/lib/sanity.js` and Netlify client build env vars, and update `SANITY_SETUP.md`. All authoring happens in the separate Sanity Studio.

---

## 7. Existing Video and Podcast Features Outside New Scope

| Feature / Artifact | Location | Action |
| --- | --- | --- |
| `/videos` listing route & page | `src/App.jsx`, `src/pages/Videos.jsx` | Remove (out of scope) |
| `/video/:slug` player route & page | `src/App.jsx`, `src/pages/VideoPlayer.jsx` | Remove (out of scope) |
| `FeaturedVideo` card & Home section | `src/components/home/FeaturedVideo.jsx`, `src/pages/Home.jsx` | Remove (out of scope) |
| `Videos` nav link | `src/components/layout/Header.jsx` | Remove |
| `Admin` Video & Podcast upload tabs | `src/pages/Admin.jsx` | Remove with `/admin` |
| `video` & `podcast` schemas in docs & Studio | `SANITY_SETUP.md`, `studio-kongsan-database/schemaTypes/{video,podcast}.ts` | Deprecate/archive after confirming whether live dataset holds needed records; **do not delete live data without owner approval** |

**In-scope video feature (distinct from standalone `/videos`):** An **optional YouTube video URL/ID** attached to a `teaching` document and rendered safely on the teaching detail page via a validated `youtube-nocookie.com` responsive embed.

---

## 8. Existing Navigation and Footer

### Header (`src/components/layout/Header.jsx`)
- White bar with shadow (`bg-white shadow-sm w-full`).
- Left: `Kongsan` brand link (`/`), bold `text-indigo-600`.
- Desktop (`lg:flex`): 7 horizontal links — `Home` (`/`), `About` (`/about`), `Teachings` (`/teachings`), `Videos` (`/videos`), `Quiz` (`/quiz`), `Search Verse` (`/verse-search`), `Contact` (`/contact`).
- Mobile (`lg:hidden`): hamburger button (`<Menu />`) opening a full-height right-side drawer with `<X />` close button.
- **Discrepancies vs. `AGENT.md` / reference:**
  - `AGENT.md` describes a **compact hamburger menu on the right** on the homepage reference (exact desktop/mobile treatment must be confirmed against the uploaded screenshot).
  - Links to out-of-scope `/videos`.
  - Uses `/quiz` and `/verse-search` (vs. `/quizzes` and `/bible-verse-search` mentioned in `AGENT.md`).
  - Missing `daily-teachings` link if a separate archive page is added.
  - Missing `aria-label`, `aria-expanded`, `role="dialog"`, Escape-key close, and backdrop-click close.
  - Active link styling uses exact match `location.pathname === item.href`, so `/teaching/:slug` does not highlight `Teachings`.

### Footer (`src/components/layout/Footer.jsx`)
- Slate bar (`bg-slate-100`) displaying only `@ Kongsan` (no `©`, no year, no navigation links, no Privacy Policy or Terms links).

---

## 9. Existing Netlify Deployment Configuration

`netlify.toml` (entire file, 8 lines):

```toml
[[redirects]]
from = "/*"
to = "index.html"
status = 200

[build]
command = "npx vite build"
publish = "dist"
```

**Findings & gaps:**
- `to = "index.html"` omits a leading slash (standard Netlify SPA rule is `to = "/index.html"`).
- No `[functions]` directory or `/api/*` redirect rule configured yet (needed if Netlify Functions are added for server-side quiz grading and/or Bible search proxying).
- No `[build.environment]` Node version pinning (e.g., `NODE_VERSION = "22"`).
- No security headers (`[[headers]]` for `X-Content-Type-Options`, `Referrer-Policy`, CSP / frame-ancestors, etc.).
- `command = "npx vite build"` works for pure Vite builds once deps are installed, though `npm run build` is cleaner and consistent with `package.json`.
- **Unknown:** Actual Netlify site settings, configured environment variables, deploy branch, custom domain, and live build logs cannot be inspected from the repository alone.

---

## 10. Existing Environment Variables & Security Risks

*(No secret values were read or printed in this audit.)*

### Environment Variables Referenced in `d:\projects\kongsan`

| Variable | Where Referenced | Purpose | Risk / Issue |
| --- | --- | --- | --- |
| `VITE_SANITY_PROJECT_ID` | `src/lib/sanity.js:5`, `SANITY_SETUP.md` | Sanity project ID | Public-safe identifier (not a secret). Missing runtime guard if unset. |
| `VITE_SANITY_DATASET` | `src/lib/sanity.js:6`, `SANITY_SETUP.md` | Sanity dataset (defaults to `'production'`) | Public-safe identifier (not a secret). |
| `VITE_SANITY_TOKEN` | `src/lib/sanity.js:9`, `SANITY_SETUP.md` | Sanity API token (`Editor` role per setup doc) | **CRITICAL:** `VITE_` prefix embeds it into client JS! Exposes write access (per `SANITY_SETUP.md`) and draft visibility (no `perspective: 'published'`). |
| `VITE_BIBLE_TOKEN` | `src/pages/VerseSearch.jsx:16` | ESV API authorization token (`api.esv.org`) | **CRITICAL:** `VITE_` prefix embeds it into client JS and sends it in browser `Authorization` headers. |

### Local `.env` Presence & Git History

- `d:\projects\kongsan`: **No `.env` or `.env.example` file exists.** Git history (`git log --all --stat -- ".env*"`) shows no `.env*` file was ever committed in this repo.
- `.gitignore`: ignores `.env` and `*.local`, but does **not** ignore `.env.*` (e.g., `.env.development`, `.env.production`, `.env.test`). Add `.env.*` with `!.env.example`.
- Sibling folder `D:\projects\kongsan_old\kongsan-main\.env` exists locally and contains **only** the key names: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_TOKEN` (**values were NOT read or printed**).

### Other Security / Exposure Findings

1. **Unauthenticated `/admin` write route** (`src/pages/Admin.jsx`) — critical.
2. **Draft exposure risk** — `Home.jsx`, `Teachings.jsx`, `TeachingDetail.jsx`, `Videos.jsx`, and `VideoPlayer.jsx` run GROQ queries without `perspective: 'published'` or `!(_id in path("drafts.**"))`. If a token with draft-read access is attached (as currently configured), unpublished drafts can leak to public pages.
3. **Arbitrary `iframe` URL** — `VideoPlayer.jsx` renders `<iframe src={video.videoUrl}>` with zero URL/origin validation.
4. **Hardcoded EmailJS placeholders** — `Contact.jsx` commits placeholder tokens (`YOUR_SERVICE_ID`, `YOUR_TEMPLATE_ID`, `YOUR_PUBLIC_KEY`) directly in code (not real secrets, but non-functional).
5. **No `CLERK_*`, `OPENAI_*`, `GEMINI_*`, or analytics keys/packages** were found anywhere in `d:\projects\kongsan`.
6. **Token rotation warning:** If `VITE_SANITY_TOKEN` or `VITE_BIBLE_TOKEN` was ever set in Netlify build settings or deployed publicly, treat both as **compromised**, revoke/rotate them immediately, and delete `VITE_SANITY_TOKEN` / `VITE_BIBLE_TOKEN` from Netlify client env vars. (Whether they were ever deployed is **unknown** from local files.)

---

## 11. Features to Preserve, Update, Remove, or Replace

| Feature | Decision | Rationale |
| --- | --- | --- |
| Vite + React + JS + React Router + Tailwind + Netlify stack | **Preserve** | Explicitly required; do not migrate to Next.js or TypeScript. |
| `FeaturedSection` wrapper & `NotFound` concept | **Preserve / Update** | Keep clean shell; make `NotFound` link home (`/`) rather than only `navigate(-1)`. |
| `Header` & `Footer` | **Update** | Align nav with screenshot (hamburger menu + remove `Videos` + fix active states + a11y); add relevant public/legal links to footer when owner-confirmed. |
| `Home.jsx` layout & section order | **Update** | Match uploaded homepage screenshot: Nav → Verse of the Day → Test Your Knowledge → Verse Finder (real input) → Daily short teachings → Latest teachings (if fitting) → Footer. |
| `Teaching` listing (`/teachings`) & detail (`/teaching/:slug` or `/teachings/:slug`) | **Update** | Published-only GROQ, Portable Text body, optional validated YouTube embed, related verses/teachings, alt text, SEO meta, remove over-fetching, fix card contrast (`TeachingCard.jsx`), add pagination/error states. |
| `RandomVerse.jsx` (`bible-api.com` random verse) | **Replace** | Replace with Sanity-managed **Verse of the Day** (editable in Studio, graceful fallback, explicit timezone & translation, no hardcoded fallback verse). |
| `VerseSearch.jsx` (browser ESV API) + `verse-finder.png` | **Replace** | Replace static PNG on Home with a real search panel; replace browser ESV token call with owner-approved single-translation search (preferably Sanity-managed licensed dataset or Netlify Function proxy if an API is approved). |
| `Quiz.jsx` + `bibleQuiz.json` | **Replace** | Replace client-bundled answer keys and single static quiz with Sanity-managed quizzes + server-side evaluation (Netlify Function) keeping answer keys out of browser payloads before submission. Clean duplicate/inaccurate questions if migrating existing trivia items. |
| `Admin.jsx` (`/admin`) & `VITE_SANITY_TOKEN` | **Remove** | Critical security vulnerability; Sanity Studio replaces it completely. |
| Standalone `Videos.jsx`, `VideoPlayer.jsx`, `FeaturedVideo.jsx`, `video` & `podcast` UI/tabs | **Remove** | Outside the new Kongsan scope; YouTube videos live optionally inside `teaching` documents. |
| `MyMessage.jsx`, `NewYearMessage.jsx`, `sampleData.js`, unused `clsx` | **Remove** | Dead hardcoded template code and unused dependency. |
| `public/logo.svg` (`OCRM`) | **Replace** | Leftover branding from another project; replace with Kongsan branding/favicon. |
| `About.jsx` & `Contact.jsx` | **Update (owner-gated)** | Replace placeholder copy, contact details, and EmailJS placeholders only after owner confirms real Kongsan details (or remove/hide unconfirmed placeholders). |
| `eslint.config.js` | **Update / Fix** | Replace broken `typescript-eslint` TS-only config with a working JS/JSX ESLint v9 flat config. |
| `SANITY_SETUP.md` & `README.md` | **Replace / Update** | Remove instructions to expose an Editor token in `VITE_SANITY_TOKEN`; document separate Studio, `.env.example`, safe server-side env vars, and Bible source licensing. |
| `studio-kongsan-database` (external Sanity v4 Studio) | **Update / Extend** | Move or connect cleanly to version control (remote repo), add new schemas (`dailyTeaching`, `verseOfTheDay`, `quiz`, optional `bibleVerse`), upgrade `teaching` schema to Portable Text + YouTube + related fields + alt text. |

---

## 12. Missing Requirements from `AGENT.md`

*(Note: The repo file is named `AGENT.md`, not `AGENTS.md`. Sections referencing Next.js/TypeScript/`next-sanity`/`node_modules/next/dist/docs/` are intentionally noted as stack differences rather than implementation gaps because the Vite + React + JS + Netlify stack is preserved.)*

| Requirement in `AGENT.md` | Current State | Gap |
| --- | --- | --- |
| Teaching posts with Portable Text body | Plain `text` field rendered with `whitespace-pre-line` | Missing Portable Text schema, `@portabletext/react`, custom serializers |
| Optional validated YouTube embed on teaching post | Only standalone `/videos` with unvalidated `<iframe>` | Missing YouTube field, URL validation helper, privacy-enhanced responsive embed (`youtube-nocookie.com`) |
| Related Bible verses & optional related teachings on teaching post | None | Missing Sanity fields, GROQ expansion, UI rendering |
| Featured/pinned flag, SEO title/description, image alt text | None | Missing schema fields and frontend rendering |
| Published-only filtering (no draft leaks) | No `perspective: 'published'` or draft filter | Missing explicit published filter and removal of privileged browser token |
| Daily short teachings with Sanity-uploaded images | Completely absent | Missing schema, GROQ query, homepage image-led cards (and optional `/daily-teachings`) |
| Sanity-managed Verse of the Day | Random `bible-api.com` verse client-side | Missing schema, timezone rule, graceful empty fallback |
| Single-translation, licensed Bible verse search | Browser ESV API + `bible-api.com` mixed; no translation shown | Missing owner translation decision, server-safe search, pagination, translation display, accessible label, loading & empty states |
| Public quizzes with server-side grading & hidden answer keys | Client-bundled `bibleQuiz.json` with exposed keys | Missing Sanity `quiz` schema, `/quizzes` + `/quizzes/[slug]` (or adapted routes), Netlify Function scorer, hidden answer keys, private answer storage strategy |
| Homepage matching uploaded screenshot (interactive Verse Finder, order, compact nav) | Static PNG for Verse Finder, random verse, hardcoded quiz, no daily teachings, 7 desktop nav links | Screenshot not yet provided; interactive Verse Finder & daily teachings missing |
| `.env.example` documenting required vars (no secrets) | Missing | Create `.env.example`; update `.gitignore` for `.env.*` |
| Static pages (About/Contact/Privacy/Terms) with real owner details | Placeholder About/Contact; no Privacy/Terms | Needs owner-confirmed identity, contact details, legal copy |
| SEO (dynamic titles, meta descriptions, canonical URLs, OG, sitemap, robots.txt) | Static `<title>Kongsan</title>`; only `TeachingDetail` sets `document.title` | Missing per-route meta/OG/canonical, sitemap generation (published only), robots/noindex rules |
| Accessibility (labels, focus, contrast, non-color quiz correctness, accessible iframe titles, keyboard nav) | Multiple gaps across `Header`, `TeachingCard`, `Quiz`, `VerseSearch`, `RandomVerse` | Needs systematic a11y fixes |
| Performance (responsive Sanity images, lazy loading, no over-fetching) | `Teachings.jsx` fetches full `content`; fixed `width(600)`/`width(1200)` only | Add `auto('format')`, responsive `srcSet`/sizes, projection trimming, pagination |
| Tailored `AGENT.md` alignment | Written for Next.js + TS | Update or document Vite + JS + Netlify equivalent rules (Netlify Functions in place of Next Server Actions/Route Handlers) |

### Unknowns Requiring Owner Confirmation (Not Guessable from Repository)

1. **Uploaded homepage screenshot:** Not present in repo or prompt attachments.
2. **Sanity project `s1n51hwm` / dataset `production` live state:** Dataset visibility (public vs. private), CORS origins, existing document counts, whether `teaching` docs already contain plain text needing migration, and whether `video`/`podcast`/`post` contain data to preserve.
3. **Deployed Studio URL & git home:** Whether `studio-kongsan-database` is deployed on `*.sanity.studio` and whether it should be pushed to its own repo or kept in a sibling workspace.
4. **Live Netlify configuration:** Current Netlify env vars, site URL/domain, Node version, deploy branch, and whether `VITE_SANITY_TOKEN` or `VITE_BIBLE_TOKEN` was ever deployed publicly (if yes, rotate immediately).
5. **Approved Bible translation & lawful data source:** Public-domain dataset (e.g., WEB/KJV/ASV imported into Sanity) vs. licensed API proxied via Netlify Function (e.g., ESV under Crossway terms).
6. **Quiz answer-key storage:** For true secrecy, answer keys cannot sit in a publicly readable Sanity dataset. Owner must confirm whether to store answer keys in a **private Sanity dataset** (or separate non-public server source/env-protected bundle) accessed only by a Netlify Function.
7. **Owner-specific site metadata:** Official organization description (About), real contact email/address/form handler (Contact), Privacy Policy & Terms needs, author attribution preference, publishing timezone for Verse of the Day, and Kongsan logo/favicon asset.
8. **Route naming preference:** Keep existing `/teaching/:slug`, `/quiz`, `/verse-search` (with redirects from plural paths) or rename to `/teachings/:slug`, `/quizzes`, `/quizzes/:slug`, `/bible-verse-search` (with redirects from legacy paths).

---

## 13. Recommended Implementation Order and Phase Dependencies

1. **Phase 0 — Owner Decisions, Security Containment & Tooling Baseline** *(blocker for everything else)*
   - Owner rotates/removes `VITE_SANITY_TOKEN` and `VITE_BIBLE_TOKEN` from Netlify/Sanity/Crossway if previously deployed.
   - Owner provides the **uploaded homepage screenshot**, confirms Bible translation/source & licensing, confirms live Sanity dataset visibility/contents, confirms quiz answer-key storage strategy, and confirms route naming + static-page details.
   - In repo: install dependencies (`npm install`), fix `eslint.config.js` for JS/JSX, add `.env.example`, tighten `.gitignore` (`.env.*` + `!.env.example`), pin Node version and fix `to = "/index.html"` in `netlify.toml`, and remove dead hardcoded files / unused `clsx`.
   - Update `AGENT.md` (or add a short Vite + Netlify note) if owner wants instructions aligned with the preserved stack.

2. **Phase 1 — Security Cleanup & Removal of Out-of-Scope Features** *(depends on Phase 0)*
   - Remove `src/pages/Admin.jsx` (`/admin`), `Videos.jsx`, `VideoPlayer.jsx`, `FeaturedVideo.jsx`, and `Videos` nav link.
   - Clean `src/lib/sanity.js`: remove `VITE_SANITY_TOKEN`, add `VITE_SANITY_API_VERSION`, set `perspective: 'published'`, guard missing `projectId`.
   - Rewrite `SANITY_SETUP.md` (remove browser Editor token guidance) and update `README.md`.
   - Replace `public/logo.svg` (`OCRM`) once Kongsan logo asset is provided.

3. **Phase 2 — External Sanity Studio Schema Expansion** *(depends on Phase 0 live dataset check; parallelizable with Phase 1)*
   - Put `D:\projects\kongsan_old\studio-kongsan-database` under a proper git remote (recommended before edits).
   - Extend `teaching` schema: Portable Text body (with custom inline image/alt & scripture block), image `alt`, optional YouTube URL/ID + video title/desc, related Bible verses, related teachings, SEO title/desc, featured flag (preserving existing `imageUrl` or scripting a safe migration if live docs exist).
   - Add `dailyTeaching`, `verseOfTheDay`, `quiz` schemas (and `bibleVerse` if Sanity-managed verse dataset is approved).
   - Plan private-dataset/server-only separation for quiz answer keys if Sanity stores them.
   - Deploy Studio & validate schemas; seed/confirm real published content.

4. **Phase 3 — Core Layout & Homepage (Screenshot Match)** *(depends on Phases 0, 1, 2 + screenshot)*
   - Rebuild `Header` (accessible compact menu matching screenshot) and `Footer` (public/legal links per owner confirmation).
   - Implement Homepage in exact reference order: Nav → Sanity-managed Verse of the Day → Test Your Knowledge (Sanity-backed featured quiz card) → interactive Verse Finder search panel → Daily short teachings (Sanity-uploaded images) → optional latest teachings → Footer.
   - Replace inactive `aspect-w-16 aspect-h-9` / `prose` classes (use Tailwind v3 built-in `aspect-video` and/or install `@tailwindcss/typography` only if needed).

5. **Phase 4 — Teachings Listing & Detail Pages** *(depends on Phase 2)*
   - Trim listing GROQ projection (no `content` body), add pagination/load-more, distinct error vs. empty state, fix `TeachingCard` contrast & date formatting.
   - Build `TeachingDetail` with `@portabletext/react` (safe links, headings, lists, quotes, images, Bible references), validated privacy-enhanced YouTube embed (`youtube-nocookie.com`), related verses/teachings, back link, full SEO/OG/canonical tags.

6. **Phase 5 — Bible Verse Search** *(depends on Phase 0 translation/licensing decision & Phase 2 or Netlify Function)*
   - Option A (preferred by `AGENT.md`): query approved, licensed Sanity `bibleVerse` dataset with paginated GROQ search.
   - Option B (if owner approves an external API): proxy requests through a **Netlify Function** so API tokens stay strictly server-side.
   - Display explicit translation label, pagination, accessible labels, loading/empty/error states. Connect homepage Verse Finder input directly to search results.

7. **Phase 6 — Public Quizzes with Server-Side Grading** *(depends on Phases 0, 2 + Netlify Functions)*
   - Configure Netlify Functions (`netlify/functions/*`) and `/api/*` redirect rules in `netlify.toml`.
   - Public quiz listing & quiz-taking endpoints/pages return questions + options **only** (never `correctAnswer` or answer-revealing `explanation`).
   - Submission endpoint validates payload (e.g., with `zod`), grades against server-side authoritative key, and returns score, per-question correctness, correct answer, and explanation.
   - Ensure non-color correctness indicators and accessible keyboard/timer controls.
   - Deduplicate and correct ID 13 before importing any questions from `src/data/bibleQuiz.json`.

8. **Phase 7 — Static Pages, SEO, Accessibility & Final Verification** *(depends on Phases 3–6 + owner content)*
   - Finalize `About`, `Contact` (replace EmailJS placeholders or switch to Netlify Forms/owner-chosen handler), `Privacy Policy`, `Terms`, and `NotFound`.
   - Add sitemap generation (published entries only), `robots.txt`, dynamic metadata/canonical/OG tags, and security headers in `netlify.toml`.
   - Execute full lint, build, Netlify Functions local test, responsive viewport verification (desktop/tablet/mobile), network-payload audit (verify zero exposed tokens or pre-submit quiz answer keys), and all manual acceptance checks.

### Dependency Flow

```mermaid
flowchart LR
  P0["Phase 0: Decisions, Rotation & Tooling"] --> P1["Phase 1: Security Cleanup & Scope Removal"]
  P0 --> P2["Phase 2: External Sanity Studio Schemas"]
  P1 --> P3["Phase 3: Layout & Homepage"]
  P2 --> P3
  P2 --> P4["Phase 4: Teachings & Portable Text"]
  P2 --> P5["Phase 5: Licensed Bible Verse Search"]
  P2 --> P6["Phase 6: Quizzes + Netlify Function Grader"]
  P3 --> P7["Phase 7: Static Pages, SEO, A11y & QA"]
  P4 --> P7
  P5 --> P7
  P6 --> P7
```

---

## 14. Commands That Actually Work for Lint, Build, and Local Development

Checked directly in `d:\projects\kongsan` (`node v22.22.2`, `npm 12.1.0`):

| Command | Script Definition | Actual Result | Why |
| --- | --- | --- | --- |
| `npm run lint` | `eslint .` | **FAILS (exit 1)** | `'eslint' is not recognized` because `node_modules/` is not installed. **Secondary blocker:** even after `npm install`, `eslint.config.js` imports `typescript-eslint` (absent from `package.json` & `package-lock.json`) and targets only `**/*.{ts,tsx}`. |
| `npm run build` | `vite build` | **FAILS (exit 1)** | `'vite' is not recognized` because `node_modules/` is not installed. |
| `npx --no-install vite --version` | — | **FAILS (exit 1)** | No local `vite` installed (npm prompt canceled fetching `vite@8.4.6`). |
| `npm run dev` | `vite` | **Not run (will fail for same reason)** | `node_modules/` is not installed; also requires valid `.env` (`VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`) to avoid runtime `@sanity/client` errors. |
| `npm run preview` | `vite preview` | **Not run (will fail for same reason)** | Requires `node_modules/` and a built `dist/`. |

**Required to make local commands work (not executed during this read-only audit):**
1. Run `npm install` (or `npm ci`) in `d:\projects\kongsan`.
2. Fix `eslint.config.js` to lint `**/*.{js,jsx}` without `typescript-eslint`.
3. Create `.env` from a newly created `.env.example` containing only safe client vars (`VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_API_VERSION`).
4. For testing Netlify Functions once added in Phase 6, install/use Netlify CLI (`netlify dev`) rather than bare `vite` so `/api/*` functions execute locally.

**External Studio (`D:\projects\kongsan_old\studio-kongsan-database`) scripts defined in its `package.json` (not executed in this audit):** `npm run dev` (`sanity dev`), `npm run start` (`sanity start`), `npm run build` (`sanity build`), `npm run deploy` (`sanity deploy`), `npm run deploy-graphql` (`sanity graphql deploy`).
