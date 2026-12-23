export const TSCONFIG_CATEGORIES = [
  "all",
  "strict core",
  "extra safety",
  "modules",
  "code hygiene",
];

export const TSCONFIG_FLAGS = [
  {
    flag: "strict",
    category: "strict core",
    defaultVal: "false",
    recommended: "true",
    lesson: 1,
    catches:
      "Enables the full strict family at once (`noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `useUnknownInCatchVariables`, `alwaysStrict`).",
    cost: "Essential baseline for every new project. On legacy JS migrations, enable individual strict flags one at a time.",
    url: "https://www.typescriptlang.org/tsconfig/#strict",
  },
  {
    flag: "noImplicitAny",
    category: "strict core",
    defaultVal: "false (true with strict)",
    recommended: "true",
    lesson: 1,
    catches:
      "Parameters and variables whose type cannot be inferred and would silently degrade to `any`.",
    cost: "Low. Forces parameter annotations on standalone functions while leaving local inference intact.",
    url: "https://www.typescriptlang.org/tsconfig/#noImplicitAny",
  },
  {
    flag: "strictNullChecks",
    category: "strict core",
    defaultVal: "false (true with strict)",
    recommended: "true",
    lesson: 3,
    catches:
      "Reading properties or calling methods on values that may be `null` or `undefined` without narrowing first.",
    cost: "Low to medium on existing codebases; eliminates the single most common runtime crash in JavaScript.",
    url: "https://www.typescriptlang.org/tsconfig/#strictNullChecks",
  },
  {
    flag: "useUnknownInCatchVariables",
    category: "strict core",
    defaultVal: "false (true with strict)",
    recommended: "true",
    lesson: 14,
    catches:
      "Assuming `catch (err)` is always an `Error` object. Types `err` as `unknown` instead of `any`.",
    cost: "Minimal. Add `err instanceof Error` before reading `err.message`.",
    url: "https://www.typescriptlang.org/tsconfig/#useUnknownInCatchVariables",
  },
  {
    flag: "noUncheckedIndexedAccess",
    category: "extra safety",
    defaultVal: "false",
    recommended: "true",
    lesson: 4,
    catches:
      "Out-of-bounds array reads (`arr[i]`) and missing dictionary keys (`record[key]`) by adding `| undefined` to indexed access results.",
    cost: "Medium. Requires narrowing or `??` fallback when indexing arrays; iterate with `for..of` when indices are unnecessary.",
    url: "https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess",
  },
  {
    flag: "exactOptionalPropertyTypes",
    category: "extra safety",
    defaultVal: "false",
    recommended: "true",
    lesson: 4,
    catches:
      "Explicitly passing `{ limit: undefined }` to a field typed `limit?: number`, which matters when code checks `\"limit\" in obj` or `Object.keys`.",
    cost: "Low to medium. Write `prop?: T | undefined` explicitly only when `undefined` values are intentionally accepted.",
    url: "https://www.typescriptlang.org/tsconfig/#exactOptionalPropertyTypes",
  },
  {
    flag: "noImplicitOverride",
    category: "extra safety",
    defaultVal: "false",
    recommended: "true",
    lesson: 14,
    catches:
      "Subclass methods that accidentally shadow a base method or silently stop overriding it after a base-class rename.",
    cost: "Very low. Simply mark intentional overrides with the `override` keyword.",
    url: "https://www.typescriptlang.org/tsconfig/#noImplicitOverride",
  },
  {
    flag: "noFallthroughCasesInSwitch",
    category: "extra safety",
    defaultVal: "false",
    recommended: "true",
    lesson: 13,
    catches:
      "Non-empty `switch` cases missing a `break`, `return`, or `throw` that accidentally fall through into the next branch.",
    cost: "Near zero. Intentional stacked labels with no body between them remain allowed.",
    url: "https://www.typescriptlang.org/tsconfig/#noFallthroughCasesInSwitch",
  },
  {
    flag: "verbatimModuleSyntax",
    category: "modules",
    defaultVal: "false",
    recommended: "true",
    lesson: 1,
    catches:
      "Ambiguous imports that bundlers or native runtimes might keep or elide differently. Forces `import type` for type-only imports.",
    cost: "Low. Editors auto-fix type imports, and emitted JS matches your source imports one-to-one.",
    url: "https://www.typescriptlang.org/tsconfig/#verbatimModuleSyntax",
  },
  {
    flag: "isolatedModules",
    category: "modules",
    defaultVal: "false",
    recommended: "true",
    lesson: 1,
    catches:
      "Cross-file type features (like re-exporting a type without `export type` or `const enum`) that break single-file transpilers such as Vite, esbuild, and Bun.",
    cost: "Near zero. Required practice for modern bundler workflows.",
    url: "https://www.typescriptlang.org/tsconfig/#isolatedModules",
  },
  {
    flag: "noEmit",
    category: "modules",
    defaultVal: "false",
    recommended: "true (with bundlers)",
    lesson: 1,
    catches:
      "Prevents `tsc` from writing stray `.js` files into your source tree when Vite, Bun, or esbuild handles bundling.",
    cost: "Zero. Use `tsc --noEmit` purely as a fast type-check gate in CI.",
    url: "https://www.typescriptlang.org/tsconfig/#noEmit",
  },
  {
    flag: "noUnusedLocals",
    category: "code hygiene",
    defaultVal: "false",
    recommended: "optional",
    lesson: 14,
    catches: "Declared local variables and imports that are never read.",
    cost: "Can be noisy while prototyping; many teams enforce unused variables in their linter instead of blocking `tsc`.",
    url: "https://www.typescriptlang.org/tsconfig/#noUnusedLocals",
  },
  {
    flag: "noUnusedParameters",
    category: "code hygiene",
    defaultVal: "false",
    recommended: "optional",
    lesson: 6,
    catches: "Function parameters that are never referenced inside the body (unless prefixed with `_`).",
    cost: "Low, though callback signatures sometimes require naming an unused leading parameter as `_`.",
    url: "https://www.typescriptlang.org/tsconfig/#noUnusedParameters",
  },
];

export const RECOMMENDED_TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "noEmit": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true
  }
}`;

export function filterTsconfig(query, category) {
  const needle = String(query || "").toLowerCase().trim();
  return TSCONFIG_FLAGS.filter(function (row) {
    if (category && category !== "all" && row.category !== category) return false;
    if (!needle) return true;
    const hay = (row.flag + " " + row.catches + " " + row.cost + " " + row.category).toLowerCase();
    return hay.indexOf(needle) !== -1;
  });
}
