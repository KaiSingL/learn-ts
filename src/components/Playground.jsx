import { useEffect, useId, useRef, useState } from "react";
import { Check, Play, RotateCcw } from "lucide-react";
import { QUIZ_RESET_EVENT } from "../lib/quizStorage.js";
import { checkExerciseCode, runExerciseCode } from "../lib/typescriptPlayground.js";

// The one code playground for the course. In embedded mode it lives inside
// the exercise step: code is visible immediately, Run and Check happen in
// place, and page-only chrome (header, presets) is hidden. There is no
// second editor, runner or checker elsewhere.
export default function Playground({
  embedded = false,
  initialCode = "",
  initialLabel = "TypeScript playground",
  initialCheckLessonId = null,
  storageKey = null,
  exercise = null,
}) {
  const effectiveStorageKey =
    storageKey ||
    (initialCheckLessonId ? "learnts.exercise." + initialCheckLessonId + ".v1" : null);
  const [code, setCode] = useState(function () {
    if (effectiveStorageKey && typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem(effectiveStorageKey);
        if (saved !== null) return saved;
      } catch (err) {}
    }
    return initialCode;
  });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(null);
  const editorId = useId();
  const editorRef = useRef(null);

  useEffect(
    function () {
      if (!effectiveStorageKey || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(effectiveStorageKey, code);
      } catch (err) {}
    },
    [code, effectiveStorageKey]
  );

  useEffect(
    function () {
      function onReset() {
        setCode(initialCode);
        setResult(null);
      }
      window.addEventListener(QUIZ_RESET_EVENT, onReset);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, onReset);
      };
    },
    [initialCode]
  );

  async function run() {
    if (busy) return;
    setBusy("run");
    setResult({ status: "running", message: "Loading the TypeScript compiler and running your code..." });
    try {
      const outcome = await runExerciseCode(code);
      setResult({
        status: outcome.ok ? "ran" : "error",
        message: outcome.ok
          ? outcome.lines.length > 0
            ? "Ran with the output below."
            : "Ran with no console output. Add a console.log to see a value."
          : "Run failed. Fix the problem below and run again.",
        lines: outcome.lines,
        diagnostics: outcome.diagnostics,
        emitted: outcome.emitted,
      });
    } catch (error) {
      setResult({
        status: "error",
        message: error && error.message ? error.message : String(error),
        lines: [],
        diagnostics: [],
        emitted: null,
      });
    } finally {
      setBusy(null);
    }
  }

  async function check() {
    if (busy || !exercise) return;
    setBusy("check");
    setResult({ status: "running", message: "Type-checking with the real TypeScript compiler..." });
    try {
      const outcome = await checkExerciseCode(code, exercise.check);
      setResult({
        status: outcome.ok ? "passed" : "error",
        message: outcome.ok
          ? "Check passed: tsc is clean under strict settings and every exercise assertion holds."
          : outcome.stage === "assert"
            ? "Types check, but a runtime assertion failed. Compare the behaviour, not only the types."
            : "Check failed: tsc reported the problems below.",
        lines: outcome.lines,
        diagnostics: outcome.diagnostics,
        emitted: outcome.emitted,
      });
    } catch (error) {
      setResult({
        status: "error",
        message: error && error.message ? error.message : String(error),
        lines: [],
        diagnostics: [],
        emitted: null,
      });
    } finally {
      setBusy(null);
    }
  }

  function resetCode() {
    if (code !== initialCode && typeof window !== "undefined") {
      const confirmed = window.confirm("Reset the editor to the exercise starter? Your current code will be replaced.");
      if (!confirmed) return;
    }
    setCode(initialCode);
    setResult(null);
    if (editorRef.current) editorRef.current.focus();
  }

  function onEditorKeyDown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      run();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const editor = event.currentTarget;
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const next = code.slice(0, start) + "  " + code.slice(end);
      setCode(next);
      requestAnimationFrame(function () {
        editor.selectionStart = start + 2;
        editor.selectionEnd = start + 2;
      });
    }
  }

  const lineCount = code.split("\n").length;
  const rows = Math.min(18, Math.max(8, lineCount + 1));
  const statusTone =
    result && result.status === "passed"
      ? "text-good"
      : result && result.status === "error"
        ? "text-danger"
        : "text-muted";

  return (
    <section aria-label={initialLabel} className="bg-card">
      {embedded ? null : (
        <div className="mb-3">
          <div className="mono text-[10px] uppercase tracking-[0.14em] text-accent">Playground</div>
          <h2 className="mt-1 text-[18px] font-semibold text-white">{initialLabel}</h2>
        </div>
      )}
      <label htmlFor={editorId} className="mono mb-2 block text-[10px] uppercase tracking-[0.14em] text-muted">
        Your TypeScript: edit, run, check
      </label>
      <textarea
        id={editorId}
        ref={editorRef}
        value={code}
        onChange={function (event) {
          setCode(event.target.value);
        }}
        onKeyDown={onEditorKeyDown}
        rows={rows}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="mono scrollbar-auto-hide w-full resize-y rounded-md border border-line bg-card px-3 py-2.5 text-[12.5px] leading-[1.75] text-ink outline-none focus:border-accent/60"
      />
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} disabled={busy !== null} className="btn btn-brand h-9 px-3.5 disabled:opacity-50">
          <Play size={13} />
          <span>{busy === "run" ? "Running..." : "Run"}</span>
        </button>
        {exercise ? (
          <button type="button" onClick={check} disabled={busy !== null} className="btn h-9 px-3.5 disabled:opacity-50">
            <Check size={13} />
            <span>{busy === "check" ? "Checking..." : "Check answer"}</span>
          </button>
        ) : null}
        <button type="button" onClick={resetCode} disabled={busy !== null} className="btn h-9 px-3.5 disabled:opacity-50">
          <RotateCcw size={13} />
          <span>Reset code</span>
        </button>
        <span className="mono text-[10px] text-muted">Ctrl or Cmd + Enter runs</span>
      </div>
      {result ? (
        <div aria-live="polite" className="mt-3 border-t border-line pt-3">
          <p className={"text-[13px] leading-[1.75] " + statusTone}>{result.message}</p>
          {result.lines && result.lines.length > 0 ? (
            <pre className="mono scrollbar-auto-hide mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words bg-card p-2 text-[12.5px] leading-[1.75] text-ink">
              {result.lines.join("\n")}
            </pre>
          ) : null}
          {result.diagnostics && result.diagnostics.length > 0 ? (
            <pre className="mono scrollbar-auto-hide mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words bg-card p-2 text-[12px] leading-[1.75] text-danger">
              {result.diagnostics.join("\n")}
            </pre>
          ) : null}
          {result.emitted ? (
            <details className="mt-2">
              <summary className="mono cursor-pointer text-[10.5px] uppercase tracking-wide text-muted hover:text-white">
                Emitted JavaScript: what actually runs
              </summary>
              <pre className="mono scrollbar-auto-hide mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words bg-card p-2 text-[12px] leading-[1.75] text-muted">
                {result.emitted}
              </pre>
            </details>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
