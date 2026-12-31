import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronRight, ShieldCheck, Terminal } from "lucide-react";
import { CHALLENGES } from "../data/challenges.js";
import { CHEATSHEET } from "../data/cheatsheet.js";
import { LESSONS } from "../data/lessons.js";
import { TSCONFIG_FLAGS } from "../data/tsconfig.js";
import { countDone } from "../lib/progress.js";
import { Prose } from "../lib/prose.jsx";
import { navigate } from "../lib/router.js";
import CodeBlock from "./CodeBlock.jsx";
import { ReviewQueue } from "./LearningLoop.jsx";
import { LEARNING_LOOP_EVENT, dueReviews, readLearningLoop } from "../lib/learningLoop.js";
import { QUIZ_RESET_EVENT } from "../lib/quizStorage.js";
import { ProgressBar } from "./PageHeader.jsx";

export const HERO_SNIPPET = `type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function parsePort(raw: string): Result<number> {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 65535) {
    return { ok: false, error: "Invalid port: " + raw };
  }
  return { ok: true, value: n };
}`;

const PROMISE_POINTS = [
  {
    label: "No any",
    text: "Never silence the compiler by turning it off. Use `unknown`, narrowing, and generics so every boundary stays checked.",
  },
  {
    label: "No unearned as casts",
    text: "Reach for inference, `satisfies`, and type guards first. Lesson 14 covers the narrow cases where a cast is genuinely earned.",
  },
  {
    label: "Model JavaScript values",
    text: "Types are erased before execution. Learning how `tsc` models widening, structural shapes, and control flow beats memorizing syntax trivia.",
  },
  {
    label: "Strict compiler gate",
    text: "Every code sample and challenge solution in this course is type-checked by the real `tsc` test suite under `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, and `noImplicitOverride`.",
  },
];

export default function Overview({ progress }) {
  const ids = LESSONS.map(function (lesson) {
    return lesson.id;
  });
  const done = countDone(progress.completed, ids);
  const [dueCount, setDueCount] = useState(function () {
    return typeof window === "undefined" ? 0 : dueReviews(readLearningLoop(window.localStorage)).length;
  });

  useEffect(function () {
    function reread() {
      setDueCount(dueReviews(readLearningLoop(window.localStorage)).length);
    }
    function onStorage(event) {
      if (!event.key || event.key === "learnts.learning-loop.v1") reread();
    }
    reread();
    window.addEventListener(LEARNING_LOOP_EVENT, reread);
    window.addEventListener(QUIZ_RESET_EVENT, reread);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", reread);
    const timer = window.setInterval(reread, 60000);
    return function () {
      window.removeEventListener(LEARNING_LOOP_EVENT, reread);
      window.removeEventListener(QUIZ_RESET_EVENT, reread);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", reread);
      window.clearInterval(timer);
    };
  }, []);
  const next = (function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      if (!progress.isDone(LESSONS[i].id)) return LESSONS[i];
    }
    return LESSONS[0];
  })();

  return (
    <div className="space-y-10 lg:space-y-14">
      <section className="border-b border-line pb-9">
        <div className="eyebrow mb-5 flex items-center gap-2.5">
          <span className="rule" />
          <span>Course 00 / Overview</span>
        </div>

        <h1 className="text-[40px] font-bold leading-[1.04] tracking-tight text-white sm:text-[54px]">
          Learn <span className="text-accent">TS</span>
        </h1>
        <p className="mono mt-2 text-[13px] uppercase tracking-[0.14em] text-highlight">
          TypeScript Without the Any
        </p>

        <p className="mt-5 max-w-[60ch] text-[15.5px] leading-[1.85] text-ink/90">
          <Prose text="TypeScript is a static type checker that models JavaScript values and erases every type annotation before your code runs. Understand how inference, narrowing, structural shapes, and generics work together instead of fighting compiler errors. No `any`, and no `as` casts unless the lesson is specifically about when one is earned." />
        </p>

        <div
          role="note"
          aria-label="Compiler gate guarantee"
          className="mt-6 rounded-panel border border-brand/45 bg-brand/10 px-4 py-3.5"
        >
          <div className="flex flex-wrap items-start gap-3">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1 space-y-1 text-[13px] leading-[1.75]">
              <p className="font-semibold text-white">
                Real compiler gate: every snippet is checked by tsc.
              </p>
              <p className="text-ink/85">
                <Prose text="Valid samples compile with zero diagnostics under `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, and `noImplicitOverride`. Rejected samples assert their exact `TSxxxx` error code in `bun test`." />
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-panel border border-line bg-card p-4">
            <div className="text-[22px] font-bold leading-none text-white">{LESSONS.length}</div>
            <div className="mono mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
              Lessons
            </div>
          </div>
          <div className="rounded-panel border border-line bg-card p-4">
            <div className="text-[22px] font-bold leading-none text-accent">
              {CHALLENGES.length}
            </div>
            <div className="mono mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
              Challenges
            </div>
          </div>
          <div className="rounded-panel border border-line bg-card p-4">
            <div className="text-[22px] font-bold leading-none text-white">
              {TSCONFIG_FLAGS.length}
            </div>
            <div className="mono mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
              tsconfig flags
            </div>
          </div>
          <div className="rounded-panel border border-line bg-card p-4">
            <div className="text-[22px] font-bold leading-none text-good">0</div>
            <div className="mono mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
              any escapes
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-panel border border-line bg-card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="mono text-[10px] uppercase tracking-[0.14em] text-muted">
                {dueCount > 0
                  ? "Your next two minutes"
                  : done === 0
                    ? "Start at lesson 01"
                    : done === LESSONS.length
                      ? "All lessons marked complete"
                      : "Continue reading"}
              </div>
              <div className="mt-1 truncate text-[14px] font-semibold text-white">
                {dueCount > 0
                  ? "Retrieve " + dueCount + (dueCount === 1 ? " memory" : " memories") + " before rereading."
                  : String(next.id).padStart(2, "0") + ". " + next.title + ": mystery first, predict, then read."}
              </div>
            </div>
            <button
              type="button"
              onClick={function () {
                if (dueCount > 0) {
                  const queue = document.getElementById("review-queue");
                  if (queue) queue.scrollIntoView({ behavior: "smooth", block: "start" });
                } else {
                  navigate("/lesson/" + next.id);
                }
              }}
              className="btn btn-brand h-9 shrink-0 px-4"
            >
              <span>{dueCount > 0 ? "Review now" : done === 0 ? "Start course" : "Continue"}</span>
              <ArrowRight size={13} />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={done} total={LESSONS.length} label="Lessons completed" />
            <span className="mono shrink-0 text-[10.5px] text-muted">
              {done}/{LESSONS.length}
            </span>
          </div>
        </div>
      </section>

      <ReviewQueue />

      <section className="space-y-5 border-b border-line pb-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2.5">
              <span className="rule" />
              <span>The No-Any Promise</span>
            </div>
            <h2 className="text-[26px] font-bold tracking-tight text-white lg:text-[30px]">
              Understand the checker, do not bypass it
            </h2>
          </div>
          <button
            type="button"
            onClick={function () {
              navigate("/tsconfig");
            }}
            className="btn h-8 px-3"
          >
            <span>Strict tsconfig</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <ul className="divide-y divide-line rounded-panel border border-line bg-card">
            {PROMISE_POINTS.map(function (item) {
              return (
                <li key={item.label} className="px-4 py-3.5">
                  <div className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                    {item.label}
                  </div>
                  <p className="mt-1 text-[13.5px] leading-[1.75] text-ink/85">
                    <Prose text={item.text} />
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="space-y-3">
            <CodeBlock
              label="Discriminated result without any"
              badge="tsc clean"
              code={HERO_SNIPPET}
            />
            <div className="flex items-start gap-2.5 rounded-panel border border-line bg-card p-4 text-[13px] leading-[1.75] text-muted">
              <Terminal size={15} className="mt-0.5 shrink-0 text-accent" />
              <div>
                <p>
                  Want to test your skills after the lessons? Try the{" "}
                  <button
                    type="button"
                    onClick={function () {
                      navigate("/challenges");
                    }}
                    className="font-medium text-accent underline underline-offset-2 hover:text-highlight"
                  >
                    {CHALLENGES.length} type challenges
                  </button>{" "}
                  or jump to the{" "}
                  <button
                    type="button"
                    onClick={function () {
                      navigate("/cheatsheet");
                    }}
                    className="font-medium text-accent underline underline-offset-2 hover:text-highlight"
                  >
                    {CHEATSHEET.length}-row cheatsheet
                  </button>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2.5">
              <span className="rule" />
              <span>Curriculum</span>
            </div>
            <h2 className="text-[26px] font-bold tracking-tight text-white lg:text-[30px]">
              {LESSONS.length} lessons, from type erasure to strict tsconfig
            </h2>
          </div>
          <button
            type="button"
            onClick={function () {
              navigate("/lessons");
            }}
            className="btn h-8 px-3"
          >
            <span>All lessons</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {LESSONS.map(function (lesson) {
            const complete = progress.isDone(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={function () {
                  navigate("/lesson/" + lesson.id);
                }}
                className="group flex items-start gap-3 rounded-panel border border-line bg-card p-3.5 text-left transition-colors hover:border-brand/65 hover:bg-[#1c1c21]"
              >
                <span
                  className={
                    "mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border text-[10.5px] font-semibold " +
                    (complete
                      ? "border-good/45 bg-good/15 text-good"
                      : "border-line bg-card2 text-accent")
                  }
                >
                  {complete ? <Check size={12} /> : String(lesson.id).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-white">
                    {lesson.title}
                  </span>
                  <span className="mt-1 block line-clamp-2 text-[12.5px] leading-[1.65] text-muted">
                    {lesson.tagline}
                  </span>
                </span>
                <ChevronRight
                  size={14}
                  className="mt-1 shrink-0 text-faint transition-colors group-hover:text-accent"
                />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
