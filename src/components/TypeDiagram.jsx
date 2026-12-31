import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getDiagram } from "../data/diagrams.js";
import { restoreFocus, trapTabKey } from "../lib/modalFocus.js";

// Type diagrams are Mermaid flowcharts rendered to SVG by Pele.
// The CDN script is loaded once, only when a lesson step shows a diagram.
// A failed load clears the cached promise and removes the script so the
// next diagram (or a retry) can load it again instead of failing forever.
const PELE_CDNS = [
  "https://cdn.jsdelivr.net/npm/pele@1/dist/pele.global.js",
  "https://unpkg.com/pele@1/dist/pele.global.js",
];
const PELE_LOAD_TIMEOUT_MS = 10000;
let peleLoadPromise = null;

function loadPeleOnce(src) {
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    let settled = false;
    const timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      script.remove();
      reject(new Error("Pele timed out loading from " + src));
    }, PELE_LOAD_TIMEOUT_MS);
    script.src = src;
    script.async = true;
    script.onload = function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (window.pele) {
        resolve(window.pele);
      } else {
        script.remove();
        reject(new Error("Pele loaded without exposing window.pele"));
      }
    };
    script.onerror = function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      script.remove();
      reject(new Error("Pele failed to load from " + src));
    };
    document.head.appendChild(script);
  });
}

function loadPele() {
  if (window.pele) return Promise.resolve(window.pele);
  if (!peleLoadPromise) {
    peleLoadPromise = (async function () {
      let lastError = null;
      for (const src of PELE_CDNS) {
        if (window.pele) return window.pele;
        try {
          return await loadPeleOnce(src);
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError || new Error("Pele failed to load");
    })().catch(function (error) {
      peleLoadPromise = null;
      throw error;
    });
  }
  return peleLoadPromise;
}

const PELE_THEME = {
  "--pele-bg": "#17171a",
  "--pele-fg": "#eaeaea",
  "--pele-muted": "#9a9aa0",
  "--pele-line": "#64b0ff",
  "--pele-surface": "#101012",
  "--pele-surface-alt": "#17171a",
  "--pele-border": "#26262b",
  "--pele-accent": "#64b0ff",
  "--pele-font": "ui-monospace, SFMono-Regular, Menlo, monospace",
  "--pele-radius": "6px",
};

function PeleGraph({ diagram, onFailed }) {
  const containerRef = useRef(null);

  useEffect(
    function () {
      if (!diagram || !containerRef.current) return undefined;
      let cancelled = false;
      loadPele()
        .then(function (pele) {
          if (!cancelled && containerRef.current) {
            try {
              pele.mount(containerRef.current, diagram.source);
            } catch (err) {
              if (onFailed) onFailed();
            }
          }
        })
        .catch(function () {
          if (!cancelled && onFailed) onFailed();
        });
      return function () {
        cancelled = true;
      };
    },
    [diagram, onFailed]
  );

  return (
    <div
      ref={containerRef}
      className="pele scrollbar-auto-hide overflow-x-auto [&_svg]:mx-auto [&_svg]:max-w-full"
      style={PELE_THEME}
      role="img"
      aria-label={diagram.caption}
    />
  );
}

function DiagramSource({ diagram }) {
  return (
    <pre className="mono scrollbar-auto-hide overflow-x-auto whitespace-pre-wrap text-[11px] leading-[1.75] text-muted">
      {diagram.source}
    </pre>
  );
}

export default function TypeDiagram({ lessonId, conceptIndex }) {
  const diagram = getDiagram(lessonId, conceptIndex);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [naturalSize, setNaturalSize] = useState(null);
  const zoomAreaRef = useRef(null);
  const contentRef = useRef(null);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const openRef = useRef(null);
  const previouslyFocusedRef = useRef(null);

  const markFailed = useCallback(function () {
    setFailed(true);
  }, []);

  // Retry in place: remount the graph so the load runs again here,
  // instead of making the learner leave the step and come back.
  const retryDiagram = useCallback(function () {
    setFailed(false);
    setAttempt(function (value) {
      return value + 1;
    });
  }, []);

  const openFullscreen = useCallback(function () {
    previouslyFocusedRef.current =
      openRef.current || (typeof document !== "undefined" ? document.activeElement : null);
    setZoom(1);
    setNaturalSize(null);
    setFullscreen(true);
  }, []);

  const closeFullscreen = useCallback(function () {
    setFullscreen(false);
  }, []);

  useEffect(
    function () {
      if (fullscreen) {
        if (closeRef.current) closeRef.current.focus();
      } else if (previouslyFocusedRef.current) {
        restoreFocus(previouslyFocusedRef.current);
        previouslyFocusedRef.current = null;
      }
    },
    [fullscreen]
  );

  // Measure the unscaled diagram so the zoom sizer can grow the scroll
  // extents with the zoom level. A bare transform scale would leave the
  // enlarged edges outside the scrollable area and unreachable.
  useEffect(
    function () {
      if (!fullscreen || !contentRef.current) return undefined;
      const content = contentRef.current;
      function measure() {
        const width = content.offsetWidth;
        const height = content.offsetHeight;
        if (width > 0 && height > 0) {
          setNaturalSize(function (current) {
            if (current && current.width === width && current.height === height) return current;
            return { width, height };
          });
        }
      }
      measure();
      const timer = window.setTimeout(measure, 60);
      let observer = null;
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(measure);
        observer.observe(content);
      }
      return function () {
        window.clearTimeout(timer);
        if (observer) observer.disconnect();
      };
    },
    [fullscreen, failed]
  );

  useEffect(
    function () {
      if (!fullscreen) return undefined;
      function onKeyDown(event) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeFullscreen();
          return;
        }
        if (trapTabKey(event, dialogRef.current)) return;
        if (event.key === "+" || event.key === "=") {
          setZoom(function (value) {
            return Math.min(3, value + 0.25);
          });
        }
        if (event.key === "-") {
          setZoom(function (value) {
            return Math.max(0.5, value - 0.25);
          });
        }
      }
      window.addEventListener("keydown", onKeyDown);
      return function () {
        window.removeEventListener("keydown", onKeyDown);
      };
    },
    [fullscreen, closeFullscreen]
  );

  useEffect(
    function () {
      if (!fullscreen || !zoomAreaRef.current) return undefined;
      const area = zoomAreaRef.current;
      function onWheel(event) {
        event.preventDefault();
        setZoom(function (value) {
          const next = value * Math.exp(-event.deltaY * 0.0015);
          return Math.min(3, Math.max(0.5, next));
        });
      }
      area.addEventListener("wheel", onWheel, { passive: false });
      return function () {
        area.removeEventListener("wheel", onWheel);
      };
    },
    [fullscreen]
  );

  if (!diagram) return null;

  const sizerStyle = naturalSize
    ? { width: naturalSize.width * zoom, height: naturalSize.height * zoom }
    : undefined;
  const contentStyle = naturalSize
    ? {
        width: naturalSize.width,
        transform: "scale(" + zoom + ")",
        transformOrigin: "top left",
      }
    : { transform: "scale(" + zoom + ")", transformOrigin: "center" };

  return (
    <>
      <figure className="mt-3 overflow-hidden bg-card">
        <div
          className="cursor-zoom-in"
          title="Click to view full screen"
          onClick={openFullscreen}
        >
          {failed ? (
            <DiagramSource diagram={diagram} />
          ) : (
            <PeleGraph key={attempt} diagram={diagram} onFailed={markFailed} />
          )}
        </div>
        <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span aria-live="polite" className="mono min-w-0 flex-1 text-[10px] leading-[1.65] text-muted">
            {failed
              ? "Diagram could not load, showing its Mermaid source. " + diagram.caption
              : diagram.caption}
          </span>
          {failed ? (
            <button
              type="button"
              onClick={function () {
                retryDiagram();
                // This button unmounts on retry; keep focus nearby.
                requestAnimationFrame(function () {
                  if (openRef.current) openRef.current.focus();
                });
              }}
              className="btn h-8 shrink-0 px-3"
            >
              Retry diagram
            </button>
          ) : null}
          <button
            ref={openRef}
            type="button"
            aria-haspopup="dialog"
            onClick={openFullscreen}
            className="btn h-8 shrink-0 px-3"
          >
            Enlarge diagram
          </button>
        </figcaption>
      </figure>

      {fullscreen
        ? createPortal(
            <div
              ref={dialogRef}
              className="fixed inset-0 z-[80] flex flex-col bg-ground p-4 lg:p-8"
              style={{ paddingTop: "calc(1rem + var(--safe-top))", paddingBottom: "calc(1rem + var(--safe-bottom))" }}
              role="dialog"
              aria-modal="true"
              aria-label="Diagram full screen"
            >
              <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
                <div className="mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  Diagram: {Math.round(zoom * 100)}%. Scroll to zoom
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn h-9 px-3 text-[12px]"
                    onClick={function () {
                      setZoom(function (value) {
                        return Math.max(0.5, value - 0.25);
                      });
                    }}
                    aria-label="Zoom out"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="btn h-9 px-3 text-[12px]"
                    onClick={function () {
                      setZoom(1);
                    }}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className="btn h-9 px-3 text-[12px]"
                    onClick={function () {
                      setZoom(function (value) {
                        return Math.min(3, value + 0.25);
                      });
                    }}
                    aria-label="Zoom in"
                  >
                    +
                  </button>
                  {failed ? (
                    <button
                      type="button"
                      className="btn h-9 px-3 text-[12px]"
                      onClick={function () {
                        retryDiagram();
                        requestAnimationFrame(function () {
                          if (closeRef.current) closeRef.current.focus();
                        });
                      }}
                    >
                      Retry diagram
                    </button>
                  ) : null}
                  <button
                    ref={closeRef}
                    type="button"
                    className="btn btn-brand h-9 px-3 text-[12px]"
                    onClick={closeFullscreen}
                  >
                    Close
                  </button>
                </div>
              </div>
              <div
                ref={zoomAreaRef}
                tabIndex={0}
                aria-label="Enlarged diagram. Use plus and minus to zoom, arrow keys to scroll."
                className="scrollbar-auto-hide min-h-0 flex-1 cursor-zoom-in overflow-auto bg-card"
              >
                <div className="flex min-h-full min-w-full w-max h-max items-center justify-center p-4">
                  <div className="relative shrink-0" style={sizerStyle}>
                    <div ref={contentRef} className="w-[min(1100px,calc(100vw-4rem))]" style={contentStyle}>
                      {failed ? (
                        <DiagramSource diagram={diagram} />
                      ) : (
                        <PeleGraph key={attempt} diagram={diagram} onFailed={markFailed} />
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <p className="mono mt-3 shrink-0 text-[11px] leading-[1.75] text-muted">{diagram.caption}</p>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
