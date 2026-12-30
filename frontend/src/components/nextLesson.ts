import type { LessonModule } from '../api/types'
import type { Place } from './lessonNotes'

/** The saved places by lesson id. A lesson without one was not started in this browser. */
export type Places = Record<string, Place>

/**
 * What to read next: the lesson that was read last, or else the first one of a module that was started, or else the first
 * one of all. Passed lessons are left out. Null when every lesson is passed.
 */
export function nextLesson(modules: LessonModule[], places: Places) {
  const open = modules.flatMap(({ module, lessons }) =>
    lessons
      .map((lesson, index) => ({
        module,
        number: index + 1,
        lesson,
        place: places[lesson.id],
        moduleStarted: lessons.some(({ passed }) => passed),
      }))
      .filter(({ lesson }) => !lesson.passed),
  )
  const time = (place: Place | undefined) => place?.details?.at ?? 0
  // Sorting keeps the order of equals, so of two places without a time the first lesson wins.
  const [last] = open.filter(({ place }) => place).sort((a, b) => time(b.place) - time(a.place))
  return last ?? open.find(({ moduleStarted }) => moduleStarted) ?? open[0] ?? null
}
