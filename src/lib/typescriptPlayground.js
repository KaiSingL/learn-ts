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
// the same text inside a string literal is just a string.
export function findForbiddenDirectives(code) {
  const found = [];
  const text = String(code);
  let index = 0;
  let line = 1;
  function scanComment(comment, commentLine) {
    const match = comment.match(/@ts-(nocheck|ignore|expect-error)\b/);
    if (match) found.push({ directive: "@ts-" + match[1], line: commentLine });
  }
  while (index < text.length) {
    const char = text[index];
    const next = text[index + 1] || "";
    if (char === "\n") {
      line += 1;
      index += 1;
    } else if (char === "/" && next === "/") {
      const end = text.indexOf("\n", index);
      const stop = end === -1 ? text.length : end;
      scanComment(text.slice(index, stop), line);
      index = stop;
    } else if (char === "/" && next === "*") {
      const end = text.indexOf("*/", index + 2);
      const stop = end === -1 ? text.length : end + 2;
      const comment = text.slice(index, stop);
      scanComment(comment, line);
      line += comment.split("\n").length - 1;
      index = stop;
    } else if (char === '"' || char === "'" || char === "`") {
      // Skip a string or template literal so directive-shaped text inside
      // it is not mistaken for a comment. Template expressions are not
      // entered; a comment inside ${...} holding a directive would be
      // missed here, but it also cannot suppress a diagnostic there.
      index += 1;
      while (index < text.length && text[index] !== char) {
        if (text[index] === "\\") index += 1;
        else if (text[index] === "\n") line += 1;
        index += 1;
      }
      index += 1;
    } else {
      index += 1;
    }
  }
  return found;
}

export function forbiddenDirectiveDiagnostics(code) {
  return findForbiddenDirectives(code).map(function (entry) {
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
  const forbidden = forbiddenDirectiveDiagnostics(code);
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
  const forbidden = forbiddenDirectiveDiagnostics(code);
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
  // the explanation arrives even when the CDN is unreachable.
  const forbidden = forbiddenDirectiveDiagnostics(code);
  if (forbidden.length > 0) {
    return { ok: false, stage: "directive", diagnostics: forbidden, lines: [], emitted: null };
  }
  const [ts, libs] = await Promise.all([loadTypeScript(), loadTypeScriptLibs()]);
  return checkWithCompiler(ts, libs, code, checkCode);
}
