import { ExternalLink } from "lucide-react";
import TsBadge from "./TsBadge.jsx";
import { CHALLENGES } from "../data/challenges.js";
import { CHEATSHEET } from "../data/cheatsheet.js";
import { LESSONS } from "../data/lessons.js";
import { navigate } from "../lib/router.js";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line pb-12 pt-8">
      <div className="flex flex-col justify-between gap-6 sm:flex-row">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <TsBadge className="h-5 w-5" />
            <span className="text-[15px] font-bold tracking-tight text-white">
              Learn TS - TypeScript Without the Any
            </span>
          </div>
          <p className="max-w-[54ch] text-[12.5px] leading-[1.65] text-muted">
            Every TypeScript snippet and challenge solution in this course is verified against the
            real TypeScript compiler with strict mode, noUncheckedIndexedAccess,
            exactOptionalPropertyTypes, and noImplicitOverride enabled.
          </p>
          <div className="mono flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.08em]">
            <button
              type="button"
              onClick={function () {
                navigate("/lessons");
              }}
              className="text-muted transition-colors hover:text-white"
            >
              Lessons
            </button>
            <span className="text-faint">/</span>
            <button
              type="button"
              onClick={function () {
                navigate("/challenges");
              }}
              className="text-muted transition-colors hover:text-white"
            >
              Challenges
            </button>
            <span className="text-faint">/</span>
            <button
              type="button"
              onClick={function () {
                navigate("/tsconfig");
              }}
              className="text-muted transition-colors hover:text-white"
            >
              tsconfig
            </button>
            <span className="text-faint">/</span>
            <button
              type="button"
              onClick={function () {
                navigate("/cheatsheet");
              }}
              className="text-muted transition-colors hover:text-white"
            >
              Cheatsheet
            </button>
          </div>
        </div>

        <div className="space-y-2 text-[12px] leading-[1.7] text-muted sm:text-right">
          <div className="mono text-[11px]">
            {LESSONS.length} lessons / {CHALLENGES.length} challenges / {CHEATSHEET.length} syntax
            rows
          </div>
          <div className="flex flex-wrap gap-4 sm:justify-end">
            <a
              href="https://www.typescriptlang.org/docs/handbook/intro.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-accent transition-colors hover:text-highlight"
            >
              TS Handbook
              <ExternalLink size={11} />
            </a>
            <a
              href="https://www.typescriptlang.org/tsconfig/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-accent transition-colors hover:text-highlight"
            >
              TSConfig Reference
              <ExternalLink size={11} />
            </a>
            <a
              href="https://www.typescriptlang.org/docs/handbook/release-notes/overview.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-accent transition-colors hover:text-highlight"
            >
              Release Notes
              <ExternalLink size={11} />
            </a>
          </div>
          <div className="mono text-[10.5px] text-faint">
            Press Ctrl+K / Cmd+K to search anywhere
          </div>
        </div>
      </div>
    </footer>
  );
}
