import { useEffect, useRef, useState } from "react";
import Challenges from "./components/Challenges.jsx";
import Cheatsheet from "./components/Cheatsheet.jsx";
import Footer from "./components/Footer.jsx";
import Lessons from "./components/Lessons.jsx";
import MobileNav from "./components/MobileNav.jsx";
import Overview from "./components/Overview.jsx";
import SearchPalette from "./components/SearchPalette.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Tsconfig from "./components/Tsconfig.jsx";
import { getLesson } from "./data/lessons.js";
import { clearLearningLoop } from "./lib/learningLoop.js";
import { clearQuizStorage, QUIZ_RESET_EVENT } from "./lib/quizStorage.js";
import { navigate, routeKey, useRoute } from "./lib/router.js";
import { installScrollbarAutoHide } from "./lib/scrollbarAutoHide.js";
import { useProgress } from "./lib/useProgress.js";

const TITLES = {
  "/": "Learn TS - TypeScript Without the Any",
  "/lessons": "Lessons | Learn TS",
  "/challenges": "Type Challenges | Learn TS",
  "/tsconfig": "tsconfig Reference | Learn TS",
  "/cheatsheet": "Cheatsheet | Learn TS",
};

function isTyping(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable === true
  );
}

export default function App() {
  const route = useRoute();
  const progress = useProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteOpenRef = useRef(false);
  paletteOpenRef.current = paletteOpen;

  const key = routeKey(route);

  useEffect(
    function () {
      setMenuOpen(false);
    },
    [route.path, route.param]
  );

  useEffect(
    function () {
      if (typeof document === "undefined") return;
      if (route.path === "/lesson" && route.param) {
        const lesson = getLesson(route.param);
        document.title = lesson ? lesson.title + " | Learn TS" : "Lesson | Learn TS";
      } else {
        if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
          window.scrollTo({ top: 0, behavior: "auto" });
        }
        document.title = TITLES[route.path] || TITLES["/"];
      }
    },
    [key]
  );

  useEffect(function () {
    if (typeof window === "undefined" || typeof document === "undefined") return undefined;
    return installScrollbarAutoHide(document, window);
  }, []);

  useEffect(function () {
    if (typeof window === "undefined") return undefined;
    function onKeyDown(event) {
      // A modal or drawer already owns the screen: opening search on
      // top of it stacks dialogs and strands focus between them. The
      // palette itself is exempt so Cmd/Ctrl+K can still close it.
      const modalOpen =
        typeof document !== "undefined" && document.querySelector('[aria-modal="true"]');
      if ((event.ctrlKey || event.metaKey) && (event.key === "k" || event.key === "K")) {
        if (modalOpen && !paletteOpenRef.current) return;
        event.preventDefault();
        setPaletteOpen(function (value) {
          return !value;
        });
        return;
      }
      if (event.key === "/" && !isTyping(event.target)) {
        if (modalOpen) return;
        event.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return function () {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Returns whether the reset happened, so callers that would close a
  // drawer or move focus only do so when the learner confirmed.
  function resetAll() {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(
        "Reset all progress, quiz answers, saved models, reviews, lesson steps and exercise code? This cannot be undone."
      );
      if (!confirmed) return false;
    }
    progress.reset();
    if (typeof window !== "undefined") {
      clearQuizStorage(window.localStorage);
      clearLearningLoop(window.localStorage);
      window.localStorage.removeItem("learnts.lesson-step.v1");
      Object.keys(window.localStorage)
        .filter(function (key) {
          return (
            key.indexOf("learnts.exercise.") === 0 ||
            key.indexOf("learnts.model-draft.") === 0
          );
        })
        .forEach(function (key) {
          window.localStorage.removeItem(key);
        });
      window.dispatchEvent(new Event(QUIZ_RESET_EVENT));
    }
    return true;
  }

  function focusMain() {
    if (typeof document === "undefined") return;
    const main = document.getElementById("main");
    if (main) main.focus();
  }

  function page() {
    if (route.path === "/lessons" || route.path === "/lesson") {
      return <Lessons route={route} progress={progress} onNavigate={navigate} />;
    }
    if (route.path === "/challenges") {
      return <Challenges />;
    }
    if (route.path === "/tsconfig") {
      return <Tsconfig />;
    }
    if (route.path === "/cheatsheet") {
      return <Cheatsheet />;
    }
    return <Overview progress={progress} />;
  }

  return (
    <div className={"min-h-dvh bg-ground text-ink antialiased" + (route.path === "/lesson" || route.path === "/lessons" ? " h-dvh overflow-hidden" : "")}>
      <button
        type="button"
        onClick={focusMain}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-panel focus:bg-brand focus:px-3 focus:py-2 focus:text-[12px] focus:font-semibold focus:text-white"
      >
        Skip to content
      </button>

      <Sidebar
        route={route}
        progress={progress}
        onOpenPalette={function () {
          setPaletteOpen(true);
        }}
        onResetAll={resetAll}
      />

      <MobileNav
        open={menuOpen}
        onOpen={function () {
          setMenuOpen(true);
        }}
        onClose={function () {
          setMenuOpen(false);
        }}
        route={route}
        progress={progress}
        onOpenPalette={function () {
          setPaletteOpen(true);
        }}
        onResetAll={resetAll}
      />

      <div className={"lg:ml-[260px]" + (route.path === "/lesson" || route.path === "/lessons" ? " h-[calc(100dvh_-_2.75rem_-_var(--safe-top))] lg:h-dvh" : "")}>
        <main
          id="main"
          tabIndex={-1}
          className={"mx-auto h-full max-w-[860px] focus:outline-none " + (route.path === "/lesson" || route.path === "/lessons" ? "px-0 py-2 sm:px-4 sm:py-6 lg:px-10 lg:py-12" : "main-gutter py-8 lg:py-12")}
        >
          {page()}
          {route.path === "/" ? <Footer /> : null}
        </main>
      </div>

      <SearchPalette
        open={paletteOpen}
        onClose={function () {
          setPaletteOpen(false);
        }}
        onNavigate={navigate}
      />
    </div>
  );
}
