import { LESSONS_PART_1 } from "./lessonsPart1.js";
import { LESSONS_PART_2 } from "./lessonsPart2.js";

export const LESSONS = LESSONS_PART_1.concat(LESSONS_PART_2);

export function getLesson(id) {
  const num = Number(id);
  for (let i = 0; i < LESSONS.length; i += 1) {
    if (LESSONS[i].id === num) return LESSONS[i];
  }
  return null;
}
