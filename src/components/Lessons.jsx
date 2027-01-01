import { useEffect } from "react";
import { LESSONS } from "../data/lessons.js";
import { countDone } from "../lib/progress.js";
import LessonCard from "./LessonCard.jsx";

// One lesson per page. Switching lessons belongs to the desktop sidebar and
// the mobile menu, so the reading surface never carries all 14 cards.
export default function Lessons({ route, progress, onNavigate }) {
  const requestedId = route.path === "/lesson" && route.param ? Number(route.param) : null;
  const requested = LESSONS.find(function (lesson) { return lesson.id === requestedId; });
  const firstIncomplete = LESSONS.find(function (lesson) { return !progress.isDone(lesson.id); });
  const lesson = requested || firstIncomplete || LESSONS[0];
  const index = LESSONS.indexOf(lesson);
  const done = countDone(progress.completed, LESSONS.map(function (item) { return item.id; }));

  useEffect(function () {
    if (!requested) onNavigate("/lesson/" + lesson.id);
  }, [requested, lesson.id, onNavigate]);

  useEffect(function () {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
  }, [lesson.id]);

  return (
    <div className="flex h-[calc(100dvh-3.75rem)] flex-col sm:h-[calc(100dvh-5.75rem)] lg:h-[calc(100dvh-6rem)]">
      <LessonCard
        key={lesson.id}
        lesson={lesson}
        progress={progress}
        completedCount={done}
        totalCount={LESSONS.length}
        onNavigate={onNavigate}
        previousLesson={index > 0 ? LESSONS[index - 1] : null}
        nextLesson={index < LESSONS.length - 1 ? LESSONS[index + 1] : null}
      />
    </div>
  );
}
