import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { QUIZ_RESET_EVENT, readQuizStorage, writeQuizStorage } from "../lib/quizStorage.js";
import { Prose } from "../lib/prose.jsx";

export default function Quiz({ items, id, label = "Check your model" }) {
  const [picked, setPicked] = useState(function () {
    if (!id || typeof window === "undefined") return {};
    const stored = readQuizStorage(window.localStorage);
    return stored[id] || {};
  });

  useEffect(
    function () {
      if (!id || typeof window === "undefined") return undefined;
      function reread() {
        const stored = readQuizStorage(window.localStorage);
        setPicked(stored[id] || {});
      }
      window.addEventListener(QUIZ_RESET_EVENT, reread);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, reread);
      };
    },
    [id]
  );

  function writeThrough(next) {
    setPicked(next);
    if (!id || typeof window === "undefined") return;
    const all = readQuizStorage(window.localStorage);
    if (Object.keys(next).length === 0) {
      delete all[id];
    } else {
      all[id] = next;
    }
    writeQuizStorage(window.localStorage, all);
  }

  function choose(questionIndex, choiceIndex) {
    if (picked[questionIndex] !== undefined) return;
    const next = Object.assign({}, picked);
    next[questionIndex] = choiceIndex;
    writeThrough(next);
  }

  function reset() {
    writeThrough({});
  }

  const answeredCount = Object.keys(picked).length;
  let correctCount = 0;
  for (let i = 0; i < items.length; i += 1) {
    if (picked[i] === items[i].answer) correctCount += 1;
  }

  return (
    <div className="rounded-panel border border-line bg-card p-4 lg:p-5">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand" />
          <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white">
            {label}
          </span>
        </div>
        <span className="mono text-[10.5px] text-muted">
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
              <p className="text-[14px] leading-[1.6] text-ink">
                <span className="mono mr-2 text-[12px] text-accent">
                  {String(qIndex + 1).padStart(2, "0")}.
                </span>
                <Prose text={item.q} />
              </p>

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
                    tone = "border-line/60 bg-card2/50 text-faint";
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
                        "flex w-full items-start gap-2.5 rounded-panel border px-3 py-2 text-left text-[13px] leading-[1.55] transition-colors disabled:cursor-default " +
                        tone
                      }
                    >
                      <span className="mono mt-0.5 text-[10.5px] opacity-75">
                        {String.fromCharCode(65 + cIndex)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Prose text={choice} />
                      </span>
                      {revealed && isAnswer ? (
                        <Check size={14} className="ml-auto mt-0.5 shrink-0 text-good" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {revealed ? (
                <p
                  className={
                    "mt-2.5 text-[12.5px] leading-[1.6] " +
                    (correct ? "text-good" : "text-danger")
                  }
                >
                  {correct ? "Correct. " : "Not quite. "}
                  <Prose text={item.why} />
                </p>
              ) : null}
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
