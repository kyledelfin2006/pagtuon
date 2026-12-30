import { expect, test } from 'vitest'
import type { LessonModule } from '../api/types'
import type { Place } from './lessonNotes'
import { nextLesson } from './nextLesson'

/** Modules a and b with three lessons each: a1 to a3 and b1 to b3. */
function modules(...passed: string[]): LessonModule[] {
  return ['a', 'b'].map((module) => ({
    module,
    lessons: [1, 2, 3].map((number) => {
      const id = `${module}${number}`
      return { id, title: id, goal: '', passed: passed.includes(id) }
    }),
  }))
}

/** Section 1 is the essentials. The quick check comes after it, and then the rest of the lesson. */
const readAt = (at: number, number = 1): Place => ({ section: 's', block: 0, details: { at, title: 'S', number, count: 3 } })
const old: Place = { section: 's', block: 0 }

test('starts with the first lesson', () => {
  expect(nextLesson(modules(), {})).toMatchObject({ module: 'a', number: 1, lesson: { id: 'a1' }, place: undefined })
})

test('goes on with the lesson that was read last', () => {
  const places = { a1: readAt(1), b3: readAt(3), b1: readAt(2) }
  expect(nextLesson(modules(), places)).toMatchObject({ module: 'b', number: 3, lesson: { id: 'b3' }, place: places.b3 })
})

test('a place without a time counts as the oldest', () => {
  expect(nextLesson(modules(), { a1: old, b2: readAt(1) })?.lesson.id).toBe('b2')
  expect(nextLesson(modules(), { a2: old })?.lesson.id).toBe('a2')
})

test('a passed lesson is not offered again to someone who stopped at the quick check', () => {
  expect(nextLesson(modules('b1'), { b1: readAt(9) })?.lesson.id).toBe('b2')
  expect(nextLesson(modules('b1'), { b1: old })?.lesson.id).toBe('b2')
})

test('goes on with a passed lesson when its rest was read last', () => {
  const places = { b1: readAt(9, 2), a1: readAt(1) }
  expect(nextLesson(modules('b1'), places)).toMatchObject({ module: 'b', number: 1, lesson: { id: 'b1' }, place: places.b1 })
  const all = modules('a1', 'a2', 'a3', 'b1', 'b2', 'b3')
  expect(nextLesson(all, { b1: readAt(9, 2) })?.lesson.id).toBe('b1')
})

test('the rest of a passed lesson does not hold up someone who has read another one since', () => {
  expect(nextLesson(modules('a1'), { a1: readAt(1, 2), b1: readAt(2) })?.lesson.id).toBe('b1')
  expect(nextLesson(modules('a1', 'a2'), { a1: readAt(1, 2), a2: readAt(2) })?.lesson.id).toBe('a3')
})

test('stays in the module that was started', () => {
  expect(nextLesson(modules('b1'), {})?.lesson.id).toBe('b2')
})

test('a finished module leads to the other one', () => {
  expect(nextLesson(modules('a1', 'a2', 'a3'), {})?.lesson.id).toBe('b1')
})

test('nothing is left when every lesson is passed', () => {
  expect(nextLesson(modules('a1', 'a2', 'a3', 'b1', 'b2', 'b3'), { a1: readAt(1) })).toBeNull()
})

test('ignores a place in a lesson that is gone', () => {
  expect(nextLesson(modules(), { gone: readAt(1) })?.lesson.id).toBe('a1')
})
