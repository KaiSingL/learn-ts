import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { EXERCISES } from "../src/data/exercises.js";
import { LESSONS } from "../src/data/lessons.js";
import {
  checkExerciseCode,
  checkWithCompiler,
  findForbiddenDirectives,
  loadTypeScriptLibs,
  resetTypeScriptLibCache,
  runJavaScriptDirect,
  TS_CDN_BASES,
} from "../src/lib/typescriptPlayground.js";
import { installScrollbarAutoHide, rootIsScrollable } from "../src/lib/scrollbarAutoHide.js";

function readSource(rel) {
  return readFileSync(new URL("../" + rel, import.meta.url), "utf8");
}

function loadLocalLibs() {
  const queue = ["lib.es2022.full.d.ts"];
  const libs = new Map();
  while (queue.length > 0) {
    const name = queue.shift();
    if (libs.has(name)) continue;
    const text = readFileSync(
      new URL("../node_modules/typescript/lib/" + name, import.meta.url),
      "utf8"
    );
    libs.set(name, text);
    for (const match of text.matchAll(/\/\/\/\s*<reference\s+lib="([^"]+)"\s*\/>/g)) {
      queue.push("lib." + match[1] + ".d.ts");
    }
  }
  return libs;
}

const libs = loadLocalLibs();

describe("re-review: every starter fails Check, every solution passes", function () {
  for (const lesson of LESSONS) {
    test(
      "lesson " + lesson.id + " starter fails and solution passes the real Check pipeline",
      async function () {
        const exercise = EXERCISES[lesson.id];
        const starter = await checkWithCompiler(ts, libs, exercise.starter, exercise.check);
        expect(starter.ok).toBe(false);
        const solution = await checkWithCompiler(ts, libs, exercise.solution, exercise.check);
        expect(solution.diagnostics).toEqual([]);
        expect(solution.ok).toBe(true);
        expect(solution.stage).toBe("passed");
      },
      30000
    );
  }
});

describe("re-review: checker-silencing directives cannot pass Check", function () {
  const exercise = EXERCISES[1];

  test("each directive is found in comments, not in strings", function () {
    expect(findForbiddenDirectives("// @ts-nocheck\nconst a = 1;")).toEqual([
      { directive: "@ts-nocheck", line: 1 },
    ]);
    expect(findForbiddenDirectives("const a = 1;\n// @ts-ignore\nconst b: string = 2;")).toEqual([
      { directive: "@ts-ignore", line: 2 },
    ]);
    expect(findForbiddenDirectives("/* @ts-expect-error */\nconst b: string = 2;")).toEqual([
      { directive: "@ts-expect-error", line: 1 },
    ]);
    expect(findForbiddenDirectives('const label = "// @ts-nocheck is just text";')).toEqual([]);
    expect(findForbiddenDirectives("const label = `@ts-ignore in a template`;")).toEqual([]);
  });

  test("a quote, backtick or slash inside a regex cannot hide a directive after it", function () {
    // Regression: the pre-CDN scanner used to skip strings without
    // recognising regex literals, so the quote in /"/ opened a phantom
    // string that swallowed the directive comment behind it.
    const regexes = ['/"/', "/'/", "/`/", String.raw`/\//`, "/[/]/"];
    for (const regex of regexes) {
      for (const directive of ["@ts-ignore", "@ts-expect-error", "@ts-nocheck"]) {
        const code =
          "const pattern = " + regex + "; // " + directive + "\nconst value: string = 2;";
        expect(findForbiddenDirectives(code)).toEqual([{ directive, line: 1 }]);
        expect(findForbiddenDirectives(code, ts)).toEqual([{ directive, line: 1 }]);
      }
    }
    const block =
      'const pattern = /"/;\n/* @ts-ignore */\nconst value: string = 2;';
    expect(findForbiddenDirectives(block)).toEqual([{ directive: "@ts-ignore", line: 2 }]);
    expect(findForbiddenDirectives(block, ts)).toEqual([{ directive: "@ts-ignore", line: 2 }]);
  });

  test("directive text inside a regex, string or template is not a directive", function () {
    const innocent = [
      "const pattern = /@ts-ignore/;",
      String.raw`const pattern = /\/\/ @ts-nocheck/;`,
      "const pattern = /[/@ts-expect-error]/;",
      'const label = "// @ts-ignore is just text";',
      "const label = '/* @ts-nocheck */ is just text';",
      "const label = `@ts-expect-error in a template`;",
      "const label = `outer ${`inner @ts-ignore`} text`;",
      "const label = `${total / count} // @ts-nocheck in template text`;",
      // A regex starting the statement after a control head: the quote
      // inside it must not open a string that exposes the directive text
      // in the following string as a comment.
      'if (ready) /"/.test(label); const note = "// @ts-ignore is just text";',
      'while (ready) /"/.test(label); const note = "// @ts-nocheck is just text";',
      'for (const item of items) /"/.test(item); const note = "// @ts-expect-error is just text";',
    ];
    for (const code of innocent) {
      expect(findForbiddenDirectives(code)).toEqual([]);
      expect(findForbiddenDirectives(code, ts)).toEqual([]);
    }
  });

  test("division is not mistaken for a regex, and a template comment still counts", function () {
    const divided = "const ratio = total / count / scale; // @ts-ignore\nconst value: string = 2;";
    expect(findForbiddenDirectives(divided)).toEqual([{ directive: "@ts-ignore", line: 1 }]);
    expect(findForbiddenDirectives(divided, ts)).toEqual([{ directive: "@ts-ignore", line: 1 }]);
    const functionValue = "const fn = function () {} / 2; // @ts-nocheck";
    expect(findForbiddenDirectives(functionValue)).toEqual([
      { directive: "@ts-nocheck", line: 1 },
    ]);
    expect(findForbiddenDirectives(functionValue, ts)).toEqual([
      { directive: "@ts-nocheck", line: 1 },
    ]);
    // The control-head regex allowance must not swallow a real comment,
    // and a property named like a keyword is a call, so its slash divides.
    const controlRegex = 'if (ready) /"/.test(label); // @ts-ignore';
    expect(findForbiddenDirectives(controlRegex)).toEqual([
      { directive: "@ts-ignore", line: 1 },
    ]);
    expect(findForbiddenDirectives(controlRegex, ts)).toEqual([
      { directive: "@ts-ignore", line: 1 },
    ]);
    const propertyCall = "const ratio = box.if(ready) / 2; // @ts-nocheck";
    expect(findForbiddenDirectives(propertyCall)).toEqual([
      { directive: "@ts-nocheck", line: 1 },
    ]);
    expect(findForbiddenDirectives(propertyCall, ts)).toEqual([
      { directive: "@ts-nocheck", line: 1 },
    ]);
    const templateComment = "const label = `${/* @ts-ignore */ value}`;";
    expect(findForbiddenDirectives(templateComment)).toEqual([
      { directive: "@ts-ignore", line: 1 },
    ]);
    expect(findForbiddenDirectives(templateComment, ts)).toEqual([
      { directive: "@ts-ignore", line: 1 },
    ]);
  });

  test("the regex-quote bypass is rejected before the CDN and with the compiler", async function () {
    const cheated = 'const pattern = /"/; // @ts-nocheck\n' + exercise.starter;
    const preCdn = await checkExerciseCode(cheated, exercise.check);
    expect(preCdn.ok).toBe(false);
    expect(preCdn.stage).toBe("directive");
    expect(preCdn.diagnostics.join("\n")).toContain("@ts-nocheck");
    const withCompiler = await checkWithCompiler(ts, libs, cheated, exercise.check);
    expect(withCompiler.ok).toBe(false);
    expect(withCompiler.stage).toBe("directive");
    // Directive-shaped text inside a regex on a real solution still passes.
    const innocent = await checkWithCompiler(
      ts,
      libs,
      "const pattern = /@ts-ignore/;\n" + exercise.solution,
      exercise.check
    );
    expect(innocent.diagnostics).toEqual([]);
    expect(innocent.ok).toBe(true);
    expect(innocent.stage).toBe("passed");
  });

  test("@ts-nocheck on a starter no longer cheats past the assertions", async function () {
    const cheated = "// @ts-nocheck\n" + exercise.starter;
    const outcome = await checkWithCompiler(ts, libs, cheated, exercise.check);
    expect(outcome.ok).toBe(false);
    expect(outcome.stage).toBe("directive");
    expect(outcome.diagnostics.join("\n")).toContain("@ts-nocheck");
  });

  test("@ts-ignore and @ts-expect-error are rejected even on a solution", async function () {
    for (const directive of ["@ts-ignore", "@ts-expect-error", "@ts-nocheck"]) {
      const outcome = await checkWithCompiler(
        ts,
        libs,
        "// " + directive + "\n" + exercise.solution,
        exercise.check
      );
      expect(outcome.ok).toBe(false);
      expect(outcome.stage).toBe("directive");
    }
  });

  test("directive rejection needs no CDN", async function () {
    const outcome = await checkExerciseCode("// @ts-nocheck\n" + exercise.starter, exercise.check);
    expect(outcome.ok).toBe(false);
    expect(outcome.stage).toBe("directive");
  });
});

describe("re-review: compiler CDN fallback, parallel libs, partial cache", function () {
  test("two CDN bases are configured, jsDelivr first", function () {
    expect(TS_CDN_BASES.length).toBe(2);
    expect(TS_CDN_BASES[0]).toContain("cdn.jsdelivr.net");
    expect(TS_CDN_BASES[1]).toContain("unpkg.com");
    const engine = readSource("src/lib/typescriptPlayground.js");
    expect(engine).toContain("COMPILER_LOAD_TIMEOUT_MS");
    expect(engine).toContain("LIB_FETCH_TIMEOUT_MS");
    // A failed load clears the cached promise so retry really retries.
    expect(engine).toContain("tsLoadPromise = null");
    expect(engine).toContain("libLoadPromise = null");
  });

  test("lib files fetch in parallel, fall back to the alternate CDN, and partial progress is cached", async function () {
    resetTypeScriptLibCache();
    const contents = {
      "lib.es2022.full.d.ts":
        '/// <reference lib="es2022.a" />\n/// <reference lib="es2022.b" />\n',
      "lib.es2022.a.d.ts": '/// <reference lib="es2022.c" />\n',
      "lib.es2022.b.d.ts": "declare const b: number;\n",
      "lib.es2022.c.d.ts": "declare const c: number;\n",
    };
    let inFlight = 0;
    let maxInFlight = 0;
    let failC = true;
    const calls = [];
    async function fakeFetch(url) {
      calls.push(url);
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise(function (resolve) {
        setTimeout(resolve, 5);
      });
      inFlight -= 1;
      const name = url.split("/").pop();
      // Primary CDN is down for everything; the alternate must serve.
      if (url.indexOf("cdn.jsdelivr.net") !== -1) throw new Error("primary down");
      if (name === "lib.es2022.c.d.ts" && failC) throw new Error("c down");
      return {
        ok: true,
        status: 200,
        text: async function () {
          return contents[name];
        },
      };
    }

    await expect(loadTypeScriptLibs(fakeFetch)).rejects.toThrow("c down");
    // a and b were fetched in parallel at the same reference level.
    expect(maxInFlight).toBeGreaterThan(1);

    failC = false;
    calls.length = 0;
    const loaded = await loadTypeScriptLibs(fakeFetch);
    expect(Array.from(loaded.keys()).sort()).toEqual([
      "lib.es2022.a.d.ts",
      "lib.es2022.b.d.ts",
      "lib.es2022.c.d.ts",
      "lib.es2022.full.d.ts",
    ]);
    // Retry fetched only the missing file (plus its primary-CDN attempt);
    // entry, a and b came from the partial cache.
    const retriedNames = calls.map(function (url) {
      return url.split("/").pop();
    });
    expect(new Set(retriedNames)).toEqual(new Set(["lib.es2022.c.d.ts"]));
    resetTypeScriptLibCache();
  });
});

describe("re-review: async output capture and accurate timeouts", function () {
  test("setTimeout and promise output are captured, not dropped", async function () {
    const outcome = await runJavaScriptDirect(
      [
        'console.log("sync");',
        'setTimeout(function () { console.log("timer"); }, 30);',
        'Promise.resolve().then(function () { console.log("microtask"); });',
      ].join("\n")
    );
    expect(outcome.error).toBeNull();
    expect(outcome.lines).toContain("sync");
    expect(outcome.lines).toContain("timer");
    expect(outcome.lines).toContain("microtask");
  });

  test("an error thrown inside a timer is reported with prior output", async function () {
    const outcome = await runJavaScriptDirect(
      'console.log("before");\nsetTimeout(function () { throw new Error("boom"); }, 10);'
    );
    expect(outcome.lines).toEqual(["before"]);
    expect(outcome.error).toBe("boom");
  });

  test("pending interval stops waiting with an accurate message and kept output", async function () {
    const outcome = await runJavaScriptDirect(
      'console.log("tick");\nsetInterval(function () {}, 50);',
      300
    );
    expect(outcome.lines).toEqual(["tick"]);
    expect(outcome.error).toContain("timers were still pending");
    expect(outcome.error).toContain("Output captured so far is shown");
  });

  test("a promise that never settles times out accurately with kept output", async function () {
    const outcome = await runJavaScriptDirect(
      'console.log("start");\nreturn new Promise(function () {});',
      300
    );
    expect(outcome.lines).toEqual(["start"]);
    expect(outcome.error).toContain("before the code finished");
    expect(outcome.error).toContain("promise that never settles");
  });

  test("sandbox streams lines so timeout keeps output", function () {
    const engine = readSource("src/lib/typescriptPlayground.js");
    expect(engine).toContain("type:'line'");
    expect(engine).toContain("streamedLines");
    expect(engine).not.toContain("Check for an infinite loop.\"");
  });
});

describe("re-review: stale results, shortcuts, focus, safe areas", function () {
  test("playground clears stale results, discards late outcomes, unlocks, Tab can escape", function () {
    const playground = readSource("src/components/Playground.jsx");
    expect(playground).toContain("if (!busy) setResult(null)");
    expect(playground).toContain("staleResult()");
    expect(playground).toContain("codeRef.current !== snapshot");
    expect(playground).toContain("setBusy(null)");
    expect(playground).toContain("tabEscapeArmed");
    expect(playground).toContain("Esc then Tab leaves the editor");
    // Busy buttons use aria-disabled so focus is not dropped to body.
    expect(playground).not.toContain(" disabled={busy");
    expect(playground).toContain('aria-live="polite"');
    expect(playground).toContain('"directive"');
  });

  test("search Escape works anywhere and global shortcuts do not stack over modals", function () {
    const palette = readSource("src/components/SearchPalette.jsx");
    const windowHandler = palette.slice(palette.indexOf("function onKeyDown(event) {"));
    expect(windowHandler).toContain('event.key === "Escape"');
    expect(palette).toContain("onCloseRef.current()");
    const app = readSource("src/App.jsx");
    expect(app).toContain("modalOpen && !paletteOpenRef.current");
    expect(app).toContain("if (modalOpen) return;");
  });

  test("MobileNav does not yank focus on parent renders and cancelled reset keeps the drawer", function () {
    const nav = readSource("src/components/MobileNav.jsx");
    expect(nav).toContain("onCloseRef");
    expect(nav).not.toContain("[open, onClose]");
    expect(nav).toContain("if (onResetAll()) onClose();");
    const app = readSource("src/App.jsx");
    expect(app).toContain("if (!confirmed) return false;");
    expect(app).toContain("return true;");
  });

  test("safe-area insets grow header and bottom bar instead of squeezing them", function () {
    const css = readSource("src/index.css");
    expect(css).toContain("--safe-bottom: env(safe-area-inset-bottom, 0px)");
    expect(css).toContain(".safe-header");
    expect(css).toContain("height: calc(2.75rem + var(--safe-top))");
    expect(css).toContain(".lesson-bottom-bar");
    expect(css).toContain("calc(0.375rem + var(--safe-bottom))");
    const nav = readSource("src/components/MobileNav.jsx");
    expect(nav).toContain("safe-header");
    expect(nav).toContain("var(--safe-bottom)");
    const card = readSource("src/components/LessonCard.jsx");
    expect(card).toContain("lesson-bottom-bar");
    const app = readSource("src/App.jsx");
    expect(app).toContain("100dvh_-_2.75rem_-_var(--safe-top)");
  });

  test("course progress lives in the lesson title header, bottom bar is Back and Next only", function () {
    const lessons = readSource("src/components/Lessons.jsx");
    // No separate Lesson x of y row above the card.
    expect(lessons).not.toContain("to go");
    expect(lessons).toContain("completedCount={done}");
    expect(lessons).toContain("totalCount={LESSONS.length}");
    const card = readSource("src/components/LessonCard.jsx");
    // Compact bar plus completed/total inside the title header, before the body.
    expect(card.indexOf("<ProgressBar")).toBeGreaterThan(-1);
    expect(card.indexOf("<ProgressBar")).toBeLessThan(card.indexOf("lesson-body-"));
    expect(card).toContain('valueText={"Lesson " + lesson.id + " of " + totalCount');
    expect(card).toContain("{completedCount}/{totalCount}");
    // At lg the sidebar already carries progress, so the header copy hides;
    // on mobile the number badge hides so the title keeps its width.
    expect(card).toContain("sm:w-[128px] lg:hidden");
    expect(card).toContain("hidden h-7 w-9");
    // Segmented step progress stays at the top of the body.
    expect(card).toContain('aria-label="Lesson steps"');
    // Bottom bar carries no duplicate progress bar, label or centre count.
    const bottom = card.slice(card.indexOf("lesson-bottom-bar"));
    expect(bottom).not.toContain("ProgressBar");
    expect(bottom).not.toContain("{stepIndex + 1}/{steps.length}");
    expect(bottom).not.toContain("sm:grid-cols-[1fr_auto_1fr]");
    expect(bottom).toContain("Back: ");
    expect(bottom).toContain("Next: ");
  });

  test("root scrollbar only for actual root scroll", function () {
    expect(rootIsScrollable({ documentElement: { scrollHeight: 500, clientHeight: 500 } })).toBe(false);
    expect(rootIsScrollable({ documentElement: { scrollHeight: 900, clientHeight: 500 } })).toBe(true);
    const installer = readSource("src/lib/scrollbarAutoHide.js");
    expect(installer).not.toContain("fallbackToRoot");
    expect(installer).toContain("rootIsScrollable(doc)");

    // Behavioural check with a fake document: wheel inside a nested
    // scroller on a non-scrollable root reveals only the nested area.
    const listeners = {};
    function fakeElement(classes) {
      return {
        nodeType: 1,
        classList: {
          added: [],
          add: function (name) {
            this.added.push(name);
          },
          remove: function () {},
        },
        closest: function () {
          return classes ? this : null;
        },
      };
    }
    const root = fakeElement(false);
    root.scrollHeight = 500;
    root.clientHeight = 500;
    const nested = fakeElement(true);
    const doc = {
      documentElement: root,
      body: fakeElement(false),
      activeElement: null,
      addEventListener: function (name, handler) {
        listeners[name] = handler;
      },
      removeEventListener: function () {},
    };
    const win = { addEventListener: function () {}, removeEventListener: function () {} };
    const uninstall = installScrollbarAutoHide(doc, win);
    listeners.wheel({ target: nested });
    expect(nested.classList.added).toContain("scrollbar-active");
    expect(root.classList.added).toEqual([]);
    listeners.wheel({ target: doc.body });
    expect(root.classList.added).toEqual([]);
    listeners.scroll({ target: doc });
    expect(root.classList.added).toContain("scrollbar-active");
    uninstall();
  });

  test("My model draft survives step switches and reset clears drafts", function () {
    const loop = readSource("src/components/LearningLoop.jsx");
    expect(loop).toContain("learnts.model-draft.");
    expect(loop).toContain("Unsaved draft kept on this device");
    expect(loop).toContain("removeItem(modelDraftKey(lesson.id))");
    const app = readSource("src/App.jsx");
    expect(app).toContain("learnts.model-draft.");
  });

  test("quiz and review manage focus and announce through live regions", function () {
    const quiz = readSource("src/components/Quiz.jsx");
    expect(quiz).toContain("feedbackRefs");
    expect(quiz).toContain("feedback.focus()");
    expect(quiz).toContain("headingRef.current.focus()");
    expect(quiz).toContain('aria-live="polite"');
    const loop = readSource("src/components/LearningLoop.jsx");
    expect(loop).toContain("answerRefs");
    expect(loop).toContain("answer.focus()");
    expect(loop).toContain("setAnnouncement(");
    expect(loop).toContain('aria-live="polite"');
    expect(loop).toContain("Review done for now");
  });

  test("Pele failure retries in place and README is honest about CDN", function () {
    const diagram = readSource("src/components/TypeDiagram.jsx");
    expect(diagram).toContain("Retry diagram");
    expect(diagram).toContain("retryDiagram");
    expect(diagram).toContain("PELE_CDNS");
    expect(diagram).toContain("unpkg.com/pele@1");
    const readme = readSource("README.md");
    expect(readme).toContain("not fully offline");
    expect(readme).toContain("unpkg");
    expect(readme).not.toContain("A self-contained, 14-lesson");
    expect(readme).toContain("@ts-nocheck");
  });
});
