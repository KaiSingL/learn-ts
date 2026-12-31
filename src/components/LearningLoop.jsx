import { useEffect, useId, useRef, useState } from "react";
import { getMystery } from "../data/mysteries.js";
import {
  LEARNING_LOOP_EVENT,
  dueReviews,
  gradeReview,
  readLearningLoop,
  saveModel,
  scheduleReview,
  writeLearningLoop,
} from "../lib/learningLoop.js";
import { QUIZ_RESET_EVENT } from "../lib/quizStorage.js";
import { navigate } from "../lib/router.js";
import { ArrowRight } from "lucide-react";
import { Prose } from "../lib/prose.jsx";
import Quiz from "./Quiz.jsx";

function updateLoop(updater, origin) {
  if (typeof window === "undefined") return null;
  const current = readLearningLoop(window.localStorage);
  const next = updater(current);
  if (next !== current) writeLearningLoop(window.localStorage, next, origin);
  return next;
}

export function scheduleWrongAnswer(lessonId, quizId, item) {
  updateLoop(function (state) {
    return scheduleReview(state, {
      id: "question:" + quizId + ":" + item.q,
      lessonId,
      kind: "question",
      prompt: item.q,
      answer: item.choices[item.answer] + ", " + item.why,
    });
  });
}

export function MysteryPrediction({ lesson }) {
  const mystery = getMystery(lesson.id);
  if (!mystery) return null;
  return (
    <div className="bg-card p-1 sm:p-2">
      <div className="mono mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
        Mystery first: predict before you read
      </div>
      <p className="mb-3 text-[12.5px] leading-[1.75] text-ink/85">
        Make one prediction. A wrong guess is useful: it shows exactly which part of the type system
        your current model is missing.
      </p>
      <Quiz
        items={[mystery]}
        id={"lesson-" + lesson.id + "-mystery"}
        label={"Lesson " + lesson.id + " mystery"}
        onAnswer={function (item, correct) {
          if (!correct) scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-mystery", item);
        }}
      />
    </div>
  );
}

// Unsaved model text is a draft, kept per lesson on this device. The
// step flow unmounts this component on every step switch, and losing a
// half-written model for peeking at a concept punishes exactly the
// back-and-forth the flow invites. Saving (or deleting) clears it.
function modelDraftKey(lessonId) {
  return "learnts.model-draft." + lessonId + ".v1";
}

export function MyModel({ lesson }) {
  const [savedText, setSavedText] = useState(function () {
    if (typeof window === "undefined") return "";
    return readLearningLoop(window.localStorage).models[String(lesson.id)] || "";
  });
  const [text, setText] = useState(function () {
    if (typeof window === "undefined") return savedText;
    try {
      const draft = window.localStorage.getItem(modelDraftKey(lesson.id));
      if (draft !== null) return draft;
    } catch (err) {}
    return savedText;
  });
  const [status, setStatus] = useState(null);
  const textareaId = useId();
  const statusRef = useRef(null);
  const draftRestored = text.trim() !== savedText.trim();

  useEffect(
    function () {
      function reread() {
        const stored = readLearningLoop(window.localStorage).models[String(lesson.id)] || "";
        setSavedText(stored);
        setText(stored);
        setStatus(null);
      }
      window.addEventListener(QUIZ_RESET_EVENT, reread);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, reread);
      };
    },
    [lesson.id]
  );

  const trimmed = text.trim();
  const unchanged = trimmed === savedText.trim();
  const deleting = trimmed === "" && savedText.trim() !== "";

  function save() {
    if (unchanged) return;
    updateLoop(
      function (state) {
        const existing = state.models[String(lesson.id)] || "";
        if (trimmed === existing.trim()) return state;
        let next = saveModel(state, lesson.id, trimmed);
        if (trimmed) {
          next = scheduleReview(next, {
            id: "model:" + lesson.id,
            lessonId: lesson.id,
            kind: "model",
            prompt: "Explain Lesson " + lesson.id + ", " + lesson.title + ", in your own model.",
            answer: trimmed,
          });
        }
        return next;
      },
      "my-model"
    );
    setSavedText(trimmed);
    setText(trimmed);
    try {
      window.localStorage.removeItem(modelDraftKey(lesson.id));
    } catch (err) {}
    setStatus(deleting ? "Deleted. Its recall review is removed too." : "Saved. Recall tomorrow");
    // The save button disables itself once unchanged; move focus to the
    // status instead of letting it drop to the body.
    requestAnimationFrame(function () {
      if (statusRef.current) statusRef.current.focus();
    });
  }

  return (
    <div className="bg-card p-1 sm:p-2">
      <div className="mono mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
        My model: say it without the lesson's words
      </div>
      <p className="mb-3 text-[12.5px] leading-[1.75] text-ink/85">
        In one or two lines: how does this part of the type system work, and why is it designed this way? Saving
        schedules a recall check for tomorrow. Clearing the text and saving deletes the model and its review.
      </p>
      <label htmlFor={textareaId} className="mono mb-2 block text-[10px] uppercase tracking-[0.14em] text-muted">
        My model for Lesson {lesson.id}: {lesson.title}
      </label>
      <textarea
        id={textareaId}
        value={text}
        onChange={function (event) {
          const next = event.target.value;
          setText(next);
          setStatus(null);
          try {
            if (next.trim() === savedText.trim()) {
              window.localStorage.removeItem(modelDraftKey(lesson.id));
            } else {
              window.localStorage.setItem(modelDraftKey(lesson.id), next);
            }
          } catch (err) {}
        }}
        rows={3}
        placeholder="My model: ..."
        className="w-full resize-y rounded-md border border-line bg-card px-3 py-2 text-[13px] leading-[1.8] text-ink outline-none placeholder:text-muted focus:border-accent/50"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={unchanged} className="btn h-8 px-3 disabled:opacity-40">
          {deleting ? "Delete saved model" : "Save my model"}
        </button>
        <span
          ref={statusRef}
          tabIndex={-1}
          aria-live="polite"
          className="mono text-[10px] text-good outline-none"
        >
          {status || ""}
        </span>
        {!status && draftRestored ? (
          <span className="mono text-[10px] text-muted">Unsaved draft kept on this device</span>
        ) : null}
        {!status && !draftRestored && unchanged && savedText ? (
          <span className="mono text-[10px] text-muted">Saved model unchanged, review not rescheduled</span>
        ) : null}
      </div>
    </div>
  );
}

export function ReviewQueue() {
  const [state, setState] = useState(function () {
    if (typeof window === "undefined") return { models: {}, reviews: [] };
    return readLearningLoop(window.localStorage);
  });
  const [revealed, setRevealed] = useState({});
  const [now, setNow] = useState(function () {
    return Date.now();
  });
  // Grading removes the focused button (and, for the last item, the
  // whole queue). Keep the announcement and a focus target alive so
  // keyboard and screen-reader users are told what happened instead of
  // being dropped at the top of the page with no explanation.
  const [announcement, setAnnouncement] = useState("");
  const headingRef = useRef(null);
  const answerRefs = useRef({});

  useEffect(function () {
    function reread() {
      setState(readLearningLoop(window.localStorage));
      setRevealed({});
      setNow(Date.now());
    }
    function onLoopChanged(event) {
      if (event.detail && event.detail.origin === "review-queue") return;
      reread();
    }
    function onStorage(event) {
      if (!event.key || event.key === "learnts.learning-loop.v1") reread();
    }
    window.addEventListener(QUIZ_RESET_EVENT, reread);
    window.addEventListener(LEARNING_LOOP_EVENT, onLoopChanged);
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(function () {
      setNow(Date.now());
    }, 60000);
    return function () {
      window.removeEventListener(QUIZ_RESET_EVENT, reread);
      window.removeEventListener(LEARNING_LOOP_EVENT, onLoopChanged);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, []);

  const due = dueReviews(state, now);
  if (due.length === 0 && !announcement) return null;

  function focusHeading() {
    requestAnimationFrame(function () {
      if (headingRef.current) headingRef.current.focus();
    });
  }

  function grade(review, remembered) {
    // Grade from the latest stored state, not a render closure, so rapid
    // grading cannot resurrect a review another surface already changed.
    const next = gradeReview(readLearningLoop(window.localStorage), review.id, remembered);
    writeLearningLoop(window.localStorage, next, "review-queue");
    setState(next);
    setNow(Date.now());
    setRevealed(function (current) {
      const copy = { ...current };
      delete copy[review.id];
      return copy;
    });
    setAnnouncement(
      remembered
        ? "Got it. That memory returns after a longer gap."
        : "Again tomorrow. That memory returns tomorrow."
    );
    focusHeading();
  }

  return (
    <section id="review-queue" className="rounded-card border border-line bg-card p-5 lg:p-6">
      <div className="mono mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
        Review queue: retrieve before you reread
      </div>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-[20px] font-bold tracking-[-0.02em] outline-none"
      >
        {due.length === 0
          ? "Review done for now"
          : due.length + " " + (due.length === 1 ? "memory" : "memories") + " due"}
      </h2>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <p className="mt-1 max-w-[62ch] text-[13px] leading-[1.7] text-muted">
        {due.length === 0
          ? announcement || "Nothing is due right now."
          : "Answer from memory first, then reveal. \u201cGot it\u201d stretches the next gap; \u201cAgain\u201d brings it back tomorrow."}
      </p>
      <div className="mt-4 space-y-3">
        {due.slice(0, 5).map(function (review) {
          const isRevealed = revealed[review.id] === true;
          return (
            <div key={review.id} className="bg-card p-1 sm:p-2">
              <div className="mono text-[10px] uppercase tracking-wide text-muted">
                Lesson {review.lessonId}: {review.kind === "model" ? "my model" : "missed question"}
              </div>
              <p className="mt-1.5 text-[13.5px] leading-[1.75] text-ink"><Prose text={review.prompt} /></p>
              {isRevealed ? (
                <>
                  <p
                    ref={function (element) {
                      answerRefs.current[review.id] = element;
                    }}
                    tabIndex={-1}
                    aria-live="polite"
                    className="mt-3 border-t border-line pt-3 text-[12.5px] leading-[1.75] text-ink/85 outline-none"
                  >
                    <Prose text={review.answer} />
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={function () { grade(review, false); }}
                      className="btn h-8 px-3"
                    >
                      Again tomorrow
                    </button>
                    <button
                      type="button"
                      onClick={function () { grade(review, true); }}
                      className="btn btn-brand h-8 px-3"
                    >
                      Got it
                    </button>
                    <button
                      type="button"
                      onClick={function () { navigate("/lesson/" + review.lessonId); }}
                      className="btn h-8 px-3"
                    >
                      Reopen lesson
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  aria-expanded={false}
                  onClick={function () {
                    setRevealed(function (current) {
                      return { ...current, [review.id]: true };
                    });
                    // The Reveal button unmounts; land focus on the
                    // answer it revealed.
                    requestAnimationFrame(function () {
                      const answer = answerRefs.current[review.id];
                      if (answer) answer.focus();
                    });
                  }}
                  className="btn mt-3 h-8 px-3"
                >
                  Reveal after recalling
                </button>
              )}
            </div>
          );
        })}
      </div>
      {due.length > 5 ? (
        <p className="mono mt-3 text-[10px] text-muted">Showing 5 of {due.length}; the rest stay queued.</p>
      ) : null}
    </section>
  );
}
