import { useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  filterTsconfig,
  RECOMMENDED_TSCONFIG,
  TSCONFIG_CATEGORIES,
} from "../data/tsconfig.js";
import { Prose } from "../lib/prose.jsx";
import { navigate } from "../lib/router.js";
import CodeBlock from "./CodeBlock.jsx";
import { PageHeader } from "./PageHeader.jsx";

export default function Tsconfig() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const rows = filterTsconfig(query, category);

  return (
    <div>
      <PageHeader
        eyebrow="Section 03 / tsconfig"
        title="Strict compiler flags"
        subtitle="What each `tsconfig.json` flag actually catches, its default value, and the real migration cost."
        aside={
          <div className="flex w-full items-center gap-2 lg:w-[330px]">
            <div className="relative min-w-0 flex-1">
              <input
                value={query}
                onChange={function (event) {
                  setQuery(event.target.value);
                }}
                placeholder="Filter: strict, indexed, override..."
                aria-label="Filter tsconfig flags"
                className="h-9 w-full rounded-panel border border-line bg-card2 px-3 pr-10 text-[12.5px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
              />
              <span className="mono pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted">
                {rows.length}
              </span>
            </div>
            <button
              type="button"
              onClick={function () {
                setQuery("");
                setCategory("all");
              }}
              className="btn h-9 shrink-0 px-3"
            >
              Clear
            </button>
          </div>
        }
      />

      <div className="mb-6">
        <CodeBlock
          code={RECOMMENDED_TSCONFIG}
          lang="json"
          label="Recommended baseline tsconfig.json"
        />
      </div>

      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {TSCONFIG_CATEGORIES.map(function (item) {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={function () {
                setCategory(item);
              }}
              aria-pressed={active}
              className={
                "mono shrink-0 rounded-panel border px-3 py-1.5 text-[10.5px] uppercase tracking-[0.1em] transition-colors " +
                (active
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-card text-muted hover:border-[#3a3a42] hover:text-white")
              }
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-panel border border-line bg-card md:block">
        <div className="mono grid grid-cols-[1.1fr_1.65fr_0.75fr_1.2fr_64px] items-center gap-3 border-b border-line bg-card2 px-4 py-2.5 text-[10px] uppercase tracking-[0.12em] text-muted">
          <div>Flag</div>
          <div>What it catches</div>
          <div>Default</div>
          <div>Cost / note</div>
          <div className="text-right">Lesson</div>
        </div>
        <div className="divide-y divide-line">
          {rows.map(function (row) {
            return (
              <div
                key={row.flag}
                className="grid grid-cols-[1.1fr_1.65fr_0.75fr_1.2fr_64px] items-start gap-3 px-4 py-3.5 text-[13px] leading-[1.58] transition-colors hover:bg-card2/60"
              >
                <div>
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mono inline-flex items-center gap-1 break-all text-[12px] font-semibold text-accent hover:text-highlight"
                  >
                    <span>{row.flag}</span>
                    <ExternalLink size={10} className="shrink-0" />
                  </a>
                  <div className="mono mt-1 text-[10px] uppercase tracking-[0.08em] text-faint">
                    rec: {row.recommended}
                  </div>
                </div>
                <div className="text-ink/90">
                  <Prose text={row.catches} />
                </div>
                <div className="mono text-[11.5px] text-muted">{row.defaultVal}</div>
                <div className="text-[12.5px] text-muted">
                  <Prose text={row.cost} />
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    onClick={function () {
                      navigate("/lesson/" + row.lesson);
                    }}
                    className="mono rounded-[4px] border border-line bg-card2 px-2 py-0.5 text-[10.5px] text-accent hover:border-brand"
                  >
                    {String(row.lesson).padStart(2, "0")}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {rows.length === 0 ? (
          <div className="px-4 py-10 text-center text-[13px] text-muted">
            No tsconfig flags match that filter.
          </div>
        ) : null}
      </div>

      <div className="space-y-2.5 md:hidden">
        {rows.map(function (row) {
          return (
            <div key={row.flag} className="rounded-panel border border-line bg-card p-4">
              <div className="mono mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
                <span className="text-muted">{row.category}</span>
                <button
                  type="button"
                  onClick={function () {
                    navigate("/lesson/" + row.lesson);
                  }}
                  className="text-accent"
                >
                  Lesson {String(row.lesson).padStart(2, "0")}
                </button>
              </div>
              <a
                href={row.url}
                target="_blank"
                rel="noreferrer"
                className="mono inline-flex items-center gap-1 break-all text-[13px] font-semibold text-accent"
              >
                <span>{row.flag}</span>
                <ExternalLink size={11} />
              </a>
              <div className="mono mt-1 text-[11px] text-faint">
                Default: {row.defaultVal} / Recommended: {row.recommended}
              </div>
              <p className="mt-2 text-[13px] leading-[1.6] text-ink/90">
                <Prose text={row.catches} />
              </p>
              <p className="mt-2 rounded-panel border border-line bg-card2 p-2.5 text-[12px] leading-[1.55] text-muted">
                <Prose text={row.cost} />
              </p>
            </div>
          );
        })}
        {rows.length === 0 ? (
          <div className="rounded-panel border border-dashed border-line p-6 text-center text-[13px] text-muted">
            No tsconfig flags match that filter.
          </div>
        ) : null}
      </div>
    </div>
  );
}
