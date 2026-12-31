# Kongsan Sanity Studio

Standalone **Sanity Studio v7** workspace (JavaScript/ESM) for authoring and publishing Kongsan Bible-teaching content.

This Studio is intentionally **separate** from the public Vite + React website in the repository root (`../`). Do not embed Studio inside the public React app, and never add login/member accounts to the public website.

## Project & Dataset

Reuses the confirmed existing Sanity project and dataset:

- **Project ID:** `s1n51hwm`
- **Dataset:** `production` (verified **public** on 2026-12-31)
- **Previous Studio location (preserved untouched):** `D:\projects\kongsan_old\studio-kongsan-database` (Sanity v4.10.2, TypeScript, no git remote; had `deployment.appId` `jte8cyf6ketwmz6k1z5we8ng`)
- `deployment.appId` is intentionally **unset** in `sanity.cli.js` until the owner confirms whether to reuse the previous hosted Studio app ID or deploy a new Studio.

> **Do not create a new project or dataset without owner approval.**

## Prerequisites

- **Node.js:** `>= 22.21` (Sanity Studio v7 requirement)
- **npm**
- Sanity account with access to project `s1n51hwm` (required for `sanity dev`, `sanity deploy`, and `sanity documents validate`)

> **Account access note:** Local Sanity CLI access to project `s1n51hwm` was confirmed working on 2027-01-01 (`sanity datasets list`, `visibility get`, `cors list`, and `tokens list`). Manage members at `https://www.sanity.io/manage/project/s1n51hwm/members`.

## Local Setup & Commands

```bash
cd sanity-studio
npm install
```

Optionally copy `.env.example` to `.env` if you want to override non-secret identifiers locally:

```bash
SANITY_STUDIO_PROJECT_ID=s1n51hwm
SANITY_STUDIO_DATASET=production
```

> **Security rule:** Never place Sanity API tokens (`editor`, `viewer`, or `viewer-published`) or third-party secrets in `SANITY_STUDIO_*` variables, `sanity.config.js`, or Sanity documents. Studio bundles `SANITY_STUDIO_*` into public browser JavaScript and authenticates editors directly through Sanity login.

Common scripts:

```bash
npm run dev               # Start local Studio at http://localhost:3333
npm run schemas:validate  # Validate schema definitions locally
npm run lint              # Lint Studio JavaScript files with ESLint 10
npm run build             # Build static Studio bundle into dist/
npm run deploy            # Deploy hosted Studio (run only when approved)
```

## Registered Schemas

| Type | Name | Purpose |
| --- | --- | --- |
| Document | `teaching` | Long-form teaching posts with Portable Text `body`, `imageUrl` (with hotspot + `alt`), optional validated YouTube URL, categories/tags, related verses, related teachings, optional author display name, SEO metadata, and publishing metadata |
| Document | `dailyTeaching` | Daily short teachings/devotionals with uploaded `image` + `imageAlt`, `summary`, `publishedAt`, optional `bibleReference`, and optional `relatedTeaching` reference |
| Document | `verseOfTheDay` | Manually managed featured Bible verse (`book`, `chapter`, `verses`, `text`, `translation`, optional `displayDate`, and `status`: `active` / `scheduled` / `archived`) |
| Document | `quiz` | Bible quiz metadata (`title`, `slug`, `description`, `image` + `alt`, optional `category` & `difficulty`) and `questions[]` with unique `questionId`, unique `optionId`s, `correctOptionId`, `explanation`, and optional `scriptureReference` |
| Object | `bibleReference` | Reusable structured reference (`book`, `chapter`, `verses`, optional `translation`, optional `note`) |
| Object | `seo` | Optional `title` and `description` overrides |
| Object | `quizOption` | Stable `optionId` and choice `text` |
| Object | `quizQuestion` | Question prompt, options, `correctOptionId`, `explanation`, and optional `scriptureReference` |
| Block | `teachingImage` | Inline Portable Text image with hotspot, required `alt`, optional `caption` and `credit` |
| Block | `scriptureQuote` | Inline Portable Text Scripture block with `bibleReference` and `text` |

All document types use Sanity’s built-in **Draft / Published** workflow. Public frontend queries must continue using `perspective: 'published'` and `!(_id in path("drafts.**"))`.

## Live Data Compatibility & Legacy Content

An anonymous read-only check of `s1n51hwm` / `production` on 2026-12-31 found:

- **`teaching`: 4 published documents** (all have `title`, `slug`, `description`, plain-text `content` string, `imageUrl` without `alt`, `category` (`Grace` / `Spiritual Growth`), `author`, `publishedAt`).
  - `imageUrl` keeps its original field name so existing images remain intact; add `alt` text when editing each existing post.
  - The new Portable Text rich-text field is named `body`. Legacy `content` is preserved as `readOnly`, `deprecated`, and hidden on new documents so no existing text is lost. Migrate each document’s text into `body` before ever removing `content`.
- **`video`: 3 published documents** (not deleted; standalone `video` schema is intentionally omitted because standalone videos are outside the new Kongsan scope). Inspect, export, or move any needed YouTube URLs onto `teaching` posts before removing those documents.
- **`podcast`: 0**, **`post`: 0**, **`dailyTeaching`: 0**, **`verseOfTheDay`: 0**, **`quiz`: 0**, **`bibleVerse`: 0**.

## Pending Owner Decisions

### 1. Bible Translation & `bibleVerse` Schema (Pending)

`bibleVerse` is **intentionally not registered** yet. Only add it if the owner confirms storing a properly licensed Bible verse dataset in Sanity (do not assume any translation is public domain, and do not scrape copyrighted translations).

Planned fields once approved:
- `bookId` (`string`, stable book identifier, e.g., `john`)
- `bookName` (`string`, display name, e.g., `John`)
- `bookOrder` (`number`, integer 1–66 for canonical ordering)
- `chapter` (`number`, positive integer)
- `verse` (`number`, positive integer)
- `text` (`text`, approved verse text)
- `translation` (`string`, explicit translation identifier)

Do **not** import an entire Bible translation until licensing and source are explicitly confirmed.

### 2. Quiz Answer-Key Security (Critical — Before Publishing Sanity Quizzes)

Because dataset `production` is **public**, anyone who knows `projectId: "s1n51hwm"` can query published documents anonymously via Sanity’s HTTP API. Simply omitting `correctOptionId` and `explanation` from the React frontend’s GROQ query does **not** hide them if they are published in a public dataset.

Kongsan’s Netlify Functions (`get-quizzes`, `get-quiz`, `submit-quiz`) read strictly from the server-only private dataset (`SANITY_QUIZ_DATASET`) when configured (otherwise falling back server-side to the 3 cleaned legacy quizzes in `netlify/functions/_lib/legacy-bible-quiz.js`). Before publishing authoritative quizzes in Sanity:
- **Recommended:** Store quiz documents in a **private Sanity dataset** (requires owner approval to create) read only by Netlify Functions using a server-only `viewer-published` token (`SANITY_API_READ_TOKEN`, no `VITE_` prefix).
- **Alternative:** Make `production` private and serve all public reads through Netlify Functions (requires updating the frontend client and owner approval).

### 3. Verse of the Day Selection Rules & Timezone

- **Current live homepage status:** Per owner instruction in the Phase 8 Addendum, the public homepage (`src/pages/Home.jsx`) currently renders `RandomVerse.jsx` (`bible-api.com/?random=verse`, **World English Bible**, public domain), **not** the Sanity `verseOfTheDay` query. Editing `verseOfTheDay` in Studio will not update the homepage until the owner confirms switching `Home.jsx` back to `src/components/home/VerseOfTheDay.jsx`.
- **Preserved Sanity rule (when `VerseOfTheDay.jsx` is enabled):** Queries published `verseOfTheDay` documents where `status == "active"` (`perspective: 'published'` and `!(_id in path("drafts.**"))`), ordered by `defined(displayDate) desc, displayDate desc, _updatedAt desc` (`[0]`). Dated active entries rank ahead of undated entries (because GROQ places `null` first in `desc` order), then newest `displayDate`, then most recent `_updatedAt`.
- **No active verse:** If no published `verseOfTheDay` document has `status == "active"`, the homepage shows a calm empty state. It never selects a random verse or invents text.
- **No automated daily rotation yet:** Although `displayDate` (`YYYY-MM-DD`, plain calendar date with no timezone offset) and `status: "scheduled"` exist in the schema alongside the `VERSE_OF_THE_DAY_BY_DATE_QUERY` helper, automated date-based switching is **disabled** until the owner explicitly confirms the publishing timezone (do not rely on server UTC or visitor browser time).
- **Daily Short Teachings ordering:** Published `dailyTeaching` documents (`defined(slug.current)` and `!(_id in path("drafts.**"))`) are ordered `defined(publishedAt) desc, publishedAt desc, _id asc` (newest first). Homepage shows up to 4; `/daily-teachings` shows paginated pages of 9. A `relatedTeaching` pointing to a draft/unpublished `teaching` resolves to `null`.

### 4. Hosted Studio Deployment & CORS

Before deploying or running `npm run dev` against `s1n51hwm`:
1. Confirm Studio account access (`s1n51hwm`).
2. Confirm whether to reuse previous `deployment.appId` (`jte8cyf6ketwmz6k1z5we8ng`) or deploy a fresh hosted Studio.
3. Verify CORS origins in Sanity Manage (add `http://localhost:3333` for Studio dev, `http://localhost:5173` for Vite dev without credentials, and the production Netlify domain).
