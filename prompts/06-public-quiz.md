# 06 — Public Bible Quiz Experience

**Phase:** Phase 6 — Public `/quizzes` Listing, `/quiz/:slug` Taking & Results, and Server-Side Quiz Functions  
**Status:** Implemented & verified locally (unit/handler tests, esbuild bundling, SSR component checks, lint, production build, secret/answer-key scans, and Vite preview HTTP smoke test passed; live end-to-end browser test pending private quiz dataset setup and Netlify Dev / deployed environment — see Section 9)  
**Related Documents:** [00-repository-audit.md](./00-repository-audit.md), [01-foundation-and-cleanup.md](./01-foundation-and-cleanup.md), [02-sanity-studio-and-schemas.md](./02-sanity-studio-and-schemas.md), [03-sanity-data-access.md](./03-sanity-data-access.md), [04-homepage.md](./04-homepage.md), [05-teaching-pages.md](./05-teaching-pages.md)

---

## 1. Goal and Scope

Implement the fully public, Sanity-managed Bible quiz experience in Kongsan's existing **Vite 5 + React 18 + JavaScript/JSX + React Router v6 + Tailwind CSS v3 + Netlify** architecture with mandatory server-side answer-key protection and authoritative grading.

No login, signup, user accounts, cookies, browser-stored quiz history, courses, or analytics are added.

### Included in This Phase
- Improved route structure preserving backwards compatibility:
  - `/quizzes` — public published quiz listing (`src/pages/Quizzes.jsx`).
  - `/quiz/:slug` — public quiz-taking and results page (`src/pages/Quiz.jsx`).
  - `/quiz` — redirects cleanly (`<Navigate to="/quizzes" replace />`).
- Server-side Netlify Functions (private dataset only, zero fallback to public `production`):
  - `GET /.netlify/functions/get-quizzes` — paginated, filterable published quiz metadata (`questions`, `correctOptionId`, `explanation`, and `scriptureReference` excluded; responsive image descriptors built server-side).
  - `GET /.netlify/functions/get-quiz?slug=...` — single published quiz payload strictly whitelisted to `questionId`, `prompt`, and `options[{ optionId, text }]`.
  - `POST /.netlify/functions/submit-quiz` — hardened existing endpoint validating payload strictly (rejecting unexpected fields on both top-level payload and array answer entries, draft IDs, duplicates, unknown `questionId`s, and invalid `optionId`s), grading strictly by IDs against Sanity's authoritative answer key, and returning score, percentage, selected/correct IDs and text, explanation, and optional scripture reference only after submission.
- Browser helpers:
  - `src/lib/quiz-api.js` — client API wrapper for the three Netlify Functions with defense-in-depth whitelisting, `AbortController` support, graceful `unconfigured` (`503`) / non-JSON / error handling, zero browser storage persistence, and image descriptor resolution.
  - `src/lib/quiz-shuffle.js` — pure Fisher-Yates shuffling for question order and option order per attempt, preserving stable `questionId` and `optionId` values and avoiding repeating the exact previous order on retake when length >= 2.
  - `buildQuizSeoData` added to `src/lib/seo.js`.
- UI components:
  - `src/components/quiz/QuizCard.jsx` — listing card displaying image, optional category/difficulty badges, title, description, question count, and `Take Quiz` link to `/quiz/:slug`.
  - `src/components/quiz/QuizResults.jsx` — post-submission results showing score, total, percentage, per-question correctness with **icons + text + color** (`Correct`, `Incorrect`, `Unanswered`), selected and correct answers, explanation, optional related scripture reference, `Retake Quiz`, and `Browse all quizzes`.
- Minimal updates to `src/App.jsx`, `src/components/layout/Header.jsx`, `src/components/home/FeaturedQuiz.jsx`, and `src/pages/Home.jsx`.
- Removed `import quizData from '../data/bibleQuiz.json'`, client-side scoring, immediate answer reveal, and the buggy 30-second auto-skip timer from `src/pages/Quiz.jsx`.

### Explicitly Out of Scope
- Migrating to Next.js or TypeScript.
- Creating remote Sanity private datasets, minting Sanity tokens, deploying Studio, or modifying live Sanity documents (`s1n51hwm/production` remains untouched with `0` published quizzes).
- Deleting `src/data/bibleQuiz.json` on disk (unimported so zero bytes ship in `dist/`; preserved until owner reviews/cleans duplicates and ID 13 and confirms migration or deletion).
- Modifying Bible verse search, teaching pages, About, Contact, or footer.
- Adding authentication, Clerk, learner progress tracking, quiz history storage, leaderboards, or analytics.

---

## 2. Skills and Documentation Consulted

- `AGENTS.md` (full rules — Vite + React + JS + Netlify stack preserved per repository structure and instructions).
- Previous phase reports: `prompts/00-repository-audit.md` through `prompts/05-teaching-pages.md`.
- `sanity-best-practices` skill + `references/security.md` (private vs. public datasets, `viewer-published` role, standard dataset image CDN visibility behavior verified via Sanity docs).
- Sanity schemas: `sanity-studio/schemaTypes/documents/quiz.js`, `objects/quiz-question.js`, `objects/quiz-option.js`.
- Existing Netlify Functions from Phase 3: `netlify/functions/submit-quiz.js`, `netlify/functions/_lib/{server-sanity,quiz-queries,quiz-grading}.js`.
- Note on `node_modules/next/dist/docs/`: Not applicable (project uses Vite + React + React Router + Netlify).

---

## 3. Existing Code and Live Sanity State Inspected

- `src/pages/Quiz.jsx` — previously imported `src/data/bibleQuiz.json` directly into the client bundle (exposing all 50 questions, `correctAnswer` indices, and explanations), scored client-side, revealed answers immediately on click, used array indices, and carried a `react-hooks/exhaustive-deps` warning on the 30s auto-skip timer.
- `src/data/bibleQuiz.json` — confirmed referenced only by the old `src/pages/Quiz.jsx`; contains 50 `correctAnswer` entries (known audit issues: 4 duplicate pairs, 3 near-duplicates, inaccurate ID 13).
- `netlify/functions/submit-quiz.js` & `_lib/quiz-grading.js` — solid base; found one minor hardening gap where array answer entries did not reject unexpected extra keys (e.g., `isCorrect: true` or `correctOptionId`) and `gradeQuizSubmission` lacked a defense-in-depth `drafts.` `_id` guard.
- Live Sanity check (`s1n51hwm/production`, anonymous published query): `count(*[_type=="quiz"])` = **`0`**.
- Local `.env` key names only (values never read/printed): `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, `VITE_SANITY_TOKEN`. Server-only `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, and `SANITY_API_READ_TOKEN` are not configured locally yet, and global `netlify` CLI is not installed.

---

## 4. Decisions and Assumptions

1. **Private-dataset-only server endpoints (zero public fallback):** `get-quizzes`, `get-quiz`, and `submit-quiz` all read strictly from `SANITY_QUIZ_DATASET` using server-only `SANITY_API_READ_TOKEN` (`useCdn: false`, `perspective: 'published'`, plus `!(_id in path("drafts.**"))`). Falling back to the public `production` dataset would risk exposing answer keys to anonymous Content API queries if a quiz were published there by mistake.
2. **Server-built image URLs:** Standard Sanity dataset images on `cdn.sanity.io` are publicly accessible by content-hash URL even when the dataset itself is private, while the browser does not know `SANITY_QUIZ_DATASET`. Building responsive `{ src, srcSet, sizes, alt, width, height, lqip }` server-side with `@sanity/image-url` (no token) ensures quiz images render cleanly without exposing tokens or querying the wrong dataset.
3. **Self-contained GROQ in `netlify/functions/_lib/quiz-public.js`:** Avoids importing `src/lib/sanity/config.js` (which references `import.meta.env.VITE_*`) into Netlify's Node esbuild bundles. Only pure-JS `validators.js` and `pagination.js` are shared.
4. **Shuffle by default with stable IDs:** `sanity-studio/schemaTypes/documents/quiz.js` does not include a per-quiz shuffle toggle, so both question order and option order are shuffled on initial load and on every `Retake Quiz`, preserving stable `questionId` and `optionId` values and avoiding repeating the exact previous order on retake when a list has 2+ items. Server evaluation always grades strictly by ID, never array position.
5. **All questions required before submitting:** Removed the old 30s auto-skip timer (and its lint warning) so visitors can study calmly, change answers before submitting, and get clear inline validation listing missing question numbers with direct jump buttons if they try to submit early. On the server API, `null` answers remain accepted and graded as incorrect/unanswered for compatibility.
6. **Preserving `src/data/bibleQuiz.json` unimported on disk:** Removed its only import from `src/pages/Quiz.jsx` so zero bytes ship in `dist/`, while keeping the raw draft intact for owner review/cleanup/migration rather than deleting data unprompted.
7. **Graceful `503` unconfigured UI:** When `SANITY_QUIZ_DATASET` / `SANITY_API_READ_TOKEN` are unset, `get-quizzes`, `get-quiz`, and `FeaturedQuiz` show a calm `"Quizzes coming soon"` notice rather than crashing or fabricating placeholder quizzes. When running plain `vite dev` (no `netlify dev`), non-JSON HTML responses from `/.netlify/functions/*` are handled cleanly without JSON parse crashes.
8. **No browser storage or history:** All quiz state lives strictly in React memory for the current attempt only (`0` `localStorage`/`sessionStorage`/cookie usage in `src/`).

---

## 5. Files Created and Modified

### Created
- `netlify/functions/_lib/quiz-public.js` — public-safe GROQ queries, server-side responsive image builder, strict whitelist sanitizers, and integer query-param parser.
- `netlify/functions/get-quizzes.js` — `GET /.netlify/functions/get-quizzes` (metadata only, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`).
- `netlify/functions/get-quiz.js` — `GET /.netlify/functions/get-quiz?slug=...` (strictly strips answer keys, explanations, and scripture references).
- `src/lib/quiz-api.js` — client wrapper for all three Netlify Functions + image descriptor resolver + defense-in-depth client whitelist.
- `src/lib/quiz-shuffle.js` — pure Fisher-Yates shuffle preserving stable `questionId` and `optionId`.
- `src/components/quiz/QuizCard.jsx` — quiz listing card.
- `src/components/quiz/QuizResults.jsx` — post-submission results & answer review with non-color correctness indicators.
- `src/pages/Quizzes.jsx` — `/quizzes` listing page with URL-synced category/difficulty filters, pagination, and loading/unconfigured/empty/error states.
- `prompts/06-public-quiz.md` (this file).

### Modified
- `netlify/functions/_lib/quiz-grading.js` — added strict allowed-keys check (`questionId`, `optionId`) on array answer entries, defense-in-depth `drafts.` `_id` rejection, and `selectedOptionText` / `correctOptionText` in post-submission results.
- `netlify/functions/_lib/quiz-queries.js` — projected `text` on server-only authoritative options to populate `selectedOptionText` and `correctOptionText`.
- `src/pages/Quiz.jsx` — replaced legacy client-side `bibleQuiz.json` quiz with Sanity-backed, shuffled, one-question-at-a-time quiz taking, progress indicator, jump strip, missing-answer validation, server submission, and retake flow.
- `src/lib/seo.js` — added `buildQuizSeoData`.
- `src/App.jsx` — added `/quizzes`, `/quiz/:slug`, and `/quiz` -> `/quizzes` redirect.
- `src/components/layout/Header.jsx` — updated `Quiz` nav link to `/quizzes` with active highlighting for `/quizzes`, `/quiz`, and `/quiz/*`.
- `src/components/home/FeaturedQuiz.jsx` — added `unconfigured` state, linked to `/quiz/${quiz.slug}`, and added support for server-built image descriptors via `resolveQuizImageProps`.
- `src/pages/Home.jsx` — switched featured quiz loader from `fetchFeaturedQuiz` (public dataset) to `fetchFeaturedQuizFromApi` (private quiz Netlify Function).

---

## 6. Functional and Visual Requirements

- Matches Kongsan's existing calm design system: soft blue/indigo/purple gradients, clean white rounded cards, subtle shadows, crisp contrast, `min-h-[44px]` touch targets, visible focus rings, no decorative animations, no horizontal overflow.
- `/quizzes`: header, URL-synced Category and Difficulty filters, result count, responsive 1/2/3-column `QuizCard` grid showing image, title, description, optional category/difficulty, question count, and `Take Quiz` link, `Load more quizzes` pagination, and distinct loading / unconfigured / empty / empty-filter / error+retry states.
- `/quiz/:slug`: back link to `/quizzes`, hero image/title/description/meta, progress bar (`Question X of Y`, `Answered A of Y`), accessible question jump strip (number + check icon + descriptive `aria-label`), `<fieldset>`/`<legend>` radio options with visible focus & selected state, `Previous` / `Next` / `Submit Quiz`, inline missing-answer validation with jump buttons, disabled submitting state, recoverable submission error handling (preserving answers, plus `Reload quiz` on stale-quiz `400`/`404` errors), and `QuizResults` with `Retake Quiz`.
- Accessibility: semantic headings, native radio inputs, descriptive `aria-label`s, focus management on question jump / results / retake, and icon + text + color indicators (`CheckCircle2` + `Correct`, `XCircle` + `Incorrect`, `AlertCircle` + `Unanswered`).

---

## 7. Security, Privacy, and Content-Licensing Considerations

- Pre-submission `get-quizzes` and `get-quiz` responses **never** contain `correctOptionId`, `explanation`, `scriptureReference`, `isCorrect`, or arbitrary fields (excluded in both GROQ projection and explicit whitelist sanitizers on both server and client).
- `submit-quiz` rejects non-POST, non-JSON, payloads >64 KB, invalid JSON, `drafts.*` IDs, extra top-level fields (`score`, `correctOptionId`, `query`, `dataset`), extra fields inside array answer entries (`isCorrect`, `correctOptionId`), duplicates, unknown `questionId`s, and invalid `optionId`s.
- All three Netlify Functions send `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`, read only server-side environment variables, and never fall back to public `production`.
- Zero `bibleQuiz.json` questions, `correctAnswer` values, Sanity tokens, or Bible API tokens exist in `dist/`.
- Zero personal quiz history stored in `localStorage`, `sessionStorage`, cookies, or Sanity.
- Zero login/signup/Clerk/analytics code.

---

## 8. Acceptance Criteria

- [x] `/quizzes` displays published quizzes only with title, description, image, question count, and link to `/quiz/:slug`.
- [x] `/quiz/:slug` loads published quiz, shows one question at a time, progress, jump strip, answer selection, missing-answer validation, loading/unconfigured/not-found/error states, server submission, and `Retake Quiz`.
- [x] Initial public quiz payloads (`get-quizzes` and `get-quiz`) contain zero correct answers, hidden answer-key fields, explanations, or scripture references (verified by query inspection + handler tests with intentionally poisoned mock docs).
- [x] Server evaluates answers strictly by stable `questionId` and `optionId` against Sanity's authoritative answer key, rejecting client-supplied scores, extra fields, drafts, invalid quiz IDs/slugs, unknown question IDs, and invalid option IDs.
- [x] Results display score, total, percentage, selected answer, correct answer, explanation, optional scripture reference, icon+text+color correctness badges, and `Retake Quiz`.
- [x] Shuffling randomizes question order and option order for each attempt while preserving stable IDs and ensuring retake changes order (for lists of 2+ items).
- [x] `src/data/bibleQuiz.json` is no longer imported anywhere in `src/` and contributes `0` bytes to `dist/`.
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass cleanly.
- [ ] Live signed-out browser test against a real private Sanity dataset + Netlify Dev / deployed Netlify site — pending owner setup of private dataset `SANITY_QUIZ_DATASET`, `SANITY_API_READ_TOKEN`, and published quiz document (see Section 10).

---

## 9. Checks Run & Actual Results

| Check | Exact Command / Method | Actual Result |
| --- | --- | --- |
| Phase 6 automated suite | `node ".../scratch/verify-phase6.mjs"` | **PASS (exit 0)** — `CLIENT_AND_SSR_CHECKS_PASSED`, `ALL_PHASE_6_VERIFICATIONS_PASSED`: esbuild Node bundling of all 3 Netlify Functions (zero `import.meta.env` / `VITE_SANITY_*`), query string leak checks, `get-quizzes` (`405`, `400`, `503`, `200`, draft filtering, zero leaks, server CDN image URLs), `get-quiz` (`405`, `400`, `503`, `404`, `200`, zero leaks on poisoned mock), `submit-quiz` (`405`, `415`, `413`, `400` invalid JSON/extra top-level/extra entry/draft/duplicate/unknown question/invalid option, `404` missing & draft, `503`, `200` shuffled-order grading with exact score/percentage/text/explanation), `buildQuizAttempt` shuffle & retake order change with stable IDs & non-mutation, `quiz-api.js` states & strict POST body shape, `buildQuizSeoData`, and SSR renders for `QuizCard`, `QuizResults`, `FeaturedQuiz`, `Header`, `Quizzes`, `Quiz`. |
| ESLint | `npm run lint` | **PASS (exit 0)** — `eslint .` succeeded with 0 errors and 0 warnings (pre-existing `Quiz.jsx:60` warning eliminated). |
| Production build | `npm run build` | **PASS (exit 0)** — `2084 modules transformed`, built in `16.88s` (`dist/index.html` `0.56 kB`, `dist/assets/index-CyATfTe9.css` `33.80 kB`, `dist/assets/index-CHNjYb0A.js` `426.86 kB` / gzip `125.56 kB`, plus 2 small Sanity helper chunks). |
| Security, storage & answer-key scan | PowerShell `Select-String` across `src/`, `netlify/`, `dist/` + literal local `.env` token check | **PASS** — In `dist/`: `bibleQuiz => 0`, `Noah built the ark => 0`, `Jesus wept => 0`, `Judas Iscariot => 0`, `correctAnswer => 0`, `QUIZ_ANSWER_KEY => 0`, `SANITY_API_READ_TOKEN => 0`, `SANITY_API_WRITE_TOKEN => 0`, `SANITY_QUIZ_DATASET => 0`, `VITE_SANITY_TOKEN => 0`, `VITE_BIBLE_TOKEN => 0`, `api\.esv\.org => 0`, `bible-api\.com => 0`, `sessionStorage => 0`, `sk[A-Za-z0-9]{60,} => 0`, `LITERAL_LOCAL_TOKEN_IN_DIST => 0`. Expected contextual hits verified: `dist` `correctOptionId => 1` (`QuizResults.jsx` post-submit property read), `dist` `localStorage => 2` (third-party library internals; `0` in `src/`), `src` `correctAnswer => 50` (unimported `src/data/bibleQuiz.json` only), `netlify` `VITE_ => 1` (JSDoc comment `never VITE_*` in `server-sanity.js`). |
| Vite preview HTTP smoke test | `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4174 --strictPort` + `Invoke-WebRequest` | **PASS** — `/`, `/quizzes`, `/quiz`, `/quiz/gospels-overview`, `/quiz/does-not-exist` all returned `HTTP 200` with `id="root"`. Preview process stopped cleanly. |
| Interactive browser / Netlify Dev end-to-end test | Not executed | Pending owner provisioning of private `SANITY_QUIZ_DATASET`, `SANITY_API_READ_TOKEN` (`viewer-published`), published quiz doc, and `netlify dev` / Netlify deploy preview (also `netlify` CLI is not installed locally). |

---

## 10. Exact Manual Test Steps

1. **Provision private quiz dataset (one-time owner step):**
   - Create a private Sanity dataset (e.g., `npx sanity datasets create quiz-private --visibility private`).
   - Mint a `viewer-published` token with an expiry and traceable label (e.g., `kongsan-quiz-prod (Netlify env)`).
   - Set server-only env vars in Netlify (and local `.env` for `netlify dev`, **no `VITE_` prefix**): `SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_VERSION`, `SANITY_API_READ_TOKEN`.
   - Create and publish at least one `quiz` document in that private dataset (plus one unpublished draft to confirm draft exclusion).
2. Run `npx netlify dev` locally (or open the Netlify deploy preview) while **signed out**.
3. Open `/quizzes`: confirm only published quizzes appear (draft hidden), showing title, description, image, question count, and link to `/quiz/:slug`.
4. Open `/quiz/:slug` with DevTools **Network** tab open:
   - Inspect `GET /.netlify/functions/get-quiz?slug=...`. Verify HTTP `200`, `Cache-Control: no-store`, and **no** `correctOptionId`, `explanation`, or `scriptureReference` anywhere in the JSON response.
5. Try clicking `Submit Quiz` with unanswered questions -> confirm inline validation lists missing question numbers and jump buttons work.
6. Answer all questions with a mix of correct and incorrect choices -> confirm no correctness or explanation is shown before submission.
7. Click `Submit Quiz` -> inspect `POST /.netlify/functions/submit-quiz`:
   - Request payload contains only `{ slug, answers: [{ questionId, optionId }] }`.
   - Response returns accurate `score`, `totalQuestions`, `percentage`, `selectedOptionId`, `correctOptionId`, `isCorrect`, `explanation`, and optional `scriptureReference`.
   - UI displays icons + text + color (`Correct`, `Incorrect`), your answer, correct answer, and explanation.
8. Click `Retake Quiz` -> confirm previous results/answers clear and both question order and answer-option order shuffle while grading remains accurate.
9. Test invalid calls via DevTools Console or `curl`:
   - `GET /.netlify/functions/get-quiz?slug=does-not-exist` -> `404`.
   - `GET /.netlify/functions/get-quiz?slug=drafts.test` -> `400`.
   - `POST /.netlify/functions/submit-quiz` with `{ "slug": "<valid-slug>", "answers": [{ "questionId": "<valid-q>", "optionId": "invalid-opt" }] }` -> `400`.
   - `POST /.netlify/functions/submit-quiz` with extra `"score": 100` -> `400`.
10. Verify `/quiz` redirects to `/quizzes`, `Header` highlights `Quiz` on `/quizzes` and `/quiz/:slug`, and mobile/tablet/desktop viewports have zero horizontal overflow.

---

## 11. Addendum — Previous Quiz Data (Server-Side) & Homepage Redirect

Per follow-up owner request to utilize the existing quiz data from `src/data/bibleQuiz.json` and ensure the homepage quiz section redirects to the quiz page:

- **Migrated and cleaned server-side quiz bank (`netlify/functions/_lib/legacy-bible-quiz.js`):**
  - Removed 7 duplicate/near-duplicate items from the original 50-item `src/data/bibleQuiz.json` (IDs `7`, `21`, `29`, `33`, `37`, `38`, `47`).
  - Clarified 3 ambiguous prompts (IDs `13`, `32`, `41`) for biblical accuracy.
  - Grouped all **43** unique questions once across 3 public quizzes with stable IDs:
    - `bible-knowledge-quiz` (**Bible Knowledge Quiz**, featured, 15 questions)
    - `old-testament-stories` (**Old Testament Stories & People**, 17 questions)
    - `gospels-and-early-church` (**Gospels & Early Church**, 11 questions)
  - Strictly server-side only — never imported in `src/` and contributes `0` bytes to `dist/`.
- **Automatic precedence:** `get-quizzes.js`, `get-quiz.js`, and `submit-quiz.js` always use the private Sanity quiz dataset (`SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_READ_TOKEN`) whenever configured; when those server env vars are not yet set, they serve and grade the cleaned `LEGACY_QUIZZES` through the exact same public whitelist sanitizers and server-side grader.
- **Dev-only middleware (`vite.config.js`):** Added `localQuizFunctionsPlugin` (`apply: 'serve'`) so `npm run dev` routes `/.netlify/functions/{get-quizzes,get-quiz,submit-quiz}` through the real server-side handlers without shipping answer keys to the browser or affecting `vite build` / `dist/`.
- **Homepage quiz redirect (`FeaturedQuiz.jsx`, `Home.jsx`):**
  - Clicking the featured **Bible Knowledge Quiz** card redirects straight to `/quiz/bible-knowledge-quiz` (with a calm indigo-purple `BookOpen` gradient fallback until a Sanity image is uploaded).
  - Added a `"Browse all quizzes"` link below the card on `Home.jsx` (`-> /quizzes`).
  - Added `"Go to Quizzes"` links (`-> /quizzes`) inside `FeaturedQuiz`'s `empty`, `unconfigured`, and `error` states.
- **Verification (actual results):**
  - `verify-legacy-quiz.mjs`: **PASS (exit 0)** — all 43 unique questions validated (zero duplicate IDs/prompts, valid `correctOptionId` and explanations), `esbuild` bundling of all 3 functions clean, `503` preserved for injected unconfigured sources, Sanity override precedence verified, zero answer-key leaks on all 3 quizzes, shuffled-order grading `14/15` (`93%`) accurate, invalid option/extra field/spoofed score rejected (`400`), missing slug rejected (`404`).
  - `npm run lint`: **PASS (exit 0)** — 0 errors, 0 warnings.
  - `npm run build`: **PASS (exit 0)** — `2084 modules transformed`, built in `14.47s`.
  - `dist/` scan: `0` hits for `legacy-bible-quiz`, `LEGACY_QUIZZES`, `bibleQuiz`, `Noah built the ark`, `Jesus wept`, `Judas Iscariot`, `Samson was given`, `correctAnswer`, `bk-q02`, `ot-q01`, `nt-q19`, `SANITY_API_READ_TOKEN`, `SANITY_QUIZ_DATASET`, `VITE_SANITY_TOKEN`, `sk[A-Za-z0-9]{60,}`.
  - Live `vite dev` middleware test (`127.0.0.1:5179`): `get-quizzes` (`HTTP 200`, `Cache-Control: no-store`, `3` quizzes, `featured=bible-knowledge-quiz`, `15` questions, `leaked_answer=False`), `get-quiz` (`HTTP 200`, `leaked_key=False`, `leaked_exp=False`), `invalid-slug` (`HTTP 404`), `submit-quiz` (`HTTP 200`, `score=1/11`, `answered=2`), `spoofed-score` (`HTTP 400`), `invalid-opt` (`HTTP 400`).


---

## 12. Addendum — 5 Questions per Attempt, 2-Minute Timer & Retry Quiz

Per follow-up request:

- **5 questions per attempt & shuffled retry (`src/lib/quiz-shuffle.js`, `src/pages/Quiz.jsx`):**
  - Each attempt draws up to `5` shuffled questions (`QUIZ_QUESTIONS_PER_ATTEMPT = 5`) from the quiz's full pool and shuffles every question's options while preserving stable `questionId` and `optionId` values.
  - Across consecutive retries (tracked in React memory only, never `localStorage`/cookies), unseen questions are drawn first and cycled cleanly once the full pool has been seen; question and option orders change on every retry.
- **Server-side attempt grading (`netlify/functions/_lib/quiz-grading.js`, `submit-quiz.js`, `src/lib/quiz-api.js`):**
  - Added validated `scope: 'attempt' | 'full'` (default `'full'` for API compatibility).
  - With `scope: 'attempt'`, the server enforces exact count `Math.min(5, totalPool)` (rejecting cherry-picked smaller submissions with `400 INVALID_ATTEMPT_SIZE` and duplicate padding with `400 DUPLICATE_QUESTION_ID`), grades strictly by ID, and returns results/explanations only for the 5 attempted questions.
- **2-minute drift-free timer (`src/pages/Quiz.jsx`, `src/components/quiz/QuizResults.jsx`):**
  - Added a `2:00` (`QUIZ_DURATION_SECONDS = 120`) deadline-based countdown (`Date.now()` deadline, `250ms` tick, zero stale closure, zero ESLint warnings) with a visual time bar, low-time warning at `<= 30s`, and automatic single submission on timeout (sending all 5 attempt `questionId`s with `null` for unanswered questions).
  - `QuizResults` displays `"Time's up! Your answers were submitted automatically."` when auto-submitted on timeout.
- **Retry Quiz & card labels (`src/pages/Quiz.jsx`, `src/components/quiz/QuizResults.jsx`, `src/components/quiz/QuizCard.jsx`, `src/components/home/FeaturedQuiz.jsx`):**
  - Added **Retry Quiz** in the quiz header control bar, submission error alert, and top/bottom of `QuizResults`.
  - Updated `QuizCard` and `FeaturedQuiz` to show `5 Questions • 2 min`.
- **Verification (actual results):**
  - `verify-attempt-timer.mjs` (including SSR checks) + `verify-legacy-quiz.mjs`: **PASS (exit 0)** — 3-attempt unseen cycling across 15 questions, cycle reset on attempt 4, shuffled question & option order on 5-question pool retries, `scope: 'attempt'` exact-count enforcement (`400 INVALID_ATTEMPT_SIZE` / `INVALID_SCOPE` / duplicate reject), `3/5` (`60%`, `answeredCount: 4`) grading with zero leakage of unattempted questions, `QuizResults` timeout notice + `Retry Quiz` label, `QuizCard`/`FeaturedQuiz` `5 Questions` + `2 min` labels.
  - `npm run lint`: **PASS (exit 0)** — 0 errors, 0 warnings.
  - `npm run build`: **PASS (exit 0)** — `2084 modules transformed`, built in `15.04s`.
  - `dist/` scan: `0` hits for `legacy-bible-quiz`, `LEGACY_QUIZZES`, `bibleQuiz`, `Noah built the ark`, `Jesus wept`, `correctAnswer`, `bk-q02`, `SANITY_API_READ_TOKEN`, `VITE_SANITY_TOKEN`, `sk[A-Za-z0-9]{60,}`.
  - Live `vite dev` middleware test (`127.0.0.1:5180`): `attempt-5 => HTTP 200 score=3/5 answered=4 pct=60 results=5`, `cherry-pick-1 => HTTP 400`.
