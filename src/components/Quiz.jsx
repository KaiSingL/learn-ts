import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { QUIZ_RESET_EVENT, readQuizStorage, writeQuizStorage } from "../lib/quizStorage.js";
import { Prose } from "../lib/prose.jsx";
import { migrateQuizPicks, shuffleQuizItems } from "../lib/quizShuffle.js";
import CodeBlock from "./CodeBlock.jsx";

export default function Quiz({ items: sourceItems, id, label = "Check your model", onAnswer }) {
  const items = useMemo(
    function () {
      return shuffleQuizItems(sourceItems, (id || label) + "");
    },
    [sourceItems, id, label]
  );
  // Shuffled positions get a new storage namespace. Picks saved against
  // the old unshuffled order migrate by choice text (old index -> text ->
  // new index) instead of being dropped or pointing at the wrong choice.
  const storageId = id ? id + "-shuffled-v1" : id;
  const [picked, setPicked] = useState(function () {
    if (!id || typeof window === "undefined") return {};
    const stored = readQuizStorage(window.localStorage);
    if (stored[storageId]) return stored[storageId];
    return migrateQuizPicks(sourceItems, items, stored[id] || {});
  });

  useEffect(
    function () {
      if (!id || typeof window === "undefined") return;
      const stored = readQuizStorage(window.localStorage);
      if (!stored[storageId] && stored[id] && Object.keys(picked).length > 0) {
        stored[storageId] = picked;
        delete stored[id];
        writeQuizStorage(window.localStorage, stored);
      }
    },
    // Persist the one-time migration on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(
    function () {
      if (!id || typeof window === "undefined") return undefined;
      function reread() {
        const stored = readQuizStorage(window.localStorage);
        setPicked(stored[storageId] || {});
      }
      window.addEventListener(QUIZ_RESET_EVENT, reread);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, reread);
      };
    },
    [storageId]
  );

  function writeThrough(next) {
    setPicked(next);
    if (!id || typeof window === "undefined") return;
    const all = readQuizStorage(window.localStorage);
    if (Object.keys(next).length === 0) {
      delete all[storageId];
    } else {
      all[storageId] = next;
    }
    writeQuizStorage(window.localStorage, all);
  }

  const feedbackRefs = useRef({});
  const headingRef = useRef(null);

  function choose(questionIndex, choiceIndex) {
    if (picked[questionIndex] !== undefined) return;
    const next = Object.assign({}, picked);
    next[questionIndex] = choiceIndex;
    writeThrough(next);
    if (onAnswer) onAnswer(items[questionIndex], choiceIndex === items[questionIndex].answer, questionIndex);
    // Answering disables every choice, including the focused one, which
    // would drop focus to the body. Land on the feedback instead.
    requestAnimationFrame(function () {
      const feedback = feedbackRefs.current[questionIndex];
      if (feedback) feedback.focus();
    });
  }

  function reset() {
    writeThrough({});
    // The reset button unmounts with the answers; return focus to the
    // quiz heading so the keyboard user keeps their place.
    requestAnimationFrame(function () {
      if (headingRef.current) headingRef.current.focus();
    });
  }

  const answeredCount = Object.keys(picked).length;
  let correctCount = 0;
  for (let i = 0; i < items.length; i += 1) {
    if (picked[i] === items[i].answer) correctCount += 1;
  }

  return (
    <div className="bg-card p-1 sm:p-2">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand" />
          <span
            ref={headingRef}
            tabIndex={-1}
            className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white outline-none"
          >
            {label}
          </span>
        </div>
        <span aria-live="polite" className="mono text-[10.5px] text-muted">
          {answeredCount}/{items.length}
          {answeredCount > 0 ? " / " + correctCount + " right" : ""}
        </span>
      </div>

      <div className="space-y-5">
        {items.map(function (item, qIndex) {
          const selected = picked[qIndex];
          const revealed = selected !== undefined;
          const correct = selected === item.answer;

          return (
            <div key={qIndex} role="group" aria-label={"Question " + (qIndex + 1)}>
              <p className="text-[14px] leading-[1.8] text-ink [overflow-wrap:anywhere]">
                <span className="mono mr-2 text-[12px] text-accent">
                  {String(qIndex + 1).padStart(2, "0")}.
                </span>
                <Prose text={item.q} />
              </p>
              {item.code ? <CodeBlock code={item.code} label="Predict this" badge="tsc clean" className="mt-3" /> : null}

              <div className="mt-2.5 space-y-2">
                {item.choices.map(function (choice, cIndex) {
                  const isAnswer = cIndex === item.answer;
                  const isPicked = selected === cIndex;
                  let tone =
                    "border-line bg-card2 text-muted hover:border-[#3a3a42] hover:text-white";
                  if (revealed && isAnswer) {
                    tone = "border-good/50 bg-good/10 text-good";
                  } else if (revealed && isPicked) {
                    tone = "border-danger/60 bg-danger/10 text-danger";
                  } else if (revealed) {
                    tone = "border-line/60 bg-card2/50 text-muted";
                  }

                  return (
                    <button
                      key={cIndex}
                      type="button"
                      disabled={revealed}
                      aria-pressed={isPicked}
                      onClick={function () {
                        choose(qIndex, cIndex);
                      }}
                      className={
                        "flex w-full items-start gap-2.5 rounded-panel border px-3 py-2 text-left text-[13px] leading-[1.7] transition-colors [overflow-wrap:anywhere] disabled:cursor-default " +
                        tone
                      }
                    >
                      <span className="mono mt-0.5 text-[10.5px] opacity-75">
                        {String.fromCharCode(65 + cIndex)}
                      </span>
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <Prose text={choice} />
                      </span>
                      {revealed && isAnswer ? (
                        <Check size={14} className="ml-auto mt-0.5 shrink-0 text-good" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <p
                ref={function (element) {
                  feedbackRefs.current[qIndex] = element;
                }}
                tabIndex={-1}
                aria-live="polite"
                className={
                  (revealed ? "mt-2.5 " : "") +
                  "text-[12.5px] leading-[1.75] [overflow-wrap:anywhere] outline-none " +
                  (correct ? "text-good" : "text-danger")
                }
              >
                {revealed ? (
                  <>
                    {correct ? "Correct. " : "Not quite. "}
                    <Prose text={item.why} />
                  </>
                ) : null}
              </p>
            </div>
          );
        })}
      </div>

      {answeredCount > 0 ? (
        <button
          type="button"
          onClick={reset}
          className="mono mt-4 text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-white"
        >
          {answeredCount === items.length ? "Try again" : "Reset answers"}
        </button>
      ) : null}
    </div>
  );
}
