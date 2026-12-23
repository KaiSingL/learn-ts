import { ArrowLeft, ArrowRight, Check, ChevronDown, ExternalLink } from "lucide-react";
import { Prose } from "../lib/prose.jsx";
import CodeBlock from "./CodeBlock.jsx";
import Quiz from "./Quiz.jsx";

export default function LessonCard({
  lesson,
  expanded,
  onToggle,
  progress,
  onNavigate,
  isFirst,
  isLast,
}) {
  const done = progress.isDone(lesson.id);
  const firstHeroLine = lesson.hero.split("\n")[0];

  return (
    <article
      id={"lesson-" + lesson.id}
      className={
        "overflow-hidden rounded-card border bg-card transition-colors " +
        (expanded ? "border-brand/70" : "border-line hover:border-[#3a3a42]")
      }
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={"lesson-body-" + lesson.id}
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left lg:px-6 lg:py-5"
      >
        <div className="flex min-w-0 gap-4">
          <span
            className={
              "mono flex h-7 w-9 shrink-0 items-center justify-center rounded-[5px] border text-[11.5px] font-bold " +
              (expanded
                ? "border-brand bg-brand text-white"
                : done
                  ? "border-good/45 bg-good/15 text-good"
                  : "border-line bg-card2 text-accent")
            }
          >
            {String(lesson.id).padStart(2, "0")}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[16px] font-semibold text-white lg:text-[17px]">
                {lesson.title}
              </span>
              {done ? (
                <span className="mono inline-flex items-center gap-1 rounded-[4px] border border-good/40 bg-good/10 px-2 py-0.5 text-[9.5px] uppercase tracking-[0.1em] text-good">
                  <Check size={10} />
                  done
                </span>
              ) : null}
            </span>
            <span className="mt-1.5 block text-[13.5px] leading-[1.55] text-muted">
              <Prose text={lesson.tagline} />
            </span>
          </span>
        </div>

        <span
          className={
            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-transform " +
            (expanded
              ? "rotate-180 border-brand bg-brand text-white"
              : "border-line bg-card2 text-muted")
          }
        >
          <ChevronDown size={14} />
        </span>
      </button>

      {!expanded ? (
        <div className="px-5 pb-4 lg:px-6">
          <div className="mono truncate rounded-panel border border-line/70 bg-card2 px-3 py-2 text-[11.5px] text-faint">
            {firstHeroLine}
          </div>
        </div>
      ) : (
        <div
          id={"lesson-body-" + lesson.id}
          className="anim-fade-in border-t border-line bg-ground/65"
        >
          <div className="space-y-6 p-5 lg:p-6">
            <div className="space-y-2">
              <div className="mono flex flex-wrap items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.12em]">
                <span className="text-accent">Key sample</span>
                <a
                  href={lesson.source}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 normal-case tracking-normal text-muted transition-colors hover:text-accent"
                >
                  <span>Handbook reference</span>
                  <ExternalLink size={11} />
                </a>
              </div>
              <CodeBlock
                code={lesson.hero}
                label={"Lesson " + String(lesson.id).padStart(2, "0")}
                badge="tsc clean"
              />
            </div>

            <div className="space-y-6">
              {lesson.sections.map(function (section, index) {
                return (
                  <section
                    key={section.heading}
                    className="border-t border-line/80 pt-5 first:border-t-0 first:pt-0"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="mono text-[11px] text-accent">
                        {String(lesson.id).padStart(2, "0")}.{index + 1}
                      </span>
                      <h3 className="text-[15.5px] font-semibold text-white">{section.heading}</h3>
                    </div>
                    <p className="mt-2 max-w-prose text-[14px] leading-[1.7] text-ink/85">
                      <Prose text={section.body} />
                    </p>
                    {section.code ? (
                      <CodeBlock
                        code={section.code}
                        label="Valid TypeScript"
                        badge="tsc clean"
                        className="mt-3"
                      />
                    ) : null}
                    {section.badCode ? (
                      <CodeBlock
                        code={section.badCode.code}
                        label="Rejected by tsc"
                        badge={"TS" + section.badCode.error}
                        tone="danger"
                        note={section.badCode.note}
                        className="mt-3"
                      />
                    ) : null}
                  </section>
                );
              })}
            </div>

            <div className="rounded-panel border border-line bg-card p-4">
              <div className="mono mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-highlight">
                Takeaways
              </div>
              <ul className="space-y-1.5">
                {lesson.checklist.map(function (item) {
                  return (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-[13px] leading-[1.6] text-ink/85"
                    >
                      <Check size={14} className="mt-1 shrink-0 text-good" />
                      <span>
                        <Prose text={item} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Quiz
              items={lesson.quiz}
              id={"lesson-" + lesson.id + "-quiz"}
              label={"Lesson " + String(lesson.id).padStart(2, "0") + " check"}
            />

            <button
              type="button"
              onClick={function () {
                progress.toggle(lesson.id);
              }}
              aria-pressed={done}
              className={
                "mono flex w-full items-center justify-center gap-2 rounded-panel border px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors " +
                (done
                  ? "border-good/50 bg-good/15 text-good"
                  : "border-line bg-card text-muted hover:border-brand/60 hover:text-white")
              }
            >
              <Check size={14} />
              <span>{done ? "Marked complete" : "Mark lesson complete"}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isFirst}
                onClick={function () {
                  onNavigate("/lesson/" + (lesson.id - 1));
                }}
                className="btn h-9 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowLeft size={13} />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={function () {
                  onNavigate("/lesson/" + (lesson.id + 1));
                }}
                className="btn h-9 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <span>Next</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
