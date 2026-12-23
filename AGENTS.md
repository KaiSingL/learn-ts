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
- `src/lib/`:
  - `router.js`: hash router (`#/`, `#/lessons`, `#/lesson/:id`, `#/challenges`, `#/tsconfig`, `#/cheatsheet`).
  - `progress.js` & `useProgress.js`: localStorage lesson completion state (`learnts.progress.v1`).
  - `quizStorage.js`: localStorage persistence for quiz answers (`learnts.quiz.v1`).
  - `prose.jsx`: renders inline backtick code spans inside prose strings.
  - `highlight.jsx`: lightweight TypeScript and JSON syntax highlighter.
- `src/components/`: `Overview`, `Lessons`, `LessonCard`, `Challenges`, `Tsconfig`, `Cheatsheet`, `SearchPalette`, `Sidebar`, `MobileNav`, `CodeBlock`, `Quiz`, `Kbd`, `PageHeader`, `TsBadge`, `Footer`.
- `tests/`:
  - `compiler.test.js`: the real `tsc` compiler gate.
  - `content.test.js`: checks 14 lessons, 8 challenges, tsconfig/cheatsheet shape, valid quiz indices, handbook URLs, and absence of em dashes.
  - `smoke.test.jsx`: server-renders `App` and all pages, checks router/progress helpers, and verifies `dist/index.html` when built.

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
