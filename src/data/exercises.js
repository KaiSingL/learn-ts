// One small exercise per lesson, solved in the embedded playground on the
// exercise step: edit the starter, Run it, then Check it in place. Check
// type-checks the code together with the exercise assertions in `check`
// (type-level Expect<Equal<...>> plus runtime assertions) using the real
// TypeScript compiler, so a starter that merely compiles does not pass.
// Starter, solution and solution-plus-check all pass the tsc gate, and
// starter-plus-check must fail it.
const CHECK_HELPERS = `type __Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type __Expect<T extends true> = T;
function __assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}
`;

function exercise(prompt, starter, solution, note, check) {
  return { prompt, starter, solution, note, check: CHECK_HELPERS + check };
}

export const EXERCISES = {
  1: exercise(
    "Annotate `greet` so its parameter is `string` and its return type is `string`. Run it, then Check: a number argument must be caught before runtime.",
    `function greet(name: unknown): string {\n  return "Hello " + String(name);\n}\nconsole.log(greet("Ada"));`,
    `function greet(name: string): string {\n  return "Hello " + name;\n}\nconsole.log(greet("Ada"));`,
    "Only the function body ships. The annotations exist for the checker and editor, and the emitted JavaScript shown after Run has no trace of them.",
    `type __CheckParam = __Expect<__Equal<Parameters<typeof greet>[0], string>>;\ntype __CheckReturn = __Expect<__Equal<ReturnType<typeof greet>, string>>;\n__assert(greet("Ada") === "Hello Ada", "greet should return Hello Ada");`
  ),
  2: exercise(
    "Make `method` keep the literal type `\"POST\"` so `send(method)` type-checks without changing `send`.",
    `let method = "POST";\nfunction send(verb: "GET" | "POST"): string {\n  return verb;\n}\nconsole.log(send("POST"));`,
    `const method = "POST";\nfunction send(verb: "GET" | "POST"): string {\n  return verb;\n}\nconsole.log(send(method));`,
    "const keeps the literal. A let binding widens to string, which is too wide for the union.",
    `type __CheckMethod = __Expect<__Equal<typeof method, "POST">>;\n__assert(send(method) === "POST", "send(method) should return POST");`
  ),
  3: exercise(
    "Finish `formatId`: trim text ids, and prefix number ids with `#`.",
    `function formatId(id: string | number): string {\n  return String(id);\n}\nconsole.log(formatId(" Ada "), formatId(7));`,
    `function formatId(id: string | number): string {\n  if (typeof id === "string") return id.trim();\n  return "#" + id.toFixed(0);\n}\nconsole.log(formatId(" Ada "), formatId(7));`,
    "The typeof guard gives each branch its own methods: trim on string, toFixed on number.",
    `__assert(formatId(" Ada ") === "Ada", "text ids should be trimmed");\n__assert(formatId(7) === "#7", "number ids should get a # prefix");`
  ),
  4: exercise(
    "Model a product with a `readonly sku`, a `name`, and an optional `note`. Keep `noteOf` reading the note safely.",
    `interface Product {\n  sku: string;\n  name: string;\n  note?: string;\n}\nfunction noteOf(product: Product): string {\n  return product.note ?? "No note";\n}\nconsole.log(noteOf({ sku: "p1", name: "Pen" }));`,
    `interface Product {\n  readonly sku: string;\n  name: string;\n  note?: string;\n}\nfunction noteOf(product: Product): string {\n  return product.note ?? "No note";\n}\nconsole.log(noteOf({ sku: "p1", name: "Pen" }));`,
    "Optional means the key may be absent, so the read needs a fallback. readonly blocks reassigning sku at compile time.",
    `type __IsReadonly<T, K extends keyof T> = (<G>() => G extends { [P in K]: T[P] } ? 1 : 2) extends <G>() => G extends { readonly [P in K]: T[P] } ? 1 : 2 ? true : false;\ntype __CheckSku = __Expect<__IsReadonly<Product, "sku">>;\n__assert(noteOf({ sku: "p1", name: "Pen" }) === "No note", "missing note should fall back");\n__assert(noteOf({ sku: "p1", name: "Pen", note: "Blue" }) === "Blue", "present note should be returned");`
  ),
  5: exercise(
    "Write `greet` so it accepts anything with a `name: string`, then pass the richer `account` object to it.",
    `interface Named {\n  name: string;\n}\nconst account = { name: "Ada", plan: "pro" };\nfunction greet(value: Named): string {\n  return "Hello";\n}\nconsole.log(greet(account));`,
    `interface Named {\n  name: string;\n}\nconst account = { name: "Ada", plan: "pro" };\nfunction greet(value: Named): string {\n  return "Hello " + value.name;\n}\nconsole.log(greet(account));`,
    "An existing variable may carry extra properties. A fresh literal would be excess-checked.",
    `__assert(greet(account) === "Hello Ada", "greet should use the name");\n__assert(greet({ name: "Grace" }) === "Hello Grace", "any Named shape should fit");`
  ),
  6: exercise(
    "Map `prices` to dollar labels like `\"$1.00\"` without annotating the callback parameter.",
    `const prices = [100, 250];\nconst labels = prices.map((cents) => String(cents));\nconsole.log(labels);`,
    `const prices = [100, 250];\nconst labels = prices.map((cents) => "$" + (cents / 100).toFixed(2));\nconsole.log(labels);`,
    "Contextual typing infers cents as number from map, so toFixed is known inside the callback.",
    `type __CheckLabels = __Expect<__Equal<typeof labels, string[]>>;\n__assert(labels.join(",") === "$1.00,$2.50", "labels should be dollar amounts");`
  ),
  7: exercise(
    "Finish `last<T>` so it returns the final element, or `undefined` for an empty list.",
    `function last<T>(items: readonly T[]): T | undefined {\n  return items[0];\n}\nconsole.log(last(["Ada", "Grace"]));`,
    `function last<T>(items: readonly T[]): T | undefined {\n  return items[items.length - 1];\n}\nconsole.log(last(["Ada", "Grace"]));`,
    "T links the input element type to the return type, and indexed access keeps undefined possible.",
    `const __lastName = last(["Ada", "Grace"]);\ntype __CheckLast = __Expect<__Equal<typeof __lastName, string | undefined>>;\n__assert(__lastName === "Grace", "last should return the final element");\n__assert(last([]) === undefined, "last of empty should be undefined");`
  ),
  8: exercise(
    "Derive the `Size` union from the `SIZES` list so the data stays the single source of truth.",
    `const SIZES = ["sm", "md", "lg"] as const;\ntype Size = string;\nconst chosen: Size = "md";\nconsole.log(chosen);`,
    `const SIZES = ["sm", "md", "lg"] as const;\ntype Size = (typeof SIZES)[number];\nconst chosen: Size = "md";\nconsole.log(chosen);`,
    "as const keeps the literal elements, typeof reads the tuple type, and [number] extracts the element union.",
    `type __CheckSize = __Expect<__Equal<Size, "sm" | "md" | "lg">>;\n__assert(chosen === "md", "chosen should stay md");`
  ),
  9: exercise(
    "Derive `TaskPatch` so it can update `title` or `done`, but never `id`, and nothing in it is required.",
    `interface Task {\n  id: string;\n  title: string;\n  done: boolean;\n}\ntype TaskPatch = Partial<Task>;\nconst patch: TaskPatch = { title: "Ship it" };\nconsole.log(patch);`,
    `interface Task {\n  id: string;\n  title: string;\n  done: boolean;\n}\ntype TaskPatch = Partial<Omit<Task, "id">>;\nconst patch: TaskPatch = { title: "Ship it" };\nconsole.log(patch);`,
    "Omit removes id first, then Partial makes title and done optional.",
    `type __CheckPatch = __Expect<__Equal<TaskPatch, { title?: string; done?: boolean }>>;\n__assert(patch.title === "Ship it", "patch should keep its title");`
  ),
  10: exercise(
    "Build the mapped type `Enabled` that keeps every `Settings` key and turns each value into `boolean`.",
    `interface Settings {\n  theme: string;\n  volume: number;\n}\ntype Enabled = Record<string, boolean>;\nconst enabled: Enabled = { theme: true, volume: false };\nconsole.log(enabled);`,
    `interface Settings {\n  theme: string;\n  volume: number;\n}\ntype Enabled = { [K in keyof Settings]: boolean };\nconst enabled: Enabled = { theme: true, volume: false };\nconsole.log(enabled);`,
    "The keys come from Settings, so the toggle object cannot drift from the settings shape.",
    `type __CheckEnabled = __Expect<__Equal<Enabled, { theme: boolean; volume: boolean }>>;\n__assert(enabled.theme === true && enabled.volume === false, "enabled should keep its values");`
  ),
  11: exercise(
    "Write `Unwrap<T>` so it extracts the value type from a `Promise`, and leaves other types unchanged.",
    `type Unwrap<T> = T;\ntype Count = Unwrap<Promise<number>>;\nconst count = 3;\nconsole.log(count);`,
    `type Unwrap<T> = T extends Promise<infer Value> ? Value : T;\ntype Count = Unwrap<Promise<number>>;\nconst count: Count = 3;\nconsole.log(count);`,
    "infer names the inner type only when the pattern matches.",
    `type __CheckCount = __Expect<__Equal<Unwrap<Promise<number>>, number>>;\ntype __CheckPlain = __Expect<__Equal<Unwrap<string>, string>>;\n__assert(count === 3, "count should be 3");`
  ),
  12: exercise(
    "Create `CssSize` so it accepts values like `\"12px\"` and `\"1.5rem\"`, but not bare numbers as text.",
    `type CssSize = string;\nconst gap: CssSize = "1.5rem";\nconsole.log(gap);`,
    "type CssSize = `${number}px` | `${number}rem`;\nconst gap: CssSize = \"1.5rem\";\nconsole.log(gap);",
    "The template pattern checks structure without listing every number.",
    "type __CheckCss = __Expect<__Equal<CssSize, `${number}px` | `${number}rem`>>;\n__assert(gap === \"1.5rem\", \"gap should stay 1.5rem\");"
  ),
  13: exercise(
    "Model `State` as a discriminated union so `data` exists only in the ready state, and keep `label` working.",
    `type State =\n  | { status: "loading"; data?: string[] }\n  | { status: "ready"; data?: string[] };\nfunction label(state: State): string {\n  return state.status === "ready" ? (state.data?.length ?? 0) + " items" : "Loading";\n}\nconsole.log(label({ status: "ready", data: ["one"] }));`,
    `type State =\n  | { status: "loading" }\n  | { status: "ready"; data: string[] };\nfunction label(state: State): string {\n  return state.status === "ready" ? state.data.length + " items" : "Loading";\n}\nconsole.log(label({ status: "ready", data: ["one"] }));`,
    "The status tag narrows the union, so data is required exactly where it is read and absent where it would be a lie.",
    `type __CheckState = __Expect<__Equal<State, { status: "loading" } | { status: "ready"; data: string[] }>>;\n__assert(label({ status: "ready", data: ["one", "two"] }) === "2 items", "ready label should count items");\n__assert(label({ status: "loading" }) === "Loading", "loading label should say Loading");`
  ),
  14: exercise(
    "Add an `about` route with path `\"/about\"`, check the whole `routes` object against `Record<string, { path: string }>` with `satisfies`, and keep the literal path types.",
    `const routes = {\n  home: { path: "/" },\n} as const;\nconst homePath = routes.home.path;\nconsole.log(homePath);`,
    `const routes = {\n  home: { path: "/" },\n  about: { path: "/about" },\n} as const satisfies Record<string, { path: string }>;\nconst aboutPath = routes.about.path;\nconsole.log(aboutPath);`,
    "satisfies validates the contract and preserves the literal path type, unlike an annotation which would widen it to string.",
    `type __CheckAbout = __Expect<__Equal<typeof routes.about.path, "/about">>;\nconst __routesShape: Record<string, { path: string }> = routes;\n__assert(routes.about.path === "/about", "about route should exist");\n__assert(__routesShape.home?.path === "/", "home route should stay /");`
  ),
};

export function getExercise(lessonId) {
  return EXERCISES[lessonId] || null;
}
