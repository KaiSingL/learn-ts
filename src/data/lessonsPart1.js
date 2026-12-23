export const LESSONS_PART_1 = [
  {
    id: 1,
    title: "Types are erased",
    tagline:
      "tsc checks your program before it runs and strips every type annotation away. Nothing about your runtime changes.",
    source: "https://www.typescriptlang.org/docs/handbook/2/basic-types.html",
    hero: `// TypeScript checks this before emitting JavaScript:
function formatCents(cents: number): string {
  return "$" + (cents / 100).toFixed(2);
}

const label = formatCents(1299); // "$12.99"
// Emitted JS has no ": number" or ": string" anywhere.`,
    sections: [
      {
        heading: "Static checking, not runtime enforcement",
        body: "TypeScript is a static type checker layered on top of JavaScript. When `tsc` compiles a file, it verifies that every operation agrees with the types it knows, then erases interfaces, type aliases, and annotations to emit plain JavaScript. Types have zero runtime cost and zero runtime presence.",
        code: `interface Invoice {
  id: string;
  totalCents: number;
}

function summarize(inv: Invoice): string {
  return inv.id + ": " + inv.totalCents;
}

const line = summarize({ id: "INV-01", totalCents: 4500 });`,
      },
      {
        heading: "What types catch before execution",
        body: "Without running a single line of code, `tsc` catches typos in property names, wrong argument types, missing fields, and unhandled `null` or `undefined` values. Those bugs fail at build time instead of in a user's browser.",
        badCode: {
          code: `function greet(name: string): string {
  return "Hello, " + name.toUppperCase();
}`,
          error: 2551,
          note: "TS2551: Property 'toUppperCase' does not exist on type 'string'. Did you mean 'toUpperCase'?",
        },
      },
      {
        heading: "What types cannot stop at runtime",
        body: "Because types vanish before execution, `tsc` cannot validate data crossing a runtime boundary like `JSON.parse`, network responses, or `localStorage`. Treat external input as `unknown` and validate its shape in JavaScript before trusting it.",
        code: `function parsePort(raw: string): number {
  const data: unknown = JSON.parse(raw);
  if (typeof data === "object" && data !== null && "port" in data) {
    const port = (data as { port: unknown }).port;
    if (typeof port === "number") return port;
  }
  return 3000;
}`,
      },
      {
        heading: "Why strict mode and no any are non-negotiable",
        body: "With `strict: true`, TypeScript rejects implicit `any` parameters and forces you to handle `null` and `undefined`. Writing an explicit `any` turns the checker off for that value and lets type errors spread silently across callers.",
        code: `// Strict mode catches nullability instead of crashing at runtime:
function firstWord(input: string | null): string {
  if (input === null) return "";
  return input.trim().split(" ")[0] ?? "";
}`,
        badCode: {
          code: `function firstWordUnsafe(input: string | null): string {
  return input.trim();
}`,
          error: 18047,
          note: "TS18047: 'input' is possibly 'null' under strictNullChecks.",
        },
      },
    ],
    checklist: [
      "Every type annotation, `interface`, and `type` alias is erased before JavaScript runs.",
      "`tsc` models what your code does statically; it does not add runtime type checks.",
      "External boundaries (`JSON.parse`, `fetch`, user input) require runtime validation in JavaScript.",
      "Turn on `strict: true` and avoid `any`, because `any` disables type checking wherever it flows.",
    ],
    quiz: [
      {
        q: "What happens to an `interface User { id: number }` when `tsc` emits JavaScript?",
        choices: [
          "It compiles into a frozen prototype object used by `instanceof`.",
          "It is completely erased and leaves zero bytes in the emitted JavaScript.",
          "It turns into a runtime validator wrapped around functions that accept `User`.",
        ],
        answer: 1,
        why: "Interfaces exist only during type checking. TypeScript erases them completely during emit.",
      },
      {
        q: "An API returns `{\"age\": \"42\"}` at runtime, even though your code declares `age: number`. What does TypeScript do when that JSON arrives?",
        choices: [
          "Throws a `TypeError` automatically inside `JSON.parse`.",
          "Coerces `\"42\"` to `42` automatically.",
          "Nothing. Types are gone at runtime, so you must validate external data in JavaScript.",
        ],
        answer: 2,
        why: "Static types cannot inspect network payloads at runtime. Validate parsed data after `JSON.parse`.",
      },
    ],
  },
  {
    id: 2,
    title: "Primitives, inference and widening",
    tagline:
      "TypeScript infers most types from values. Understanding why let widens and const stays narrow saves you from redundant annotations.",
    source: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html",
    hero: `// const keeps the exact literal type; let widens to the primitive:
const method = "GET";      // type is "GET"
let retries = 3;           // type is number

function request(url: string, verb: "GET" | "POST") {
  return verb + " " + url;
}

const log = request("/health", method); // valid: "GET" matches "GET" | "POST"`,
    sections: [
      {
        heading: "The everyday primitives",
        body: "TypeScript models JavaScript's core primitives with lowercase type names: `string`, `number`, `boolean`, `bigint`, `symbol`, `undefined`, and `null`. Always write `string` and `number`, never the boxed wrapper types `String` or `Number`.",
        code: `const title: string = "Learn TS";
const count: number = 14;
const active: boolean = true;
const empty: null = null;
const missing: undefined = undefined;`,
      },
      {
        heading: "const stays narrow, let widens",
        body: "Because a `const` binding cannot be reassigned, TypeScript infers its narrowest literal type (`\"GET\"` or `200`). Because a `let` binding can change later, TypeScript widens its initial value to `string` or `number` so future assignments still fit.",
        code: `const status = 200; // inferred as literal 200
let mutableStatus = 200; // inferred as number
mutableStatus = 404;

function isOk(code: 200 | 201): boolean {
  return code === 200 || code === 201;
}

const ok = isOk(status);`,
        badCode: {
          code: `let verb = "GET"; // widened to string

function send(method: "GET" | "POST"): string {
  return method;
}

send(verb);`,
          error: 2345,
          note: "TS2345: Argument of type 'string' is not assignable to parameter of type '\"GET\" | \"POST\"'.",
        },
      },
      {
        heading: "Object properties widen even inside const",
        body: "`const` only freezes the variable binding, not the fields inside an object. TypeScript therefore widens `const req = { method: \"GET\" }` so `req.method` has type `string`, because JavaScript allows `req.method = \"POST\"` later.",
        code: `const req: { method: "GET" | "POST"; url: string } = {
  method: "GET",
  url: "/api/items",
};

function dispatch(method: "GET" | "POST", url: string): string {
  return method + " " + url;
}

const result = dispatch(req.method, req.url);`,
        badCode: {
          code: `const req = { method: "GET", url: "/api/items" };

function dispatch(method: "GET" | "POST"): string {
  return method;
}

dispatch(req.method);`,
          error: 2345,
          note: "TS2345: req.method was widened to string because object properties are mutable by default.",
        },
      },
      {
        heading: "When to annotate vs let TypeScript infer",
        body: "Annotate function parameters (TypeScript cannot guess them from thin air), public boundaries, and empty collections like `const ids: string[] = []`. Let inference handle local variables and obvious return expressions so types stay accurate when code evolves.",
        code: `const ids: string[] = [];
ids.push("a1");

function doubleAll(values: readonly number[]): number[] {
  return values.map((n) => n * 2);
}

const doubled = doubleAll([1, 2, 3]);`,
      },
    ],
    checklist: [
      "Use lowercase primitive names (`string`, `number`, `boolean`), not `String`, `Number`, or `Boolean`.",
      "`const` bindings infer literal types; `let` bindings widen to their base primitive type.",
      "Object properties widen even in a `const` object unless constrained by a type annotation or `as const`.",
      "Annotate function parameters and empty arrays; let inference handle local constants.",
    ],
    quiz: [
      {
        q: "Given `const config = { mode: \"strict\" }`, what is the inferred type of `config.mode`?",
        choices: [
          "The literal type `\"strict\"` because `config` was declared with `const`.",
          "`string`, because `config.mode` can still be mutated at runtime.",
          "`unknown`, until you annotate the object.",
        ],
        answer: 1,
        why: "`const` prevents reassigning `config`, not mutating `config.mode`, so TypeScript widens `config.mode` to `string`.",
      },
      {
        q: "Which declaration gives `port` the literal type `5182`?",
        choices: [
          "`let port = 5182;`",
          "`const port: number = 5182;`",
          "`const port = 5182;`",
        ],
        answer: 2,
        why: "An unannotated `const` initialized with a primitive literal keeps the exact literal type `5182`.",
      },
    ],
  },
  {
    id: 3,
    title: "Unions and narrowing",
    tagline:
      "A union represents a value that can be one of several types. Narrowing uses real JavaScript checks to teach tsc which branch you are in.",
    source: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
    hero: `function formatId(id: string | number): string {
  if (typeof id === "string") {
    return id.trim().toUpperCase();
  }
  return "#" + id.toFixed(0);
}

const a = formatId(" ts-03 "); // "TS-03"
const b = formatId(3);         // "#3"`,
    sections: [
      {
        heading: "Unions allow only shared operations until narrowed",
        body: "A union `A | B` means a value is either `A` or `B`. Before you narrow it, TypeScript only permits operations valid on every member of the union. Calling a `string`-only method on `string | number` is rejected.",
        badCode: {
          code: `function shout(id: string | number): string {
  return id.toUpperCase();
}`,
          error: 2339,
          note: "TS2339: Property 'toUpperCase' does not exist on type 'string | number'.",
        },
      },
      {
        heading: "typeof and truthiness guards",
        body: "`typeof` narrows primitives (`string`, `number`, `boolean`, `bigint`, `symbol`, `undefined`, `function`). Beware JavaScript's quirk: `typeof null === \"object\"`, so check `value !== null` explicitly before reading properties.",
        code: `function printAll(input: string | string[] | null): string {
  if (input === null) return "(none)";
  if (Array.isArray(input)) {
    return input.join(", ");
  }
  return input.trim();
}`,
      },
      {
        heading: "in, instanceof, and equality narrowing",
        body: "Use `\"prop\" in value` to distinguish object shapes by property presence, `value instanceof Date` for class instances, and `===` / `!==` checks to narrow two unions simultaneously.",
        code: `type Fish = { swim: () => string };
type Bird = { fly: () => string };

function move(animal: Fish | Bird): string {
  if ("swim" in animal) {
    return animal.swim();
  }
  return animal.fly();
}

function formatTime(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value.trim();
}`,
      },
      {
        heading: "Type predicates and never exhaustiveness",
        body: "When you extract a reusable check into a helper function, return a type predicate (`value is string`). After every member of a union is handled, the remaining type becomes `never`, which lets you prove no branch was missed.",
        code: `function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function labelFor(value: "small" | "large"): number {
  if (value === "small") return 12;
  if (value === "large") return 20;
  const exhaustive: never = value;
  return exhaustive;
}`,
      },
    ],
    checklist: [
      "Unions (`A | B`) restrict you to operations valid on every member until you narrow.",
      "TypeScript tracks control flow across `typeof`, `Array.isArray`, `in`, `instanceof`, and `===`.",
      "Always guard `null` separately because `typeof null` is `\"object\"` in JavaScript.",
      "Assigning an impossible fallback branch to `never` guarantees exhaustiveness if the union grows.",
    ],
    quiz: [
      {
        q: "Why does `if (typeof x === \"object\")` NOT guarantee `x` is safe to dereference when `x: { name: string } | null`?",
        choices: [
          "`typeof` is ignored by TypeScript control-flow analysis.",
          "In JavaScript `typeof null` evaluates to `\"object\"`, so `x` can still be `null`.",
          "Objects in TypeScript must be checked with `instanceof Object`.",
        ],
        answer: 1,
        why: "TypeScript faithfully models JavaScript's `typeof null === \"object\"` behavior, so `null` remains in the narrowed type.",
      },
      {
        q: "After handling `\"read\"` and `\"write\"` in a function taking `mode: \"read\" | \"write\"`, what is the type of `mode` in the final unreachable `else` block?",
        choices: ["`unknown`", "`undefined`", "`never`"],
        answer: 2,
        why: "Once every union member has been eliminated by control flow, the remaining type is the empty type `never`.",
      },
    ],
  },
  {
    id: 4,
    title: "Objects and shapes",
    tagline:
      "Describe object contracts with interfaces and type aliases, protect invariants with readonly, and understand excess property checks.",
    source: "https://www.typescriptlang.org/docs/handbook/2/objects.html",
    hero: `interface User {
  readonly id: string;
  name: string;
  email?: string;
}

function displayEmail(user: User): string {
  return user.email ?? "no email on file";
}

const text = displayEmail({ id: "u_1", name: "Ada" });`,
    sections: [
      {
        heading: "Optional properties and exactOptionalPropertyTypes",
        body: "Adding `?` marks a property as optional. With `exactOptionalPropertyTypes` enabled, `email?: string` means the key may be omitted, not explicitly set to `undefined` unless you write `email?: string | undefined`.",
        code: `interface Filter {
  query: string;
  limit?: number;
}

const f1: Filter = { query: "ts" };
const f2: Filter = { query: "ts", limit: 20 };`,
        badCode: {
          code: `interface Filter {
  query: string;
  limit?: number;
}

const f3: Filter = { query: "ts", limit: undefined };`,
          error: 2375,
          note: "TS2375: With exactOptionalPropertyTypes, 'limit?: number' forbids explicit undefined.",
        },
      },
      {
        heading: "readonly protects references, not deep nested objects",
        body: "`readonly` stops reassignment to a property at compile time. Like `const`, it is shallow: if a `readonly` property holds a mutable object, its inner fields can still change unless they are also `readonly`.",
        code: `interface Point {
  readonly x: number;
  readonly y: number;
}

function distanceFromOrigin(p: Point): number {
  return Math.hypot(p.x, p.y);
}`,
        badCode: {
          code: `interface Point {
  readonly x: number;
  readonly y: number;
}

function nudge(p: Point): void {
  p.x = p.x + 1;
}`,
          error: 2540,
          note: "TS2540: Cannot assign to 'x' because it is a read-only property.",
        },
      },
      {
        heading: "Excess property checks on fresh object literals",
        body: "When you pass a freshly written object literal directly to a typed variable or parameter, TypeScript rejects unknown properties because they are almost always typos.",
        badCode: {
          code: `interface RequestOptions {
  url: string;
  timeoutMs?: number;
}

function fetchData(opts: RequestOptions): string {
  return opts.url;
}

fetchData({ url: "/users", timoutMs: 5000 });`,
          error: 2561,
          note: "TS2561: Object literal may only specify known properties, but 'timoutMs' does not exist in type 'RequestOptions'. Did you mean to write 'timeoutMs'?",
        },
      },
      {
        heading: "Index signatures and noUncheckedIndexedAccess",
        body: "An index signature (`[key: string]: number`) describes a dictionary with dynamic keys. Under `noUncheckedIndexedAccess`, reading any indexed key or array element produces `T | undefined`, forcing you to handle missing keys.",
        code: `interface ScoreBoard {
  [player: string]: number;
}

const scores: ScoreBoard = { ada: 10, grace: 12 };
const adaScore = scores["ada"]; // number | undefined
const safeScore = adaScore ?? 0;`,
        badCode: {
          code: `const scores: Record<string, number> = { ada: 10 };
const doubled: number = scores["ada"] * 2;`,
          error: 2532,
          note: "TS2532: Object is possibly 'undefined' under noUncheckedIndexedAccess.",
        },
      },
    ],
    checklist: [
      "`readonly` blocks property reassignment at compile time without wrapping the object in `Object.freeze`.",
      "Fresh object literals trigger excess property checks to catch misspelled field names.",
      "With `exactOptionalPropertyTypes`, `prop?: T` distinguishes an omitted key from an explicit `undefined`.",
      "With `noUncheckedIndexedAccess`, indexing into a dictionary or array yields `T | undefined`.",
    ],
    quiz: [
      {
        q: "Does marking a property `readonly` prevent mutations at runtime in JavaScript?",
        choices: [
          "Yes, `tsc` emits `Object.defineProperty(..., { writable: false })`.",
          "No, `readonly` is a compile-time check only and is erased in JavaScript.",
          "Only when combined with `as const`.",
        ],
        answer: 1,
        why: "`readonly` is purely a compile-time constraint. If you need runtime immutability, call `Object.freeze`.",
      },
      {
        q: "With `noUncheckedIndexedAccess: true`, what is the type of `const first = items[0]` when `items: string[]`?",
        choices: ["`string`", "`string | undefined`", "`string | null`"],
        answer: 1,
        why: "Arrays can be empty or indexed out of bounds, so `noUncheckedIndexedAccess` includes `undefined` in every indexed lookup.",
      },
    ],
  },
  {
    id: 5,
    title: "Structural typing",
    tagline:
      "TypeScript compares types by shape, not by declaration name. Two unrelated types with compatible properties are interchangeable.",
    source: "https://www.typescriptlang.org/docs/handbook/type-compatibility.html",
    hero: `interface Point2D {
  x: number;
  y: number;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

function log2D(p: Point2D): string {
  return p.x + "," + p.y;
}

const p3: Point3D = { x: 1, y: 2, z: 3 };
const out = log2D(p3); // valid: Point3D has at least { x, y }`,
    sections: [
      {
        heading: "Shape compatibility vs nominal typing",
        body: "Languages like Java and C# are nominal: two classes with identical fields are incompatible unless one inherits from the other. TypeScript is structural: if `B` has every property `A` requires with compatible types, `B` is assignable to `A`.",
        code: `interface Named {
  name: string;
}

class Account {
  constructor(
    public id: number,
    public name: string
  ) {}
}

function greet(entity: Named): string {
  return "Hi, " + entity.name;
}

const message = greet(new Account(1, "Lin"));`,
      },
      {
        heading: "Freshness vs an existing variable",
        body: "Excess property checks only run on fresh object literals. Once an object is stored in a variable, structural typing applies: extra properties are allowed because the variable may legitimately hold a wider shape like `Point3D`.",
        code: `interface Config {
  host: string;
}

const extended = { host: "localhost", port: 5182 };

function connect(cfg: Config): string {
  return cfg.host;
}

const target = connect(extended); // valid via structural typing`,
      },
      {
        heading: "Extending shapes: interface extends vs intersection",
        body: "Interfaces compose with `extends`; type aliases compose with `&` (intersection). Prefer `interface extends` for object hierarchies because TypeScript checks conflicting property types eagerly and caches interface relationships faster.",
        code: `interface Timestamped {
  createdAt: number;
}

interface Note extends Timestamped {
  body: string;
}

type TaggedNote = Note & { tags: string[] };

const item: TaggedNote = {
  createdAt: 1700000000,
  body: "Structural typing",
  tags: ["ts"],
};`,
      },
      {
        heading: "Declaration merging: where interface and type diverge",
        body: "Two `interface` declarations with the same name in the same scope merge into one combined shape. A `type` alias cannot be re-declared, which makes `type` better for unions, tuples, and mapped types, while `interface` powers library module augmentation.",
        code: `interface HeadersMap {
  accept: string;
}

interface HeadersMap {
  authorization?: string;
}

const headers: HeadersMap = {
  accept: "application/json",
};`,
        badCode: {
          code: `type Pair = { left: number };
type Pair = { right: number };`,
          error: 2300,
          note: "TS2300: Duplicate identifier 'Pair'. Type aliases cannot declaration-merge.",
        },
      },
    ],
    checklist: [
      "Assignability is decided by compatible member shapes, not shared names or inheritance.",
      "Extra properties are permitted on variables (structural typing) and rejected on fresh object literals (typo protection).",
      "Interfaces support `extends` and declaration merging; `type` aliases support unions, tuples, and type-level transformations.",
      "Use `interface` for extensible object contracts and `type` for unions, primitives, and computed types.",
    ],
    quiz: [
      {
        q: "Why does `const p3 = { x: 1, y: 2, z: 3 }; log2D(p3)` compile while `log2D({ x: 1, y: 2, z: 3 })` fails?",
        choices: [
          "Variables automatically strip extra keys at compile time.",
          "Fresh object literals trigger excess property checks; variables follow pure structural typing.",
          "`const` objects ignore interfaces.",
        ],
        answer: 1,
        why: "TypeScript treats inline object literals as fresh so it can warn on typos, while existing variables are checked structurally.",
      },
      {
        q: "Which feature is exclusive to `interface` and unavailable to `type` aliases?",
        choices: [
          "Optional properties with `?`.",
          "Declaration merging across multiple declarations with the same name.",
          "Describing object shapes with `readonly` fields.",
        ],
        answer: 1,
        why: "Duplicate `interface` declarations merge their members; duplicate `type` names produce TS2300.",
      },
    ],
  },
  {
    id: 6,
    title: "Functions",
    tagline:
      "Type parameters, optional defaults, void callbacks, overloads, and contextual typing that lets you omit callback annotations.",
    source: "https://www.typescriptlang.org/docs/handbook/2/functions.html",
    hero: `type Mapper<T, U> = (item: T, index: number) => U;

function mapList<T, U>(items: readonly T[], fn: Mapper<T, U>): U[] {
  return items.map(fn);
}

// Contextual typing infers n as number without an annotation:
const squares = mapList([1, 2, 3], (n) => n * n);`,
    sections: [
      {
        heading: "Optional, default, and rest parameters",
        body: "A parameter with a default value is automatically optional for callers and never `undefined` inside the function body. Rest parameters collect trailing arguments into an array or tuple type.",
        code: `function pad(text: string, width = 8, fill = " "): string {
  return text.padStart(width, fill);
}

function sum(...nums: number[]): number {
  return nums.reduce((acc, n) => acc + n, 0);
}

const a = pad("42");
const b = sum(1, 2, 3, 4);`,
      },
      {
        heading: "Contextual typing: why callback params stay unannotated",
        body: "When a function expression is passed where TypeScript already knows the expected function type (such as `Array.prototype.map` or an event listener), parameter types flow inward from the call site. Annotating them manually adds noise and can hide mismatches.",
        code: `const names = ["ada", "grace", "linus"];

// n is contextually typed as string:
const upper = names.map((n) => n.toUpperCase());

// Passing a callback with fewer parameters is always valid in JS/TS:
const lengths = names.map((n) => n.length);`,
      },
      {
        heading: "void vs undefined return types",
        body: "A function typed `() => void` means callers will ignore its return value. Because of that, a callback returning a value (like `arr.push(x)` returning `number`) can still be assigned to `() => void`. A direct `function f(): void` body, however, still rejects returning a value.",
        code: `const dst: number[] = [];
const src = [1, 2, 3];

// forEach expects (value: number) => void; push returns number, which is allowed:
src.forEach((n) => dst.push(n));`,
        badCode: {
          code: `function logAndStop(msg: string): void {
  return msg.length;
}`,
          error: 2322,
          note: "TS2322: A standalone function annotated ': void' cannot return a value.",
        },
      },
      {
        heading: "Function overloads (and when a union is simpler)",
        body: "Overloads let a function promise a tighter return type for specific input combinations. Write the public overload signatures first, followed by one implementation signature that handles all of them. Prefer a single union signature whenever the return type does not depend on the input type.",
        code: `function parseValue(raw: string): number;
function parseValue(raw: string[]): number[];
function parseValue(raw: string | string[]): number | number[] {
  if (Array.isArray(raw)) {
    return raw.map((s) => Number(s));
  }
  return Number(raw);
}

const single: number = parseValue("42");
const list: number[] = parseValue(["1", "2"]);`,
      },
    ],
    checklist: [
      "Default parameters are optional at the call site and defined inside the body.",
      "Contextual typing infers callback parameter types from the surrounding signature; omit redundant annotations.",
      "A `() => void` callback type tells callers to ignore the return value, so `() => number` is assignable to it.",
      "Use overloads only when the return type varies with the argument shape; otherwise prefer unions.",
    ],
    quiz: [
      {
        q: "Why does `[1, 2, 3].forEach((n) => out.push(n))` compile even though `Array.prototype.push` returns `number`?",
        choices: [
          "`forEach` has return type `any`.",
          "A contextual `() => void` callback type allows functions whose return value will be ignored.",
          "Arrow functions implicitly drop their return value.",
        ],
        answer: 1,
        why: "In TypeScript, a function type returning `void` means the caller ignores the return value, making `() => T` assignable to `() => void`.",
      },
      {
        q: "Can callers invoke the implementation signature of an overloaded function directly?",
        choices: [
          "Yes, it acts as a fallback overload.",
          "No, callers can only match one of the listed overload signatures above it.",
          "Only when called with `undefined`.",
        ],
        answer: 1,
        why: "The implementation signature is hidden from external callers; only the overload signatures are visible.",
      },
    ],
  },
  {
    id: 7,
    title: "Generics",
    tagline:
      "Generics connect the type of an input to the type of an output without losing precision or duplicating code.",
    source: "https://www.typescriptlang.org/docs/handbook/2/generics.html",
    hero: `function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

const n = first([10, 20, 30]);       // number | undefined
const s = first(["a", "b", "c"]);    // string | undefined`,
    sections: [
      {
        heading: "Connecting inputs to outputs via inference",
        body: "A type parameter `<T>` is a placeholder that links two positions in a signature (for example, an array element type and the return type). Let TypeScript infer `T` from the arguments instead of writing `first<number>([1, 2])` manually.",
        code: `function pair<A, B>(left: A, right: B): [A, B] {
  return [left, right];
}

const entry = pair("port", 5182); // [string, number]`,
      },
      {
        heading: "Constraints with extends",
        body: "An unconstrained `T` could be anything, so you cannot read `.length` or `.id` on it. Add `extends` to state the minimum shape `T` must satisfy while preserving the caller's exact concrete type on the return value.",
        code: `function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

const longerArray = longest([1, 2], [1, 2, 3]); // number[]
const longerWord = longest("ts", "types");      // "ts" | "types"`,
        badCode: {
          code: `function getLength<T>(value: T): number {
  return value.length;
}`,
          error: 2339,
          note: "TS2339: Property 'length' does not exist on type 'T'. Constrain T with extends { length: number }.",
        },
      },
      {
        heading: "Why <T> is not a bound (comparing with Java and C#)",
        body: "In Java or C#, generics are nominal and often paired with reified or runtime-erased class hierarchies where `T extends Foo` requires implementing a named interface. In TypeScript, `<T>` is purely a structural type variable that disappears at emit: `T extends { id: string }` accepts any object with a string `id`, and a type parameter that appears only once in a signature does nothing at all and should be replaced by the constraint itself.",
        code: `// Good: T connects the input array element to the returned element:
function findById<T extends { id: string }>(
  items: readonly T[],
  id: string
): T | undefined {
  return items.find((item) => item.id === id);
}

const found = findById([{ id: "1", role: "admin" }], "1");`,
      },
      {
        heading: "Generic defaults on interfaces and type aliases",
        body: "Generic types can declare default type arguments (`= string` or `= unknown`) just like default function parameters, keeping common call sites concise while still letting callers override them.",
        code: `interface ApiResponse<TData = unknown, TError = string> {
  ok: boolean;
  data?: TData;
  error?: TError;
}

const okResp: ApiResponse<{ count: number }> = {
  ok: true,
  data: { count: 14 },
};`,
      },
    ],
    checklist: [
      "Use a type parameter only when it relates at least two places (two inputs, or input and output).",
      "Let TypeScript infer type arguments from call-site values whenever possible.",
      "Constrain `<T extends Shape>` to access properties safely while keeping the caller's exact type.",
      "TypeScript generics are structural and completely erased at runtime.",
    ],
    quiz: [
      {
        q: "When is a type parameter `<T>` on a function usually unnecessary?",
        choices: [
          "When `T` appears in both a parameter and the return type.",
          "When `T` appears only once in the entire signature and relates nothing together.",
          "When `T` has an `extends` constraint.",
        ],
        answer: 1,
        why: "The Handbook's golden rule: if a type parameter only appears once, it is not relating anything and can be replaced directly by its constraint.",
      },
      {
        q: "Given `function pickLongest<T extends { length: number }>(a: T, b: T): T`, what is the return type of `pickLongest(\"hi\", \"hello\")`?",
        choices: [
          "`{ length: number }`",
          "`string`",
          "`\"hi\" | \"hello\"`",
        ],
        answer: 2,
        why: "TypeScript infers `T` from the literal arguments as `\"hi\" | \"hello\"` (or `string` if widened) while preserving more precision than `{ length: number }`.",
      },
    ],
  },
];
