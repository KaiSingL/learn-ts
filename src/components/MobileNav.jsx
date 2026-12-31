import { useEffect, useRef } from "react";
import { Check, Menu, Search, X } from "lucide-react";
import TsBadge from "./TsBadge.jsx";
import { LESSONS } from "../data/lessons.js";
import { PRIMARY_NAV, TAIL_NAV } from "../data/nav.js";
import { countDone } from "../lib/progress.js";
import { navigate } from "../lib/router.js";
import { Kbd } from "./Kbd.jsx";
import { ProgressBar } from "./PageHeader.jsx";
import { restoreFocus, trapTabKey } from "../lib/modalFocus.js";

export default function MobileNav({ open, onOpen, onClose, route, progress, onOpenPalette, onResetAll }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const menuButtonRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  // onClose arrives as a fresh inline function on every App render.
  // Depending on it reran this effect while the drawer was open:
  // cleanup restored focus to the menu button, then the timer yanked
  // it back to Close. Read it through a ref and depend on open only.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(
    function () {
      if (!open || typeof document === "undefined") return undefined;
      previouslyFocusedRef.current = menuButtonRef.current || document.activeElement;
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const timer = window.setTimeout(function () {
        if (closeRef.current) closeRef.current.focus();
      }, 10);
      function onKey(event) {
        if (event.key === "Escape") onCloseRef.current();
        trapTabKey(event, dialogRef.current);
      }
      window.addEventListener("keydown", onKey);
      return function () {
        window.clearTimeout(timer);
        document.body.style.overflow = previous;
        window.removeEventListener("keydown", onKey);
        restoreFocus(previouslyFocusedRef.current);
        previouslyFocusedRef.current = null;
      };
    },
    [open]
  );

  const lessonIds = LESSONS.map(function (lesson) {
    return lesson.id;
  });
  const done = countDone(progress.completed, lessonIds);

  function go(path) {
    onClose();
    navigate(path);
  }

  return (
    <>
      <header className="safe-header sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ground px-3 lg:hidden">
        <a href="#/" className="flex items-center gap-2.5" aria-label="Learn TS home">
          <TsBadge className="h-6 w-6" />
          <span className="text-[15px] font-bold tracking-tight text-white">Learn TS</span>
        </a>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Search course"
            className="btn h-9 w-9"
          >
            <Search size={15} />
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={onOpen}
            aria-label="Open navigation menu"
            aria-expanded={open}
            className="btn h-9 w-9"
          >
            <Menu size={16} />
          </button>
        </div>
      </header>

      {open ? (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Course navigation"
        >
          <button
            type="button"
            className="anim-fade-in absolute inset-0 bg-ground/90 backdrop-blur-[2px]"
            aria-label="Close navigation menu"
            onClick={onClose}
          />
          <div
            className="anim-slide-in-left scrollbar-auto-hide relative flex h-full w-[min(320px,88vw)] flex-col overflow-y-auto border-r border-line bg-ground"
            style={{ paddingTop: "var(--safe-top)", paddingBottom: "calc(2.5rem + var(--safe-bottom))" }}
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-3">
              <div className="flex items-center gap-2.5">
                <TsBadge className="h-6 w-6" />
                <span className="text-[15px] font-bold tracking-tight text-white">Learn TS</span>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="btn h-9 w-9"
                aria-label="Close navigation menu"
              >
                <X size={16} />
              </button>
            </div>

            <div className="px-4 pt-4">
              <button
                type="button"
                onClick={function () {
                  onClose();
                  onOpenPalette();
                }}
                className="flex h-10 w-full items-center gap-2 rounded-panel border border-line bg-card2 px-3 text-[12.5px] text-muted"
              >
                <Search size={14} />
                <span>Search lessons and flags</span>
                <span className="ml-auto">
                  <Kbd mod="K" />
                </span>
              </button>
            </div>

            <nav className="px-4 py-4" aria-label="Course">
              <div className="grid grid-cols-2 gap-2">
                {PRIMARY_NAV.concat(TAIL_NAV).map(function (item) {
                  const active = route.path === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={function () {
                        go(item.path);
                      }}
                      className={
                        "mono h-10 rounded-panel border px-2 text-[10.5px] uppercase tracking-[0.06em] " +
                        (active
                          ? "border-brand/60 bg-brand/20 text-white"
                          : "border-line bg-card2 text-muted")
                      }
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="mb-2 mt-5 flex items-center justify-between">
                <span className="mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Lessons
                </span>
                <span className="mono text-[10px] text-faint">{LESSONS.length}</span>
              </div>

              <div className="space-y-1.5">
                {LESSONS.map(function (lesson) {
                  const active = route.path === "/lesson" && Number(route.param) === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={function () {
                        go("/lesson/" + lesson.id);
                      }}
                      className={
                        "flex w-full items-center gap-3 rounded-panel border px-3 py-2.5 text-left " +
                        (active
                          ? "border-brand/60 bg-brand/15 text-white"
                          : "border-line/70 bg-card2 text-ink")
                      }
                    >
                      <span className="mono w-6 text-[11px] text-accent">
                        {String(lesson.id).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px]">{lesson.title}</span>
                      {progress.isDone(lesson.id) ? (
                        <Check size={13} className="shrink-0 text-good" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 rounded-panel border border-line bg-card p-3">
                <div className="mono mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
                  <span className="text-muted">Progress</span>
                  <span className="text-ink">
                    {done} / {LESSONS.length}
                  </span>
                </div>
                <ProgressBar value={done} total={LESSONS.length} label="Lessons completed" />
                {onResetAll ? (
                  <button type="button" onClick={function () { if (onResetAll()) onClose(); }} className="mono mt-3 text-[10px] uppercase tracking-wider text-muted transition-colors hover:text-danger">
                    Reset all progress
                  </button>
                ) : null}
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
