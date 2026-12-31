# Learn TS - TypeScript Without the Any

A self-contained, 14-lesson TypeScript course site with mystery-first focused lesson steps, everyday usage previews, inline checks, embedded exercise playgrounds with real in-browser Run and Check, Mermaid diagrams, a saved-model step, and spaced review at 1, 3, 7, 14, and 30 days built with Bun, Vite, React 18, and Tailwind
CSS. Every TypeScript sample and type-challenge solution in the course is verified against the real
TypeScript compiler (`tsc`).

## Running locally

```sh
bun install
bun run dev      # starts Vite dev server on http://localhost:5182
bun run build    # emits a single self-contained dist/index.html
bun run preview  # previews the built dist/index.html
bun test         # runs compiler gate, content-shape, and render smoke tests
```

## The compiler gate

`tests/compiler.test.js` compiles all valid lesson samples, all deliberate error (`badCode`)
samples, and all 8 type-level challenge solutions in memory using the `typescript` package with:

- `strict: true`
- `noUncheckedIndexedAccess: true`
- `exactOptionalPropertyTypes: true`
- `noImplicitOverride: true`
- `noUnusedLocals: false`

Valid snippets and challenge solutions must produce zero diagnostics. Deliberate error snippets
must produce their exact expected `TSxxxx` diagnostic code.

## Where content lives

- `src/data/lessonsPart1.js`, `src/data/lessonsPart2.js`, `src/data/lessons.js`: all 14 lessons
  (`hero`, `sections`, `badCode`, `quiz`, `checklist`, and TypeScript Handbook source URLs).
- `src/data/challenges.js`: 8 type-level puzzles with compile-time `Expect<Equal<...>>` assertions.
- `src/data/tsconfig.js`: strict compiler flags reference table and recommended `tsconfig.json`.
- `src/data/cheatsheet.js`: filterable syntax reference across all 14 lessons.
- `src/components/`: page views (`Overview`, `Lessons`, `LessonCard`, `Challenges`, `Tsconfig`,
  `Cheatsheet`, `SearchPalette`, `Sidebar`, `MobileNav`, `CodeBlock`, `Quiz`, `Playground`, `TypeDiagram`, `LearningLoop`, `TsBadge`, `Footer`).
- `tests/`: Bun test suite (`compiler.test.js`, `content.test.js`, `smoke.test.jsx`, `learningLoop.test.js`).
