const TS_KEYWORDS = new Set([
  "abstract",
  "as",
  "asserts",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "declare",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "from",
  "function",
  "get",
  "if",
  "implements",
  "import",
  "in",
  "infer",
  "instanceof",
  "interface",
  "is",
  "keyof",
  "let",
  "namespace",
  "new",
  "null",
  "override",
  "private",
  "protected",
  "public",
  "readonly",
  "return",
  "satisfies",
  "set",
  "static",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "typeof",
  "undefined",
  "unique",
  "var",
  "void",
  "while",
]);

const TS_TYPES = new Set([
  "any",
  "bigint",
  "boolean",
  "never",
  "number",
  "object",
  "string",
  "symbol",
  "unknown",
  "Array",
  "Awaited",
  "Capitalize",
  "Date",
  "Error",
  "Exclude",
  "Extract",
  "Lowercase",
  "Map",
  "NonNullable",
  "Omit",
  "Parameters",
  "Partial",
  "Pick",
  "Promise",
  "Readonly",
  "ReadonlyArray",
  "Record",
  "Required",
  "ReturnType",
  "Set",
  "Uncapitalize",
  "Uppercase",
]);

const TS_TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d[\d_]*(?:\.\d+)?n?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b|[{}()[\].,:;?+\-*/=<>!&|^~]+)/g;

function highlightTs(code) {
  const out = [];
  let last = 0;
  let match;
  TS_TOKEN_RE.lastIndex = 0;

  while ((match = TS_TOKEN_RE.exec(code)) !== null) {
    if (match.index > last) {
      out.push(code.slice(last, match.index));
    }
    const tok = match[0];
    const nextChar = code[match.index + tok.length] || "";
    let cls = null;

    if (tok.startsWith("//") || tok.startsWith("/*")) {
      cls = "tk-c";
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
      cls = "tk-s";
    } else if (/^\d/.test(tok)) {
      cls = "tk-n";
    } else if (TS_KEYWORDS.has(tok)) {
      cls = "tk-k";
    } else if (TS_TYPES.has(tok)) {
      cls = "tk-t";
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(tok)) {
      cls = "tk-t";
    } else if (/^[a-z_$][A-Za-z0-9_$]*$/.test(tok) && nextChar === "(") {
      cls = "tk-f";
    } else if (/^[{}()[\].,:;?+\-*/=<>!&|^~]+$/.test(tok)) {
      cls = "tk-p";
    }

    if (cls) {
      out.push(
        <span key={match.index} className={cls}>
          {tok}
        </span>
      );
    } else {
      out.push(tok);
    }
    last = match.index + tok.length;
  }

  if (last < code.length) {
    out.push(code.slice(last));
  }
  return out;
}

const JSON_TOKEN_RE =
  /(\/\/[^\n]*|"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?\b|[{}[\]:,])/g;

function highlightJson(code) {
  const out = [];
  let last = 0;
  let match;
  JSON_TOKEN_RE.lastIndex = 0;

  while ((match = JSON_TOKEN_RE.exec(code)) !== null) {
    if (match.index > last) {
      out.push(code.slice(last, match.index));
    }
    const tok = match[0];
    const rest = code.slice(match.index + tok.length);
    let cls = null;

    if (tok.startsWith("//")) {
      cls = "tk-c";
    } else if (tok.startsWith('"')) {
      cls = /^\s*:/.test(rest) ? "tk-t" : "tk-s";
    } else if (tok === "true" || tok === "false" || tok === "null") {
      cls = "tk-k";
    } else if (/^\d/.test(tok)) {
      cls = "tk-n";
    } else {
      cls = "tk-p";
    }

    out.push(
      <span key={match.index} className={cls}>
        {tok}
      </span>
    );
    last = match.index + tok.length;
  }

  if (last < code.length) {
    out.push(code.slice(last));
  }
  return out;
}

export function highlight(code, lang = "ts") {
  if (lang === "json") return highlightJson(code);
  return highlightTs(code);
}
