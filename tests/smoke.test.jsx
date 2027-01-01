import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import App from "../src/App.jsx";
import Challenges from "../src/components/Challenges.jsx";
import Cheatsheet from "../src/components/Cheatsheet.jsx";
import Lessons from "../src/components/Lessons.jsx";
import Tsconfig from "../src/components/Tsconfig.jsx";
import { LESSONS } from "../src/data/lessons.js";
import { countDone, parseProgress, serializeProgress } from "../src/lib/progress.js";
import { parseHash } from "../src/lib/router.js";

const NOOP_PROGRESS = {
  completed: [],
  isDone: function () {
    return false;
  },
  toggle: function () {},
  reset: function () {},
};

describe("app smoke tests", function () {
  test("App renders Overview with pitch, compiler gate notice, handbook links, and all 14 lessons", function () {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain("TypeScript Without the Any");
    expect(html).toContain("Real compiler gate");
    expect(html).toContain("https://www.typescriptlang.org/docs/handbook/intro.html");
    for (let i = 0; i < LESSONS.length; i += 1) {
      expect(html).toContain(LESSONS[i].title);
    }
  });

  test("Lessons, Challenges, Tsconfig, and Cheatsheet pages render cleanly", function () {
    const lessonHtml = renderToStaticMarkup(
      <Lessons
        route={{ path: "/lesson", param: "13" }}
        progress={NOOP_PROGRESS}
        onNavigate={function () {}}
      />
    );
    expect(lessonHtml).toContain("Discriminated unions and state machines");
    expect(lessonHtml).toContain("Mystery first: predict before you read");
    expect(lessonHtml).toContain("Step 1 of");
    expect(lessonHtml).toContain("Next: Usage first");
    // Course progress is merged into the title header: bar plus count,
    // with lesson position and remaining count in the progressbar text.
    expect(lessonHtml).toContain('role="progressbar"');
    expect(lessonHtml).toContain('aria-valuetext="Lesson 13 of 14, 0 completed, 14 to go"');
    expect(lessonHtml).toContain(">0/14<");
    expect(lessonHtml).not.toContain("Lesson 13 of 14: 0 completed");
    expect(lessonHtml).not.toContain("Types are erased");
    expect(lessonHtml).not.toContain("Section 01");

    const challengeHtml = renderToStaticMarkup(<Challenges />);
    expect(challengeHtml).toContain("Type-level puzzles");
    expect(challengeHtml).toContain("MyPick&lt;T, K&gt;");
    expect(challengeHtml).toContain("IsUnion&lt;T&gt;");

    const tsconfigHtml = renderToStaticMarkup(<Tsconfig />);
    expect(tsconfigHtml).toContain("Strict compiler flags");
    expect(tsconfigHtml).toContain("noUncheckedIndexedAccess");
    expect(tsconfigHtml).toContain("exactOptionalPropertyTypes");

    const cheatHtml = renderToStaticMarkup(<Cheatsheet />);
    expect(cheatHtml).toContain("Syntax reference");
    expect(cheatHtml).toContain("satisfies");
  });

  test("router and progress helpers handle valid and invalid inputs", function () {
    expect(parseHash("#/")).toEqual({ path: "/", param: null });
    expect(parseHash("#/lesson/14")).toEqual({ path: "/lesson", param: "14" });
    expect(parseHash("#/lesson/abc")).toEqual({ path: "/lessons", param: null });
    expect(parseHash("#/challenges")).toEqual({ path: "/challenges", param: null });
    expect(parseHash("#/tsconfig")).toEqual({ path: "/tsconfig", param: null });
    expect(parseHash("#/unknown")).toEqual({ path: "/", param: null });

    const raw = serializeProgress(["1", "7", "7"]);
    const parsed = parseProgress(raw);
    expect(parsed).toEqual(["1", "7"]);
    expect(countDone(parsed, [1, 2, 7, 14])).toBe(2);
    expect(parseProgress("not json")).toEqual([]);
  });

  test("source index.html exists and single-file dist/index.html is valid when built", function () {
    const rootHtml = resolve(import.meta.dir, "..", "index.html");
    expect(existsSync(rootHtml)).toBe(true);

    const distHtml = resolve(import.meta.dir, "..", "dist", "index.html");
    if (existsSync(distHtml)) {
      const contents = readFileSync(distHtml, "utf8");
      expect(contents).toContain("<div id=\"root\"></div>");
      expect(contents).toContain("<script type=\"module\"");
      expect(contents.length).toBeGreaterThan(50000);
    }
  });
});
