import { useState } from "react";
import { Eye, EyeOff, Lightbulb } from "lucide-react";
import { CHALLENGE_HARNESS, CHALLENGES } from "../data/challenges.js";
import { Prose } from "../lib/prose.jsx";
import { navigate } from "../lib/router.js";
import CodeBlock from "./CodeBlock.jsx";
import { PageHeader } from "./PageHeader.jsx";

function difficultyClass(level) {
  if (level === "Warmup") return "border-good/40 bg-good/10 text-good";
  if (level === "Medium") return "border-brand/50 bg-brand/15 text-accent";
  return "border-danger/45 bg-danger/10 text-danger";
}

function ChallengeCard({ challenge, index }) {
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  return (
    <article className="overflow-hidden rounded-card border border-line bg-card p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="mono flex h-6 w-7 items-center justify-center rounded-[5px] border border-line bg-card2 text-[10.5px] font-bold text-accent">
            {String(index + 1).padStart(2, "0")}
          </span>
          <h2 className="mono text-[16px] font-semibold text-white">{challenge.title}</h2>
          <span
            className={
              "mono rounded-[4px] border px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] " +
              difficultyClass(challenge.difficulty)
            }
          >
            {challenge.difficulty}
          </span>
        </div>
        <button
          type="button"
          onClick={function () {
            navigate("/lesson/" + challenge.lesson);
          }}
          className="mono rounded-[4px] border border-line bg-card2 px-2 py-0.5 text-[10.5px] text-accent transition-colors hover:border-brand"
        >
          Lesson {String(challenge.lesson).padStart(2, "0")}
        </button>
      </div>

      <p className="mt-3 max-w-prose text-[14px] leading-[1.68] text-ink/90">
        <Prose text={challenge.prompt} />
      </p>

      <div className="mt-4 space-y-3">
        <CodeBlock
          code={challenge.starter + "\n\n" + challenge.tests}
          label="Starter + type assertions"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={function () {
              setShowHint(function (v) {
                return !v;
              });
            }}
            aria-expanded={showHint}
            className="btn h-8 px-3"
          >
            <Lightbulb size={12} />
            <span>{showHint ? "Hide hint" : "Show hint"}</span>
          </button>
          <button
            type="button"
            onClick={function () {
              setShowSolution(function (v) {
                return !v;
              });
            }}
            aria-expanded={showSolution}
            className={"btn h-8 px-3 " + (showSolution ? "" : "btn-brand")}
          >
            {showSolution ? <EyeOff size={12} /> : <Eye size={12} />}
            <span>{showSolution ? "Hide solution" : "Reveal verified solution"}</span>
          </button>
        </div>

        {showHint ? (
          <div className="rounded-panel border border-brand/40 bg-brand/10 px-3.5 py-2.5 text-[13px] leading-[1.75] text-ink/90">
            <Prose text={challenge.hint} />
          </div>
        ) : null}

        {showSolution ? (
          <div className="anim-fade-in space-y-2.5">
            <CodeBlock
              code={challenge.solution}
              label="Verified solution"
              badge="tsc clean"
            />
            <p className="text-[13px] leading-[1.65] text-muted">
              <Prose text={challenge.explanation} />
            </p>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default function Challenges() {
  return (
    <div>
      <PageHeader
        eyebrow={"Section 02 / " + CHALLENGES.length + " type challenges"}
        title="Type-level puzzles"
        subtitle="Eight classic type-level exercises. Every solution is compiled against its `Expect<Equal<...>>` assertions by the same `tsc` harness that gates the lessons."
      />

      <div className="mb-6">
        <CodeBlock
          code={CHALLENGE_HARNESS}
          label="Shared compile-time assertion helpers"
          badge="tsc clean"
        />
      </div>

      <div className="space-y-4">
        {CHALLENGES.map(function (challenge, index) {
          return <ChallengeCard key={challenge.id} challenge={challenge} index={index} />;
        })}
      </div>
    </div>
  );
}
