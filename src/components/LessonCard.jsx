import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink } from "lucide-react";
import { getDiagram } from "../data/diagrams.js";
import { getExercise } from "../data/exercises.js";
import { getInlineCheck } from "../data/inlineChecks.js";
import { getUsagePreview } from "../data/usagePreviews.js";
import { Prose } from "../lib/prose.jsx";
import { QUIZ_RESET_EVENT } from "../lib/quizStorage.js";
import CodeBlock from "./CodeBlock.jsx";
import { MyModel, MysteryPrediction, scheduleWrongAnswer } from "./LearningLoop.jsx";
import { ProgressBar } from "./PageHeader.jsx";
import Playground from "./Playground.jsx";
import Quiz from "./Quiz.jsx";
import TypeDiagram from "./TypeDiagram.jsx";
const STEP_STORAGE_KEY = "learnts.lesson-step.v1";
export default function LessonCard({ lesson, progress, completedCount, totalCount, onNavigate, previousLesson, nextLesson }) {
  const [showSolution, setShowSolution] = useState(false);
  const bodyRef = useRef(null);
  const steps = [{ id: "mystery", label: "Mystery" }, { id: "usage", label: "Usage first" }]
    .concat(lesson.sections.map(function (section, index) { return { id: "concept-" + index, label: "Concept " + (index + 1), conceptIndex: index }; }))
    .concat([{ id: "exercise", label: "Exercise" }, { id: "rules", label: "Rules" }, { id: "quiz", label: "Check" }, { id: "model", label: "My model" }]);
  const [stepIndex, setStepIndex] = useState(function () {
    if (typeof window === "undefined") return 0;
    try { const saved = JSON.parse(window.localStorage.getItem(STEP_STORAGE_KEY) || "{}"); const value = Number(saved[String(lesson.id)]); return Number.isFinite(value) ? Math.min(Math.max(value, 0), steps.length - 1) : 0; } catch (err) { return 0; }
  });
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const done = progress.isDone(lesson.id);
  const usage = getUsagePreview(lesson.id);
  const exercise = getExercise(lesson.id);
  function goToStep(nextIndex) {
    const clamped = Math.min(Math.max(nextIndex, 0), steps.length - 1);
    setStepIndex(clamped);
    try { const saved = JSON.parse(window.localStorage.getItem(STEP_STORAGE_KEY) || "{}"); saved[String(lesson.id)] = clamped; window.localStorage.setItem(STEP_STORAGE_KEY, JSON.stringify(saved)); } catch (err) {}
    if (bodyRef.current) bodyRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }
  useEffect(function () {
    function onKeyDown(event) {
      const tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target && event.target.isContentEditable)) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      // An open diagram modal, navigation drawer or search palette owns
      // the keyboard: arrows must not move the lesson behind it.
      if (document.querySelector('[aria-modal="true"]')) return;
      if (event.key === "ArrowRight") goToStep(stepIndex + 1);
      if (event.key === "ArrowLeft") goToStep(stepIndex - 1);
    }
    window.addEventListener("keydown", onKeyDown);
    return function () { window.removeEventListener("keydown", onKeyDown); };
  }, [stepIndex, steps.length]);
  useEffect(function () {
    function onReset() {
      setStepIndex(0);
      setShowSolution(false);
      if (bodyRef.current) bodyRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
    window.addEventListener(QUIZ_RESET_EVENT, onReset);
    return function () { window.removeEventListener(QUIZ_RESET_EVENT, onReset); };
  }, []);
  function conceptStep(index) {
    const section = lesson.sections[index];
    const check = getInlineCheck(lesson.id, index);
    return (
      <section className="bg-card p-1 sm:p-2" aria-label={"Concept " + (index + 1)}>
        <div className="mono mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">Concept {index + 1} of {lesson.sections.length}: one idea, then next</div>
        <h2 className="text-[18px] font-semibold leading-[1.4] text-white">{section.heading}</h2>
        <p className="mt-3 max-w-prose text-[14.5px] leading-[1.85] text-ink/90"><Prose text={section.body} /></p>
        {section.code ? <CodeBlock code={section.code} label="Valid TypeScript" badge="tsc clean" className="mt-4" /> : null}
        {section.badCode ? <CodeBlock code={section.badCode.code} label="Rejected by tsc" badge={"TS" + section.badCode.error} tone="danger" note={section.badCode.note} className="mt-4" /> : null}
        {getDiagram(lesson.id, index) ? <TypeDiagram lessonId={lesson.id} conceptIndex={index} /> : null}
        {check ? <div className="mt-5"><Quiz items={[check]} id={"lesson-" + lesson.id + "-concept-" + index + "-check"} label="Quick check" onAnswer={function (item, correct) { if (!correct) scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-concept-" + index + "-check", item); }} /></div> : null}
      </section>
    );
  }
  return (
    <article id={"lesson-" + lesson.id} className="flex min-h-0 flex-1 flex-col overflow-hidden border-y border-brand/40 bg-card sm:rounded-card sm:border">
      <div className="flex w-full shrink-0 items-start justify-between gap-3 px-3 py-2.5 sm:px-5 sm:py-3 lg:px-6 lg:py-4">
        <div className="flex min-w-0 gap-2 sm:gap-4">
          <span className="mono hidden h-7 w-9 shrink-0 items-center justify-center rounded-[5px] border border-brand bg-brand text-[11.5px] font-bold text-white sm:flex">{String(lesson.id).padStart(2, "0")}</span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <h1 className="text-[15px] font-semibold leading-[1.3] text-white sm:text-[16px] lg:text-[17px]">{lesson.title}</h1>
              {done ? <span className="mono hidden items-center gap-1 rounded-[4px] border border-good/40 bg-good/10 px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] text-good sm:inline-flex"><Check size={10} /> done</span> : null}
            </span>
            <span className="mt-1.5 hidden text-[13.5px] leading-[1.7] text-muted sm:block"><Prose text={lesson.tagline} /></span>
          </span>
        </div>
        {totalCount ? (
          <div className="flex w-[84px] shrink-0 items-center gap-2 self-center sm:w-[128px] lg:hidden">
            <ProgressBar
              value={completedCount}
              total={totalCount}
              label="Course progress"
              valueText={"Lesson " + lesson.id + " of " + totalCount + ", " + completedCount + " completed, " + (totalCount - completedCount) + " to go"}
            />
            <span aria-hidden="true" className="mono shrink-0 text-[10px] leading-none text-muted">{completedCount}/{totalCount}</span>
          </div>
        ) : null}
      </div>
      <div id={"lesson-body-" + lesson.id} className="anim-fade-in flex min-h-0 flex-1 flex-col border-t border-line bg-card">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col p-2 sm:p-5 lg:p-6">
          <div className="mb-2 shrink-0 sm:mb-4">
            <div className="mb-1 flex items-center justify-between gap-3 sm:mb-2">
              <div className="mono text-[10px] uppercase tracking-[0.14em] text-muted">Step {stepIndex + 1} of {steps.length}: {step.label}</div>
              <div className="mono hidden text-[10px] text-muted sm:block">Left and right arrows to move</div>
            </div>
            <div className="flex gap-1" aria-label="Lesson steps">
              {steps.map(function (item, index) { return <button key={item.id} type="button" title={item.label} aria-label={"Go to " + item.label} aria-current={index === stepIndex ? "step" : undefined} onClick={function () { goToStep(index); }} className="group min-w-0 flex-1 py-2.5"><span className={"block h-1.5 rounded-full transition-colors " + (index === stepIndex ? "bg-accent" : index < stepIndex ? "bg-good/60" : "bg-line group-hover:bg-muted/50")} /></button>; })}
            </div>
          </div>
          <div ref={bodyRef} className="scrollbar-auto-hide min-h-0 flex-1 overflow-y-auto pr-1" tabIndex={0} aria-label="Lesson step content">
            {step.id === "mystery" ? <MysteryPrediction lesson={lesson} /> : null}
            {step.id === "usage" ? (
              <div className="space-y-5 bg-card p-1 sm:p-2">
                <div><div className="mono mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">Goal</div><p className="text-[14.5px] leading-[1.85] text-ink/90"><Prose text={lesson.tagline} /></p></div>
                {usage ? <div><div className="mono mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">Usage first: how you will use it</div><p className="mb-3 text-[14.5px] leading-[1.85] text-ink/90"><Prose text={usage.text} /></p><CodeBlock label="Everyday spelling: preview only" code={usage.code} badge="tsc clean" /></div> : null}
                <div>
                  <div className="mono mb-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.12em]"><span className="text-accent">Key sample</span><a href={lesson.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 normal-case tracking-normal text-muted transition-colors hover:text-accent"><span>Handbook reference</span><ExternalLink size={11} /></a></div>
                  <CodeBlock code={lesson.hero} label={"Lesson " + String(lesson.id).padStart(2, "0")} badge="tsc clean" />
                </div>
              </div>
            ) : null}
            {step.conceptIndex !== undefined ? conceptStep(step.conceptIndex) : null}
            {step.id === "exercise" && exercise ? (
              <div className="bg-card p-1 sm:p-2">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="mono text-[11px] font-semibold uppercase tracking-[0.12em] text-white">Exercise</span><button type="button" onClick={function () { setShowSolution(!showSolution); }} aria-expanded={showSolution} className="mono text-[10px] uppercase tracking-wide text-accent hover:text-highlight">{showSolution ? "Hide solution" : "Reveal solution"}</button></div>
                <p className="text-[14.5px] leading-[1.85] text-ink/90"><Prose text={exercise.prompt} /></p>
                <p className="mt-2 text-[12.5px] leading-[1.75] text-muted">Code it here: Run executes the emitted JavaScript, Check type-checks with the real TypeScript compiler and runs the exercise assertions. Your code is saved on this device.</p>
                <div className="mt-4">
                  <Playground
                    embedded
                    initialCode={exercise.starter}
                    initialLabel={"Lesson " + lesson.id + " exercise"}
                    initialCheckLessonId={lesson.id}
                    storageKey={"learnts.exercise." + lesson.id + ".v1"}
                    exercise={exercise}
                  />
                </div>
                {showSolution ? <div className="mt-5 border-t border-line pt-4"><CodeBlock code={exercise.solution} label="Solution" badge="tsc clean" /><p className="mt-3 text-[13px] leading-[1.8] text-muted"><Prose text={exercise.note} /></p></div> : null}
              </div>
            ) : null}
            {step.id === "rules" ? (
              <div className="bg-card p-1 sm:p-2"><div className="mono mb-3 text-[10px] uppercase tracking-[0.14em] text-muted">Rules to remember</div>
                <ul className="space-y-2.5">{lesson.checklist.map(function (item) { return <li key={item} className="flex items-start gap-2 text-[13.5px] leading-[1.75] text-ink/90"><Check size={14} className="mt-1 shrink-0 text-good" /><span><Prose text={item} /></span></li>; })}</ul>
              </div>
            ) : null}
            {step.id === "quiz" ? <Quiz items={lesson.quiz} id={"lesson-" + lesson.id + "-quiz"} label={"Lesson " + String(lesson.id).padStart(2, "0") + " check"} onAnswer={function (item, correct) { if (!correct) scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-quiz", item); }} /> : null}
            {step.id === "model" ? (
              <div className="space-y-4"><MyModel lesson={lesson} />
                <button type="button" onClick={function () { progress.toggle(lesson.id); }} aria-pressed={done} className={"mono flex w-full items-center justify-center gap-2 rounded-panel border px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors " + (done ? "border-good/50 bg-good/15 text-good" : "border-line bg-card text-muted hover:border-brand/60 hover:text-white")}><Check size={14} /><span>{done ? "Marked complete" : "Mark lesson complete"}</span></button>
              </div>
            ) : null}
          </div>
          <div className="lesson-bottom-bar mt-2 grid shrink-0 grid-cols-2 items-center gap-2 border-t border-line bg-card p-1.5 sm:mt-4 sm:p-2">
            <button type="button" disabled={stepIndex === 0 && !previousLesson} aria-label={stepIndex > 0 ? "Back to " + steps[stepIndex - 1].label : previousLesson ? "Back to Lesson " + previousLesson.id + ": " + previousLesson.title : "Back"} onClick={function () { if (stepIndex > 0) goToStep(stepIndex - 1); else if (previousLesson) onNavigate("/lesson/" + previousLesson.id); }} className="mono flex h-9 min-w-0 items-center sm:h-11 justify-center gap-1.5 rounded-md border border-line bg-card px-3 text-[10px] uppercase tracking-wide text-muted transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft size={12} className="shrink-0" /><span className="truncate">{stepIndex > 0 ? "Back: " + steps[stepIndex - 1].label : previousLesson ? "Back: Lesson " + previousLesson.id + " " + previousLesson.title : "Back"}</span></button>
            <button type="button" disabled={stepIndex === steps.length - 1 && !nextLesson} aria-label={stepIndex < steps.length - 1 ? "Next: " + steps[stepIndex + 1].label : nextLesson ? "Next: Lesson " + nextLesson.id + ": " + nextLesson.title : "Next"} onClick={function () { if (stepIndex < steps.length - 1) goToStep(stepIndex + 1); else if (nextLesson) onNavigate("/lesson/" + nextLesson.id); }} className="btn btn-brand flex h-9 min-w-0 items-center sm:h-11 justify-center gap-1.5 px-3 text-[10px] disabled:cursor-not-allowed disabled:opacity-40"><span className="truncate">{stepIndex < steps.length - 1 ? "Next: " + steps[stepIndex + 1].label : nextLesson ? "Next: Lesson " + nextLesson.id + " " + nextLesson.title : "Next"}</span><ArrowRight size={12} className="shrink-0" /></button>
          </div>
        </div>
      </div>
    </article>
  );
}
