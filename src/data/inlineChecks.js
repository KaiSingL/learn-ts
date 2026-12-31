// One inline check per concept section, at the point of surprise.
// Correct choice is first before deterministic shuffling in Quiz.
function check(q, correct, wrongA, wrongB, why) {
  return { q, choices: [correct, wrongA, wrongB], answer: 0, why };
}

export const INLINE_CHECKS = {
  1: [
    check("After tsc emits JavaScript, where is interface User?", "Nowhere. It was erased.", "As a frozen object.", "As a validator function.", "Interfaces only guide checking."),
    check("What does tsc catch before the program runs?", "A misspelled property name.", "A server returning the wrong JSON shape.", "A user typing the wrong value.", "Static mistakes are caught early. Runtime data still needs validation."),
    check("Parsed JSON claims age is number but arrives as text. What protects you?", "Runtime validation in JavaScript.", "The type annotation.", "JSON.parse coercion.", "Types are gone when data arrives."),
    check("Why avoid any under strict mode?", "It turns checking off where it flows.", "It makes emit larger.", "It is slower at runtime.", "any silences the checker instead of modelling the value."),
  ],
  2: [
    check("Which type name should you write?", "string", "String", "STRING", "Lowercase names are the primitive types."),
    check("const mode = \"strict\" infers what?", "The literal \"strict\"", "string", "unknown", "A const primitive keeps its literal type."),
    check("const config = { mode: \"strict\" } infers config.mode as what?", "string", "The literal \"strict\"", "readonly string", "Object properties widen because they can be mutated."),
    check("What most needs an annotation?", "A function parameter", "A local const with a clear value", "A return expression TypeScript can infer", "Parameters have no value to infer from."),
  ],
  3: [
    check("Before narrowing string | number, which methods are allowed?", "Only operations valid on both.", "All string methods.", "All number methods.", "A union permits only shared operations until narrowed."),
    check("typeof value === \"object\" can still include what?", "null", "undefined only", "A function", "typeof null is \"object\" in JavaScript."),
    check("Which check distinguishes shapes by a property?", "\"prop\" in value", "typeof value === \"shape\"", "value is object", "The in operator narrows by property presence."),
    check("After every union member is handled, the remainder is what?", "never", "unknown", "undefined", "Exhaustion leaves the empty type."),
  ],
  4: [
    check("email?: string with exactOptionalPropertyTypes means what?", "The key may be omitted, not set to undefined.", "The key is always present.", "The value is string | null.", "Omitted and explicit undefined are distinct."),
    check("readonly on a nested object property protects what?", "Reassigning that property, not its inner fields.", "Every nested field deeply.", "Runtime mutation.", "readonly is shallow and compile-time only."),
    check("When are excess properties rejected?", "On a fresh object literal.", "On every existing variable.", "Only after JSON.parse.", "Fresh literals get typo protection."),
    check("items[0] for string[] under noUncheckedIndexedAccess is what?", "string | undefined", "string", "string | null", "The index may be out of bounds."),
  ],
  5: [
    check("Assignability in TypeScript is decided by what?", "Compatible shape", "Shared class name", "Same declaration file", "Structural typing compares members."),
    check("Extra properties on an existing variable are what?", "Allowed if required members fit.", "Always rejected.", "Stripped at runtime.", "Excess checks apply to fresh literals."),
    check("Interface composition uses what?", "extends", "A union operator", "Declaration merging only", "Interfaces extend, type aliases intersect."),
    check("Which feature belongs to interface?", "Declaration merging", "Union aliases", "Tuple aliases", "Same-name interfaces merge."),
  ],
  6: [
    check("A default parameter is what inside the body?", "Defined, not undefined.", "Always optional.", "Unknown until checked.", "Defaults fill missing arguments."),
    check("Callback parameters often need no annotation because of what?", "Contextual typing", "Implicit any", "Runtime inference", "The expected signature supplies parameter types."),
    check("A () => void callback type means what?", "Callers ignore the return value.", "The callback must return undefined in every form.", "The callback cannot be called.", "That is why a value-returning callback can be assignable."),
    check("When are overloads worth it?", "When return type depends on input shape.", "For every union parameter.", "To hide the implementation from tsc.", "Prefer a union when it says the same thing."),
  ],
  7: [
    check("A type parameter should connect what?", "At least two positions", "Only one return value", "A runtime value and a class", "Relating positions is the point of a generic."),
    check("T extends { id: string } lets you do what?", "Read id safely while keeping the exact caller type.", "Turn T into that object type.", "Check id at runtime.", "Constraints state the minimum shape."),
    check("T extends a shape in TypeScript requires what?", "A structurally compatible type", "Implementing a named interface", "Extending a class", "Generics are structural and erased."),
    check("A generic default works like what?", "A default function parameter", "A runtime fallback value", "A constraint", "Callers may omit or override it."),
  ],
  8: [
    check("keyof User produces what?", "A union of its property names", "Its property values", "A runtime array of keys", "keyof is a type-level key union."),
    check("type Config = typeof defaults does what?", "Reads the static type of defaults", "Runs typeof and returns \"object\"", "Clones defaults", "Type-position typeof emits no code."),
    check("Tuple[number] gives what?", "The union of element types", "The tuple length type", "The first element only", "Indexing by number collects elements."),
    check("as const does what?", "Keeps literals and adds readonly deeply at type level", "Freezes the value at runtime", "Makes every field optional", "It changes inference, not runtime behaviour."),
  ],
  9: [
    check("Partial<T> is ideal for what?", "A patch payload", "A required config", "A union filter", "Partial makes properties optional."),
    check("Record<\"a\" | \"b\", number> requires what?", "Both keys with number values", "Either key", "Any string key", "Record enforces exhaustive keys."),
    check("Exclude removes what?", "Union members", "Object keys", "Optional modifiers", "Omit removes keys, Exclude filters unions."),
    check("Awaited<Promise<Promise<number>>> is what?", "number", "Promise<number>", "unknown", "Awaited unwraps nested promises."),
  ],
  10: [
    check("A homomorphic mapped type preserves what by default?", "readonly and optional modifiers", "Only property names", "Runtime values", "Mapping over keyof T keeps modifiers unless changed."),
    check("-? in a mapped type does what?", "Removes optionality", "Makes a property private", "Deletes the key", "The minus prefix removes a modifier."),
    check("Remapping a key to never does what?", "Drops that property", "Makes its value never only", "Throws at runtime", "Never keys are filtered out."),
    check("Recursive mapped types need what at leaves?", "A guard for primitives and functions", "A runtime base case", "An any fallback", "Recursion must stop in the type checker."),
  ],
  11: [
    check("T extends U ? X : Y asks what?", "Whether T is assignable to U", "Whether T equals U at runtime", "Whether T inherits from U", "Conditional types branch on assignability."),
    check("A naked T over a union does what?", "Distributes over each member", "Tests the union as one whole", "Becomes never", "Wrap in a tuple to stop distribution."),
    check("infer is used to do what?", "Pattern-match and extract an inner type", "Create a runtime variable", "Force a cast", "infer names a type inside the pattern."),
    check("Recursive conditional types can peel what?", "Nested wrappers like promises", "Runtime arrays", "Class instances", "Each step matches one layer."),
  ],
  12: [
    check("Interpolating two unions produces what?", "Every combination", "Only paired positions", "Any string", "Template literal types form a Cartesian product."),
    check("Typed event names can infer callback data by combining what?", "keyof, template literals, and indexed access", "Runtime reflection", "Declaration merging", "The event name selects the payload type."),
    check("Route params can be extracted with what?", "Template patterns plus infer", "typeof at runtime", "keyof alone", "Patterns split the route string at type level."),
    check("`${number}px` accepts what?", "Structured strings like 12px", "Only the literal text", "Any string", "Primitive placeholders validate shape."),
  ],
  13: [
    check("Optional booleans for loading, data, and error allow what?", "Impossible combinations", "Only one state", "Exhaustive switches", "A discriminated union removes illegal states."),
    check("assertNever in default catches what?", "A newly added unhandled variant", "A runtime typo only", "A missing import", "The unhandled variant is not assignable to never."),
    check("A reducer pairs which unions?", "State and Action", "Props and children", "Request and response only", "Both sides narrow by their tags."),
  ],
  14: [
    check("unknown differs from any how?", "You must narrow unknown before use.", "unknown disables checking.", "unknown only accepts objects.", "unknown is the safe top type."),
    check("satisfies does what?", "Checks shape while preserving inferred literals", "Widens like an annotation", "Validates at runtime", "It verifies without replacing the type."),
    check("An as cast is earned when what?", "Runtime knowledge cannot be expressed to tsc", "An error is inconvenient", "A value came from JSON", "Narrowing and satisfies come first."),
    check("noUncheckedIndexedAccess catches what?", "Lookups that may be undefined", "Missing override keywords", "Explicit undefined optionals", "Indexed access gains undefined."),
  ],
};

export function getInlineCheck(lessonId, sectionIndex) {
  const list = INLINE_CHECKS[lessonId];
  return list ? list[sectionIndex] || null : null;
}
