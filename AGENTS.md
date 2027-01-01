# AGENTS.md - learn-ts

Working guide for maintaining and extending the Learn TS course site.

## Repository map

- `index.html`: document head, inline `TS` SVG favicon (`#3178C6` rounded tile), root mount.
- `vite.config.js`: Vite + React + `vite-plugin-singlefile` (emits one `dist/index.html`, dev port `5182`).
- `tailwind.config.js` & `src/index.css`: dark shell (`#0E0E10` ground, `#17171A` card, `#101012` card2, `#26262B` line, `#EAEAEA` ink, `#9A9AA0` muted, `#3178C6` brand, `#64B0FF` accent, `#7CC4FF` highlight, `#FF4D4D` danger, `#3DD68C` good) and syntax token classes (`.tk-*`).
- `src/App.jsx`: top-level shell, hash routing, keyboard shortcuts (`Cmd/Ctrl+K`, `/`), progress state.
- `src/data/`:
  - `lessonsPart1.js`, `lessonsPart2.js`, `lessons.js`: the 14 lessons (`id`, `title`, `tagline`, `source`, `hero`, `sections`, `quiz`, `checklist`).
  - `challenges.js`: 8 type-level challenges (`CHALLENGE_HARNESS` + `CHALLENGES`).
  - `tsconfig.js`: `TSCONFIG_FLAGS`, categories, filter helper, and `RECOMMENDED_TSCONFIG`.
  - `cheatsheet.js`: syntax reference rows linked back to lessons.
  - `nav.js`: sidebar and mobile navigation groups.
  - `mysteries.js`, `usagePreviews.js`, `exercises.js`, `inlineChecks.js`, `diagrams.js`: per-lesson learning-loop content. Mystery, usage, and exercise code is compiler-gated.
- `src/lib/`:
  - `router.js`: hash router (`#/`, `#/lessons`, `#/lesson/:id`, `#/challenges`, `#/tsconfig`, `#/cheatsheet`).
  - `progress.js` & `useProgress.js`: localStorage lesson completion state (`learnts.progress.v1`).
  - `quizStorage.js`: localStorage persistence for quiz answers (`learnts.quiz.v1`).
  - `prose.jsx`: renders inline backtick code spans inside prose strings.
  - `learningLoop.js`: saved models and spaced review queue (`learnts.learning-loop.v1`, 1/3/7/14/30 days), with a change event so Overview due counts and the review queue stay reactive.
  - `quizShuffle.js`: deterministic quiz choice shuffling and old-index to text to new-index pick migration.
  - `scrollbarAutoHide.js`: active-input scrollbar reveal (every auto-hide area; the root bar only when the root itself scrolls or is scrollable and input targets the page, idle timeout, never window hover).
  - `modalFocus.js`: shared focus trap and focus restore for dialogs.
  - `typescriptPlayground.js`: real TypeScript compiler loaded once from CDN (jsDelivr, unpkg fallback, 10s timeouts, parallel lib fetch with a partial cache that survives failed attempts) for embedded exercise Run (transpile plus sandboxed iframe execution with async output capture) and Check (ts.Program with official lib files, strict options, exercise assertions, checker-silencing directives rejected by a regex-aware pre-CDN lexer and rechecked against parser comment ranges once the compiler loads, so a quote inside a regex literal cannot hide a directive, directive text inside a regex, string or template is not rejected, and a regex starting the statement after an if/while/for/with head is not mistaken for division).
  - `highlight.jsx`: lightweight TypeScript and JSON syntax highlighter.
- `src/components/`: `Overview`, `Lessons`, `LessonCard`, `Challenges`, `Tsconfig`, `Cheatsheet`, `SearchPalette`, `Sidebar`, `MobileNav`, `CodeBlock`, `Quiz`, `Kbd`, `PageHeader`, `TsBadge`, `Footer`, `LearningLoop`, `TypeDiagram`, `Playground`.
- `tests/`:
  - `compiler.test.js`: the real `tsc` compiler gate.
  - `content.test.js`: checks 14 lessons, 8 challenges, tsconfig/cheatsheet shape, valid quiz indices, handbook URLs, and absence of em dashes.
  - `smoke.test.jsx`: server-renders `App` and all pages, checks router/progress helpers, and verifies `dist/index.html` when built.
  - `learningLoop.test.js`: mystery/usage/exercise/diagram/inline-check coverage, spaced review ladder, deterministic shuffle, Pele portal diagram, and auto-hide scrollbars in every scrollable area.
  - `regressions.test.js`: re-review regressions. Every exercise starter fails the real Check pipeline and every solution passes; `@ts-nocheck`/`@ts-ignore`/`@ts-expect-error` in learner code are rejected, including after a regex literal holding a quote, backtick or slash, while directive text inside a regex, string or template passes; CDN fallback, parallel lib fetch and partial-cache retry; async output capture and accurate timeout messages; source assertions for stale-result clearing, Escape-anywhere search, non-stacking shortcuts, MobileNav focus, safe areas, root-scrollbar truthfulness, editor Tab escape, model drafts, quiz/review focus and aria-live, and Pele in-place retry.

## The compiler gate rule (non-negotiable)

**A sample that does not type-check does not ship.**

1. Every valid TypeScript sample (`hero`, `sections[].code`, and Overview `HERO_SNIPPET`) is compiled in memory by `tests/compiler.test.js` with `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true`, and `noUnusedLocals: false`. It must produce zero diagnostics.
2. Every deliberate error sample (`sections[].badCode`) must specify `{ code, error, note }` where `error` is the exact numeric TypeScript diagnostic code (`TSxxxx`), and `tests/compiler.test.js` asserts that code appears.
3. Every type challenge in `src/data/challenges.js` must include compile-time `Expect<Equal<...>>` assertions that compile cleanly against its `solution`.
4. Do not use `any` or unearned `as` casts in valid samples unless the section is explicitly demonstrating when a cast is earned (Lesson 14).

## Copy and sourcing rules

- Source every lesson from the official TypeScript Handbook (`https://www.typescriptlang.org/docs/handbook/...`) or official TypeScript release notes, and cite the URL in `source`.
- Plain English, concise paragraphs, no emoji, and no em dashes (`\u2014`). Use inline backticks for code inside prose strings.
- Keep `TsBadge.jsx` and the `data:image/svg+xml` favicon in `index.html` identical in artwork.

## How to add or update a lesson

1. Edit `src/data/lessonsPart1.js` or `src/data/lessonsPart2.js` with `id`, `title`, `tagline`, `source`, `hero`, `sections` (`{ heading, body, code?, badCode? }`), `quiz`, and `checklist`.
2. Update `src/data/cheatsheet.js`, `src/data/tsconfig.js`, or `src/data/challenges.js` if new syntax or flags are introduced, and update `tests/content.test.js` if counts change.
3. Run `bun run build && bun test` and confirm zero diagnostics and all tests green before committing.

## Learning loop and layout rules

- One lesson per page: sidebar and mobile menu switch lessons. Inside a lesson, show one focused step at a time in this order: Mystery, Usage first, one Concept per section (with its inline check and diagram when present), Exercise, Rules, Check, My model.
- Keep the lesson title, segmented step progress, step content scroll area, and Back/Next navigation inside a fixed viewport. Only the step content scrolls. Footer appears on the home page only.
- Usage first means everyday TypeScript the learner will meet, not implementation detail. Mystery, usage, exercise starter, exercise solution, and solution-plus-check assertions are compiler-gated like lesson samples. Exercise starters compile but must not pass Check.
- The exercise step embeds the one `Playground` component (`embedded`, `initialCode`, `initialLabel`, `initialCheckLessonId`, `storageKey`): code is visible immediately, Run and Check happen in place, exercise code persists per lesson, and there is no separate editor, runner or checker. Check is truthful: real tsc diagnostics plus runtime assertions, never a fake pass, and it rejects `@ts-nocheck`, `@ts-ignore` and `@ts-expect-error` in learner code with an explanation, because silencing the checker (assertions included, for `@ts-nocheck`) is not fixing the type. The page shell is one file but the compiler, its lib files and Pele load from CDN at runtime (jsDelivr, then unpkg, time-boxed): say so plainly in README and UI copy, never claim full offline self-containment. A failed load always unlocks the buttons for an in-place retry, lib files fetch in parallel, and files already fetched stay cached across retries. Editing code clears the previous result, and a result that finishes after an edit is discarded as stale rather than shown as current. Run captures asynchronous output (pending timers tracked, output streamed from the sandbox) and timeout messages say what actually happened and keep output captured so far. Editor Tab indents, so Esc then Tab must leave the editor for keyboard users.
- Wrong answers and saved models schedule spaced review at 1, 3, 7, 14, and 30 days. Overview surfaces due review as the next two minutes. Reset clears progress, quiz answers, models, reviews, and saved lesson steps.
- Quiz choices shuffle deterministically per question. Stored picks migrate from the old unshuffled namespace by choice text to the shuffled index.
- Every diagram is Mermaid source in `src/data/diagrams.js`, rendered by Pele from CDN (time-boxed, alternate CDN) with the Mermaid source as fallback and an in-place Retry diagram button, so recovery never requires leaving the step. Enlarged diagrams use a body portal, stay centered, and support zoom buttons, keyboard zoom, Escape, and wheel zoom. Do not hand-draw diagram boxes in JSX.
- Hide scrollbars when idle in every scrollable area, including sidebar, mobile drawer, search results, lesson body, diagram areas, code overflow, and textareas. Nested areas reveal on hover, focus within, or active use. The root scrollbar reveals only when the root itself actually scrolls (or input targets the page outside any nested scroller and the root is scrollable), with an idle timeout, never on window hover and never for wheel, touch or keys aimed at a fixed lesson page or nested area.
- Arrow-key step navigation ignores typing and any open modal, drawer or search palette. Global search shortcuts likewise never stack the palette over an open modal or drawer (Cmd/Ctrl+K still closes the palette itself), and Escape closes search from anywhere inside it, not only from its input. Dialogs trap Tab and restore focus to their opener; dialog effects must not depend on inline callback identities, or every parent render reruns them and yanks focus. Cancelling a confirm (reset) changes nothing: no drawer close, no focus move. Answering a quiz, revealing or grading a review, and saving a model all move focus to the feedback that replaced the focused control, with aria-live announcements in regions that exist before the text arrives. Unsaved My model text persists as a per-lesson draft across step switches; saving or deleting clears it, and reset-all clears drafts too. Diagram zoom grows the scroll extents so enlarged edges stay reachable, and the Mermaid source fallback also shows in the enlarged view.
- Course progress is merged into the lesson title header as a compact bar plus completed/total count (lesson position and remaining count in the progressbar `aria-valuetext`); there is no separate Lesson x of y row above the card. The header copy hides at lg, where the sidebar already carries the same progress bar and count. Step progress is the clickable segments at the top of the lesson body only. The bottom bar is Back and Next only, with no duplicate progress bar, label or centre count. Back and Next name their destination, including the destination lesson at a lesson boundary. Reset asks for confirmation and resets the live lesson step and exercise code as well as stored state.
- Saving an unchanged model does not reschedule its review. Clearing a model and saving deletes the model and its recall review.
- Flatten nested lesson blocks to the same card background, keep text selection continuous across inline code, wrap long quiz choices, and use full mobile width for the lesson card.
- Mobile chrome budget: the lesson fills the viewport height, the top bar is h-11 plus the safe-area top inset (the bar grows by the inset, contents are not squeezed), the bottom Back/Next bar is h-9 with bottom padding grown by the safe-area bottom inset so it clears the home indicator and carries no progress count, the compact course progress in the title header stays visible on mobile (84px wide, 128px from sm, hidden at lg where the sidebar duplicates it) while duplicate labels (lesson tagline, number badge, done badge) hide on small screens so the title keeps its width and most of the viewport is content. The lesson viewport height subtracts header plus safe-top. Segment hit areas stay tappable even though the visible bar is thin.
