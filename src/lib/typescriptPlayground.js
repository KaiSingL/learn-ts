// Real TypeScript in the browser for the embedded exercise playground.
// The compiler itself is loaded once from a CDN (the same pattern as the
// Pele diagram renderer) because bundling typescript.js would multiply the
// single-file page size. That means Run and Check need network access the
// first time: the page shell is one file, but the compiler and its lib
// files are not inside it. Loads are time-boxed and fall back to an
// alternate CDN, lib files fetch in parallel, and a partial lib cache
// survives a failed attempt so a retry only fetches what is missing.
// Run transpiles with ts.transpileModule and executes the emitted
// JavaScript in a sandboxed iframe. Check creates a real ts.Program with
// the official lib files, type-checks the learner code together with the
// exercise assertions, and only then executes those assertions. Nothing
// is faked: if the compiler cannot load, Run and Check say so, unlock,
// and can be retried.
const TS_VERSION = "5.9.3";
export const TS_CDN_BASES = [
  "https://cdn.jsdelivr.net/npm/typescript@" + TS_VERSION + "/lib/",
  "https://unpkg.com/typescript@" + TS_VERSION + "/lib/",
];
const ENTRY_LIB = "lib.es2022.full.d.ts";
export const COMPILER_LOAD_TIMEOUT_MS = 10000;
export const LIB_FETCH_TIMEOUT_MS = 10000;
export const RUN_TIMEOUT_MS = 3000;

let tsLoadPromise = null;
let libLoadPromise = null;
// Lib files that already arrived stay cached across a failed load, so a
// retry after a flaky connection only fetches the missing remainder
// instead of starting the whole set again.
const partialLibCache = new Map();

function loadScriptOnce(src, timeoutMs) {
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    let settled = false;
    const timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      script.remove();
      reject(new Error("Timed out loading " + src + " after " + timeoutMs / 1000 + " seconds."));
    }, timeoutMs);
    script.src = src;
    script.async = true;
    script.onload = function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (window.ts) {
        resolve(window.ts);
      } else {
        script.remove();
        reject(new Error("TypeScript compiler loaded without exposing window.ts."));
      }
    };
    script.onerror = function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      script.remove();
      reject(new Error("Could not load " + src + "."));
    };
    document.head.appendChild(script);
  });
}

export function loadTypeScript() {
  if (typeof window !== "undefined" && window.ts) return Promise.resolve(window.ts);
  if (!tsLoadPromise) {
    tsLoadPromise = (async function () {
      let lastError = null;
      for (const base of TS_CDN_BASES) {
        // A timed-out script from an earlier attempt may still have
        // arrived and exposed the compiler; take it instead of refetching.
        if (typeof window !== "undefined" && window.ts) return window.ts;
        try {
          return await loadScriptOnce(base + "typescript.js", COMPILER_LOAD_TIMEOUT_MS);
        } catch (error) {
          lastError = error;
        }
      }
      throw new Error(
        "Could not load the TypeScript compiler from either CDN. Check the connection and try again." +
          (lastError ? " (" + lastError.message + ")" : "")
      );
    })().catch(function (error) {
      // Clear the cached promise so the next Run or Check retries the
      // load instead of replaying this failure forever.
      tsLoadPromise = null;
      throw error;
    });
  }
  return tsLoadPromise;
}

async function fetchLibText(doFetch, name) {
  let lastError = null;
  for (const base of TS_CDN_BASES) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timer = null;
    try {
      const request = doFetch(base + name, controller ? { signal: controller.signal } : undefined);
      const response = await Promise.race([
        request,
        new Promise(function (resolve, reject) {
          timer = setTimeout(function () {
            if (controller) controller.abort();
            reject(
              new Error(
                "Timed out loading " + name + " after " + LIB_FETCH_TIMEOUT_MS / 1000 + " seconds."
              )
            );
          }, LIB_FETCH_TIMEOUT_MS);
        }),
      ]);
      if (!response.ok) throw new Error("Could not load " + name + " (HTTP " + response.status + ").");
      return await response.text();
    } catch (error) {
      lastError = error;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastError || new Error("Could not load " + name + ".");
}

export function loadTypeScriptLibs(fetchImpl) {
  const doFetch = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
  if (!doFetch) return Promise.reject(new Error("fetch is unavailable, so the TypeScript lib files cannot load."));
  if (!libLoadPromise) {
    libLoadPromise = (async function () {
      // Breadth-first by reference level, fetching each level in
      // parallel: the entry lib references dozens of files, and fetching
      // them one by one made first Check wait on a long serial chain.
      let queue = [ENTRY_LIB];
      const queued = new Set(queue);
      while (queue.length > 0) {
        const missing = queue.filter(function (name) {
          return !partialLibCache.has(name);
        });
        const fetched = await Promise.all(
          missing.map(async function (name) {
            const text = await fetchLibText(doFetch, name);
            partialLibCache.set(name, text);
            return text;
          })
        );
        const nextQueue = [];
        const texts = fetched.concat(
          queue
            .filter(function (name) {
              return missing.indexOf(name) === -1;
            })
            .map(function (name) {
              return partialLibCache.get(name);
            })
        );
        for (const text of texts) {
          const references = text.matchAll(/\/\/\/\s*<reference\s+lib="([^"]+)"\s*\/>/g);
          for (const match of references) {
            const dependency = "lib." + match[1] + ".d.ts";
            if (!queued.has(dependency)) {
              queued.add(dependency);
              nextQueue.push(dependency);
            }
          }
        }
        queue = nextQueue;
      }
      return new Map(partialLibCache);
    })().catch(function (error) {
      // Unlock for retry; partialLibCache keeps whatever arrived.
      libLoadPromise = null;
      throw error;
    });
  }
  return libLoadPromise;
}

// Test seam: forget cached lib files so a fake-fetch test starts clean.
export function resetTypeScriptLibCache() {
  partialLibCache.clear();
  libLoadPromise = null;
}

export const PLAYGROUND_COMPILER_OPTIONS = {
  strict: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
  noImplicitOverride: true,
  noUnusedLocals: false,
  noEmit: true,
  skipLibCheck: true,
  types: [],
};

// Check must not be passable by silencing the checker. @ts-nocheck would
// suppress diagnostics for the whole combined file, exercise assertions
// included, and @ts-ignore / @ts-expect-error would hide exactly the
// errors the exercise is teaching. Reject them in learner code with a
// plain explanation instead of quietly stripping them, so the learner
// learns the directive is the problem. Only comment occurrences count:
// the same text inside a string, template literal or regular expression
// is just text.
//
// Two scanners share that rule. Before the compiler arrives from the CDN,
// a small lexer rejects directives immediately, so the explanation does
// not wait on the network. That lexer must tell a regular expression
// from division: in `const pattern = /"/; // @ts-ignore` the quote lives
// inside the regex, and a scanner that mistakes it for a string start
// swallows the directive comment and lets the cheat through. Once the
// compiler is loaded, the check runs again against the real parser:
// comment ranges from ts.createSourceFile are authoritative, because the
// parser alone knows every regex-versus-division and template boundary.
// A raw ts.createScanner pass would not do: without the parser driving
// reScanSlashToken it also reads a regex slash as division.
function scanCommentForDirectives(comment, commentLine, found) {
  const pattern = /@ts-(nocheck|ignore|expect-error)\b/g;
  let match = pattern.exec(comment);
  while (match !== null) {
    const linesBefore = comment.slice(0, match.index).split("\n").length - 1;
    found.push({ directive: "@ts-" + match[1], line: commentLine + linesBefore });
    match = pattern.exec(comment);
  }
}

function findForbiddenDirectivesWithTypeScript(ts, text) {
  const sourceFile = ts.createSourceFile("exercise.ts", text, ts.ScriptTarget.Latest, true);
  const ranges = new Map();
  function collect(node) {
    const leading = ts.getLeadingCommentRanges(text, node.getFullStart()) || [];
    const trailing = ts.getTrailingCommentRanges(text, node.end) || [];
    for (const range of leading.concat(trailing)) {
      ranges.set(range.pos + "-" + range.end, range);
    }
    for (const child of node.getChildren(sourceFile)) collect(child);
  }
  collect(sourceFile);
  const found = [];
  const sorted = Array.from(ranges.values()).sort(function (a, b) {
    return a.pos - b.pos;
  });
  for (const range of sorted) {
    const line = sourceFile.getLineAndCharacterOfPosition(range.pos).line + 1;
    scanCommentForDirectives(text.slice(range.pos, range.end), line, found);
  }
  return found;
}

// Keywords after which an expression (so a regex) may follow. Any other
// word is a value, so a slash after it is division. Declaration keywords
// are included because a slash after them cannot be division either.
const REGEX_ALLOWED_KEYWORDS = new Set([
  "await",
  "case",
  "catch",
  "class",
  "const",
  "default",
  "delete",
  "do",
  "else",
  "export",
  "extends",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "let",
  "new",
  "of",
  "return",
  "switch",
  "throw",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
]);

// Keywords whose parenthesised head is followed by a statement, so a
// slash right after the closing ")" starts that statement and may be a
// regex: `if (ready) /"/.test(label);` is not division. After any other
// ")" a slash is division. (catch and switch heads are followed by a
// block, so they are not listed.)
const CONTROL_PAREN_KEYWORDS = new Set(["for", "if", "while", "with"]);

// Previous tokens after which "{" opens an object literal (or a
// destructuring pattern) rather than a block. The distinction decides
// whether a slash after the matching "}" is division or a regex: after
// an object it is division, after a block a new statement may start with
// a regex. A colon is handled separately, since only a label or case
// colon introduces a block.
const OBJECT_BRACE_AFTER = new Set([
  "(",
  ",",
  "[",
  "?",
  "...",
  "?.",
  "=",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "**=",
  "&=",
  "|=",
  "^=",
  "<<=",
  ">>=",
  ">>>=",
  "&&=",
  "||=",
  "??=",
  "==",
  "===",
  "!=",
  "!==",
  "<",
  ">",
  "<=",
  ">=",
  "+",
  "-",
  "*",
  "/",
  "%",
  "**",
  "&",
  "|",
  "^",
  "<<",
  ">>",
  ">>>",
  "&&",
  "||",
  "??",
  "!",
  "~",
  "await",
  "case",
  "const",
  "default",
  "delete",
  "export",
  "import",
  "in",
  "instanceof",
  "let",
  "of",
  "return",
  "throw",
  "typeof",
  "var",
  "void",
  "yield",
]);

const MULTI_CHAR_PUNCTUATORS = [
  ">>>=",
  "...",
  "===",
  "!==",
  "**=",
  "<<=",
  ">>=",
  "&&=",
  "||=",
  "??=",
  ">>>",
  "<<",
  ">>",
  "**",
  "&&",
  "||",
  "??",
  "?.",
  "=>",
  "++",
  "--",
  "==",
  "!=",
  "<=",
  ">=",
  "+=",
  "-=",
  "*=",
  "%=",
  "&=",
  "|=",
  "^=",
];

function findForbiddenDirectivesWithLexer(text) {
  const found = [];
  let index = 0;
  let line = 1;
  // Whether a slash here starts a regex (true) or is division (false),
  // decided by the previous significant token, as the grammar decides.
  let regexAllowed = true;
  let previousToken = "";
  let lastColonWasLabel = false;
  let rootTernaryDepth = 0;
  // Frames: { kind: "template" } while scanning template text, and
  // { kind: "brace", ... } for every "{" including a template ${...}.
  const stack = [];
  let parenDepth = 0;
  // One entry per open "(" or "[": true only for a control head such as
  // if (...), whose closing paren is followed by a statement.
  const parenStack = [];
  // A control word after a dot is a property name (`box.if(...)`), not
  // the keyword, so its closing paren is followed by division as usual.
  let lastWordAfterDot = false;
  let braceDepth = 0;
  let asyncWasExpression = false;
  // Bodies of function and class expressions are values, so a slash
  // after their closing brace is division, unlike after a declaration
  // or a statement block. Each pending entry records the depths at its
  // keyword so only its own body brace, not a nested one, consumes it.
  const pendingValueBodies = [];

  function innermostBrace() {
    for (let i = stack.length - 1; i >= 0; i -= 1) {
      if (stack[i].kind === "brace") return stack[i];
    }
    return null;
  }

  // A hashbang line is trivia, not a regex or a comment to scan.
  if (text.startsWith("#!")) {
    const end = text.indexOf("\n");
    index = end === -1 ? text.length : end;
  }

  while (index < text.length) {
    const top = stack[stack.length - 1];
    const char = text[index];
    const next = text[index + 1] || "";

    if (top && top.kind === "template") {
      // Template text: directive-shaped text here is just text. Only an
      // unescaped backtick ends it and ${...} re-enters code, where a
      // real comment holding a directive does count.
      if (char === "\\") {
        if (next === "\n") line += 1;
        index += 2;
      } else if (char === "`") {
        stack.pop();
        index += 1;
        regexAllowed = false;
        previousToken = "template";
      } else if (char === "$" && next === "{") {
        stack.push({
          kind: "brace",
          object: false,
          regexAllowedAfter: true,
          templateSubstitution: true,
          ternaryDepth: 0,
        });
        braceDepth += 1;
        index += 2;
        regexAllowed = true;
        previousToken = "${";
      } else {
        if (char === "\n") line += 1;
        index += 1;
      }
      continue;
    }

    if (char === "\n") {
      line += 1;
      index += 1;
      continue;
    }
    if (char === " " || char === "\t" || char === "\r" || char === "\v" || char === "\f") {
      index += 1;
      continue;
    }

    if (char === "/" && next === "/") {
      const end = text.indexOf("\n", index);
      const stop = end === -1 ? text.length : end;
      scanCommentForDirectives(text.slice(index, stop), line, found);
      index = stop;
      continue;
    }
    if (char === "/" && next === "*") {
      const end = text.indexOf("*/", index + 2);
      const stop = end === -1 ? text.length : end + 2;
      const comment = text.slice(index, stop);
      scanCommentForDirectives(comment, line, found);
      line += comment.split("\n").length - 1;
      index = stop;
      continue;
    }

    if (char === '"' || char === "'") {
      index += 1;
      while (index < text.length && text[index] !== char && text[index] !== "\n") {
        if (text[index] === "\\") {
          if (text[index + 1] === "\n") line += 1;
          index += 1;
        }
        index += 1;
      }
      if (text[index] === char) index += 1;
      regexAllowed = false;
      previousToken = "string";
      continue;
    }

    if (char === "`") {
      stack.push({ kind: "template" });
      index += 1;
      continue;
    }

    if (char === "/") {
      if (next === "=") {
        index += 2;
        regexAllowed = true;
        previousToken = "/=";
        continue;
      }
      if (regexAllowed) {
        // Skip the whole regex, character classes and escapes included,
        // so quotes, backticks and slashes inside it are never mistaken
        // for string starts or comment starts.
        index += 1;
        let inClass = false;
        while (index < text.length && text[index] !== "\n") {
          const inner = text[index];
          if (inner === "\\") {
            index += 2;
            continue;
          }
          if (inner === "[") inClass = true;
          else if (inner === "]") inClass = false;
          else if (inner === "/" && !inClass) break;
          index += 1;
        }
        if (text[index] === "/") index += 1;
        while (index < text.length && /[a-zA-Z]/.test(text[index])) index += 1;
        regexAllowed = false;
        previousToken = "regex";
      } else {
        index += 1;
        regexAllowed = true;
        previousToken = "/";
      }
      continue;
    }

    const identifier = /^[$_\p{ID_Start}][$_\p{ID_Continue}\u200C\u200D]*/u.exec(text.slice(index));
    if (identifier || (char === "#" && /^[$_\p{ID_Start}]/u.test(next))) {
      const word = identifier ? identifier[0] : "#" + /^[$_\p{ID_Start}][$_\p{ID_Continue}\u200C\u200D]*/u.exec(text.slice(index + 1))[0];
      index += word.length;
      const expressionPosition =
        previousToken === "async"
          ? asyncWasExpression
          : previousToken === "=>"
            || (previousToken === ":" && !lastColonWasLabel)
            || previousToken === "${"
            || previousToken === "new"
            || previousToken === "extends"
            || (OBJECT_BRACE_AFTER.has(previousToken)
              && previousToken !== "const"
              && previousToken !== "let"
              && previousToken !== "var"
              && previousToken !== "import"
              && previousToken !== "export"
              && previousToken !== "default");
      lastWordAfterDot = previousToken === "." || previousToken === "?.";
      if (word === "async") asyncWasExpression = expressionPosition;
      if ((word === "function" || word === "class") && expressionPosition) {
        pendingValueBodies.push({ kind: word, parenDepth, braceDepth });
      }
      regexAllowed = REGEX_ALLOWED_KEYWORDS.has(word);
      previousToken = word;
      continue;
    }

    if (/[0-9]/.test(char) || (char === "." && /[0-9]/.test(next))) {
      const number = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?(?:[eE][+-]?[0-9_]+)?)n?/.exec(
        text.slice(index)
      );
      index += number[0].length;
      regexAllowed = false;
      previousToken = "number";
      continue;
    }

    let token = char;
    for (const punctuator of MULTI_CHAR_PUNCTUATORS) {
      if (text.startsWith(punctuator, index)) {
        // "a?.5:3" is a conditional with a .5 literal, not optional chaining.
        if (punctuator === "?." && /[0-9]/.test(text[index + 2] || "")) continue;
        token = punctuator;
        break;
      }
    }
    index += token.length;

    if (token === "{") {
      const object =
        OBJECT_BRACE_AFTER.has(previousToken) ||
        (previousToken === ":" && !lastColonWasLabel);
      let valueBody = false;
      for (let i = pendingValueBodies.length - 1; i >= 0; i -= 1) {
        const pending = pendingValueBodies[i];
        if (
          pending.parenDepth === parenDepth
          && pending.braceDepth === braceDepth
          && (pending.kind === "class" || previousToken === ")")
        ) {
          pendingValueBodies.splice(i, 1);
          valueBody = true;
          break;
        }
      }
      stack.push({
        kind: "brace",
        object,
        // An arrow, function-expression or class-expression body is part
        // of an expression, so a slash after it is division; after a
        // statement block a regex may start a statement.
        regexAllowedAfter: object || valueBody || previousToken === "=>" ? false : true,
        templateSubstitution: false,
        ternaryDepth: 0,
      });
      braceDepth += 1;
      regexAllowed = true;
    } else if (token === "}") {
      const frame = top && top.kind === "brace" ? stack.pop() : null;
      if (frame) braceDepth -= 1;
      if (!frame || !frame.templateSubstitution) {
        regexAllowed = frame ? frame.regexAllowedAfter : true;
      }
    } else if (token === "(" || token === "[") {
      parenDepth += 1;
      parenStack.push(
        token === "(" && CONTROL_PAREN_KEYWORDS.has(previousToken) && !lastWordAfterDot
      );
      regexAllowed = true;
    } else if (token === ")" || token === "]") {
      if (parenDepth > 0) parenDepth -= 1;
      // After a control head the next token starts a statement, where a
      // slash is a regex; after any other closing bracket it is division.
      regexAllowed = token === ")" && parenStack.pop() === true;
      if (token === "]") parenStack.pop();
    } else if (token === "++" || token === "--" || token === ".") {
      regexAllowed = false;
    } else if (token === "?") {
      const brace = innermostBrace();
      if (brace) brace.ternaryDepth += 1;
      else rootTernaryDepth += 1;
      regexAllowed = true;
    } else if (token === ":") {
      const brace = innermostBrace();
      if (brace && brace.ternaryDepth > 0) {
        brace.ternaryDepth -= 1;
        lastColonWasLabel = false;
      } else if (!brace && rootTernaryDepth > 0) {
        rootTernaryDepth -= 1;
        lastColonWasLabel = false;
      } else {
        // An object property colon introduces a value; a label or case
        // colon introduces a statement, where "{" is a block.
        lastColonWasLabel = !(brace && brace.object);
      }
      regexAllowed = true;
    } else {
      regexAllowed = true;
    }
    previousToken = token;
  }
  return found;
}

export function findForbiddenDirectives(code, ts) {
  const text = String(code);
  if (ts && typeof ts.createSourceFile === "function") {
    return findForbiddenDirectivesWithTypeScript(ts, text);
  }
  return findForbiddenDirectivesWithLexer(text);
}

export function forbiddenDirectiveDiagnostics(code, ts) {
  return findForbiddenDirectives(code, ts).map(function (entry) {
    return (
      entry.directive +
      " (line " +
      entry.line +
      ") is not allowed in Check: it silences the TypeScript checker instead of fixing the type. " +
      "Remove it and make the types agree."
    );
  });
}

export function formatDiagnostics(ts, diagnostics, userCodeLength) {
  return diagnostics.map(function (diagnostic) {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
    if (diagnostic.file && diagnostic.start !== undefined) {
      const position = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
      const where =
        userCodeLength !== undefined && diagnostic.start > userCodeLength
          ? "check assertion"
          : "line " + (position.line + 1) + ", column " + (position.character + 1);
      return "TS" + diagnostic.code + " (" + where + "): " + message;
    }
    return "TS" + diagnostic.code + ": " + message;
  });
}

export function transpileTypeScript(ts, code) {
  const result = ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      strict: true,
    },
    reportDiagnostics: true,
    fileName: "exercise.ts",
  });
  return {
    outputText: result.outputText,
    diagnostics: formatDiagnostics(ts, result.diagnostics || []),
  };
}

export function typeCheckTypeScript(ts, libs, code, checkCode) {
  const forbidden = forbiddenDirectiveDiagnostics(code, ts);
  if (forbidden.length > 0) return forbidden;
  const combined = checkCode ? code + "\n" + checkCode : code;
  const options = {
    ...PLAYGROUND_COMPILER_OPTIONS,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    moduleDetection: ts.ModuleDetectionKind.Force,
    lib: [ENTRY_LIB],
  };
  function libText(fileName) {
    const base = String(fileName).split("/").pop();
    return libs.get(base);
  }
  const host = {
    getSourceFile: function (fileName, languageVersion) {
      if (fileName === "/exercise.ts") {
        return ts.createSourceFile(fileName, combined, languageVersion, true);
      }
      const text = libText(fileName);
      if (text !== undefined) return ts.createSourceFile(fileName, text, languageVersion, true);
      return undefined;
    },
    getDefaultLibFileName: function () {
      return ENTRY_LIB;
    },
    writeFile: function () {},
    getCurrentDirectory: function () {
      return "/";
    },
    getCanonicalFileName: function (fileName) {
      return fileName;
    },
    useCaseSensitiveFileNames: function () {
      return true;
    },
    getNewLine: function () {
      return "\n";
    },
    fileExists: function (fileName) {
      return fileName === "/exercise.ts" || libText(fileName) !== undefined;
    },
    readFile: function (fileName) {
      if (fileName === "/exercise.ts") return combined;
      return libText(fileName);
    },
    getDirectories: function () {
      return [];
    },
    directoryExists: function () {
      return true;
    },
    realpath: function (fileName) {
      return fileName;
    },
  };
  const program = ts.createProgram(["/exercise.ts"], options, host);
  const sourceFile = program.getSourceFile("/exercise.ts");
  const diagnostics = ts.getPreEmitDiagnostics(program, sourceFile);
  return formatDiagnostics(ts, diagnostics, code.length);
}

export function formatConsoleValue(value) {
  if (typeof value === "string") return value;
  if (value === undefined) return "undefined";
  if (typeof value === "function") return String(value);
  try {
    const json = JSON.stringify(value);
    return json === undefined ? String(value) : json;
  } catch (err) {
    return String(value);
  }
}

export function pendingTimersMessage(timeoutMs) {
  return (
    "Stopped waiting after " +
    timeoutMs / 1000 +
    " seconds: timers were still pending (for example setInterval, or a setTimeout scheduled far ahead). " +
    "Output captured so far is shown."
  );
}

export function runTimeoutMessage(timeoutMs) {
  return (
    "Timed out after " +
    timeoutMs / 1000 +
    " seconds before the code finished, so it was stopped. Output captured so far is shown. " +
    "Check for an infinite loop or a promise that never settles."
  );
}

// Direct execution, used outside the browser (tests). In the browser the
// same emitted JavaScript runs inside a sandboxed iframe instead. Both
// paths wait for asynchronous output: pending timers are tracked, and a
// short quiet period after they drain catches promise callbacks that no
// timer was holding open. Output is never silently dropped just because
// it arrived after the synchronous body returned.
export async function runJavaScriptDirect(outputText, timeoutMs = RUN_TIMEOUT_MS) {
  const lines = [];
  const capture = {};
  ["log", "info", "warn", "error", "debug"].forEach(function (method) {
    capture[method] = function () {
      lines.push(Array.from(arguments).map(formatConsoleValue).join(" "));
    };
  });
  const moduleObject = { exports: {} };
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  const originalSetInterval = globalThis.setInterval;
  const originalClearInterval = globalThis.clearInterval;
  const pending = new Map();
  let firstAsyncError = null;
  function noteAsyncError(error) {
    if (!firstAsyncError) {
      firstAsyncError = error && error.message ? error.message : String(error);
    }
  }
  globalThis.setTimeout = function (callback, delay, ...args) {
    if (typeof callback !== "function") return originalSetTimeout(callback, delay, ...args);
    const id = originalSetTimeout(function () {
      pending.delete(id);
      try {
        callback(...args);
      } catch (error) {
        noteAsyncError(error);
      }
    }, delay);
    pending.set(id, "timeout");
    return id;
  };
  globalThis.clearTimeout = function (id) {
    pending.delete(id);
    return originalClearTimeout(id);
  };
  globalThis.setInterval = function (callback, delay, ...args) {
    if (typeof callback !== "function") return originalSetInterval(callback, delay, ...args);
    const id = originalSetInterval(function () {
      try {
        callback(...args);
      } catch (error) {
        noteAsyncError(error);
      }
    }, delay);
    pending.set(id, "interval");
    return id;
  };
  globalThis.clearInterval = function (id) {
    pending.delete(id);
    return originalClearInterval(id);
  };
  const onUnhandledRejection =
    typeof process !== "undefined" && typeof process.on === "function"
      ? function (reason) {
          noteAsyncError(reason);
        }
      : null;
  if (onUnhandledRejection) process.on("unhandledRejection", onUnhandledRejection);
  const deadline = Date.now() + timeoutMs;
  function sleep(ms) {
    return new Promise(function (resolve) {
      originalSetTimeout(resolve, ms);
    });
  }
  try {
    const runner = new Function("console", "exports", "module", outputText);
    const returned = runner(capture, moduleObject.exports, moduleObject);
    if (returned && typeof returned.then === "function") {
      const settled = await Promise.race([
        returned.then(
          function () {
            return "settled";
          },
          function (error) {
            noteAsyncError(error);
            return "settled";
          }
        ),
        sleep(Math.max(0, deadline - Date.now())).then(function () {
          return "timeout";
        }),
      ]);
      if (settled === "timeout") {
        return { lines: lines.slice(), error: runTimeoutMessage(timeoutMs) };
      }
    }
    // Wait for tracked timers, then one quiet beat for untracked promise
    // work. New output or a new timer restarts the quiet beat.
    let quietSince = null;
    let lastLineCount = lines.length;
    while (Date.now() < deadline) {
      await sleep(10);
      if (pending.size > 0 || lines.length !== lastLineCount) {
        lastLineCount = lines.length;
        quietSince = null;
        continue;
      }
      if (quietSince === null) quietSince = Date.now();
      if (Date.now() - quietSince >= 75) break;
    }
    if (pending.size > 0) {
      return { lines: lines.slice(), error: firstAsyncError || pendingTimersMessage(timeoutMs) };
    }
    return { lines: lines.slice(), error: firstAsyncError };
  } catch (error) {
    return { lines: lines.slice(), error: error && error.message ? error.message : String(error) };
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
    globalThis.setInterval = originalSetInterval;
    globalThis.clearInterval = originalClearInterval;
    if (onUnhandledRejection) process.removeListener("unhandledRejection", onUnhandledRejection);
  }
}

function runJavaScriptInSandbox(outputText) {
  return new Promise(function (resolve) {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";
    iframe.setAttribute("aria-hidden", "true");
    const channel = "learnts-playground-" + Math.random().toString(36).slice(2);
    const streamedLines = [];
    let settled = false;
    function finish(result) {
      if (settled) return;
      settled = true;
      window.removeEventListener("message", onMessage);
      iframe.remove();
      resolve(result);
    }
    function onMessage(event) {
      if (!event.data || event.data.channel !== channel) return;
      if (event.data.type === "line") {
        // Streamed as it happens, so output before an infinite loop or a
        // timeout is still shown instead of being lost with the iframe.
        streamedLines.push(event.data.line);
        return;
      }
      finish({ lines: event.data.lines || streamedLines, error: event.data.error || null });
    }
    window.addEventListener("message", onMessage);
    const waitMs = RUN_TIMEOUT_MS - 500;
    const harness =
      "<script>" +
      "const lines=[];let firstError=null;" +
      "function noteError(e){if(!firstError)firstError=e&&e.message?e.message:String(e);}" +
      "window.addEventListener('error',function(event){noteError(event.error||event.message);});" +
      "window.addEventListener('unhandledrejection',function(event){noteError(event.reason);});" +
      "function fmt(v){if(typeof v==='string')return v;if(v===undefined)return 'undefined';" +
      "try{const j=JSON.stringify(v);return j===undefined?String(v):j;}catch(e){return String(v);}}" +
      "const capture={};['log','info','warn','error','debug'].forEach(function(m){" +
      "capture[m]=function(){const line=Array.from(arguments).map(fmt).join(' ');lines.push(line);" +
      "parent.postMessage({channel:" + JSON.stringify(channel) + ",type:'line',line:line},'*');};});" +
      "const origSetTimeout=window.setTimeout.bind(window);" +
      "const origClearTimeout=window.clearTimeout.bind(window);" +
      "const origSetInterval=window.setInterval.bind(window);" +
      "const origClearInterval=window.clearInterval.bind(window);" +
      "const pending=new Map();" +
      "window.setTimeout=function(callback,delay){const args=Array.prototype.slice.call(arguments,2);" +
      "if(typeof callback!=='function')return origSetTimeout.apply(null,[callback,delay].concat(args));" +
      "const id=origSetTimeout(function(){pending.delete(id);try{callback.apply(null,args);}catch(e){noteError(e);}},delay);" +
      "pending.set(id,'timeout');return id;};" +
      "window.clearTimeout=function(id){pending.delete(id);return origClearTimeout(id);};" +
      "window.setInterval=function(callback,delay){const args=Array.prototype.slice.call(arguments,2);" +
      "if(typeof callback!=='function')return origSetInterval.apply(null,[callback,delay].concat(args));" +
      "const id=origSetInterval(function(){try{callback.apply(null,args);}catch(e){noteError(e);}},delay);" +
      "pending.set(id,'interval');return id;};" +
      "window.clearInterval=function(id){pending.delete(id);return origClearInterval(id);};" +
      "function sleep(ms){return new Promise(function(r){origSetTimeout(r,ms);});}" +
      "window.addEventListener('message',async function(event){" +
      "if(!event.data||event.data.channel!==" + JSON.stringify(channel) + ")return;" +
      "const deadline=Date.now()+" + waitMs + ";" +
      "try{const moduleObject={exports:{}};" +
      "const runner=new Function('console','exports','module',event.data.code);" +
      "const returned=runner(capture,moduleObject.exports,moduleObject);" +
      "if(returned&&typeof returned.then==='function'){" +
      "const outcome=await Promise.race([returned.then(function(){return 'settled';},function(e){noteError(e);return 'settled';})," +
      "sleep(Math.max(0,deadline-Date.now())).then(function(){return 'timeout';})]);" +
      "if(outcome==='timeout'&&!firstError)firstError=" + JSON.stringify(runTimeoutMessage(RUN_TIMEOUT_MS)) + ";" +
      "}" +
      "let quietSince=null;let lastCount=lines.length;" +
      "while(Date.now()<deadline&&!firstError){" +
      "await sleep(10);" +
      "if(pending.size>0||lines.length!==lastCount){lastCount=lines.length;quietSince=null;continue;}" +
      "if(quietSince===null)quietSince=Date.now();" +
      "if(Date.now()-quietSince>=75)break;" +
      "}" +
      "if(pending.size>0&&!firstError)firstError=" + JSON.stringify(pendingTimersMessage(RUN_TIMEOUT_MS)) + ";" +
      "}catch(e){noteError(e);}" +
      "parent.postMessage({channel:" + JSON.stringify(channel) + ",type:'done',lines:lines,error:firstError},'*');" +
      "});" +
      "<\/script>";
    iframe.srcdoc = harness;
    iframe.onload = function () {
      iframe.contentWindow.postMessage({ channel, code: outputText }, "*");
    };
    document.body.appendChild(iframe);
    setTimeout(function () {
      finish({ lines: streamedLines.slice(), error: runTimeoutMessage(RUN_TIMEOUT_MS) });
    }, RUN_TIMEOUT_MS);
  });
}

export async function executeEmittedJavaScript(outputText) {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return runJavaScriptDirect(outputText);
  }
  return runJavaScriptInSandbox(outputText);
}

export async function runExerciseCode(code) {
  const ts = await loadTypeScript();
  const transpiled = transpileTypeScript(ts, code);
  if (transpiled.diagnostics.length > 0) {
    return { ok: false, stage: "transpile", diagnostics: transpiled.diagnostics, lines: [], emitted: transpiled.outputText };
  }
  const executed = await executeEmittedJavaScript(transpiled.outputText);
  return {
    ok: !executed.error,
    stage: "run",
    diagnostics: executed.error ? [executed.error] : [],
    lines: executed.lines,
    emitted: transpiled.outputText,
  };
}

// The Check pipeline with the compiler and libs supplied, so tests can
// run every starter and solution through the exact code path the page
// uses, without a CDN.
export async function checkWithCompiler(ts, libs, code, checkCode) {
  // The compiler is here, so its parser comment ranges decide: this
  // recheck catches anything the pre-CDN lexer could not classify.
  const forbidden = forbiddenDirectiveDiagnostics(code, ts);
  if (forbidden.length > 0) {
    return { ok: false, stage: "directive", diagnostics: forbidden, lines: [], emitted: null };
  }
  const diagnostics = typeCheckTypeScript(ts, libs, code, checkCode);
  if (diagnostics.length > 0) {
    return { ok: false, stage: "typecheck", diagnostics, lines: [], emitted: null };
  }
  const combined = checkCode ? code + "\n" + checkCode : code;
  const transpiled = transpileTypeScript(ts, combined);
  const executed = await executeEmittedJavaScript(transpiled.outputText);
  return {
    ok: !executed.error,
    stage: executed.error ? "assert" : "passed",
    diagnostics: executed.error ? [executed.error] : [],
    lines: executed.lines,
    emitted: transpileTypeScript(ts, code).outputText,
  };
}

export async function checkExerciseCode(code, checkCode) {
  // Reject checker-silencing directives before touching the network, so
  // the explanation arrives even when the CDN is unreachable. The lexer
  // knows regex from division, and checkWithCompiler rechecks with the
  // real parser once the compiler has loaded.
  const forbidden = forbiddenDirectiveDiagnostics(code);
  if (forbidden.length > 0) {
    return { ok: false, stage: "directive", diagnostics: forbidden, lines: [], emitted: null };
  }
  const [ts, libs] = await Promise.all([loadTypeScript(), loadTypeScriptLibs()]);
  return checkWithCompiler(ts, libs, code, checkCode);
}
