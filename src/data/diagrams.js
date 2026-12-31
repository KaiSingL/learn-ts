// Every diagram is Mermaid source rendered by Pele. One per lesson,
// attached to the concept step where the relationship is spatial.
export const DIAGRAMS = {
  1: { conceptIndex: 0, caption: "Types guide the checker, then disappear before JavaScript runs.", source: `flowchart LR\n  A["TypeScript source<br/>annotations and interfaces"] --> B["tsc checks<br/>before emit"]\n  B --> C["Plain JavaScript<br/>types erased"]\n  C --> D["Runtime<br/>no type guards added"]` },
  2: { conceptIndex: 1, caption: "const keeps the literal, let widens to the primitive.", source: `flowchart LR\n  A["const method = GET"] --> B["type: GET literal"]\n  C["let method = GET"] --> D["type: string"]\n  B --> E["fits GET or POST union"]\n  D -. "too wide" .-> E` },
  3: { conceptIndex: 0, caption: "A guard splits one union into the branch types you can use.", source: `flowchart LR\n  A["id: string or number"] --> B{"typeof id is string"}\n  B --> C["string branch<br/>trim and uppercase"]\n  B --> D["number branch<br/>toFixed"]` },
  4: { conceptIndex: 0, caption: "Optional means the key may be absent, which is not explicit undefined.", source: `flowchart TB\n  A["User shape"] --> B["id: required"]\n  A --> C["name: required"]\n  A --> D["email: may be omitted"]\n  D -. "not the same" .-> E["email: undefined"]` },
  5: { conceptIndex: 0, caption: "A wider shape fits a narrower requirement when every required member matches.", source: `flowchart LR\n  A["Point3D<br/>x, y, z"] --> B["Point2D requirement<br/>x, y"]\n  B --> C["assignable<br/>extra z allowed"]` },
  6: { conceptIndex: 1, caption: "Contextual typing flows from the known signature into the callback.", source: `flowchart LR\n  A["names: string array"] --> B["map expects<br/>string to string"]\n  B --> C["callback parameter<br/>inferred string"]\n  C --> D["toUpperCase is known"]` },
  7: { conceptIndex: 0, caption: "One type parameter links the element type to the return type.", source: `flowchart LR\n  A["input: T array"] --> B["T inferred<br/>from the call"]\n  B --> C["return: T or undefined"]\n  A -. "same T" .-> C` },
  8: { conceptIndex: 3, caption: "One runtime list derives the union, so data and type cannot drift.", source: `flowchart LR\n  A["ROLES as const<br/>viewer, editor, admin"] --> B["typeof ROLES<br/>readonly tuple"]\n  B --> C["indexed by number"]\n  C --> D["Role union"]` },
  9: { conceptIndex: 1, caption: "Utility types derive a patch shape from the canonical Task type.", source: `flowchart LR\n  A["Task<br/>id, title, done"] --> B["Omit id"]\n  B --> C["Partial"]\n  C --> D["TaskPatch<br/>title or done optional"]` },
  10: { conceptIndex: 0, caption: "A mapped type keeps the keys and replaces each value type.", source: `flowchart LR\n  A["Features keys<br/>search, darkMode"] --> B["mapped over keyof T"]\n  B --> C["same keys"]\n  C --> D["boolean values"]` },
  11: { conceptIndex: 1, caption: "A naked type parameter distributes a union through the conditional.", source: `flowchart LR\n  A["string array or number array"] --> B["conditional runs<br/>per member"]\n  B --> C["infer string"]\n  B --> D["infer number"]\n  C --> E["string or number"]\n  D --> E` },
  12: { conceptIndex: 0, caption: "Interpolated unions expand into every valid combination.", source: `flowchart LR\n  A["x or y"] --> C["template literal type"]\n  B["start or end"] --> C\n  C --> D["x-start, x-end<br/>y-start, y-end"]` },
  13: { conceptIndex: 0, caption: "Each state carries only its own fields, so illegal combinations cannot be built.", source: `flowchart TB\n  A["Request state"] --> B["loading<br/>no data"]\n  A --> C["ready<br/>data required"]\n  A --> D["error<br/>message required"]` },
  14: { conceptIndex: 1, caption: "satisfies checks the contract while the literal type stays narrow.", source: `flowchart LR\n  A["routes literal<br/>settings path"] --> B["satisfies record shape"]\n  B --> C["checked"]\n  A --> D["literal path type kept"]\n  C --> D` },
};

export function getDiagram(lessonId, conceptIndex) {
  const diagram = DIAGRAMS[lessonId];
  if (!diagram || diagram.conceptIndex !== conceptIndex) return null;
  return diagram;
}
