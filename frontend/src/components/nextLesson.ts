import type { LessonModule } from '../api/types'
import type { Place } from './lessonNotes'

/** The saved places by lesson id. A lesson without one was not started in this browser. */
export type Places = Record<string, Place>

/**
 * What to read next: the lesson that was read last, or else the first one of a module that was started, or else the first
 * one of all. A passed lesson is left out, unless it is the one read last and its reader went on after the quick check.
 * Null when nothing is left.
 */
export function nextLesson(modules: LessonModule[], places: Places) {
  const all = modules.flatMap(({ module, lessons }) =>
    lessons.map((lesson, index) => ({
      module,
      number: index + 1,
      lesson,
      place: places[lesson.id],
      moduleStarted: lessons.some(({ passed }) => passed),
    })),
  )
  const time = (place: Place | undefined) => place?.details?.at ?? 0
  // Sorting keeps the order of equals, so of two places without a time the first lesson wins.
  const started = all.filter(({ place }) => place).sort((a, b) => time(b.place) - time(a.place))
  const [last] = started
  // The first section is the essentials, and the quick check comes right after it.
  if (last?.lesson.passed && (last.place?.details?.number ?? 1) > 1) return last
  const open = all.filter(({ lesson }) => !lesson.passed)
  return started.find(({ lesson }) => !lesson.passed) ?? open.find(({ moduleStarted }) => moduleStarted) ?? open[0] ?? null
}
