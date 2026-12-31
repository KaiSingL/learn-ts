// Usage first: the everyday spelling a learner will meet in real code,
// before the concepts take the mechanism apart. Samples compile under tsc.
export const USAGE_PREVIEWS = {
  1: { text: "You annotate a function you write every day. The editor catches a wrong call while you type, and the shipped JavaScript stays plain.", code: `function formatPrice(cents: number): string {\n  return "$" + (cents / 100).toFixed(2);\n}\nconst label = formatPrice(1299);` },
  2: { text: "You pass a method name to a request helper. A const keeps the exact literal the helper expects, with no annotation needed.", code: `const method = "GET";\nfunction request(url: string, verb: "GET" | "POST"): string {\n  return verb + " " + url;\n}\nconst line = request("/health", method);` },
  3: { text: "An API id arrives as text or a number. You check it the normal JavaScript way, and each branch gets the right methods.", code: `function formatId(id: string | number): string {\n  if (typeof id === "string") return id.trim().toUpperCase();\n  return "#" + id.toFixed(0);\n}` },
  4: { text: "You describe the user object your UI receives, including a field that may be missing, then read it safely.", code: `interface User { readonly id: string; name: string; email?: string }\nfunction contact(user: User): string {\n  return user.email ?? user.name;\n}` },
  5: { text: "You hand a richer object to a helper that only needs part of it. No shared base class or registration step is needed.", code: `interface Named { name: string }\nconst account = { name: "Ada", plan: "pro", seats: 4 };\nfunction greet(value: Named): string { return "Hello " + value.name; }\nconst greeting = greet(account);` },
  6: { text: "You map a list in ordinary application code. The callback parameter is inferred, so you write only the transformation.", code: `const prices = [1200, 800, 2500];\nconst labels = prices.map((cents) => "$" + (cents / 100).toFixed(2));` },
  7: { text: "You call a reusable helper with different lists. The result keeps the element type of the list you passed.", code: `function first<T>(items: readonly T[]): T | undefined { return items[0]; }\nconst firstName = first(["Ada", "Grace"]);\nconst firstScore = first([98, 87]);` },
  8: { text: "You define the allowed roles once as data, then derive the role type from that same list for forms and checks.", code: `const ROLES = ["viewer", "editor", "admin"] as const;\ntype Role = (typeof ROLES)[number];\nconst currentRole: Role = "editor";` },
  9: { text: "You build an update payload from your existing Task type instead of copying its fields into a second interface.", code: `interface Task { id: string; title: string; done: boolean }\ntype TaskPatch = Partial<Omit<Task, "id">>;\nconst patch: TaskPatch = { done: true };` },
  10: { text: "You turn a feature list into an on and off settings object with exactly the same keys.", code: `interface Features { search: boolean; darkMode: boolean }\ntype FeatureFlags = { [K in keyof Features]: boolean };\nconst flags: FeatureFlags = { search: true, darkMode: false };` },
  11: { text: "You unwrap the value inside a Promise type when a helper needs the loaded data type, not the Promise itself.", code: `type Loaded<T> = T extends Promise<infer Value> ? Value : T;\ntype User = Loaded<Promise<{ id: string }>>;\nconst user: User = { id: "u1" };` },
  12: { text: "You name layout anchors from two small choices and let the editor reject a misspelled combination.", code: `type Anchor = \`\${"top" | "bottom"}-\${"left" | "right"}\`;\nconst anchor: Anchor = "bottom-right";` },
  13: { text: "You model a screen that is loading, ready, or failed. Each state carries only the data that makes sense for it.", code: `type Screen =\n  | { status: "loading" }\n  | { status: "ready"; items: string[] }\n  | { status: "error"; message: string };\nconst screen: Screen = { status: "ready", items: ["one"] };` },
  14: { text: "You define route settings and check their shape while keeping each exact path available to the rest of the app.", code: `const routes = {\n  home: { path: "/" },\n  settings: { path: "/settings" },\n} as const satisfies Record<string, { path: string }>;\nconst settingsPath = routes.settings.path;` },
};

export function getUsagePreview(lessonId) {
  return USAGE_PREVIEWS[lessonId] || null;
}
