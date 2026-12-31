# Sanity CMS Setup Guide

Kongsan uses **Sanity Studio** as a separate content-authoring application and reads **only published content** from a public Sanity dataset in the Vite frontend.

> **Important Security Rule:** Never put any Sanity API token (`editor`, `viewer`, or `viewer-published`) in `VITE_*` environment variables, browser code, `sanity.config.ts`, or committed files. Any `VITE_` variable is embedded directly into public browser JavaScript.

## 1. Standalone Studio Location

Kongsan's active **Sanity Studio v7** (JavaScript/ESM) lives in its own standalone workspace inside this repository:

```text
sanity-studio/
```

- Project ID: `s1n51hwm`
- Dataset: `production` (verified **public**)
- See [sanity-studio/README.md](./sanity-studio/README.md) for setup, commands, schemas, and editorial rules.
- Legacy reference backup (preserved untouched outside this repo): `D:\projects\kongsan_old\studio-kongsan-database` (older Sanity v4 TypeScript Studio). Do **not** embed Studio inside the public Vite website, and do **not** delete live Sanity documents without explicit owner approval.

## 2. Public Frontend Environment Variables

Copy `.env.example` to `.env` and fill in the non-secret project identifiers:

```bash
VITE_SANITY_PROJECT_ID=your_sanity_project_id
VITE_SANITY_DATASET=production
VITE_SANITY_API_VERSION=2024-01-01
```

No token is required for reading published content from a **public** Sanity dataset. `src/lib/sanity.js` enforces:

- `useCdn: true`
- `perspective: 'published'`
- Explicit `!(_id in path("drafts.**"))` filters in public GROQ queries as defense-in-depth

## 3. Private Content & Server-Side Tokens

Do **not** use a browser-side `/admin` upload page or embed write tokens in the frontend. Author and publish content directly in Sanity Studio.

When server-side Netlify Functions need access to private data (such as **authoritative quiz answer keys** stored in a private Sanity dataset):

1. Store the token only in server-side environment variables (e.g., Netlify Environment Variables without a `VITE_` prefix, such as `SANITY_API_READ_TOKEN`).
2. Mint the narrowest role required (`viewer-published` for published documents in a private dataset; `viewer` only if drafts/dot-prefixed IDs are required).
3. Label every token with app, environment, and secret store, and set an expiry where possible.
4. Keep separate tokens per environment/deployment.

## 4. Rotating Previously Exposed Tokens

If `VITE_SANITY_TOKEN` or `VITE_BIBLE_TOKEN` was ever set in a deployed build or Netlify environment:

1. Remove `VITE_SANITY_TOKEN` and `VITE_BIBLE_TOKEN` from local `.env` and Netlify site environment variables.
2. Create a replacement server-side token only if a server function needs one, and deploy it.
3. Revoke the old token in Sanity Manage (and/or the Bible API provider dashboard).

## 5. Active Schema Status

Schemas live in `sanity-studio/schemaTypes/` and are validated with `npm --prefix sanity-studio run schemas:validate`:

- Active documents: `teaching` (Portable Text `body` + legacy read-only `content` compatibility + `imageUrl` + optional validated YouTube URL + related verses/teachings + SEO), `dailyTeaching`, `verseOfTheDay`, and `quiz`.
- Deferred: `bibleVerse` is intentionally unregistered until the owner confirms storing a licensed Bible dataset in Sanity.
- Deprecated/unregistered: standalone `video`, `podcast`, and starter `post` schemas are not registered in `sanity-studio/`. Existing live `video` documents in Sanity remain untouched for owner review/migration.
