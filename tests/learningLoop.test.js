import { describe, expect, test } from "bun:test";
import { DIAGRAMS } from "../src/data/diagrams.js";
import { EXERCISES } from "../src/data/exercises.js";
import { INLINE_CHECKS } from "../src/data/inlineChecks.js";
import { LESSONS } from "../src/data/lessons.js";
import { MYSTERIES } from "../src/data/mysteries.js";
import { USAGE_PREVIEWS } from "../src/data/usagePreviews.js";
import {
  REVIEW_INTERVAL_DAYS, dueReviews, emptyLearningLoop, gradeReview,
  parseLearningLoop, saveModel, scheduleReview, serializeLearningLoop,
} from "../src/lib/learningLoop.js";
import { shuffleQuizItems } from "../src/lib/quizShuffle.js";
import { readFileSync } from "node:fs";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 31);
const EM_DASH = "\u2014";

function assertQuestion(item) {
  expect(item.q.length).toBeGreaterThan(10);
  expect(item.choices.length).toBe(3);
  expect(item.answer).toBeGreaterThanOrEqual(0);
  expect(item.answer).toBeLessThan(item.choices.length);
  expect(item.why.length).toBeGreaterThan(20);
  expect(JSON.stringify(item)).not.toContain(EM_DASH);
}

describe("learning loop content", function () {
  test("every lesson has mystery, usage, exercise, diagram and inline checks", function () {
    for (const lesson of LESSONS) {
      assertQuestion(MYSTERIES[lesson.id]);
      expect(MYSTERIES[lesson.id].code.length).toBeGreaterThan(10);
      expect(USAGE_PREVIEWS[lesson.id].text.length).toBeGreaterThan(30);
      expect(USAGE_PREVIEWS[lesson.id].code.length).toBeGreaterThan(10);
      expect(EXERCISES[lesson.id].prompt.length).toBeGreaterThan(20);
      expect(EXERCISES[lesson.id].solution.length).toBeGreaterThan(10);
      expect(DIAGRAMS[lesson.id].source.startsWith("flowchart ")).toBe(true);
      expect(DIAGRAMS[lesson.id].conceptIndex).toBeLessThan(lesson.sections.length);
      expect(INLINE_CHECKS[lesson.id].length).toBe(lesson.sections.length);
      INLINE_CHECKS[lesson.id].forEach(assertQuestion);
      expect(JSON.stringify([USAGE_PREVIEWS[lesson.id], EXERCISES[lesson.id], DIAGRAMS[lesson.id]])).not.toContain(EM_DASH);
    }
  });

  test("diagram component is Pele Mermaid with portal fullscreen zoom", function () {
    const component = readFileSync(new URL("../src/components/TypeDiagram.jsx", import.meta.url), "utf8");
    expect(component).toContain("pele@1/dist/pele.global.js");
    expect(component).toContain("pele.mount(containerRef.current, diagram.source)");
    expect(component).toContain("createPortal");
    expect(component).toContain("document.body");
    expect(component).toContain("items-center justify-center");
    expect(component).toContain("Zoom in");
    expect(component).toContain("Zoom out");
    expect(component).toContain("Escape");
    expect(component).toContain('"wheel"');
    expect(component).toContain("diagram.source");
  });

  test("every scrollable area auto-hides its scrollbar", function () {
    const files = ["Sidebar.jsx", "MobileNav.jsx", "SearchPalette.jsx", "LessonCard.jsx", "TypeDiagram.jsx"];
    for (const file of files) {
      const source = readFileSync(new URL("../src/components/" + file, import.meta.url), "utf8");
      for (const line of source.split("\n")) {
        if (/overflow-(y-auto|x-auto|auto)/.test(line)) expect(line).toContain("scrollbar-auto-hide");
      }
    }
    const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
    expect(css).toContain(".scrollbar-auto-hide:hover");
    expect(css).toContain(".scrollbar-auto-hide:focus-within");
    expect(css).toContain(".scrollbar-auto-hide:active");
  });
});

describe("spaced review queue", function () {
  test("intervals are 1, 3, 7, 14, 30 days", function () {
    expect(REVIEW_INTERVAL_DAYS).toEqual([1, 3, 7, 14, 30]);
  });
  test("a missed item returns tomorrow and does not duplicate", function () {
    const review = { id: "question:lesson-3:union", lessonId: 3, kind: "question", prompt: "Narrow?", answer: "Use a guard." };
    let state = scheduleReview(emptyLearningLoop(), review, NOW);
    state = scheduleReview(state, review, NOW);
    expect(state.reviews.length).toBe(1);
    expect(dueReviews(state, NOW).length).toBe(0);
    expect(dueReviews(state, NOW + DAY).length).toBe(1);
  });
  test("got it stretches through the ladder, again resets to tomorrow", function () {
    let state = scheduleReview(emptyLearningLoop(), { id: "model:3", lessonId: 3, kind: "model", prompt: "Explain", answer: "Guard splits union." }, NOW);
    let at = NOW + DAY;
    for (const gap of [3, 7, 14, 30, 30]) {
      state = gradeReview(state, "model:3", true, at);
      expect(state.reviews[0].dueAt).toBe(at + gap * DAY);
      at = state.reviews[0].dueAt;
    }
    state = gradeReview(state, "model:3", false, at);
    expect(state.reviews[0].stage).toBe(0);
    expect(state.reviews[0].dueAt).toBe(at + DAY);
  });
  test("models and reviews survive a storage round trip", function () {
    let state = saveModel(emptyLearningLoop(), 3, "A guard splits the union.");
    state = scheduleReview(state, { id: "model:3", lessonId: 3, kind: "model", prompt: "Explain", answer: "Guard." }, NOW);
    expect(parseLearningLoop(serializeLearningLoop(state))).toEqual(state);
    expect(parseLearningLoop("not json")).toEqual(emptyLearningLoop());
  });
});

describe("deterministic quiz shuffle", function () {
  test("stable, preserves correct text, and spreads answer positions", function () {
    const positions = new Set();
    for (const lesson of LESSONS) {
      const once = shuffleQuizItems(lesson.quiz, "lesson-" + lesson.id + "-quiz");
      const twice = shuffleQuizItems(lesson.quiz, "lesson-" + lesson.id + "-quiz");
      expect(once).toEqual(twice);
      once.forEach(function (item, index) {
        expect(item.choices[item.answer]).toBe(lesson.quiz[index].choices[lesson.quiz[index].answer]);
        positions.add(item.answer);
      });
    }
    expect(positions.size).toBeGreaterThan(1);
  });
});
