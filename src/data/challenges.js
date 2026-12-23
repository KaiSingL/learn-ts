// Type-level assertion helpers used both for display and inside tests/compiler.test.js.
export const CHALLENGE_HARNESS = `type Equal<X, Y> =
  (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;
type Expect<T extends true> = T;`;

export const CHALLENGES = [
  {
    id: "my-pick",
    title: "MyPick<T, K>",
    difficulty: "Warmup",
    lesson: 10,
    prompt:
      "Implement the built-in `Pick<T, K>` without using `Pick`. Construct an object type by selecting only the keys `K` from `T`.",
    hint: "Constrain `K extends keyof T` and iterate over `K` inside a mapped type.",
    starter: `type MyPick<T, K extends keyof T> = unknown; // replace unknown`,
    solution: `type MyPick<T, K extends keyof T> = {
  [P in K]: T[P];
};`,
    tests: `interface Todo {
  title: string;
  description: string;
  completed: boolean;
}

type cases = [
  Expect<Equal<MyPick<Todo, "title">, { title: string }>>,
  Expect<Equal<MyPick<Todo, "title" | "completed">, { title: string; completed: boolean }>>,
];`,
    explanation:
      "Constraining `K extends keyof T` guarantees every requested key exists on `T`, and `[P in K]: T[P]` copies each selected property's type and modifiers.",
  },
  {
    id: "first",
    title: "First<T>",
    difficulty: "Warmup",
    lesson: 11,
    prompt:
      "Given a tuple type `T`, return its first element type. If `T` is an empty tuple `[]`, return `never`.",
    hint: "Match `T extends readonly [infer Head, ...unknown[]]` in a conditional type.",
    starter: `type First<T extends readonly unknown[]> = unknown; // replace unknown`,
    solution: `type First<T extends readonly unknown[]> = T extends readonly [infer Head, ...unknown[]]
  ? Head
  : never;`,
    tests: `type cases = [
  Expect<Equal<First<[3, 2, 1]>, 3>>,
  Expect<Equal<First<readonly ["a", "b"]>, "a">>,
  Expect<Equal<First<[]>, never>>,
];`,
    explanation:
      "Tuple pattern matching with `infer Head` cleanly handles both mutable and `readonly` tuples and falls through to `never` when the tuple is empty.",
  },
  {
    id: "concat",
    title: "Concat<T, U>",
    difficulty: "Warmup",
    lesson: 7,
    prompt:
      "Implement tuple concatenation `Concat<T, U>` at the type level using variadic tuple types.",
    hint: "Spread both tuple type parameters inside a new tuple: `[...T, ...U]`.",
    starter: `type Concat<T extends readonly unknown[], U extends readonly unknown[]> = unknown;`,
    solution: `type Concat<T extends readonly unknown[], U extends readonly unknown[]> = [...T, ...U];`,
    tests: `type cases = [
  Expect<Equal<Concat<[], []>, []>>,
  Expect<Equal<Concat<[1], [2]>, [1, 2]>>,
  Expect<Equal<Concat<readonly [1, 2], readonly [3, 4]>, [1, 2, 3, 4]>>,
  Expect<Equal<Concat<["a"], [1, true]>, ["a", 1, true]>>,
];`,
    explanation:
      "Variadic tuple types let you spread generic tuple parameters directly, mirroring JavaScript's `[...a, ...b]` array spread syntax.",
  },
  {
    id: "my-awaited",
    title: "MyAwaited<T>",
    difficulty: "Medium",
    lesson: 11,
    prompt:
      "Unwrap a `Promise` (or nested `Promise<Promise<X>>`) recursively to get the resolved value type.",
    hint: "Use `T extends PromiseLike<infer Inner>` and recurse on `Inner` when it is also `PromiseLike`.",
    starter: `type MyAwaited<T extends PromiseLike<unknown>> = unknown;`,
    solution: `type MyAwaited<T extends PromiseLike<unknown>> =
  T extends PromiseLike<infer Inner>
    ? Inner extends PromiseLike<unknown>
      ? MyAwaited<Inner>
      : Inner
    : never;`,
    tests: `type cases = [
  Expect<Equal<MyAwaited<Promise<string>>, string>>,
  Expect<Equal<MyAwaited<Promise<Promise<number>>>, number>>,
  Expect<Equal<MyAwaited<Promise<{ id: string }>>, { id: string }>>,
];`,
    explanation:
      "Matching `PromiseLike<infer Inner>` handles standard `Promise` values and custom thenables, recursing until `Inner` is no longer promise-like.",
  },
  {
    id: "my-return-type",
    title: "MyReturnType<T>",
    difficulty: "Medium",
    lesson: 11,
    prompt:
      "Implement the built-in `ReturnType<T>` utility without using `ReturnType` or `any`.",
    hint: "Match `T extends (...args: never[]) => infer R` in a conditional type.",
    starter: `type MyReturnType<T extends (...args: never[]) => unknown> = unknown;`,
    solution: `type MyReturnType<T extends (...args: never[]) => unknown> =
  T extends (...args: never[]) => infer R ? R : never;`,
    tests: `function makePair(a: number, b: string) {
  return { a, b };
}

type cases = [
  Expect<Equal<MyReturnType<() => string>, string>>,
  Expect<Equal<MyReturnType<(x: number) => boolean>, boolean>>,
  Expect<Equal<MyReturnType<typeof makePair>, { a: number; b: string }>>,
];`,
    explanation:
      "Using `...args: never[]` avoids `any` while accepting any function regardless of its parameter types because function parameters are contravariant.",
  },
  {
    id: "deep-readonly",
    title: "DeepReadonly<T>",
    difficulty: "Medium",
    lesson: 10,
    prompt:
      "Recursively mark every property of an object type `readonly`, while leaving functions and primitives untouched.",
    hint: "Map over `keyof T` with `readonly`, and recurse only when `T[K]` is a non-function object (`keyof T[K] extends never` stops on primitives).",
    starter: `type DeepReadonly<T> = unknown;`,
    solution: `type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends (...args: never[]) => unknown
    ? T[K]
    : T[K] extends object
      ? DeepReadonly<T[K]>
      : T[K];
};`,
    tests: `type Config = {
  api: {
    url: string;
    retries: number;
  };
  onError: (msg: string) => void;
};

type Expected = {
  readonly api: {
    readonly url: string;
    readonly retries: number;
  };
  readonly onError: (msg: string) => void;
};

type cases = [
  Expect<Equal<DeepReadonly<Config>, Expected>>,
];`,
    explanation:
      "Functions are objects in JavaScript, so checking `T[K] extends (...args: never[]) => unknown` first prevents recursing into function properties.",
  },
  {
    id: "is-union",
    title: "IsUnion<T>",
    difficulty: "Hard",
    lesson: 11,
    prompt:
      "Return `true` if `T` is a union of two or more distinct types, and `false` for a single type or `never`.",
    hint: "Capture a copy `Copy = T`. Distribute over `T`; inside the branch, test if `[Copy] extends [T]` still holds.",
    starter: `type IsUnion<T, Copy = T> = unknown;`,
    solution: `type IsUnion<T, Copy = T> = [T] extends [never]
  ? false
  : T extends unknown
    ? [Copy] extends [T]
      ? false
      : true
    : never;`,
    tests: `type cases = [
  Expect<Equal<IsUnion<string>, false>>,
  Expect<Equal<IsUnion<string | number>, true>>,
  Expect<Equal<IsUnion<"a" | "b" | "c">, true>>,
  Expect<Equal<IsUnion<never>, false>>,
  Expect<Equal<IsUnion<string | never>, false>>,
];`,
    explanation:
      "Distributing `T extends unknown` splits `T` into one union member at a time while `Copy` stays the full union. If `[Copy] extends [T]` fails, `T` was split from a real multi-member union.",
  },
  {
    id: "path-params",
    title: "PathParams<S>",
    difficulty: "Hard",
    lesson: 12,
    prompt:
      "Parse `:param` segments out of a URL path template string and produce an object type mapping each parameter name to `string`.",
    hint: "Extract a union of parameter names with a recursive template literal conditional, then map `{ [K in ParamNames<S>]: string }`.",
    starter: `type PathParams<S extends string> = unknown;`,
    solution: `type ParamName<S extends string> =
  S extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? Param | ParamName<Rest>
    : S extends \`\${string}:\${infer Param}\`
      ? Param
      : never;

type PathParams<S extends string> = {
  [K in ParamName<S>]: string;
};`,
    tests: `type cases = [
  Expect<Equal<PathParams<"/health">, {}>>,
  Expect<Equal<PathParams<"/users/:id">, { id: string }>>,
  Expect<Equal<PathParams<"/orgs/:orgId/repos/:repoId">, { orgId: string; repoId: string }>>,
];`,
    explanation:
      "Splitting the problem into a helper union (`ParamName<S>`) and a single mapped type produces a clean flat object type instead of nested intersections.",
  },
];
