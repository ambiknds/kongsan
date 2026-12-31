# 01 — Foundation and Cleanup

**Phase:** Foundation & Cleanup (stopping before Sanity schema implementation)  
**Status:** Completed  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-tooling-and-security-cleanup.md](./01-tooling-and-security-cleanup.md) (prior draft kept intact), [SANITY_SETUP.md](../SANITY_SETUP.md), [README.md](../README.md)

---

## 1. Goal and Scope

Complete the approved foundation and cleanup work while preserving the existing **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** architecture. Do not migrate to Next.js or TypeScript, do not redesign the homepage, do not add authentication, and do not begin Sanity schema implementation.

### Completed in This Phase
1. Verified the architecture stays Vite + React + JavaScript + React Router + Tailwind + Netlify (`netlify.toml`: `command = "npm run build"`, `publish = "dist"`, `to = "/index.html"`, `NODE_VERSION = "22"`). No Netlify blocker exists for the SPA or future Netlify Functions.
2. Verified zero Clerk dependencies, environment variables, middleware, login/signup pages, protected routes, user profiles, or learner progress features exist.
3. Removed the insecure unauthenticated `/admin` upload route (`src/pages/Admin.jsx`) and prepared transition docs to the separate Sanity Studio (`D:\projects\kongsan_old\studio-kongsan-database`).
4. Removed `VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, and all privileged tokens/API keys from client-side code, `.env.example`, and documentation; hardened `src/lib/sanity.js` for safe, public, read-only published queries (`useCdn: true`, `perspective: 'published'`, `isSanityConfigured` guard, null-safe `urlFor`).
5. Reviewed and removed out-of-scope standalone video/podcast UI (`Videos.jsx`, `VideoPlayer.jsx`, `FeaturedVideo.jsx`, `/videos`, `/video/:slug`, `Videos` nav link, and `Admin` Video/Podcast tabs), dead template files (`MyMessage.jsx`, `NewYearMessage.jsx`, `sampleData.js`), and unused dependency `clsx` after checking imports and recording migration notes.
6. Replaced direct browser `api.esv.org` fetch (with `VITE_BIBLE_TOKEN`) in `src/pages/VerseSearch.jsx` with a clean temporary unavailable notice while the owner-approved, licensed Bible translation source is finalized.
7. Preserved all useful teaching, quiz, verse-search, header, footer, and image components (`TeachingCard.jsx`, `Teachings.jsx`, `TeachingDetail.jsx`, `Quiz.jsx`, `VerseSearch.jsx`, `Header.jsx`, `Footer.jsx`, `RandomVerse.jsx`, `FeaturedQuiz.jsx`, `FeaturedSection.jsx`, `src/assets/verse-finder.png`, `src/data/bibleQuiz.json`).
8. Updated `.env.example`, `README.md`, and `SANITY_SETUP.md` (no invented secret values; neutralized unconfirmed public-domain-only wording to "owner-approved, licensed Bible translation source").
9. Fixed the 2 ESLint `no-unused-vars` errors in `src/components/home/RandomVerse.jsx` and `src/pages/Contact.jsx` (`catch (err)` / `catch (error)` -> `catch`) so `npm run lint` exits `0`.
10. Rebuilt `dist/` cleanly and verified zero token leaks in both `src/` and `dist/`.

### Explicitly Out of Scope (Stopped After This Phase)
- Sanity schema implementation or edits in `D:\projects\kongsan_old\studio-kongsan-database` (Phase 2).
- Homepage redesign matching the owner-provided screenshot (Phase 3).
- Replacing `public/logo.svg` (`OCRM`) — waits for Kongsan logo/favicon asset (Phase 3).
- Teaching Portable Text body, optional validated YouTube embed, related verses/teachings, and pagination (Phase 4).
- Bible verse search backend/source integration (Phase 5).
- Moving quiz answer keys off the browser and adding Netlify Functions (Phase 6).
- Fixing the pre-existing `react-hooks/exhaustive-deps` warning in `src/pages/Quiz.jsx:60` (deferred to Phase 6 so quiz timer behavior is untouched).
- Replacing placeholder `About.jsx`/`Contact.jsx` copy or adding `Privacy Policy`/`Terms` (Phase 7).
- Editing `AGENTS.md` or modifying/deleting the owner's local `d:\projects\kongsan\.env`.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full 685 lines — note: Vite + React + JS + Netlify preservation overrides Next.js/TS sections per explicit task instruction).
- `prompts/00-repository-audit.md` (full audit report).
- `prompts/01-tooling-and-security-cleanup.md` (prior draft cleanup prompt found in working tree).
- Note on `node_modules/next/dist/docs/`: Not applicable; this project uses Vite + React + React Router.

---

## 3. Existing Code and Configuration Inspected

Before this final pass, working-tree changes had already completed part of Phase 1 (deleting `Admin.jsx`, `Videos.jsx`, `VideoPlayer.jsx`, `FeaturedVideo.jsx`, `MyMessage.jsx`, `NewYearMessage.jsx`, `sampleData.js`; removing `clsx`; updating `.gitignore`, `eslint.config.js`, `netlify.toml`, `src/lib/sanity.js`, `src/App.jsx`, `Header.jsx`, `Home.jsx`, `Teachings.jsx`, `TeachingDetail.jsx`, `VerseSearch.jsx`, `SANITY_SETUP.md`, `README.md`, and adding `.env.example`).

Additional files inspected directly in this turn:
- `HEAD` versions of `src/pages/Admin.jsx` (395 lines), `src/pages/Videos.jsx`, `src/pages/VideoPlayer.jsx`, `src/components/home/FeaturedVideo.jsx` via `git show`, plus full `git grep` across `HEAD`.
- All 5 external Sanity Studio schema files (read-only) in `D:\projects\kongsan_old\studio-kongsan-database\schemaTypes\`: `index.ts`, `teaching.ts`, `video.ts`, `podcast.ts`, `postType.ts`.
- All remaining files in `src/`, `package.json`, `index.html`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, and `public/logo.svg`.
- Key names only (never values) of local `d:\projects\kongsan\.env`: `VITE_SANITY_PROJECT_ID` (len 8), `VITE_SANITY_DATASET` (len 10), `VITE_SANITY_TOKEN` (len 180). **`VITE_BIBLE_TOKEN` is not present locally.**

---

## 4. Decisions and Assumptions

- **Preserve Vite + React + JS + React Router + Tailwind + Netlify.** Do not migrate to Next.js or TypeScript.
- **No authentication library / no Clerk.** Confirmed zero auth/member/course/progress code exists.
- **Do not touch local `.env` automatically.** Owner removes `VITE_SANITY_TOKEN` from `d:\projects\kongsan\.env` and Netlify after planning token rotation in Sanity Manage (replace server-side only if needed -> deploy -> remove -> revoke).
- **Neutral Bible translation wording.** Because the owner has not yet confirmed whether to import a public-domain dataset into Sanity or proxy a licensed API via a Netlify Function, `VerseSearch.jsx`, `README.md`, and `SANITY_SETUP.md` refer to "owner-approved, licensed Bible translation source" rather than assuming strictly public-domain.
- **Keep `axios` and `@emailjs/browser`.** Confirmed `axios` is imported by `RandomVerse.jsx` and `@emailjs/browser` is imported by `Contact.jsx`; removing either before those pages are refactored would break the build.
- **Keep `prompts/01-tooling-and-security-cleanup.md`.** Left untouched as a prior draft prompt.
- **No Netlify Functions created yet.** Documented the planned server-only environment variables (`SANITY_API_READ_TOKEN`, optional `BIBLE_API_KEY` — no `VITE_` prefix) in `.env.example`, `README.md`, and `SANITY_SETUP.md` for future private dataset reads, quiz answer-key evaluation, or optional external Bible API proxying.

---

## 5. Dependency Audit & Migration Notes (Data-Loss Prevention)

No live Sanity documents, assets, or external Sanity Studio schema files were deleted.

### Removed Frontend Files & Confirmed Dependencies

| Removed File | Imports / Dependencies Verified in `HEAD` | Impact & Migration Note |
| --- | --- | --- |
| `src/pages/Admin.jsx` (395 lines) | Imported `useState`, `Upload` (`lucide-react`), `client` (`src/lib/sanity.js`); called `client.assets.upload('image', ...)` and `client.create(...)` for `video`, `podcast`, and `teaching`. Referenced only by `src/App.jsx` (`/admin`). | **Security improvement.** Content created through `/admin` previously **omitted `slug`** on all 3 document types (breaking slug routes in `TeachingDetail.jsx` and `Videos.jsx`) and stored `teaching.content` as plain text. Any existing `teaching`, `video`, or `podcast` docs created via `/admin` remain untouched in Sanity and should be checked/backfilled (e.g., adding `slug` where missing) in the external Studio before migrating schemas. |
| `src/pages/Videos.jsx` | Imported `Play`, `Clock`, `Video` (`lucide-react`), `client`, `urlFor`, `Link`. Referenced only by `src/App.jsx` (`/videos`). Queried `_type == "video"`. | Removed standalone `/videos` listing route. Existing `video` documents in Sanity remain intact. If any video should stay public, migrate its YouTube URL/metadata into a `teaching` document (optional YouTube field in Phase 2) or archive/export before removing the `video` schema. |
| `src/pages/VideoPlayer.jsx` | Imported `useState`, `useEffect`, `useParams`, `client`. Referenced only by `src/App.jsx` (`/video/:slug`). Rendered unvalidated `<iframe src={video.videoUrl}>`. | Removed standalone `/video/:slug` route. Note: `studio-kongsan-database/schemaTypes/video.ts` had no `slug` field, so slug-based playback was already broken for Studio-authored videos. Preserve any needed `videoUrl` values during Phase 2. |
| `src/components/home/FeaturedVideo.jsx` | Imported `Play`, `Clock`, `urlFor`, `Link`. Referenced only by `src/pages/Home.jsx`. Linked to `/video/${slug}`. | Removed `Latest Videos` section from `Home.jsx`. No data deleted. |
| `src/components/home/MyMessage.jsx` | Zero imports in `HEAD`. Hardcoded Christmas message. | Dead code removed. No data loss. |
| `src/components/home/NewYearMessage.jsx` | Zero imports in `HEAD`. Hardcoded New Year message. | Dead code removed. No data loss. |
| `src/data/sampleData.js` | Zero imports in `HEAD`. Hardcoded `MESSAGES` / `TEACHINGS` with Unsplash URLs. | Dead code removed. No data loss. |
| `clsx` (`package.json`) | Zero imports in `src/` (only appeared inside unrelated reference files under `.agents/` and `.claude/`). | Uninstalled cleanly from `package.json` and `package-lock.json`. |

### Existing External Sanity Studio Schemas Preserved (Untouched)

Located at `D:\projects\kongsan_old\studio-kongsan-database\schemaTypes\`:
- `teaching.ts`: `title`, `slug`, `description`, `content` (plain `text`, 10 rows), `imageUrl` (image with hotspot), `category` (6 options), `author`, `publishedAt`. **Migration note:** Keep or safely migrate existing `imageUrl` and plain-text `content` when upgrading `content` to Portable Text in Phase 2 so live teachings are not lost.
- `video.ts`: `title`, `description`, `thumbnail` (image), `duration`, `videoUrl` (`url`), `publishedAt` (no `slug`). **Migration note:** Audit live dataset count before deprecating; export or attach valid YouTube URLs to `teaching` documents as appropriate.
- `podcast.ts`: `title`, `slug`, `description`, `imageUrl` (image), `duration`, `audioUrl` (`url`), `publishedAt`. **Migration note:** Had **no public read page** in this repo (only `Admin.jsx` write tab). Audit live dataset count before deprecating or archiving.
- `postType.ts`: `title`, `slug`, `publishedAt`, `image`, `body` (Portable Text `block` array). **Migration note:** Unused Sanity starter schema; confirm empty before removal in Phase 2.

---

## 6. Files Changed in Working Tree (vs `HEAD`)

### Modified
- `.gitignore` — ignore `.env.*`, un-ignore `.env.example`
- `eslint.config.js` — fixed ESLint v9 flat config for `**/*.{js,jsx}` (removed missing `typescript-eslint`)
- `netlify.toml` — `to = "/index.html"`, `command = "npm run build"`, `NODE_VERSION = "22"`
- `package.json` & `package-lock.json` — removed unused `clsx`
- `README.md` — accurate local dev, env var separation, Netlify deployment, and current phase status
- `SANITY_SETUP.md` — removed Editor-token-in-browser instructions; documented separate Studio, server-only tokens, rotation checklist, and schema migration caution
- `src/lib/sanity.js` — removed `VITE_SANITY_TOKEN`, added `VITE_SANITY_API_VERSION`, `useCdn: true`, `perspective: 'published'`, `isSanityConfigured`, and null-safe `urlFor`
- `src/App.jsx` — removed `Admin`, `Videos`, and `VideoPlayer` imports/routes
- `src/components/layout/Header.jsx` — removed `Videos` link
- `src/components/home/RandomVerse.jsx` — removed unused `err` catch binding (lint fix)
- `src/pages/Contact.jsx` — removed unused `error` catch binding (lint fix)
- `src/pages/Home.jsx` — removed `FeaturedVideo`, `videos` query/state/section, duplicate `slug` projection; added `isSanityConfigured` guard and `!(_id in path("drafts.**"))`
- `src/pages/Teachings.jsx` — added `isSanityConfigured` guard and `!(_id in path("drafts.**"))`
- `src/pages/TeachingDetail.jsx` — added `isSanityConfigured` guard and `!(_id in path("drafts.**"))`
- `src/pages/VerseSearch.jsx` — removed `VITE_BIBLE_TOKEN` and browser `api.esv.org` fetch; renders accessible temporary unavailable state for an owner-approved, licensed Bible translation source

### Added (Untracked)
- `.env.example` — browser-safe `VITE_*` placeholders + commented future server-only Netlify Function variable names
- `AGENTS.md` (renamed from `AGENT.md`)
- `prompts/00-repository-audit.md`
- `prompts/01-tooling-and-security-cleanup.md` (prior draft, kept intact)
- `prompts/01-foundation-and-cleanup.md` (this file)

### Deleted
- `AGENT.md` (renamed to `AGENTS.md`)
- `src/pages/Admin.jsx`
- `src/pages/Videos.jsx`
- `src/pages/VideoPlayer.jsx`
- `src/components/home/FeaturedVideo.jsx`
- `src/components/home/MyMessage.jsx`
- `src/components/home/NewYearMessage.jsx`
- `src/data/sampleData.js`

---

## 7. Functional and Visual Requirements

- `/` loads without authentication, without `Latest Videos`, and without `Videos` in the header. Visual layout is intentionally unchanged until Phase 3.
- `/admin`, `/videos`, and `/video/anything` fall through to `NotFound`.
- `/teachings` and `/teaching/:slug` read published `teaching` documents without a browser token and avoid crashing when `VITE_SANITY_PROJECT_ID` is unset.
- `/verse-search` makes zero calls to `api.esv.org` and displays a clear temporary unavailable message.
- Zero privileged tokens remain in `src/` or `dist/`.

---

## 8. Security, Privacy, and Content-Licensing Considerations

- Eliminated browser-exposed `VITE_SANITY_TOKEN`, browser-exposed `VITE_BIBLE_TOKEN`, and the unauthenticated `/admin` write surface from application code and production builds.
- Local `d:\projects\kongsan\.env` still contains a `VITE_SANITY_TOKEN` entry (length 180; value never read/printed). Verified it is **not** embedded in `dist/` (0 files contain it). Owner must remove it from `.env` and Netlify and rotate/revoke it in Sanity Manage if it was ever deployed or shared.
- Private datasets (such as future authoritative quiz answer keys) must be read only by **Netlify Functions** using server-only environment variables (no `VITE_` prefix, narrowest role `viewer-published`).
- Remaining known issues deferred to later phases:
  - `src/pages/Quiz.jsx` still imports `src/data/bibleQuiz.json` with answer keys exposed client-side (Phase 6).
  - `src/components/home/RandomVerse.jsx` still calls `https://bible-api.com/?random=verse` client-side without displaying a translation (Phase 3 / Verse of the Day).
  - No copyrighted Bible translation is fetched or stored anywhere.

---

## 9. Acceptance Criteria & Actual Verification Results

| Check | Command / Method | Actual Result |
| --- | --- | --- |
| ESLint check | `npm run lint` | **PASS (exit 0)** — 0 errors, 1 pre-existing warning in `src/pages/Quiz.jsx:60` (`react-hooks/exhaustive-deps`) |
| Production build | `npm run build` | **PASS (exit 0)** — 2110 modules transformed, built in 14.07s (`dist/assets/index-BrxrpKV4.js`, 367.05 kB / gzip 118.64 kB) |
| Legacy/secret scan in `src/` | PowerShell `Select-String` (`VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `api.esv.org`, `client.create`, `client.assets.upload`, `client.patch`, `client.delete`, `clerk`, `Admin`, `FeaturedVideo`, `VideoPlayer`, `Videos.jsx`, `/videos`, `/video/`, `MyMessage`, `NewYearMessage`, `sampleData`, `clsx`, `posthog`, `openai`, `gemini`) | **PASS** — `0` matches |
| Env variable parity | PowerShell `Select-String` for `import.meta.env` in `src/` vs `.env.example` | **PASS** — only `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_API_VERSION` (all in `.env.example`) |
| `dist/` token scan | Count-only regex scan (`VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `api.esv.org`, `sk[A-Za-z0-9]{60,}`) + literal check against local `.env` `VITE_SANITY_TOKEN` value (never printed) | **PASS** — `0` pattern match lines, `0` files containing literal local token value |
| Runtime smoke test | Not run in headless/browser session during this pass | Pending manual browser verification below |

---

## 10. Exact Manual Test Steps

1. **Rotate/remove local & Netlify tokens first:** Delete `VITE_SANITY_TOKEN` from `d:\projects\kongsan\.env`, remove `VITE_SANITY_TOKEN` / `VITE_BIBLE_TOKEN` from Netlify site environment variables if set, and rotate/revoke in Sanity Manage (and Crossway if ESV was ever deployed).
2. Run `npm run dev` (or `npm run preview` after `npm run build`) and open the local URL while signed out.
3. Confirm `/` loads with no login prompt, no `Latest Videos` section, and no `Videos` link in the navigation bar.
4. Visit `/admin`, `/videos`, and `/video/sample` — confirm each renders `Page Not Found`.
5. Visit `/teachings` — confirm published teachings load (if Sanity dataset is public and populated) or a clean empty state renders with no white-screen crash.
6. Visit `/verse-search` — confirm the temporary notice appears and DevTools Network tab shows zero requests to `api.esv.org` and zero `Authorization` headers.
7. Open DevTools -> Sources/Network on `npm run preview` and confirm no Sanity or Bible API token is bundled or transmitted.
