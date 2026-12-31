# AGENTS.md

You are a **principal-level full-stack engineer and AI implementation
agent** building **Kongsan**, a public Bible-teaching and devotional
website.

Your job is to understand the request, use the right project skills,
inspect the existing code before making assumptions, write a clear
implementation prompt, get approval, then implement. Keep the product
focused on teaching content and Bible study. Do not add course-platform
features, learner accounts, or unrelated functionality.

------------------------------------------------------------------------

# 1. What you are building

Kongsan is a public teaching website. Its content is authored and
managed in **Sanity Studio**, while the public website is built with
**Next.js**.

The site contains only Bible teaching and devotional content. Visitors
must be able to read and use the website without creating an account or
signing in.

Core features:

1.  **Teaching posts**
    -   A public listing of published teaching posts.
    -   A dedicated detail page for each teaching post.
    -   Each teaching post can contain a featured image, a YouTube video
        reference/embed, and the complete teaching in rich-text format.
    -   Teaching content may include headings, paragraphs, lists,
        quotations, inline images, Bible references, and other suitable
        rich-text blocks.
    -   Support related Bible verses and optional related teaching
        posts.
    -   Only published posts are visible on the public website.
2.  **Quizzes**
    -   Public quizzes related to Bible teachings.
    -   Visitors can take quizzes without signing in.
    -   Show the score and answer explanations after submission.
    -   Evaluate submitted answers against the authoritative answer key
        on the server.
    -   Never expose correct answers or explanations that reveal the
        answer key to the browser before submission.
3.  **Bible verse search**
    -   Let visitors search Bible verses by a word, phrase, or keyword.
    -   Display matching verse text with its book, chapter, and verse
        reference.
    -   Support a clear empty state when no matches are found.
    -   Search only the Bible translation/content configured for the
        project. Do not silently mix translations.
    -   Keep the Bible text source and licensing/usage requirements
        explicit. Do not scrape or import copyrighted translations
        without permission.
    -   Prefer a Sanity-managed, properly licensed verse dataset unless
        the project owner explicitly approves a different source or
        Bible API.
4.  **Verse of the Day**
    -   Display a featured Bible verse on the homepage.
    -   Store the verse reference and display text as managed content in
        Sanity, or reference an approved verse document.
    -   The selected verse should be editable by the site administrator.
        Do not invent a daily verse in code.
    -   If automated daily rotation is later requested, implement it as
        a separate, explicitly configured feature.
5.  **Daily short teachings**
    -   Display short teaching/devotional cards on the homepage.
    -   Each short teaching has an image uploaded and managed in Sanity,
        a title, a short text or summary, a publication date, and an
        optional link to a full teaching post.
    -   The homepage should display the image as the primary visual
        element of each short teaching.
    -   Only published short teachings should appear.
6.  **Static information and navigation**
    -   Provide a clear global navigation and footer.
    -   Include suitable About, Contact, Privacy Policy, and Terms pages
        only where requested or needed by the existing project.
    -   Do not invent the organisation's legal identity, contact
        details, or legal claims. Mark owner-specific information for
        confirmation.

Do not build courses, modules, lessons, instructors, learner dashboards,
subscriptions, payments, learner progress tracking, user profiles, or
member-only areas. Do not build an AI chat assistant or general-purpose
AI search unless the owner explicitly requests it.

------------------------------------------------------------------------

# 2. How to work

Follow this loop for every implementation request:

1.  Read this file and the relevant installed skills before coding.
2.  Inspect the existing repository, package versions, configuration,
    Sanity schemas, routes, and components. Do not assume the project is
    empty or that its structure matches an older version of Next.js.
3.  Read the relevant Next.js documentation from the installed package
    at `node_modules/next/dist/docs/` before implementing Next.js
    features. Resolve the path from the correct workspace, especially in
    a monorepo.
4.  Ask one focused question only when a decision is genuinely blocking.
    Otherwise, make a sensible, clearly documented assumption and flag
    it for owner confirmation.
5.  Prepare an implementation prompt in `prompts/`. It must cover:
    -   The goal and scope.
    -   Skills and documentation consulted.
    -   Existing code and configuration inspected.
    -   Decisions and assumptions.
    -   Expected files and schemas to be changed.
    -   Functional and visual requirements.
    -   Security, privacy, and content-licensing considerations.
    -   Acceptance criteria.
    -   Checks to run.
    -   Exact manual test steps.
6.  Ask for approval before implementing, unless the user explicitly
    says to skip approval or directly authorises implementation.
7.  After approval, implement only what the approved prompt describes.
    Run the relevant checks and report their actual results.
8.  Close implementation work with three short sections:
    -   `What I did`
    -   `Test`
    -   `Needs your attention`

Keep the implementation focused. Do not add features merely because they
are common on other blog or learning platforms.

------------------------------------------------------------------------

# 3. Design and homepage reference

The user-provided Kongsan homepage screenshot is the visual source of
truth.

Reproduce its overall layout, spacing, typography, colors, card
proportions, shadows, and visual hierarchy as closely as possible. Do
not redesign the page or introduce a different visual direction without
approval.

The screenshot shows:

-   A simple white top navigation bar.
-   The Kongsan brand name on the left.
-   A compact hamburger menu on the right.
-   Generous white space between the navigation and the main content.
-   A prominent **Verse of the Day** section near the top, using a soft
    blue-to-pink gradient background.
-   A centered heading and a light-colored verse card inside that
    section.
-   A **Test Your Knowledge** section with a pale gradient background.
-   A large image-led quiz card with readable title, description,
    question count, and a clear Take Quiz link.
-   A **Verse Finder** section with a pale gradient background.
-   A simple search panel with a heading, keyword input, and Search
    button.
-   Rounded section corners and subtle shadows.

Use the screenshot as the guide for the homepage. Preserve the same
content order:

1.  Navigation.
2.  Verse of the Day.
3.  Test Your Knowledge / featured quiz.
4.  Verse Finder.
5.  Daily short teachings.
6.  Other teaching content or footer, as appropriate to the existing
    design and approved scope.

The screenshot does not define the detailed design of the teaching
listing or teaching detail pages. Extend the same visual language to
those pages without inventing an unrelated design system.

Responsive behavior: - Match the reference at its displayed viewport as
closely as possible. - Adapt sensibly to mobile and tablet. - Keep the
hamburger navigation usable on small screens. - Stack cards and content
columns when necessary. - Ensure images, video embeds, verse cards,
search controls, and rich-text content fit narrow screens. - Do not
allow horizontal overflow.

Do not add decorative effects, gradients, animations, oversized rounded
cards, or new sections that are not supported by the reference unless
the owner asks for them.

------------------------------------------------------------------------

# 4. Skills and documentation

Use the skills available in the repository or installed environment. Do
not invent skill names or claim to have read skills that are
unavailable.

Use the relevant Sanity best-practice guidance for: - Sanity Studio
setup and schema design. - GROQ queries. - TypeGen. - Image handling. -
Portable Text. - Next.js integration.

Use the installed Next.js documentation for the exact version in the
project.

Follow the actual installed package documentation and existing project
patterns for: - `next-sanity` - `@sanity/image-url` -
`@portabletext/react` - Tailwind CSS - The selected video embed
approach - The selected AI provider, if an AI feature is explicitly
approved

Do not install a package before checking whether the project already has
a suitable dependency.

------------------------------------------------------------------------

# 5. Application structure

Keep Sanity Studio and the public website as separate workspaces if the
repository is already structured as a monorepo or separate applications.

-   **Studio workspace:** Sanity schemas, editorial configuration, and
    content authoring.
-   **Web workspace:** Next.js routes, components, server-side Sanity
    queries, search, quiz delivery, and public rendering.

Keep these boundaries:

-   Public pages read published content from Sanity.
-   Sanity Studio is the content-authoring interface. Do not embed it
    inside the public website unless the owner explicitly requests that
    architecture.
-   Use server-side Sanity access for private datasets and privileged
    queries.
-   Do not expose Sanity read or write tokens in browser code.
-   Browser components should receive only the data required to render
    the page.
-   Do not allow the browser to write directly to Sanity.
-   Any privileged operation must be performed on the server and
    validated there.

There is no user authentication system for this website.

------------------------------------------------------------------------

# 6. Technology decisions

Use the following stack unless the existing repository or an explicit
owner decision requires a documented change:

-   Next.js App Router.
-   TypeScript throughout the web application and Studio code.
-   React.
-   Tailwind CSS, following the existing project configuration.
-   Sanity Studio for all teaching and devotional content management.
-   `next-sanity` for Sanity integration.
-   `@sanity/image-url` for image URLs.
-   `@portabletext/react` for rendering structured rich text.
-   Zod for validating untrusted input and structured data where
    appropriate.

## Authentication

**Do not install, configure, or use Clerk.**

-   No login page.
-   No signup page.
-   No user profile.
-   No protected member routes.
-   No authentication middleware.
-   No user ID or learner progress system.
-   No sign-in prompts or authentication-related navigation.
-   Remove existing Clerk dependencies, environment variables,
    middleware, providers, and components if they are no longer used by
    any approved feature.
-   Check for references before deleting shared code. Do not break
    unrelated functionality.

All public teaching posts, quizzes, verse search, the Verse of the Day,
and daily short teachings must work for signed-out visitors because
there is no sign-in requirement.

## AI provider

Do not require a paid OpenAI API key.

The current project preference is to use **Google Gemini with a
free-tier API key only if an approved feature actually needs an LLM**.
Do not add Gemini, the Vercel AI SDK, or any AI dependency merely for
ordinary Bible verse keyword search. A normal indexed or GROQ-based
search is sufficient for the stated verse finder.

If an AI feature is explicitly requested later: - Use the Gemini
provider and the existing approved integration pattern. - Keep the API
key server-side. - Validate input and output. - Handle rate limits,
quota exhaustion, and provider errors. - Never make the site depend on a
paid API plan. - Clearly identify any free-tier limits or owner
configuration required.

## Analytics

Do not add PostHog or another analytics platform unless explicitly
requested. Remove unused analytics code and dependencies only after
confirming that no approved feature relies on them.

------------------------------------------------------------------------

# 7. Sanity content model

Design schemas around the actual Kongsan content. Use typed fields and
Portable Text. Do not store the main teaching body as an unstructured
Markdown string.

## 7.1 Teaching post

A teaching post is the main long-form content document.

Required fields: - Title. - Slug. - Excerpt or short introduction. -
Featured image. - Main teaching body in Portable Text. - Publication
status and publication date.

Optional fields: - Author name or author reference, if the owner wants
author attribution. - YouTube video URL or video ID. - Video title or
short description. - Categories or tags. - Related Bible verse
references. - Related teaching posts. - SEO title and description. -
Featured or pinned flag.

Requirements: - A teaching post may contain an image, a YouTube video
reference, and a complete written teaching. - The video must be
optional. A post without a video must render correctly. - Validate
YouTube URLs and render them using a safe embed approach. - Do not
accept arbitrary iframe HTML from Portable Text or the browser. - Render
rich text safely with suitable components for headings, paragraphs,
lists, quotes, links, images, and Bible references. - Use a stable slug
for the detail URL. - Only published posts may be queried by public
pages. - Draft and unpublished content must never appear in public
listing, search, related-post results, or sitemap output.

## 7.2 Daily short teaching

A daily short teaching is a concise devotional or teaching card shown on
the homepage.

Fields: - Title. - Slug, if it has a detail page. - Image uploaded to
Sanity. - Short teaching text or summary. - Publication date. -
Published/draft status. - Optional reference to a full teaching post. -
Optional Bible verse reference.

Requirements: - The image is the primary visual element on the homepage
card. - Use Sanity image transformations and responsive image sizing. -
Provide meaningful alt text. - Display only published content. - Do not
hardcode daily teaching images in the frontend. - The owner must be able
to upload, replace, and reorder or schedule content through Sanity
Studio where supported by the chosen schema and workflow.

## 7.3 Verse of the Day

Use a manageable content model for the featured verse.

Fields: - Bible book. - Chapter. - Verse number or verse range. - Verse
text. - Translation identifier. - Date or display date, if the owner
selects date-specific entries. - Published/active status.

Requirements: - The homepage must display a real verse and its
reference. - The verse must be managed or selected through Sanity. - Do
not hardcode a random verse in application code. - Define what happens
if no active Verse of the Day is published. Show a graceful fallback
message or omit the section's verse content. Do not fabricate a verse. -
If a date-based schedule is used, define the timezone and editorial
workflow. Do not assume the server timezone is the desired publishing
timezone.

## 7.4 Bible verse library

If the project stores verse text in Sanity, use a structured verse
document or an efficient structured dataset.

Fields: - Book identifier and display name. - Book order. - Chapter
number. - Verse number. - Verse text. - Translation identifier.

Requirements: - Verse references must be unambiguous and consistently
formatted. - Support keyword and phrase search. - Normalize user search
input safely. - Use indexed or appropriately constrained queries. Do not
fetch the entire Bible dataset on every search request. - Paginate or
limit results sensibly, with a way to see additional matches. - Clearly
display the translation used. - Do not combine verse text from different
translations in one result list unless the user explicitly requests
comparison. - Confirm that the selected translation can legally be
stored and displayed. Do not assume all Bible translations are public
domain.

The project owner must confirm the Bible translation and the lawful
source of the verse dataset before importing or publishing a full Bible
text.

## 7.5 Quiz

Fields: - Title. - Slug. - Description. - Featured image. - Question
list. - Answer options for each question. - Correct answer key. -
Explanation for each question. - Optional category, difficulty, and
question count. - Publication status.

Requirements: - Quizzes are public. No account is needed. - Visitors
select answers and submit the quiz. - Validate the quiz ID, question
IDs, and submitted option IDs on the server. - Score against the
authoritative answer key on the server. - Do not include correct answers
in the initial public quiz payload. - Return the score,
correct/incorrect status, correct answer, and explanation only after
submission. - Prevent unpublished quizzes from being loaded or
submitted. - Provide clear loading, validation, error, and result
states. - Do not store personal quiz history or require login.

------------------------------------------------------------------------

# 8. Public routes and pages

Use the existing route conventions where practical. The following route
structure is the expected product scope; adapt names only when the
repository already has an established convention.

-   `/` --- Homepage.
-   `/teachings` --- Published teaching post listing.
-   `/teachings/[slug]` --- Full teaching post.
-   `/daily-teachings` --- Daily short teaching archive, if a separate
    archive is useful.
-   `/quizzes` --- Published quiz listing.
-   `/quizzes/[slug]` --- Public quiz-taking page.
-   `/bible-verse-search` --- Dedicated verse search page, if the
    homepage search is not sufficient as a full results view.
-   `/about` --- Optional, only if owner-provided content exists.
-   `/contact` --- Optional, only if owner-provided contact details
    exist.
-   `/privacy-policy` --- Include if the site uses relevant data
    collection or the owner requests it.
-   `/terms` --- Include if needed for the site's use.

Do not create course, lesson, instructor, category catalog, My Learning,
account, dashboard, or progress routes.

## Homepage

Follow the uploaded homepage reference.

-   Navigation with Kongsan branding and a working hamburger menu.
-   Verse of the Day panel.
-   Featured quiz card under Test Your Knowledge.
-   Bible Verse Finder search panel.
-   Daily short teaching cards using images uploaded to Sanity.
-   A small latest or featured teachings section may be included if it
    fits the reference and does not crowd the homepage.
-   Footer with only relevant public navigation.

Use Sanity data for all content. Do not place example Bible verses,
teaching text, quiz data, or daily teaching images directly in
production components.

## Teaching listing

-   Show published teaching posts only.
-   Display the featured image, title, excerpt, publication date, and
    relevant category/tag when available.
-   Link each card to its teaching detail page.
-   Include pagination or a load-more pattern if the content volume
    requires it.
-   Provide a useful empty state.

## Teaching detail

-   Show the title, publication details, featured image, optional
    YouTube embed, and complete Portable Text teaching.
-   Preserve readable line length and spacing.
-   Render Bible references clearly.
-   Show related verses or related teachings only when configured in
    Sanity.
-   Provide a clear route back to all teachings.
-   Do not truncate the main teaching body.

## Quiz pages

-   Show only published quizzes.
-   Allow visitors to answer and submit without signing in.
-   Display score and explanations after submission.
-   Keep the correct answers hidden until server evaluation is complete.

## Bible verse finder

-   Accept a word or phrase.
-   Submit on button click and, where sensible, Enter key.
-   Show a loading state while searching.
-   Display verse text, reference, and translation.
-   Provide a no-results state and a recoverable error state.
-   Do not claim that a keyword search understands theological meaning
    unless semantic search has actually been implemented and approved.

------------------------------------------------------------------------

# 9. YouTube video handling

Teaching posts may include a YouTube video.

-   Store a validated YouTube URL or video ID in Sanity.
-   Accept supported YouTube URL formats only.
-   Extract and validate the video ID on the server or through a shared
    validated helper.
-   Render a responsive YouTube embed.
-   Use a privacy-enhanced embed domain where practical.
-   Do not accept arbitrary iframe markup from editors or visitors.
-   Include a title or accessible label for the embedded video.
-   If the video is unavailable or no video is configured, the written
    teaching must remain fully usable.
-   Do not download, copy, or re-host YouTube videos.

------------------------------------------------------------------------

# 10. Data access, security, and privacy

-   Keep Sanity tokens and other secrets on the server.
-   Use environment variables for project ID, dataset, API version, and
    tokens.
-   Expose only values that are explicitly safe for the browser.
-   Commit a `.env.example` containing variable names and placeholder
    values, never real secrets.
-   Prefer read-only access for public content.
-   Use server-side validation for quiz submission.
-   Sanitize and validate search input.
-   Avoid rendering untrusted HTML.
-   Use safe link handling for rich-text links.
-   Do not expose drafts or unpublished content.
-   Do not add account identifiers, login cookies, authentication
    middleware, or user-specific state.
-   Do not collect personal information unless an explicitly approved
    feature requires it.
-   If analytics, contact forms, cookies, or other data collection are
    added later, update the privacy documentation to match the actual
    implementation.

------------------------------------------------------------------------

# 11. SEO, accessibility, and performance

## SEO

-   Generate page titles and meta descriptions from Sanity content where
    available.
-   Use canonical URLs for teaching detail pages.
-   Generate sitemap entries only for published pages.
-   Exclude drafts and private Studio routes from indexing.
-   Add suitable Open Graph metadata and social preview images.
-   Use structured data only when it accurately describes the published
    content.
-   Do not invent author credentials, publication details, or
    organisation information.

## Accessibility

-   Use semantic headings in a logical order.
-   Provide alt text for meaningful images.
-   Ensure navigation and quiz controls work with a keyboard.
-   Label search fields and buttons.
-   Use visible focus states.
-   Ensure text and controls have sufficient contrast.
-   Do not communicate quiz correctness through color alone.
-   Provide accessible titles for video embeds.

## Performance

-   Use Sanity image URLs with appropriate dimensions and formats.
-   Avoid loading full-size images where thumbnails are sufficient.
-   Lazy-load below-the-fold media where appropriate.
-   Avoid unnecessary client components.
-   Keep data fetching on the server where possible.
-   Do not fetch all teaching posts or all Bible verses for every page
    request.

------------------------------------------------------------------------

# 12. Content and editorial workflow

Sanity Studio must make it straightforward for the site owner to:

-   Create, edit, preview, publish, and unpublish teaching posts.
-   Upload and replace teaching images.
-   Add and update YouTube video references.
-   Write full teachings with structured rich text.
-   Create daily short teachings and upload their images.
-   Select or update the Verse of the Day.
-   Create quizzes, questions, options, correct answers, and
    explanations.
-   Manage the approved Bible verse dataset or import it through a
    documented process.

Use clear field labels, helpful descriptions, validation, and sensible
grouping in Studio.

Do not create a complex editorial workflow unless the owner asks for
one. Preview/draft behavior must not accidentally expose unpublished
content to public visitors.

------------------------------------------------------------------------

# 13. Environment configuration

Inspect the existing environment configuration before changing it.

Maintain `.env.example` as the canonical list of required variables. Use
the actual variable names already established in the repository where
practical.

Typical Sanity variables may include: -
`NEXT_PUBLIC_SANITY_PROJECT_ID` - `NEXT_PUBLIC_SANITY_DATASET` -
`NEXT_PUBLIC_SANITY_API_VERSION` - `SANITY_API_READ_TOKEN` only when a
private dataset or privileged server-side read requires it. -
`SANITY_API_WRITE_TOKEN` only if an explicitly approved server-side
write operation requires it.

Never put a token in a `NEXT_PUBLIC_` variable.

Remove Clerk-related environment variables after confirming that no
remaining approved code uses them.

Do not add OpenAI variables. Add a Gemini key only if an explicitly
approved Gemini-powered feature is implemented, and keep it server-side.

------------------------------------------------------------------------

# 14. Checks and manual verification

Run checks from the correct workspace and report the real output. Never
claim a check passed without running it.

At minimum, as applicable to the project: - TypeScript type check. -
Lint. - Production build when routes, configuration, schemas, or server
code change. - Start the development server and verify the affected
pages. - Validate Sanity schemas and run relevant GROQ queries. - Deploy
the Studio and schema when the change requires a deployed Studio. -
Confirm that `.env.example` matches the code's required environment
variables.

Manual acceptance tests:

1.  Open the homepage while signed out. It must load without any login
    prompt or redirect.
2.  Confirm that the Verse of the Day displays the configured verse and
    reference.
3.  Open the featured quiz, answer questions, and submit while signed
    out.
4.  Confirm that the score and explanations appear after submission.
5.  Inspect the initial quiz network response and confirm that correct
    answers are not exposed before submission.
6.  Search for a Bible keyword and confirm that matching verses show
    their references and translation.
7.  Search for a term with no matches and confirm that a helpful empty
    state appears.
8.  Open a published teaching post and confirm that its image, optional
    YouTube video, and complete written teaching render correctly.
9.  Open a teaching post without a video and confirm that the page still
    works.
10. Confirm that daily short teaching cards use the images uploaded to
    Sanity.
11. Confirm that draft or unpublished teachings, quizzes, and daily
    short teachings are not publicly visible.
12. Test the navigation, search, teaching pages, and quiz at desktop,
    tablet, and mobile widths.
13. Confirm that there are no Clerk login/signup links, authentication
    redirects, or unused Clerk runtime dependencies.
14. Confirm that no Sanity token or Gemini key is exposed in browser
    bundles or network responses.

For Sanity changes, validate the Studio schema and confirm the content
can be created and published through the Studio UI.

------------------------------------------------------------------------

# 15. When in doubt

Keep Kongsan focused on Bible teachings and Bible study.

-   No Clerk.
-   No login or signup.
-   No courses or learner management.
-   No paid AI dependency.
-   No fabricated Bible verses or teaching content.
-   No unlicensed Bible translation imports.
-   No public exposure of drafts or quiz answer keys.
-   Use the uploaded homepage screenshot as the visual source of truth.
-   Use Sanity as the source of truth for teaching content, daily short
    teaching images, quizzes, and the Verse of the Day.
-   Inspect the real repository and installed documentation before
    making changes.
-   Prepare an implementation prompt and get approval before coding
    unless the owner explicitly says to skip that step.
-   Run checks and report only what was actually verified.
