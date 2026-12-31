# Kongsan

Public Bible-teaching and devotional website built with **Vite 5 + React 18 + JavaScript + React Router v6 + Tailwind CSS v3 + Sanity + Netlify**.

Visitors can read published teachings, browse daily short teachings, view a random Bible verse on the homepage, search Bible verses, and take Bible quizzes without signing in or creating an account. Content is managed separately in the standalone Sanity Studio workspace at [sanity-studio/](./sanity-studio/README.md).

## Local Development

### Prerequisites

- Node.js `22` (`>= 22.21` for Sanity Studio v7; matches `NODE_VERSION = "22"` in [netlify.toml](./netlify.toml))
- npm

### Setup

1. Install root dependencies:

   ```bash
   npm install
   ```

2. Copy [.env.example](./.env.example) to `.env` and fill in your non-secret Sanity identifiers (and optional server-only variables for local Netlify Functions testing):

   ```bash
   VITE_SANITY_PROJECT_ID=your_sanity_project_id
   VITE_SANITY_DATASET=production
   VITE_SANITY_API_VERSION=2024-01-01
   ```

   If `VITE_SANITY_PROJECT_ID` is unset, `src/lib/sanity/config.js` exports `isSanityConfigured = false` so the site degrades cleanly instead of crashing at startup.

   > **Security warning:** Never place Sanity API tokens, Bible API keys, or any other secrets in `VITE_*` variables. Every `VITE_*` variable is bundled into public browser JavaScript. See [SANITY_SETUP.md](./SANITY_SETUP.md) for details.

3. Run local commands:

   ```bash
   npm run dev      # Start Vite dev server + dev-only middleware for /.netlify/functions/*
   npm run lint     # Run ESLint across JS/JSX, Netlify Functions, and scripts/
   npm run build    # Build dist/ and run scripts/generate-sitemap.mjs (sitemap.xml + robots.txt)
   npm run sitemap  # Regenerate dist/sitemap.xml and dist/robots.txt after a build
   npm run preview  # Preview dist/ locally (static files only; does not run Netlify Functions)
   ```

   > **Local dev note:** `vite.config.js` runs dev-only middleware (`apply: 'serve'`) forwarding `/.netlify/functions/{get-quizzes,get-quiz,submit-quiz,search-verses}` to the real function handlers. It temporarily maps a local `VITE_BIBLE_TOKEN` to `BIBLE_API_KEY` with a console warning — rename it to `BIBLE_API_KEY` and remove `VITE_SANITY_TOKEN` and `VITE_BIBLE_TOKEN` before deploying. Production Netlify Functions ignore `VITE_*` variables.

## Standalone Sanity Studio

Kongsan's **Sanity Studio v7** workspace lives in [sanity-studio/](./sanity-studio/README.md) (project `s1n51hwm`, public dataset `production`). It is kept strictly separate from the public Vite app.

```bash
cd sanity-studio
npm install               # Install isolated Studio dependencies (React 19)
npm run dev               # Start local Studio at http://localhost:3333
npm run lint              # Lint Studio JavaScript files (ESLint 10)
npm run schemas:validate  # Validate Sanity schema definitions locally
npm run build             # Build static Studio bundle into sanity-studio/dist/
npm run deploy            # Deploy hosted Studio (run only after confirming appId & approval)
```

Note: `deployment.appId` is intentionally unset in [sanity-studio/sanity.cli.js](./sanity-studio/sanity.cli.js) until the owner confirms whether to reuse the previous hosted Studio `appId` (`jte8cyf6ketwmz6k1z5we8ng`) or deploy a new instance.

## Environment Variables

Canonical template: [.env.example](./.env.example).

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `VITE_SANITY_PROJECT_ID` | Browser-safe (Vite) | Yes, for live Sanity content | Sanity project ID (`s1n51hwm`) |
| `VITE_SANITY_DATASET` | Browser-safe (Vite) | No (defaults to `production`) | Public Sanity dataset name |
| `VITE_SANITY_API_VERSION` | Browser-safe (Vite) | No (defaults to `2024-01-01`) | Sanity Content API version date |
| `VITE_SITE_URL` | Browser-safe (Vite) | No (defaults to `window.location.origin`) | Canonical site origin for client-side SEO tags |
| `SITE_URL` | Build-time (Node) | No (defaults to `https://kongsan.online`) | Site origin used by `scripts/generate-sitemap.mjs` |
| `SANITY_PROJECT_ID` | Server-only (Netlify Functions & sitemap) | Needed for private quiz/Bible Sanity datasets | Sanity project ID on the server |
| `SANITY_QUIZ_DATASET` | Server-only (Netlify Functions & sitemap) | Needed for Sanity-managed quizzes | Explicit **private** Sanity dataset holding quiz answer keys |
| `SANITY_API_VERSION` | Server-only (Netlify Functions & sitemap) | No (defaults to `2024-01-01`; use `2025-02-19` for Sanity `text::query()` Bible search) | Sanity API version date on the server |
| `SANITY_API_READ_TOKEN` | Server-only (Netlify Functions & sitemap) | Needed for private `SANITY_QUIZ_DATASET` | Narrow-scope `viewer-published` token (never use `VITE_`) |
| `BIBLE_SEARCH_SOURCE` | Server-only (Netlify Functions) | Yes, to configure Bible search explicitly | `esv_api` (Crossway ESV adapter) or `sanity` (Sanity `bibleVerse` dataset) |
| `BIBLE_API_KEY` | Server-only (Netlify Functions) | Required for `esv_api` | Crossway ESV API v3 token (free tier is non-commercial; rate/storage limits apply) |
| `BIBLE_TRANSLATION` | Server-only (Netlify Functions) | Required for `sanity`; optional (`ESV`) for `esv_api` | Single configured translation ID (mismatched translations are rejected) |
| `BIBLE_TRANSLATION_LABEL` | Server-only (Netlify Functions) | Optional | Display label shown in search UI |
| `BIBLE_ATTRIBUTION` | Server-only (Netlify Functions) | Optional (defaults to Crossway notice for `esv_api`) | Required copyright/license attribution text |
| `BIBLE_SANITY_DATASET` | Server-only (Netlify Functions) | Required for `sanity` source | Explicit Sanity dataset holding approved `bibleVerse` documents |
| `SANITY_BIBLE_READ_TOKEN` | Server-only (Netlify Functions) | Only if `BIBLE_SANITY_DATASET` is private | Narrow-scope `viewer-published` token |

Do **not** configure `VITE_SANITY_TOKEN` or `VITE_BIBLE_TOKEN` in Netlify or production builds.

## Deployment (Netlify)

Configured in [netlify.toml](./netlify.toml):

- **Build command:** `npm run build` (`vite build && node scripts/generate-sitemap.mjs`)
- **Publish directory:** `dist`
- **Node version:** `22`
- **Functions directory:** `netlify/functions` (`node_bundler = "esbuild"`)
- **SPA fallback redirect:** `/*` -> `/index.html` (`200`, no `force`, so static files and `/.netlify/functions/*` resolve first)
- **Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, immutable caching on `/assets/*`, 1-hour caching on `/sitemap.xml` and `/robots.txt`

### Pre-deploy checklist

1. In Netlify **Site configuration -> Environment variables**, set:
   - Browser-safe: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_API_VERSION`, and optionally `VITE_SITE_URL` / `SITE_URL` (confirm canonical domain `https://kongsan.online`).
   - Server-only (no `VITE_` prefix): `BIBLE_SEARCH_SOURCE=esv_api` and `BIBLE_API_KEY` (if using Crossway ESV under non-commercial terms), plus `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_VERSION`, and `SANITY_API_READ_TOKEN` once a private quiz dataset is created.
2. Remove `VITE_SANITY_TOKEN` and `VITE_BIBLE_TOKEN` from local `.env` and Netlify environment variables. Rotate/revoke any token that was ever deployed (see [SANITY_SETUP.md](./SANITY_SETUP.md)).
3. Confirm Sanity Manage CORS origins include your deployed Netlify domain (without credentials for the public frontend) and review/remove any unused tokens or stale dev origins.
4. Keep `sanity-studio/` deployed separately from the public site.

## Public Routes

- `/` — Homepage (Bible Verse for You, featured Bible quiz, Verse Finder, Daily Short Teachings, Latest Teachings)
- `/teachings` — Published teaching listing (search, category/tag filter, Load More pagination)
- `/teaching/:slug` — Full teaching post (Portable Text + legacy plain-text fallback, optional validated `youtube-nocookie.com` embed, related verses/teachings, dynamic SEO/Article JSON-LD)
- `/daily-teachings` — Published daily short teachings archive (newest first, Load More pagination)
- `/quizzes` — Public Bible quiz listing (category/difficulty filters, Load More pagination)
- `/quiz/:slug` — Public 5-question shuffled quiz attempt with 2-minute timer and server-side grading (`/quiz` redirects to `/quizzes`)
- `/verse-search` — Bible verse keyword and quoted exact-phrase search via server-side Netlify Function
- `*` — Helpful 404 page (`noindex`)

## Current Architecture & Scope Status

- **No authentication / no accounts:** Zero Clerk, login, signup, cookies, analytics, learner dashboards, courses, or browser-stored quiz history.
- **Public Sanity reads:** `src/lib/sanity/client.js` uses `useCdn: true`, `perspective: 'published'`, and zero tokens. Every public GROQ query enforces `!(_id in path("drafts.**"))`.
- **Homepage verse section:** Currently renders [src/components/home/RandomVerse.jsx](./src/components/home/RandomVerse.jsx) (`bible-api.com/?random=verse`, **World English Bible**, public domain) per owner instruction in Phase 8 Addendum. The Sanity-managed `verseOfTheDay` schema and [src/components/home/VerseOfTheDay.jsx](./src/components/home/VerseOfTheDay.jsx) component are preserved if the owner switches back.
- **Quizzes:** `get-quizzes`, `get-quiz`, and `submit-quiz` always read from private `SANITY_QUIZ_DATASET` when configured; until that private dataset is provisioned, they fall back server-side to the 3 cleaned quizzes in `netlify/functions/_lib/legacy-bible-quiz.js` (43 unique questions, never shipped to browser bundles before submission).
- **Bible Verse Search:** `search-verses` uses the allow-listed server-side Crossway ESV API v3 adapter when `BIBLE_API_KEY` is configured (displaying Crossway copyright attribution). Confirm ESV non-commercial licensing or switch to an approved Sanity-managed `bibleVerse` dataset.
- **Preserved unrouted files:** `src/pages/About.jsx` and `src/pages/Contact.jsx` (generic template copy / placeholder EmailJS IDs), `src/data/bibleQuiz.json`, `src/assets/verse-finder.png`, and `public/logo.svg` (`OCRM` favicon) await owner review/replacement. Privacy Policy and Terms pages are omitted pending owner legal details and actual data-collection needs.
- **Latest review:** See [prompts/11-final-acceptance-report.md](./prompts/11-final-acceptance-report.md) for verified checks, limitations, and remaining owner decisions.
