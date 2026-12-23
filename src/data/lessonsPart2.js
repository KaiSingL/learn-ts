export const LESSONS_PART_2 = [
  {
    id: 8,
    title: "keyof, typeof, indexed access, and as const",
    tagline:
      "Derive types from existing types and values so there is a single source of truth that cannot drift out of sync.",
    source: "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html",
    hero: `const ROLES = {
  viewer: 1,
  editor: 2,
  admin: 3,
} as const;

type RoleMap = typeof ROLES;
type RoleName = keyof RoleMap;          // "viewer" | "editor" | "admin"
type RoleLevel = RoleMap[RoleName];     // 1 | 2 | 3`,
    sections: [
      {
        heading: "keyof extracts a union of property names",
        body: "`keyof T` produces the union of all known public property keys of `T`. Pairing `K extends keyof T` with `obj[K]` gives you type-safe property access that rejects misspelled keys.",
        code: `interface User {
  id: string;
  name: string;
  active: boolean;
}

function getField<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const u: User = { id: "u1", name: "Ada", active: true };
const active: boolean = getField(u, "active");`,
        badCode: {
          code: `interface User {
  id: string;
  name: string;
}

function getField<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

getField({ id: "u1", name: "Ada" }, "email");`,
          error: 2345,
          note: "TS2345: Argument of type '\"email\"' is not assignable to parameter of type '\"id\" | \"name\"'.",
        },
      },
      {
        heading: "typeof in type position reads a value's type",
        body: "JavaScript's `typeof` returns a runtime string. Inside a TypeScript type expression, `typeof value` extracts the static type of an existing variable or function so you never duplicate a config shape by hand.",
        code: `const defaultOptions = {
  retries: 3,
  timeoutMs: 2500,
  followRedirects: true,
};

type Options = typeof defaultOptions;

function mergeOptions(overrides: Partial<Options>): Options {
  return { ...defaultOptions, ...overrides };
}`,
      },
      {
        heading: "Indexed access types with T[K] and T[number]",
        body: "You can look up the type of a property using bracket syntax (`User[\"id\"]`), just like reading a property in JavaScript. Indexing an array or tuple type with `[number]` yields the union of its element types.",
        code: `interface Order {
  id: string;
  items: { sku: string; qty: number }[];
}

type OrderId = Order["id"];            // string
type LineItem = Order["items"][number]; // { sku: string; qty: number }

const item: LineItem = { sku: "BK-1", qty: 2 };`,
      },
      {
        heading: "as const freezes literal types without runtime wrappers",
        body: "Appending `as const` to an object or array literal marks every nested field `readonly` and stops literal widening. Combine `as const` with `typeof` and `[number]` to derive a union directly from a runtime array.",
        code: `const HTTP_METHODS = ["GET", "POST", "PUT", "DELETE"] as const;
type HttpMethod = (typeof HTTP_METHODS)[number];

function isValidMethod(value: string): value is HttpMethod {
  return (HTTP_METHODS as readonly string[]).includes(value);
}`,
        badCode: {
          code: `const METHODS = ["GET", "POST"] as const;
METHODS.push("DELETE");`,
          error: 2339,
          note: "TS2339: Property 'push' does not exist on type 'readonly [\"GET\", \"POST\"]'.",
        },
      },
    ],
    checklist: [
      "`keyof T` returns the union of keys of `T`, ideal for constraining property lookup generics.",
      "`typeof x` in a type position derives a type directly from a runtime value or function.",
      "`T[K]` looks up a property's type and `Arr[number]` extracts the element union of a tuple or array.",
      "`as const` prevents literal widening and makes nested properties `readonly` at compile time.",
    ],
    quiz: [
      {
        q: "Given `const SIZES = [\"sm\", \"md\", \"lg\"] as const`, which type expression evaluates to `\"sm\" | \"md\" | \"lg\"`?",
        choices: [
          "`keyof typeof SIZES`",
          "`(typeof SIZES)[number]`",
          "`typeof SIZES[string]`",
        ],
        answer: 1,
        why: "`typeof SIZES` is the readonly tuple `readonly [\"sm\", \"md\", \"lg\"]`, and indexing a tuple by `number` gives the union of its element types.",
      },
      {
        q: "What does `typeof` do when written inside `type Config = typeof defaultConfig`?",
        choices: [
          "Calls the JavaScript `typeof` operator and yields `\"object\"`.",
          "Extracts the static TypeScript type of `defaultConfig` without emitting runtime code.",
          "Deep-clones `defaultConfig` at runtime.",
        ],
        answer: 1,
        why: "In type position, `typeof` is a compile-time operator that reads the inferred type of an identifier.",
      },
    ],
  },
  {
    id: 9,
    title: "Utility types",
    tagline:
      "TypeScript ships twelve workhorse type transformations for objects, unions, functions, and promises. Learn what each one solves.",
    source: "https://www.typescriptlang.org/docs/handbook/utility-types.html",
    hero: `interface Task {
  id: string;
  title: string;
  done: boolean;
  notes?: string;
}

type TaskDraft = Omit<Task, "id">;
type TaskPatch = Partial<Pick<Task, "title" | "done">>;
type FrozenTask = Readonly<Task>;`,
    sections: [
      {
        heading: "Object modifiers: Partial, Required, Readonly",
        body: "`Partial<T>` makes every property optional (ideal for patch/update payloads). `Required<T>` removes `?` from every property (useful after filling defaults). `Readonly<T>` blocks reassignment to top-level properties.",
        code: `interface Settings {
  theme: "dark" | "light";
  fontSize?: number;
}

const patch: Partial<Settings> = { fontSize: 15 };
const resolved: Required<Settings> = { theme: "dark", fontSize: 14 };
const frozen: Readonly<Settings> = resolved;`,
      },
      {
        heading: "Selecting shapes: Pick, Omit, Record",
        body: "`Pick<T, K>` keeps only listed keys, `Omit<T, K>` drops them, and `Record<K, V>` constructs an object type mapping every key in union `K` to value `V`.",
        code: `interface Account {
  id: string;
  email: string;
  passwordHash: string;
}

type PublicAccount = Omit<Account, "passwordHash">;
type AccountSummary = Pick<Account, "id" | "email">;
type RolePermissions = Record<"viewer" | "editor" | "admin", readonly string[]>;

const perms: RolePermissions = {
  viewer: ["read"],
  editor: ["read", "write"],
  admin: ["read", "write", "delete"],
};`,
      },
      {
        heading: "Filtering unions: Exclude, Extract, NonNullable",
        body: "`Exclude<U, M>` removes union members assignable to `M`. `Extract<U, M>` keeps only members assignable to `M`. `NonNullable<T>` removes `null` and `undefined` from a type.",
        code: `type EventKind = "click" | "keydown" | "scroll" | "resize";
type InputEventKind = Extract<EventKind, "click" | "keydown">; // "click" | "keydown"
type PassiveEventKind = Exclude<EventKind, InputEventKind>;    // "scroll" | "resize"

type MaybeName = string | null | undefined;
type DefiniteName = NonNullable<MaybeName>;                    // string

const e: PassiveEventKind = "scroll";
const n: DefiniteName = "Ada";`,
      },
      {
        heading: "Introspecting functions and promises: ReturnType, Parameters, Awaited",
        body: "`ReturnType<F>` and `Parameters<F>` inspect an existing function's signature without duplicating its types. `Awaited<T>` unwraps nested `Promise` types just like `await` does at runtime.",
        code: `async function fetchProfile(userId: string, includeRoles: boolean) {
  return { userId, includeRoles, active: true };
}

type FetchArgs = Parameters<typeof fetchProfile>; // [userId: string, includeRoles: boolean]
type FetchPromise = ReturnType<typeof fetchProfile>;
type Profile = Awaited<FetchPromise>;             // { userId: string; includeRoles: boolean; active: boolean }

const sample: Profile = { userId: "u1", includeRoles: true, active: true };`,
      },
    ],
    checklist: [
      "Use `Partial`, `Required`, and `Readonly` to transform optionality and mutability of an object type.",
      "Use `Pick` and `Omit` to derive DTOs and patches from a canonical domain interface.",
      "Use `Record<UnionKeys, Value>` to guarantee exhaustive key coverage across a union.",
      "Use `ReturnType`, `Parameters`, and `Awaited` to stay in sync with helper functions and async APIs.",
    ],
    quiz: [
      {
        q: "What is the key difference between `Omit<T, K>` and `Exclude<U, M>`?",
        choices: [
          "`Omit` removes keys from an object type; `Exclude` removes members from a union type.",
          "`Exclude` works only on numbers; `Omit` works only on strings.",
          "They are aliases for the exact same type.",
        ],
        answer: 0,
        why: "`Omit` operates on object properties (`Pick<T, Exclude<keyof T, K>>`), whereas `Exclude` filters a union.",
      },
      {
        q: "What does `Awaited<Promise<Promise<number>>>` evaluate to?",
        choices: ["`Promise<number>`", "`number`", "`unknown`"],
        answer: 1,
        why: "`Awaited` recursively unwraps thenables and nested Promises, matching JavaScript's `await` semantics.",
      },
    ],
  },
  {
    id: 10,
    title: "Mapped types",
    tagline:
      "Iterate over the keys of one type to construct a new object type with transformed modifiers, values, or remapped key names.",
    source: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html",
    hero: `type Flags<T> = {
  [K in keyof T]: boolean;
};

interface Features {
  darkMode: () => void;
  search: () => void;
}

const enabled: Flags<Features> = {
  darkMode: true,
  search: true,
};`,
    sections: [
      {
        heading: "Homomorphic mapped types preserve modifiers",
        body: "When a mapped type iterates over `in keyof T`, TypeScript treats it as homomorphic: it automatically preserves `readonly` and `?` modifiers from `T` unless you override them. That is how `Partial`, `Readonly`, and `Pick` are implemented in TypeScript's standard library.",
        code: `type NullableProps<T> = {
  [K in keyof T]: T[K] | null;
};

interface Config {
  readonly host: string;
  port?: number;
}

// host stays readonly and port stays optional:
const cfg: NullableProps<Config> = { host: null };`,
      },
      {
        heading: "Adding and removing modifiers with + and -",
        body: "Prefix `readonly` or `?` with `-` to strip modifiers (or `+` to add them explicitly). This lets you build mutable drafts from readonly models or concrete types from optional configs.",
        code: `type Mutable<T> = {
  -readonly [K in keyof T]: T[K];
};

type Concrete<T> = {
  [K in keyof T]-?: T[K];
};

interface FrozenUser {
  readonly id: string;
  nickname?: string;
}

const draft: Mutable<Concrete<FrozenUser>> = { id: "u1", nickname: "ada" };
draft.id = "u2";`,
      },
      {
        heading: "Key remapping with as and template literals",
        body: "Using `as NewKey` inside a mapped type lets you rename keys or filter them out by mapping unwanted keys to `never`. Combined with `Capitalize`, you can generate typed getter interfaces automatically.",
        code: `type Getters<T> = {
  [K in keyof T as \`get\${Capitalize<string & K>}\`]: () => T[K];
};

interface Person {
  name: string;
  age: number;
}

const personGetters: Getters<Person> = {
  getName: () => "Ada",
  getAge: () => 36,
};`,
      },
      {
        heading: "Recursive mapped types: building DeepPartial",
        body: "Mapped types can reference themselves to transform nested objects cleanly. Guard primitive and function types so recursion stops at leaf values.",
        code: `type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? T[K] extends (...args: never[]) => unknown
      ? T[K]
      : DeepPartial<T[K]>
    : T[K];
};

interface AppConfig {
  server: { host: string; port: number };
  debug: boolean;
}

const override: DeepPartial<AppConfig> = {
  server: { port: 8080 },
};`,
        badCode: {
          code: `type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

interface AppConfig {
  server: { host: string; port: number };
}

const bad: DeepPartial<AppConfig> = { server: { port: "8080" } };`,
          error: 2322,
          note: "TS2322: DeepPartial still enforces nested value types (string is not assignable to number).",
        },
      },
    ],
    checklist: [
      "`{ [K in keyof T]: ... }` transforms every property of `T` while preserving `readonly` and `?`.",
      "Use `-readonly` and `-?` to remove modifiers from mapped properties.",
      "Use `as` key remapping to rename keys or omit properties by mapping them to `never`.",
      "Recursive mapped types like `DeepPartial` handle nested configuration objects cleanly.",
    ],
    quiz: [
      {
        q: "How do you filter out a property `K` inside a mapped type?",
        choices: [
          "Return `undefined` as the property value.",
          "Remap the key with `as` to `never` when the key should be excluded.",
          "Write `delete K` inside the mapped type.",
        ],
        answer: 1,
        why: "Any key remapped to `never` in an `as` clause is dropped from the resulting mapped object type.",
      },
      {
        q: "What does `-readonly [K in keyof T]` do?",
        choices: [
          "Marks every property as private.",
          "Removes the `readonly` modifier from every property of `T`.",
          "Rejects any `readonly` property with a compiler error.",
        ],
        answer: 1,
        why: "The `-` prefix removes the following modifier (`readonly` or `?`) in a mapped type.",
      },
    ],
  },
  {
    id: 11,
    title: "Conditional types and infer",
    tagline:
      "Branch at the type level with T extends U ? X : Y and extract inner types with infer.",
    source: "https://www.typescriptlang.org/docs/handbook/2/conditional-types.html",
    hero: `type Flatten<T> = T extends readonly (infer Item)[] ? Item : T;

type Str = Flatten<string[]>;          // string
type Num = Flatten<readonly number[]>; // number
type Keep = Flatten<boolean>;          // boolean

const s: Str = "ok";
const n: Num = 42;`,
    sections: [
      {
        heading: "Type-level branching with extends",
        body: "A conditional type `T extends U ? X : Y` asks whether `T` is assignable to `U`. It works like a ternary expression, except it evaluates entirely inside the type checker.",
        code: `type IdLabel = { id: number };
type NameLabel = { name: string };
type LabelFor<T extends number | string> = T extends number ? IdLabel : NameLabel;

const a: LabelFor<number> = { id: 1 };
const b: LabelFor<string> = { name: "ts" };`,
      },
      {
        heading: "Distributive conditional types (and how to stop distribution)",
        body: "When `T` is a naked type parameter on the left of `extends`, a union distributes across the conditional: `ToArray<string | number>` becomes `string[] | number[]`. Wrap both sides in a tuple `[T] extends [U]` when you want to test the union as a single whole.",
        code: `type ToArray<T> = T extends unknown ? T[] : never;
type Distributed = ToArray<string | number>; // string[] | number[]

type ToArrayNonDist<T> = [T] extends [unknown] ? T[] : never;
type Combined = ToArrayNonDist<string | number>; // (string | number)[]

const d: Distributed = ["a", "b"];
const c: Combined = ["a", 1];`,
        badCode: {
          code: `type ToArray<T> = T extends unknown ? T[] : never;
const mixed: ToArray<string | number> = ["a", 1];`,
          error: 2322,
          note: "TS2322: Distributed ToArray<string | number> is string[] | number[], not (string | number)[].",
        },
      },
      {
        heading: "Extracting types with infer in return and parameter positions",
        body: "`infer R` introduces a type variable inside the `extends` clause so TypeScript can pattern-match and pull out a nested type. You can match function return types, parameter tuples, or promise payloads.",
        code: `type MyReturnType<T> = T extends (...args: never[]) => infer R ? R : never;
type FirstParam<T> = T extends (first: infer P, ...rest: never[]) => unknown ? P : never;

function createUser(email: string, admin: boolean) {
  return { email, admin, created: true };
}

type Created = MyReturnType<typeof createUser>;
type EmailArg = FirstParam<typeof createUser>; // string

const email: EmailArg = "ada@example.com";`,
      },
      {
        heading: "Recursive Unwrap with conditional types",
        body: "Conditional types can call themselves to peel off arbitrarily nested wrappers such as promises or nested arrays.",
        code: `type Unwrap<T> = T extends Promise<infer Inner>
  ? Unwrap<Inner>
  : T extends readonly (infer Item)[]
    ? Unwrap<Item>
    : T;

type Leaf = Unwrap<Promise<readonly Promise<number>[]>>; // number
const value: Leaf = 99;`,
      },
    ],
    checklist: [
      "Conditional types use `T extends U ? X : Y` to branch based on assignability.",
      "Naked type parameters distribute over unions; wrap in `[T] extends [U]` to opt out of distribution.",
      "`infer` pattern-matches inner types inside `extends` clauses without manual duplication.",
      "Standard helpers like `ReturnType`, `Parameters`, `Exclude`, and `Awaited` are built directly on conditional types.",
    ],
    quiz: [
      {
        q: "Given `type Wrap<T> = T extends unknown ? { value: T } : never`, what is `Wrap<string | number>`?",
        choices: [
          "`{ value: string | number }`",
          "`{ value: string } | { value: number }`",
          "`never`",
        ],
        answer: 1,
        why: "Because `T` is a naked type parameter, `Wrap` distributes across the union into `{ value: string } | { value: number }`.",
      },
      {
        q: "How do you prevent a conditional type from distributing over a union type parameter `T`?",
        choices: [
          "Add `readonly` before `T`.",
          "Wrap both sides in a single-element tuple: `[T] extends [U] ? X : Y`.",
          "Replace `extends` with `===`.",
        ],
        answer: 1,
        why: "Wrapping `T` in a tuple makes it non-naked, so TypeScript evaluates the union as one type.",
      },
    ],
  },
  {
    id: 12,
    title: "Template literal types",
    tagline:
      "Build and parse structured string types at compile time for event names, CSS units, and URL route parameters.",
    source: "https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html",
    hero: `type Axis = "x" | "y";
type Direction = "start" | "end";
type Anchor = \`\${Axis}-\${Direction}\`; // "x-start" | "x-end" | "y-start" | "y-end"

const edge: Anchor = "x-end";`,
    sections: [
      {
        heading: "Cartesian unions and intrinsic string helpers",
        body: "Interpolating unions into a template literal type produces every combination. TypeScript also provides four built-in string manipulators: `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`, and `Uncapitalize<S>`.",
        code: `type Method = "get" | "post";
type UpperMethod = Uppercase<Method>;         // "GET" | "POST"
type HandlerName = \`on\${Capitalize<Method>}\`; // "onGet" | "onPost"

const verb: UpperMethod = "GET";
const hook: HandlerName = "onPost";`,
      },
      {
        heading: "Event-name inference in a typed event emitter",
        body: "Combining `keyof`, template literal types, and indexed access lets an `on(\"portChanged\", cb)` listener infer the exact callback parameter type directly from the underlying state object.",
        code: `type ChangeEvent<T> = {
  on<K extends string & keyof T>(
    event: \`\${K}Changed\`,
    callback: (nextValue: T[K]) => void
  ): void;
};

interface PlayerState {
  volume: number;
  muted: boolean;
}

declare const player: ChangeEvent<PlayerState>;
// nextValue is automatically inferred as number and boolean:
function attach(p: ChangeEvent<PlayerState>) {
  p.on("volumeChanged", (v) => v.toFixed(1));
  p.on("mutedChanged", (m) => !m);
}`,
        badCode: {
          code: `type ChangeEvent<T> = {
  on<K extends string & keyof T>(
    event: \`\${K}Changed\`,
    callback: (nextValue: T[K]) => void
  ): void;
};

function attach(p: ChangeEvent<{ volume: number }>) {
  p.on("volmeChanged", (v) => v);
}`,
          error: 2345,
          note: "TS2345: '\"volmeChanged\"' is not assignable to parameter of type '\"volumeChanged\"'.",
        },
      },
      {
        heading: "Parsing URL path parameters with infer",
        body: "Template literal patterns work inside `extends` clauses too. You can recursively split a route string like `\"/users/:userId/posts/:postId\"` and extract a typed params record.",
        code: `type PathParams<Path extends string> =
  Path extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? { [K in Param | keyof PathParams<Rest>]: string }
    : Path extends \`\${string}:\${infer Param}\`
      ? { [K in Param]: string }
      : Record<string, never>;

type PostRoute = PathParams<"/users/:userId/posts/:postId">;

const params: PostRoute = {
  userId: "42",
  postId: "9",
};`,
      },
      {
        heading: "Pattern-validated string literals",
        body: "Template literals with primitive placeholders like `` `${number}px` `` or `` `https://${string}` `` validate structured strings without enumerating every value.",
        code: `type CssLength = \`\${number}px\` | \`\${number}rem\`;
type HttpsUrl = \`https://\${string}\`;

const width: CssLength = "260px";
const docs: HttpsUrl = "https://www.typescriptlang.org";`,
        badCode: {
          code: `type CssLength = \`\${number}px\` | \`\${number}rem\`;
const badWidth: CssLength = "260em";`,
          error: 2322,
          note: "TS2322: Type '\"260em\"' is not assignable to type 'CssLength'.",
        },
      },
    ],
    checklist: [
      "Template literal types expand interpolated unions into every valid string combination.",
      "Use `Uppercase`, `Lowercase`, `Capitalize`, and `Uncapitalize` to transform literal keys.",
      "Combine template literals with `keyof` and `infer` to build typed event emitters and route param parsers.",
      "Keep unions inside template literals small so the compiler does not explode into thousands of combinations.",
    ],
    quiz: [
      {
        q: "How many string literals are in `type Cell = `${'a' | 'b'}${1 | 2 | 3}``?",
        choices: ["2", "5", "6"],
        answer: 2,
        why: "Template literal interpolation computes the Cartesian product: 2 letters times 3 numbers equals 6 string literals.",
      },
      {
        q: "Does `` const url: `https://${string}` = \"http://example.com\" `` compile?",
        choices: [
          "Yes, because both are strings.",
          "No, `tsc` rejects it because the literal does not start with `https://`.",
          "Only when `strict` is enabled.",
        ],
        answer: 1,
        why: "Template literal patterns enforce prefix and suffix structure at compile time.",
      },
    ],
  },
  {
    id: 13,
    title: "Discriminated unions and state machines",
    tagline:
      "Model states with a shared literal tag so impossible combinations cannot be constructed and every branch is checked exhaustively.",
    source: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions",
    hero: `type RequestState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

function renderCount(state: RequestState<number[]>): string {
  switch (state.status) {
    case "idle": return "Not started";
    case "loading": return "Loading...";
    case "ready": return state.data.length + " items";
    case "error": return "Error: " + state.message;
  }
}`,
    sections: [
      {
        heading: "Make illegal states unrepresentable",
        body: "A bag of optional booleans (`{ loading?: boolean; data?: T; error?: string }`) permits absurd states like `loading: true` alongside both `data` and `error`. Replacing those flags with a discriminated union ensures every state carries only the fields that belong to it.",
        code: `type AuthState =
  | { kind: "anonymous" }
  | { kind: "authenticated"; userId: string; role: "member" | "admin" };

function canModerate(auth: AuthState): boolean {
  return auth.kind === "authenticated" && auth.role === "admin";
}`,
        badCode: {
          code: `type AuthState =
  | { kind: "anonymous" }
  | { kind: "authenticated"; userId: string };

const broken: AuthState = { kind: "anonymous", userId: "u1" };`,
          error: 2353,
          note: "TS2353: An anonymous state cannot carry a userId.",
        },
      },
      {
        heading: "Exhaustive switching with assertNever",
        body: "Write a small `assertNever(x: never): never` helper and call it in the `default` branch of a `switch`. If a teammate later adds a new variant to the union and forgets to update a `switch`, the compiler flags that exact `default` line immediately.",
        code: `function assertNever(value: never): never {
  throw new Error("Unhandled variant: " + JSON.stringify(value));
}

type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius * shape.radius;
    case "square":
      return shape.side * shape.side;
    default:
      return assertNever(shape);
  }
}`,
        badCode: {
          code: `function assertNever(value: never): never {
  throw new Error("Unhandled: " + String(value));
}

type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number }
  | { kind: "rect"; w: number; h: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle": return Math.PI * shape.radius * shape.radius;
    case "square": return shape.side * shape.side;
    default: return assertNever(shape);
  }
}`,
          error: 2345,
          note: "TS2345: Argument of type '{ kind: \"rect\"; w: number; h: number }' is not assignable to parameter of type 'never'.",
        },
      },
      {
        heading: "Modeling a reducer / state machine",
        body: "Pair a discriminated `State` union with a discriminated `Action` union. Transitions become pure functions where invalid transitions return the current state and every valid payload is already narrowed.",
        code: `type TimerState =
  | { status: "stopped"; elapsedMs: number }
  | { status: "running"; startedAt: number; elapsedMs: number };

type TimerAction =
  | { type: "start"; now: number }
  | { type: "stop"; now: number }
  | { type: "reset" };

function step(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case "start":
      if (state.status === "running") return state;
      return { status: "running", startedAt: action.now, elapsedMs: state.elapsedMs };
    case "stop":
      if (state.status === "stopped") return state;
      return { status: "stopped", elapsedMs: state.elapsedMs + (action.now - state.startedAt) };
    case "reset":
      return { status: "stopped", elapsedMs: 0 };
  }
}`,
      },
    ],
    checklist: [
      "Give every variant in a discriminated union the same literal tag property (such as `kind`, `type`, or `status`).",
      "Replace collections of optional booleans with a discriminated union to eliminate invalid states.",
      "Add an `assertNever` helper in `default:` so adding a new variant flags every incomplete `switch`.",
      "Model UI and workflow reducers with separate discriminated unions for `State` and `Action`.",
    ],
    quiz: [
      {
        q: "What makes a union a *discriminated* union?",
        choices: [
          "Every member is a class instance.",
          "Every member shares a common property typed with distinct literal types (like `kind: \"a\"` vs `kind: \"b\"`).",
          "Every member has the exact same number of properties.",
        ],
        answer: 1,
        why: "Checking the shared literal discriminant property narrows the entire object to its matching variant.",
      },
      {
        q: "Why does `assertNever(value: never)` catch missing `switch` cases at compile time?",
        choices: [
          "Because only an already-exhausted union narrows to `never`; any unhandled variant fails assignability to `never`.",
          "Because `never` throws a syntax error inside `switch` statements.",
          "Because TypeScript disables `default` branches unless `assertNever` is present.",
        ],
        answer: 0,
        why: "If a case is missing, the unhandled variant reaches `default:` and cannot be passed to a `never` parameter (TS2345).",
      },
    ],
  },
  {
    id: 14,
    title: "unknown, never, satisfies, and tsconfig strictness",
    tagline:
      "Handle untyped boundaries safely with unknown, validate literals with satisfies, know when a cast is earned, and lock down tsconfig.",
    source: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html",
    hero: `type RouteMap = Record<string, { readonly path: string; readonly auth: boolean }>;

const ROUTES = {
  home: { path: "/", auth: false },
  settings: { path: "/settings", auth: true },
} as const satisfies RouteMap;

// ROUTES.settings.path keeps the literal "/settings" while verifying the RouteMap shape:
const settingsPath: "/settings" = ROUTES.settings.path;`,
    sections: [
      {
        heading: "unknown vs any vs never",
        body: "`unknown` is the type-safe top type: anything can be assigned to `unknown`, but you cannot use it until you narrow it. `any` bypasses the checker in both directions. `never` is the bottom type: nothing can be assigned to `never` (except `never`), representing functions that always throw or exhausted branches.",
        code: `function readMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Unknown error";
}

function fail(message: string): never {
  throw new Error(message);
}`,
        badCode: {
          code: `function shoutUnknown(value: unknown): string {
  return value.toUpperCase();
}`,
          error: 18046,
          note: "TS18046: 'value' is of type 'unknown'. Narrow it with typeof before calling string methods.",
        },
      },
      {
        heading: "satisfies checks a type without widening it",
        body: "Annotating `const palette: Record<string, string | number[]> = ...` widens every property to `string | number[]`, losing knowledge of which keys are strings vs tuples. `satisfies` verifies that an expression matches a contract while preserving its exact inferred type.",
        code: `type Color = string | readonly [number, number, number];

const palette = {
  brand: "#3178C6",
  rgb: [49, 120, 198] as const,
} satisfies Record<string, Color>;

// TypeScript still knows brand is string and rgb is readonly [49, 120, 198]:
const hex = palette.brand.toUpperCase();
const blueChannel = palette.rgb[2];`,
        badCode: {
          code: `type Color = string | readonly [number, number, number];

const palette = {
  brand: "#3178C6",
  broken: 42,
} satisfies Record<string, Color>;`,
          error: 2322,
          note: "TS2322: Type 'number' is not assignable to type 'Color' inside the satisfies check.",
        },
      },
      {
        heading: "When an as cast is actually earned",
        body: "Reach for narrowing, generics, or `satisfies` first. An `as` assertion is only earned when you have runtime knowledge the compiler cannot express, such as reading a DOM node you just verified or narrowing `Object.keys` on a sealed literal object. Never write `as unknown as T` to silence a real mismatch.",
        code: `// Earned: JSON.parse returns any; step down to unknown first, then validate:
interface Health {
  ok: boolean;
}

function isHealth(value: unknown): value is Health {
  return (
    typeof value === "object" &&
    value !== null &&
    "ok" in value &&
    typeof (value as { ok: unknown }).ok === "boolean"
  );
}

const parsed: unknown = JSON.parse('{"ok":true}');
const healthy = isHealth(parsed) ? parsed.ok : false;`,
      },
      {
        heading: "The four strict tsconfig flags worth turning on",
        body: "Start every project with `strict: true`, then add three extra flags that catch real bugs `strict` leaves off: `noUncheckedIndexedAccess` (array and record lookups can be `undefined`), `exactOptionalPropertyTypes` (omitted vs explicit `undefined`), and `noImplicitOverride` (subclasses must mark overridden methods with `override` so renamed base methods fail loudly).",
        code: `class BaseParser {
  parse(input: string): string {
    return input.trim();
  }
}

class UpperParser extends BaseParser {
  override parse(input: string): string {
    return super.parse(input).toUpperCase();
  }
}`,
        badCode: {
          code: `class BaseParser {
  parse(input: string): string {
    return input.trim();
  }
}

class UpperParser extends BaseParser {
  parse(input: string): string {
    return super.parse(input).toUpperCase();
  }
}`,
          error: 4114,
          note: "TS4114: With noImplicitOverride, subclass overrides must include the 'override' keyword.",
        },
      },
    ],
    checklist: [
      "Use `unknown` at untyped boundaries (`catch (err)`, `JSON.parse`) and narrow before reading properties.",
      "Use `satisfies` to validate an object literal against a contract while keeping narrow inferred types.",
      "Treat `as` assertions as a last resort backed by a runtime invariant, never a shortcut around errors.",
      "Enable `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, and `noImplicitOverride` in `tsconfig.json`.",
    ],
    quiz: [
      {
        q: "How does `const x = { a: \"hi\" } satisfies Record<string, string | number>` differ from `const x: Record<string, string | number> = { a: \"hi\" }`?",
        choices: [
          "`satisfies` checks the contract while keeping `x.a` narrowed to `string`; the annotation widens `x.a` to `string | number`.",
          "`satisfies` checks the contract at runtime in JavaScript.",
          "They produce the exact same inferred type for `x`.",
        ],
        answer: 0,
        why: "`satisfies` validates assignability without changing the inferred type of the expression.",
      },
      {
        q: "What bug does `noImplicitOverride: true` prevent?",
        choices: [
          "Calling an array index that might be out of bounds.",
          "Accidentally shadowing or silently detaching a subclass method when a base class method is renamed.",
          "Assigning `undefined` to an optional property.",
        ],
        answer: 1,
        why: "Requiring `override` ensures subclass overrides stay linked to a real method on the base class.",
      },
    ],
  },
];
