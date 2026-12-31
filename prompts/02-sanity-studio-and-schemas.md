# 02 — Separate Sanity Studio and Schemas

**Phase:** Phase 2 — Standalone Sanity Studio Workspace & Schemas (no public website page changes)  
**Status:** Implemented & verified locally (see Section 9 for exact command results)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [sanity-studio/README.md](../sanity-studio/README.md)

---

## 1. Goal and Scope

Build a standalone **JavaScript** Sanity Studio workspace in `sanity-studio/` inside the Kongsan repository without embedding Studio in the public React + Vite app and without converting the Vite app to TypeScript.

### Included in This Phase
- Pre-install inspection of existing Studio (`D:\projects\kongsan_old\studio-kongsan-database`), CLI/package versions, and live Sanity dataset (`s1n51hwm` / `production`).
- Standalone `sanity-studio/` workspace (Sanity Studio v7, JavaScript/ESM, React 19 isolated from root React 18 Vite app).
- Complete schemas, validation, field grouping, image hotspot support, slug generation/uniqueness, previews, and custom Studio Structure for:
  - `teaching` (Teaching Post)
  - `dailyTeaching` (Daily Short Teaching)
  - `verseOfTheDay` (Verse of the Day)
  - `quiz` (Quiz, with `quizQuestion` and `quizOption`)
  - Reusable objects (`bibleReference`, `seo`) and Portable Text custom blocks (`teachingImage`, `scriptureQuote`)
  - Shared helpers (`bible-books.js`, `youtube.js`, `validation.js`)
- `sanity-studio/README.md` setup and editorial guide.
- Root `eslint.config.js` ignore entry for `sanity-studio` so the root Vite app lint stays cleanly isolated.
- Local validation (`sanity schemas validate`), ESLint check, and Studio build (`sanity build`).

### Explicitly Out of Scope
- Building or editing public React website pages (`src/`).
- Converting the Vite website to TypeScript.
- Embedding Studio inside the React website.
- Creating a new Sanity project or dataset.
- Importing any Bible translation or inventing Bible/teaching/quiz sample data.
- Registering `bibleVerse` as an active document type (pending owner translation/licensing approval — specification recorded below).
- Deploying Studio remotely or changing remote Sanity CORS/datasets/documents.
- Adding authentication or member accounts to the public website.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full rules for content model, YouTube handling, security, workflow; preserving Vite + JS architecture for public site).
- `prompts/00-repository-audit.md` and `prompts/01-foundation-and-cleanup.md`.
- `sanity-best-practices` skill + references:
  - `references/schema.md` (`defineType`/`defineField`/`defineArrayMember`, `@sanity/icons` v5 subpath imports, radio lists over booleans, Safe Schema Updates deprecation pattern, async slug uniqueness, no secrets in documents).
  - `references/studio-structure.md` (`structureTool` + custom `structure/index.js`).
  - `references/project-structure.md` (standalone Studio alongside frontend in repo).
  - `references/portable-text.md` (custom blocks + annotations).
  - `references/image.md` (`hotspot: true` + `alt` text).
  - `references/security.md` (no tokens in `SANITY_STUDIO_*` / `sanity.config.js`, public vs. private dataset rules).
- `content-modeling-best-practices` skill.
- Official Sanity docs verified via web search for v7 (`sanity@7.1.0`, `@sanity/vision@7.1.0`, `@sanity/icons@5.4.1` subpath exports, `@sanity/eslint-config-studio@7.0.0` + `eslint@10`, `sanity.cli.js` `deployment.autoUpdates`, `sanity schemas validate`, Node `>=22.21`).

---

## 3. Existing Code, Environment, and Live Dataset Inspected

| Check | Finding |
| --- | --- |
| Existing Studio inside `d:\projects\kongsan` | None |
| Existing external Studio | `D:\projects\kongsan_old\studio-kongsan-database` — Sanity `4.10.2`, TypeScript, React `19.1`, `projectId: 's1n51hwm'`, `dataset: 'production'`, `deployment.appId: 'jte8cyf6ketwmz6k1z5we8ng'`, no git remote, uncommitted `teaching.ts`, `video.ts`, `podcast.ts`, `postType.ts` |
| Local `.env` (non-secret keys only checked) | `VITE_SANITY_PROJECT_ID=s1n51hwm`, `VITE_SANITY_DATASET=production` (no token value read or printed) |
| Node / npm / Global Sanity CLI | `node v22.22.2`, `npm 12.1.0`, `@sanity/cli/8.13.0` |
| Latest npm package versions | `sanity@7.1.0`, `@sanity/vision@7.1.0`, `@sanity/icons@5.4.1`, `react@19.3.1`, `react-dom@19.3.1`, `styled-components@6.7.0`, `@sanity/eslint-config-studio@7.0.0`, `eslint@10.17.0` |
| Sanity CLI auth session | Logged in as `ambikndsjobz@gmail.com` (`gLF497Fy7`) — **NOT a member of project `s1n51hwm`** (confirmed via `sanity datasets list`, `sanity cors list`, `sanity projects list`) |
| Live dataset visibility (`s1n51hwm` / `production`) | **Public** (confirmed via anonymous HTTP read-only query to `https://s1n51hwm.api.sanity.io/v2024-01-01/data/query/production`) |
| Live published document counts | `teaching`: **4**, `video`: **3**, `podcast`: **0**, `post`: **0**, `dailyTeaching`: **0**, `verseOfTheDay`: **0**, `quiz`: **0**, `bibleVerse`: **0** |
| Live `teaching` field shapes (4 docs) | All 4 have `title`, `slug.current`, `description`, plain-text string `content` (1065–4313 chars), `imageUrl` (`image`, no `alt`), `category` (`Grace` / `Spiritual Growth`), `author`, `publishedAt` |
| Live `video` field shapes (3 docs) | All 3 have `slug.current`, `thumbnail`, `videoUrl` |

---

## 4. Decisions and Assumptions

1. **Reuse `s1n51hwm` / `production`:** Confirmed in both `d:\projects\kongsan\.env` and the old external Studio. No new project or dataset was created.
2. **Use Sanity Studio v7.1.0 in JavaScript (ESM):** Matches installed global `@sanity/cli/8.13.0` and Node `22.22.2` (`>=22.21`), keeps the Studio cleanly in JavaScript (`.js`) consistent with the repo, and isolates React 19 inside `sanity-studio/node_modules` without affecting the root React 18 Vite app.
3. **Preserve live `teaching` data without breaking existing documents:**
   - Kept featured image field name `imageUrl` (with `hotspot: true` and required nested `alt`).
   - Added Portable Text rich-text field `body` alongside deprecated, read-only `content` (`hidden: ({value}) => value === undefined`) so the 4 existing plain-text teachings never hit a type-mismatch error.
   - Kept `category` options (`Grace`, `Faith`, `Prayer`, `Worship`, `Purpose`, `Spiritual Growth`) and made `category` and `author` optional.
   - Body validation accepts either non-empty `body` OR non-empty legacy `content` until the 4 existing posts are migrated.
4. **Leave `deployment.appId` unset in `sanity.cli.js`:** Avoids overwriting the old hosted Studio (`jte8cyf6ketwmz6k1z5we8ng`) before owner confirmation.
5. **Do not register `video`, `podcast`, or starter `post` schemas:** Standalone videos/podcasts are outside scope; `podcast` and `post` have 0 documents, and the 3 live `video` documents remain untouched in Sanity for owner review/export/migration.
6. **Do not register `bibleVerse` schema yet:** Per instructions, only create `bibleVerse` once the owner confirms storing a licensed Bible dataset in Sanity. Full specification is recorded below; translation and licensing status is **pending**.
7. **Draft/Published workflow:** `teaching`, `dailyTeaching`, `verseOfTheDay`, and `quiz` all use Sanity’s native Draft/Published workflow. `verseOfTheDay` also includes an explicit `status` radio (`active` / `scheduled` / `archived`) so archived verses remain published without competing with the active verse.
8. **No `alt` bypass / strict accessibility:** Required `alt` / `imageAlt` on all featured, card, quiz, and inline images. Existing live `teaching` docs will prompt for `imageUrl.alt` when edited and republished.
9. **YouTube URL validation:** Only accepts valid `https:`/`http:` YouTube hosts (`youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `www.youtube-nocookie.com`) with 11-char video IDs in `/watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, or `/live/` formats. Rejects iframe markup and non-YouTube domains.

### Pending `bibleVerse` Schema Specification (Not Registered Yet)

**Translation & Licensing Decision: PENDING OWNER CONFIRMATION.**  
Once the owner approves storing a licensed Bible dataset in Sanity, create `schemaTypes/documents/bible-verse.js` with:
- `bookId` (`string`, required) — canonical book identifier (e.g., `john`)
- `bookName` (`string`, required) — display name (e.g., `John`)
- `bookOrder` (`number`, required, integer 1–66) — canonical sort order
- `chapter` (`number`, required, positive integer)
- `verse` (`number`, required, positive integer)
- `text` (`text`, required) — approved verse text (never scraped or invented)
- `translation` (`string`, required) — explicit single translation identifier

---

## 5. Files Created and Changed

### Root Repository Modified
- `eslint.config.js` — added `'sanity-studio'` to `ignores` so root ESLint 9 does not lint the separate ESLint 10 Studio workspace.

### Created in `sanity-studio/`
- `package.json` & `package-lock.json`
- `.gitignore`
- `.env.example` (non-secret `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` only)
- `eslint.config.js` (`@sanity/eslint-config-studio` v7 flat config)
- `sanity.config.js`
- `sanity.cli.js`
- `structure/index.js`
- `schemaTypes/index.js`
- `schemaTypes/shared/bible-books.js`
- `schemaTypes/shared/youtube.js`
- `schemaTypes/shared/validation.js`
- `schemaTypes/objects/bible-reference.js`
- `schemaTypes/objects/seo.js`
- `schemaTypes/objects/quiz-option.js`
- `schemaTypes/objects/quiz-question.js`
- `schemaTypes/blocks/teaching-image.js`
- `schemaTypes/blocks/scripture-quote.js`
- `schemaTypes/documents/teaching.js`
- `schemaTypes/documents/daily-teaching.js`
- `schemaTypes/documents/verse-of-the-day.js`
- `schemaTypes/documents/quiz.js`
- `README.md`

### Added Documentation
- `prompts/02-sanity-studio-and-schemas.md` (this file)

*(Zero files in `src/` were modified. `D:\projects\kongsan_old\studio-kongsan-database` was read-only and untouched.)*

---

## 6. Functional and Studio UX Requirements

- Clear labels, helpful descriptions, field groups, icons (`@sanity/icons` v5 subpath imports), orderings, and previews on every document/object/block.
- Image hotspot enabled on `teaching.imageUrl`, `dailyTeaching.image`, `quiz.image`, and `teachingImage.image`.
- Slug auto-generation from `title` with regex format check and async uniqueness validation.
- Portable Text editor on `teaching.body` supports `normal`, `h2`–`h4`, `blockquote`, bold, italic, underline, bullet/numbered lists, safe links, inline Bible reference annotation, inline images (`teachingImage`), and structured Scripture quotes (`scriptureQuote`).
- Quiz validates unique `questionId`s, unique `optionId`s per question, 2–6 options per question, `correctOptionId` matching an existing `optionId`, and required `explanation`.

---

## 7. Security, Privacy, and Content-Licensing Considerations

- **No tokens in Studio:** `sanity.config.js`, `sanity.cli.js`, and `sanity-studio/.env.example` contain zero API tokens or secrets.
- **Public dataset warning for Quiz answer keys:** `s1n51hwm` / `production` is **public**. Published `quiz` documents placed in `production` would expose `correctOptionId` and `explanation` via direct anonymous Sanity HTTP queries. Before Phase 6 launches live quizzes, obtain owner approval to store authoritative answer keys in a **private Sanity dataset** accessed solely by a Netlify Function using a server-only `viewer-published` token.
- **Safe links & video URLs:** `validateSafeHref` blocks `javascript:`, `data:`, `vbscript:`, and protocol-relative `//` links. `validateYouTubeUrl` blocks non-YouTube domains and iframe HTML.
- **Bible licensing:** No copyrighted text was scraped, imported, or invented. Translation and licensing remain explicitly marked pending owner confirmation.
- **No public-site authentication:** Studio auth uses Sanity’s built-in editor login only.

---

## 8. Acceptance Criteria

1. `sanity-studio/` exists as a standalone JavaScript workspace separate from the Vite React app.
2. Zero changes were made to public website pages in `src/` or to the root Vite React 18/JS setup.
3. All required schemas (`teaching`, `dailyTeaching`, `verseOfTheDay`, `quiz`) exist with validation, grouping, previews, hotspot images, and slug generation.
4. `bibleVerse` is intentionally deferred with licensing/translation status recorded as pending.
5. Existing `s1n51hwm` / `production` live `teaching` documents remain schema-compatible (`imageUrl` preserved, legacy `content` deprecated read-only alongside `body`).
6. No Sanity project/dataset was created and no API tokens were placed in `SANITY_STUDIO_*` or config files.
7. Local schema validation, Studio lint, and Studio build succeed cleanly (and root Vite lint/build stay unaffected).

---

## 9. Verification Commands & Results

| Check | Exact Command | Actual Result |
| --- | --- | --- |
| Studio install | `npm --prefix d:\projects\kongsan\sanity-studio install --no-audit --no-fund` | **PASS (exit 0)** — `added 1067 packages in 6m` (no peer-dependency conflicts) |
| Installed versions & icon subpaths | `node -e` check of `node_modules/*/package.json` | **PASS** — `sanity 7.1.0`, `@sanity/vision 7.1.0`, `@sanity/icons 5.4.1`, `react 19.3.1`, `react-dom 19.3.1`, `styled-components 6.7.0`, `@sanity/eslint-config-studio 7.0.0`, `eslint 10.17.0`; all 10 icon subpaths (`Book`, `Blockquote`, `CheckmarkCircle`, `Circle`, `DocumentText`, `HelpCircle`, `Image`, `Link`, `Search`, `Sun`) exported |
| Shared helper assertions | `node --input-type=module` (assertions on `BIBLE_BOOKS`, `formatBibleReference`, `extractYouTubeVideoId`, `validateYouTubeUrl`, `validateVerseRange`, `validateSafeHref`, `validateSlugFormat`, `validateStableId`) | **PASS (exit 0)** — `ALL_HELPER_ASSERTIONS_PASSED` (66 unique books, valid/invalid YouTube URLs, iframe rejection, verse ranges, safe hrefs, slugs, stable IDs) |
| Studio lint (initial) | `npm run lint` (in `sanity-studio/`) | **FAIL (exit 1)** — 6 `no-undef` errors (`process` in `sanity.config.js` / `sanity.cli.js`, `URL` in `validation.js` / `youtube.js`); fixed by adding scoped readonly globals in `sanity-studio/eslint.config.js` |
| Studio lint (recheck) | `npm --prefix d:\projects\kongsan\sanity-studio run lint` | **PASS (exit 0)** — 0 errors, 0 warnings |
| Schema validation | `npm run schemas:validate` (`sanity schemas validate` in `sanity-studio/`) | **PASS (exit 0)** — `Errors: 0 errors`, `Warnings: 0 warnings` |
| Studio build | `npm run build -- --yes` (`sanity build --yes` in `sanity-studio/`) | **PASS (exit 0)** — built in `3937ms` (expected notice: `No appId configured` because `appId` is intentionally unset until owner confirmation) |
| Root Vite lint | `npm run lint` (in `d:\projects\kongsan`) | **PASS (exit 0)** — 0 errors, 1 pre-existing warning (`src/pages/Quiz.jsx:60`, `react-hooks/exhaustive-deps`) |
| Secret scan (Studio source & `dist/`) | PowerShell `Select-String` (`VITE_SANITY_TOKEN`, `VITE_BIBLE_TOKEN`, `SANITY_API_READ_TOKEN`, `SANITY_API_WRITE_TOKEN`, `api.esv.org`, `sk[A-Za-z0-9]{60,}`) | **PASS** — `0` hits in `dist/`; `0` hits in Studio code/config (2 case-insensitive base64 `SK`/`sk` matches were `sha512` integrity hashes in `package-lock.json`); only `.env.example` exists |
| Studio UI runtime (`sanity dev`) | Not executed interactively | Pending owner access to `s1n51hwm` (logged-in CLI user `ambikndsjobz@gmail.com` is not a member of `s1n51hwm`) |

---

## 10. Exact Manual Test Steps

1. Confirm access to Sanity project `s1n51hwm` with the owner account (`npx sanity login` or add `ambikndsjobz@gmail.com` in Sanity Manage -> Members).
2. Ensure `http://localhost:3333` is allowed in Sanity Manage -> API -> CORS origins (with credentials enabled for Studio login).
3. From `d:\projects\kongsan\sanity-studio`, run `npm run dev` and open `http://localhost:3333`.
4. Confirm the sidebar shows **Teaching Posts**, **Daily Short Teachings**, **Verse of the Day**, and **Quizzes** (and no `video`/`podcast`/`post`/`bibleVerse` entries).
5. Open one of the 4 existing published Teaching Posts:
   - Confirm its featured image (`imageUrl`), title, slug, description, category, author, publication date, and read-only **Legacy Plain-Text Body (Deprecated)** appear without errors.
   - Verify publishing requires adding `imageUrl.alt` and that editing works cleanly.
6. Create a **draft** Teaching Post (do not publish live unless intended):
   - Test slug generation from title, Portable Text headings/lists/bold/italic/quote/link/inline image/Bible reference/scripture quote, invalid vs. valid YouTube URLs, and self-reference rejection on Related Teachings.
7. Create a **draft** Daily Short Teaching, Verse of the Day, and Quiz:
   - Verify required-field validation, duplicate `questionId` / `optionId` rejection, invalid `correctOptionId` rejection, and previews.
8. Confirm drafts remain invisible on the public site (queries enforce `perspective: 'published'` and `!(_id in path("drafts.**"))`).
9. **Do not publish real quiz answer keys to `production`** until the private-dataset architecture for Phase 6 is decided.
