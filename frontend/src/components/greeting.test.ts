import { expect, test } from 'vitest'
import type { Progress, Scenario, ScenarioStatus, ScenarioSummary } from '../api/types'
import { greeting } from './greeting'

function scenario(id: string, status: ScenarioStatus, module = 'rest-apis', from = 'Aling Nena'): ScenarioSummary {
  const opening = { from, role: 'Customer', text: 'Help!', channel: 'group' as const }
  return { id, title: id, module, skill: `Can fix ${id}`, difficulty: 'beginner', xp: 100, status, opening }
}

/** `finished` lists the finished scenarios, oldest first. */
const progress = (totalXp: number, ...finished: string[]): Progress => ({
  totalXp,
  level: 1 + Math.floor(totalXp / 300),
  completedScenarios: finished.map((id, index) => ({ id, title: id, xpEarned: 100, completedAt: `2026-12-0${index + 1}T08:00:00Z` })),
  skills: [],
})

const position = (stepNumber: number, requiredLessonId: string | null = null) =>
  ({ stepNumber, stepCount: 5, requiredLessonId }) as Scenario

const done = (count: number) => Array.from({ length: count }, (_, index) => scenario(`d${index}`, 'done'))

/** Someone who finished `count` scenarios, at an XP that is far from the next level. */
function ready(count: number) {
  const next = scenario('next', 'open')
  return greeting({ name: 'Dana', scenarios: [...done(count), next], progress: progress(10, 'd0'), next, position: undefined })
}

test('invites to the next scenario, and says who needs help', () => {
  expect(ready(1)).toEqual({ headline: "Let's get to work, Dana", line: 'Aling Nena needs your help.' })
})

test('changes the headline after each finished scenario, and starts over after the last one', () => {
  expect([1, 2, 3, 4, 5].map((count) => ready(count).headline)).toEqual([
    "Let's get to work, Dana",
    'Ready when you are, Dana',
    "Let's fix this one, Dana",
    'Your turn, Dana',
    "Let's get to work, Dana",
  ])
})

test('leaves the name out when it is not known', () => {
  const next = scenario('next', 'open')
  const { headline } = greeting({ name: undefined, scenarios: [...done(1), next], progress: progress(10, 'd0'), next, position: undefined })
  expect(headline).toBe("Let's get to work")
})

test('welcomes someone new', () => {
  const next = scenario('a', 'open')
  expect(greeting({ name: 'Dana', scenarios: [next], progress: progress(0), next, position: undefined })).toEqual({
    headline: 'Welcome aboard, Dana',
    line: 'Aling Nena needs your help.',
  })
})

test('says how far a started scenario is, also when it is the very first', () => {
  const next = scenario('a', 'open')
  const input = { name: 'Dana', scenarios: [next], progress: progress(0), next }
  expect(greeting({ ...input, position: position(3) })).toEqual({ headline: 'Back to it, Dana', line: "You're on question 3 of 5." })
  expect(greeting({ ...input, position: position(2, 'some-lesson') }).line).toBe('Read the lesson, then answer question 2 of 5.')
  expect(greeting({ ...input, scenarios: [...done(1), next], position: position(3) }).headline).toBe("Let's finish this one, Dana")
})

test('notices when the next scenario can reach the next level', () => {
  const next = scenario('next', 'open')
  const at = (totalXp: number) => greeting({ name: 'Dana', scenarios: [...done(2), next], progress: progress(totalXp, 'd0', 'd1'), next, position: undefined })
  expect(at(200)).toEqual({ headline: 'Level 2 is close, Dana', line: 'Finish this scenario without hints to reach it.' })
  expect(at(500).headline).toBe('Level 3 is close, Dana')
  expect(at(199).headline).toBe('Ready when you are, Dana')
})

test('celebrates a finished module until another scenario is finished', () => {
  const next = scenario('x2', 'open', 'databases')
  const scenarios = [scenario('a', 'done'), scenario('b', 'done'), scenario('x1', 'done', 'databases'), next]
  const input = { name: 'Dana', scenarios, next, position: undefined }
  expect(greeting({ ...input, progress: progress(200, 'x1', 'a', 'b') })).toEqual({
    headline: "That's REST APIs done, Dana",
    line: 'Next up: Databases.',
  })
  expect(greeting({ ...input, progress: progress(310, 'a', 'b', 'x1') }).headline).toBe("Let's fix this one, Dana")
})

test('says what was earned right after a scenario, also when the next one was started before', () => {
  const next = scenario('next', 'open')
  const after = (count: number, totalXp: number, extra = {}) =>
    greeting({ name: 'Dana', scenarios: [...done(count), next], progress: progress(totalXp, 'd0'), next, position: undefined, earned: 100, ...extra })
  expect(after(1, 100)).toEqual({ headline: 'First one fixed, Dana', line: 'You earned 100 XP. Aling Nena has a new problem.' })
  expect(after(2, 200).headline).toBe('Another one fixed, Dana')
  expect(after(2, 200, { position: position(3) }).line).toBe('You earned 100 XP. Aling Nena still needs your help.')
})

test('says so when the XP just earned reached a level', () => {
  const next = scenario('next', 'open')
  const after = (totalXp: number) =>
    greeting({ name: 'Dana', scenarios: [...done(3), next], progress: progress(totalXp, 'd0'), next, position: undefined, earned: 75 }).line
  expect(after(374)).toBe('You earned 75 XP and reached level 2. Aling Nena has a new problem.')
  expect(after(300)).toBe('You earned 75 XP and reached level 2. Aling Nena has a new problem.')
  expect(after(375)).toBe('You earned 75 XP. Aling Nena has a new problem.')
})

test('adds what was earned to a finished module and to the very end', () => {
  const next = scenario('x', 'open', 'databases')
  const input = { name: 'Dana', scenarios: [scenario('a', 'done'), next], progress: progress(100, 'a'), position: undefined, earned: 100 }
  expect(greeting({ ...input, next })).toEqual({ headline: "That's REST APIs done, Dana", line: 'You earned 100 XP. Next up: Databases.' })
  expect(greeting({ ...input, scenarios: done(2), next: undefined }).line).toBe('You earned 100 XP. You finished all 2 scenarios.')
})

test('says so when nothing is left', () => {
  expect(greeting({ name: 'Dana', scenarios: done(3), progress: progress(300, 'd0', 'd1', 'd2'), next: undefined, position: undefined })).toEqual({
    headline: 'Nothing left to fix, Dana',
    line: 'You finished all 3 scenarios.',
  })
})
