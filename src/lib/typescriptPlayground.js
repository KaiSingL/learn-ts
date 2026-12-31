// Real TypeScript in the browser for the embedded exercise playground.
// The compiler itself is loaded once from the CDN (the same pattern as the
// Pele diagram renderer) because bundling typescript.js would multiply the
// single-file page size. Run transpiles with ts.transpileModule and executes
// the emitted JavaScript in a sandboxed iframe. Check creates a real
// ts.Program with the official lib files fetched from the same package,
// type-checks the learner code together with the exercise assertions, and
// only then executes those assertions. Nothing is faked: if the compiler
// cannot load, Run and Check say so and can be retried.
const TS_VERSION = "5.9.3";
const TS_BASE = "https://cdn.jsdelivr.net/npm/typescript@" + TS_VERSION + "/lib/";
const TS_CDN = TS_BASE + "typescript.js";
const ENTRY_LIB = "lib.es2022.full.d.ts";

let tsLoadPromise = null;
let libLoadPromise = null;

export function loadTypeScript() {
  if (typeof window !== "undefined" && window.ts) return Promise.resolve(window.ts);
  if (!tsLoadPromise) {
    tsLoadPromise = new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = TS_CDN;
      script.async = true;
      script.onload = function () {
        if (window.ts) {
          resolve(window.ts);
        } else {
          script.remove();
          tsLoadPromise = null;
          reject(new Error("TypeScript compiler loaded without exposing window.ts."));
        }
      };
      script.onerror = function () {
        script.remove();
        tsLoadPromise = null;
        reject(new Error("Could not load the TypeScript compiler from the CDN. Check the connection and try again."));
      };
      document.head.appendChild(script);
    });
  }
  return tsLoadPromise;
}

export function loadTypeScriptLibs(fetchImpl) {
  const doFetch = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
  if (!doFetch) return Promise.reject(new Error("fetch is unavailable, so the TypeScript lib files cannot load."));
  if (!libLoadPromise) {
    libLoadPromise = (async function () {
      const libs = new Map();
      const queue = [ENTRY_LIB];
      while (queue.length > 0) {
        const name = queue.shift();
        if (libs.has(name)) continue;
        const response = await doFetch(TS_BASE + name);
        if (!response.ok) throw new Error("Could not load " + name + " (HTTP " + response.status + ").");
        const text = await response.text();
        libs.set(name, text);
        const references = text.matchAll(/\/\/\/\s*<reference\s+lib="([^"]+)"\s*\/>/g);
        for (const match of references) {
          const dependency = "lib." + match[1] + ".d.ts";
          if (!libs.has(dependency)) queue.push(dependency);
        }
      }
      return libs;
    })().catch(function (error) {
      libLoadPromise = null;
      throw error;
    });
  }
  return libLoadPromise;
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

// Direct execution, used outside the browser (tests). In the browser the
// same emitted JavaScript runs inside a sandboxed iframe instead.
export async function runJavaScriptDirect(outputText) {
  const lines = [];
  const capture = {};
  ["log", "info", "warn", "error", "debug"].forEach(function (method) {
    capture[method] = function () {
      lines.push(Array.from(arguments).map(formatConsoleValue).join(" "));
    };
  });
  const moduleObject = { exports: {} };
  try {
    const runner = new Function("console", "exports", "module", outputText);
    const returned = runner(capture, moduleObject.exports, moduleObject);
    if (returned && typeof returned.then === "function") await returned;
    await new Promise(function (resolve) {
      setTimeout(resolve, 0);
    });
    return { lines, error: null };
  } catch (error) {
    return { lines, error: error && error.message ? error.message : String(error) };
  }
}

function runJavaScriptInSandbox(outputText) {
  return new Promise(function (resolve) {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";
    iframe.setAttribute("aria-hidden", "true");
    const channel = "learnts-playground-" + Math.random().toString(36).slice(2);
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
      finish({ lines: event.data.lines || [], error: event.data.error || null });
    }
    window.addEventListener("message", onMessage);
    const harness =
      "<script>" +
      "const lines=[];" +
      "function fmt(v){if(typeof v==='string')return v;if(v===undefined)return 'undefined';" +
      "try{const j=JSON.stringify(v);return j===undefined?String(v):j;}catch(e){return String(v);}}" +
      "const capture={};['log','info','warn','error','debug'].forEach(function(m){" +
      "capture[m]=function(){lines.push(Array.from(arguments).map(fmt).join(' '));};});" +
      "window.addEventListener('message',async function(event){" +
      "if(!event.data||event.data.channel!==" + JSON.stringify(channel) + ")return;" +
      "let error=null;" +
      "try{const moduleObject={exports:{}};" +
      "const runner=new Function('console','exports','module',event.data.code);" +
      "const returned=runner(capture,moduleObject.exports,moduleObject);" +
      "if(returned&&typeof returned.then==='function')await returned;" +
      "await new Promise(function(r){setTimeout(r,0);});" +
      "}catch(e){error=e&&e.message?e.message:String(e);}" +
      "parent.postMessage({channel:" + JSON.stringify(channel) + ",lines:lines,error:error},'*');" +
      "});" +
      "<\/script>";
    iframe.srcdoc = harness;
    iframe.onload = function () {
      iframe.contentWindow.postMessage({ channel, code: outputText }, "*");
    };
    document.body.appendChild(iframe);
    setTimeout(function () {
      finish({ lines: [], error: "Run timed out after 3 seconds. Check for an infinite loop." });
    }, 3000);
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

export async function checkExerciseCode(code, checkCode) {
  const ts = await loadTypeScript();
  const libs = await loadTypeScriptLibs();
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
