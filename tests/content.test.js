import { describe, expect, test } from "bun:test";
import { CHALLENGES } from "../src/data/challenges.js";
import { CHEATSHEET, CHEATSHEET_CATEGORIES, filterCheatsheet } from "../src/data/cheatsheet.js";
import { getLesson, LESSONS } from "../src/data/lessons.js";
import { filterTsconfig, TSCONFIG_CATEGORIES, TSCONFIG_FLAGS } from "../src/data/tsconfig.js";

const EM_DASH = "\u2014";

function assertNoEmDash(label, text) {
  if (typeof text === "string" && text.indexOf(EM_DASH) !== -1) {
    throw new Error(label + " contains an em dash character");
  }
}

describe("curriculum shape", function () {
  test("has 14 lessons numbered 1 to 14 with unique titles and handbook sources", function () {
    expect(LESSONS.length).toBe(14);
    const ids = LESSONS.map(function (lesson) {
      return lesson.id;
    });
    expect(ids).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);

    const titles = new Set();
    for (let i = 0; i < LESSONS.length; i += 1) {
      expect(titles.has(LESSONS[i].title)).toBe(false);
      titles.add(LESSONS[i].title);
      expect(getLesson(LESSONS[i].id)).toBe(LESSONS[i]);
      expect(LESSONS[i].source.startsWith("https://www.typescriptlang.org/docs/handbook/")).toBe(
        true
      );
    }
    expect(getLesson(99)).toBeNull();
  });

  test("every lesson has required fields, structured code/badCode, valid quizzes, and no em dashes", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      const prefix = "Lesson " + lesson.id;

      expect(lesson.title.trim().length).toBeGreaterThan(0);
      expect(lesson.tagline.trim().length).toBeGreaterThan(10);
      expect(lesson.hero.trim().length).toBeGreaterThan(10);

      expect(Array.isArray(lesson.sections)).toBe(true);
      expect(lesson.sections.length).toBeGreaterThanOrEqual(3);

      for (let s = 0; s < lesson.sections.length; s += 1) {
        const sec = lesson.sections[s];
        expect(sec.heading.trim().length).toBeGreaterThan(0);
        expect(sec.body.trim().length).toBeGreaterThan(20);
        if (sec.code !== undefined) {
          expect(typeof sec.code).toBe("string");
          expect(sec.code.trim().length).toBeGreaterThan(0);
        }
        if (sec.badCode !== undefined) {
          expect(typeof sec.badCode.code).toBe("string");
          expect(sec.badCode.code.trim().length).toBeGreaterThan(0);
          expect(Number.isInteger(sec.badCode.error)).toBe(true);
          expect(sec.badCode.error).toBeGreaterThan(0);
          assertNoEmDash(prefix + " section " + s + " badCode note", sec.badCode.note);
        }
        assertNoEmDash(prefix + " section " + s + " heading", sec.heading);
        assertNoEmDash(prefix + " section " + s + " body", sec.body);
      }

      expect(Array.isArray(lesson.checklist)).toBe(true);
      expect(lesson.checklist.length).toBeGreaterThanOrEqual(4);
      for (let c = 0; c < lesson.checklist.length; c += 1) {
        expect(lesson.checklist[c].trim().length).toBeGreaterThan(10);
        assertNoEmDash(prefix + " checklist " + c, lesson.checklist[c]);
      }

      expect(Array.isArray(lesson.quiz)).toBe(true);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(2);
      for (let q = 0; q < lesson.quiz.length; q += 1) {
        const item = lesson.quiz[q];
        expect(item.q.trim().length).toBeGreaterThan(10);
        expect(Array.isArray(item.choices)).toBe(true);
        expect(item.choices.length).toBeGreaterThanOrEqual(2);
        expect(Number.isInteger(item.answer)).toBe(true);
        expect(item.answer).toBeGreaterThanOrEqual(0);
        expect(item.answer).toBeLessThan(item.choices.length);
        expect(item.why.trim().length).toBeGreaterThan(10);
        assertNoEmDash(prefix + " quiz " + q + " q", item.q);
        assertNoEmDash(prefix + " quiz " + q + " why", item.why);
        for (let k = 0; k < item.choices.length; k += 1) {
          expect(item.choices[k].trim().length).toBeGreaterThan(0);
          assertNoEmDash(prefix + " quiz " + q + " choice " + k, item.choices[k]);
        }
      }

      assertNoEmDash(prefix + " title", lesson.title);
      assertNoEmDash(prefix + " tagline", lesson.tagline);
    }
  });
});

describe("challenges, tsconfig, and cheatsheet data", function () {
  test("has 8 well-formed type challenges with no em dashes", function () {
    expect(CHALLENGES.length).toBe(8);
    const ids = new Set();
    for (let i = 0; i < CHALLENGES.length; i += 1) {
      const ch = CHALLENGES[i];
      expect(ids.has(ch.id)).toBe(false);
      ids.add(ch.id);
      expect(ch.title.trim().length).toBeGreaterThan(0);
      expect(ch.prompt.trim().length).toBeGreaterThan(15);
      expect(ch.solution.trim().length).toBeGreaterThan(10);
      expect(ch.tests.trim().length).toBeGreaterThan(10);
      expect(ch.lesson).toBeGreaterThanOrEqual(1);
      expect(ch.lesson).toBeLessThanOrEqual(14);
      assertNoEmDash("Challenge " + ch.id + " prompt", ch.prompt);
      assertNoEmDash("Challenge " + ch.id + " hint", ch.hint);
      assertNoEmDash("Challenge " + ch.id + " explanation", ch.explanation);
    }
  });

  test("tsconfig flags reference valid lessons, categories, and contain no em dashes", function () {
    expect(TSCONFIG_FLAGS.length).toBeGreaterThanOrEqual(10);
    const validCats = new Set(TSCONFIG_CATEGORIES);
    for (let i = 0; i < TSCONFIG_FLAGS.length; i += 1) {
      const row = TSCONFIG_FLAGS[i];
      expect(validCats.has(row.category)).toBe(true);
      expect(row.lesson).toBeGreaterThanOrEqual(1);
      expect(row.lesson).toBeLessThanOrEqual(14);
      expect(row.flag.trim().length).toBeGreaterThan(0);
      expect(row.catches.trim().length).toBeGreaterThan(10);
      expect(row.cost.trim().length).toBeGreaterThan(5);
      assertNoEmDash("tsconfig " + row.flag + " catches", row.catches);
      assertNoEmDash("tsconfig " + row.flag + " cost", row.cost);
    }
    expect(filterTsconfig("indexed", "extra safety").length).toBeGreaterThan(0);
    expect(filterTsconfig("", "all").length).toBe(TSCONFIG_FLAGS.length);
  });

  test("cheatsheet entries reference valid lessons, categories, and contain no em dashes", function () {
    expect(CHEATSHEET.length).toBeGreaterThanOrEqual(24);
    const validCats = new Set(CHEATSHEET_CATEGORIES);
    for (let i = 0; i < CHEATSHEET.length; i += 1) {
      const row = CHEATSHEET[i];
      expect(validCats.has(row.cat)).toBe(true);
      expect(row.lesson).toBeGreaterThanOrEqual(1);
      expect(row.lesson).toBeLessThanOrEqual(14);
      expect(row.syntax.trim().length).toBeGreaterThan(0);
      expect(row.meaning.trim().length).toBeGreaterThan(10);
      expect(row.example.trim().length).toBeGreaterThan(0);
      assertNoEmDash("Cheatsheet " + i + " meaning", row.meaning);
    }
    expect(filterCheatsheet("satisfies", "operators").length).toBeGreaterThan(0);
    expect(filterCheatsheet("", "all").length).toBe(CHEATSHEET.length);
  });
});
