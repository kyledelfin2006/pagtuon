import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import type { Difficulty, Scenario, ScenarioStatus, ScenarioSummary } from '../api/types'
import { HomePage } from './HomePage'

function scenario(id: string, title: string, status: ScenarioStatus, difficulty: Difficulty, module = 'rest-apis'): ScenarioSummary {
  const opening = { from: 'Aling Nena', role: 'Customer', text: `Help with ${title}`, channel: 'group' as const }
  return { id, title, module, skill: `Can fix ${title}`, difficulty, xp: 100, status, opening }
}

const details = (changes: Partial<Scenario>): Scenario => ({
  id: 's2',
  title: 'Lost money',
  skill: 'Can fix Lost money',
  xp: 100,
  status: 'open',
  messages: [],
  evidence: [],
  stepNumber: 1,
  stepCount: 6,
  currentStep: null,
  requiredLessonId: null,
  revealedHints: [],
  ...changes,
})

const scenarios = [
  scenario('s1', 'Bad errors', 'done', 'beginner'),
  scenario('s2', 'Lost money', 'open', 'intermediate'),
  scenario('s3', 'Slow page', 'locked', 'advanced'),
]

const lessons = [
  {
    module: 'databases',
    lessons: [
      { id: 'rows', title: 'Reading rows', goal: 'Find rows.', passed: true },
      { id: 'tables', title: 'Designing tables', goal: 'Shape tables.', passed: false },
    ],
  },
]

beforeEach(() => {
  vi.spyOn(api, 'progress').mockResolvedValue({ totalXp: 100, level: 1, completedScenarios: [], skills: [] })
  vi.spyOn(api, 'profile').mockResolvedValue({ displayName: 'Dana', email: 'dana@example.com', role: 'USER', createdAt: '2026-12-01T08:00:00Z' })
  vi.spyOn(api, 'track').mockResolvedValue({ scenarios })
  vi.spyOn(api, 'scenario').mockResolvedValue(details({}))
  vi.spyOn(api, 'lessons').mockResolvedValue(lessons)
})
afterEach(() => localStorage.clear())

const open = () => render(<HomePage />, { wrapper: MemoryRouter })

test('offers the next scenario, and shows which are done or locked', async () => {
  open()

  expect(await screen.findByRole('link', { name: 'Start: Lost money' })).toHaveAttribute('href', '/scenarios/s2')
  expect(screen.getByText('Help with Lost money')).toBeInTheDocument()
  expect(screen.getByText('6 questions, up to 100 XP')).toBeInTheDocument()
  expect(screen.getByText('200 XP to level 2')).toBeInTheDocument()
  // Once for all scenarios, and once for their module.
  expect(screen.getAllByText('1 of 3 done')).toHaveLength(2)
  expect(screen.getByRole('link', { name: 'Bad errors' })).toHaveAttribute('href', '/scenarios/s1')
  expect(screen.queryByRole('link', { name: /Slow page/ })).not.toBeInTheDocument()

  const rows = within(screen.getByRole('list')).getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent('Bad errors, DoneBeginner')
  expect(rows[1]).toHaveTextContent('Lost money, OpenIntermediate')
  expect(rows[2]).toHaveTextContent('Slow page, LockedAdvanced')
})

test('greets the learner by name, and works without the name', async () => {
  open()
  expect(await screen.findByRole('heading', { level: 1, name: "Let's get to work, Dana" })).toBeInTheDocument()
  expect(screen.getByText('Aling Nena needs your help.')).toBeInTheDocument()
  expect(document.title).toBe('Dashboard | Pagtuon')
  cleanup()

  vi.mocked(api.profile).mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'Broken.'))
  open()
  expect(await screen.findByRole('heading', { level: 1, name: "Let's get to work" })).toBeInTheDocument()
  cleanup()

  vi.mocked(api.profile).mockReturnValue(new Promise(() => {}))
  open()
  expect(await screen.findByRole('heading', { level: 1, name: "Let's get to work" }, { timeout: 3000 })).toBeInTheDocument()
})

/** A module in which the first `done` scenarios are finished and the next one is open. */
const longModule = (count: number, done: number) =>
  Array.from({ length: count }, (_, index) =>
    scenario(`m${index + 1}`, `Problem ${index + 1}`, index < done ? 'done' : index === done ? 'open' : 'locked', 'beginner'),
  )
const titles = () => screen.getAllByRole('listitem').map((row) => /Problem \d+/.exec(row.textContent)![0])

test('shows four scenarios of a long module around the open one, and all of them on request', async () => {
  vi.mocked(api.track).mockResolvedValue({ scenarios: longModule(9, 4) })
  open()

  const more = await screen.findByRole('button', { name: 'Show all 9 REST APIs scenarios' })
  expect(titles()).toEqual(['Problem 4', 'Problem 5', 'Problem 6', 'Problem 7'])
  expect(screen.getAllByText('4 of 9 done')).toHaveLength(2)

  await userEvent.click(more)
  expect(titles()).toHaveLength(9)
  expect(screen.getByRole('link', { name: 'Problem 1' })).toBeInTheDocument()

  const fewer = screen.getByRole('button', { name: 'Show fewer REST APIs scenarios' })
  expect(fewer).toHaveFocus()
  await userEvent.click(fewer)
  expect(titles()).toHaveLength(4)
})

test.each([
  [6, 0, ['Problem 1', 'Problem 2', 'Problem 3', 'Problem 4']],
  [6, 5, ['Problem 3', 'Problem 4', 'Problem 5', 'Problem 6']],
  [6, 6, ['Problem 3', 'Problem 4', 'Problem 5', 'Problem 6']],
])('fills the four places of a module of %i when %i are done', async (count, done, expected) => {
  vi.mocked(api.track).mockResolvedValue({ scenarios: longModule(count, done) })
  open()

  await screen.findByRole('button', { name: /^Show all/ })
  expect(titles()).toEqual(expected)
})

test('does not hide a single scenario', async () => {
  vi.mocked(api.track).mockResolvedValue({ scenarios: longModule(5, 0) })
  open()

  expect(await screen.findAllByRole('listitem')).toHaveLength(5)
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

/** Shows the state of the history entry, which a reload would keep. */
function State() {
  return <output>{JSON.stringify(useLocation().state)}</output>
}

test('celebrates a scenario that was just finished once, and moves the bar from the old XP to the new', async () => {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/scenarios', state: { xpEarned: 75 } }]}>
      <HomePage />
      <State />
    </MemoryRouter>,
  )

  expect(await screen.findByRole('heading', { level: 1, name: 'First one fixed, Dana' })).toBeInTheDocument()
  expect(screen.getByText('You earned 75 XP. Aling Nena has a new problem.')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('progressbar')).toHaveValue(100))
  expect(screen.getByText('null')).toBeInTheDocument()
})

test.each([{ xpEarned: 0 }, { xpEarned: 'many' }, 'text', null])('greets as usual after %j', async (state) => {
  render(<MemoryRouter initialEntries={[{ pathname: '/scenarios', state }]}><HomePage /></MemoryRouter>)
  expect(await screen.findByRole('heading', { level: 1, name: "Let's get to work, Dana" })).toBeInTheDocument()
})

const savePlace = (lessonId: string, place: object) =>
  localStorage.setItem(`lesson-place:2026-12-01T08:00:00Z:${lessonId}`, JSON.stringify(place))

test('offers to continue a lesson at the saved place', async () => {
  savePlace('tables', { section: 's', block: 1, details: { at: 1, title: 'Keys', number: 3, count: 5 } })
  open()

  const reading = await screen.findByRole('region', { name: 'Designing tables' })
  expect(reading).toHaveTextContent('You stopped at “Keys”, section 3 of 5.')
  expect(within(reading).getByRole('link', { name: 'Continue reading: Designing tables' })).toHaveAttribute('href', '/lessons/tables')
  expect(api.profile).toHaveBeenCalledTimes(1)
})

test('offers no lesson when none was started', async () => {
  open()
  await screen.findByRole('link', { name: 'Start: Lost money' })
  expect(screen.queryByText('Designing tables')).not.toBeInTheDocument()
})

test('works when the lessons fail or are slow', async () => {
  savePlace('tables', { section: 's', block: 1 })
  vi.mocked(api.lessons).mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'Broken.'))
  open()
  expect(await screen.findByRole('link', { name: 'Start: Lost money' })).toBeInTheDocument()
  cleanup()

  vi.mocked(api.lessons).mockReturnValue(new Promise(() => {}))
  open()
  expect(await screen.findByRole('link', { name: 'Start: Lost money' }, { timeout: 3000 })).toBeInTheDocument()
  expect(screen.queryByText('Designing tables')).not.toBeInTheDocument()
})

test('groups the scenarios by module, and every open one can be played', async () => {
  vi.mocked(api.track).mockResolvedValue({
    scenarios: [...scenarios, scenario('d1', 'Unpaid charges', 'open', 'beginner', 'databases')],
  })
  open()

  const databases = await screen.findByRole('region', { name: 'Databases' })
  expect(within(databases).getAllByRole('listitem')).toHaveLength(1)
  expect(within(databases).getByRole('link', { name: 'Unpaid charges' })).toHaveAttribute('href', '/scenarios/d1')
  expect(within(screen.getByRole('region', { name: 'REST APIs' })).getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByRole('link', { name: 'Start: Lost money' })).toBeInTheDocument()
})

test('a scenario that was started shows how far it is', async () => {
  vi.mocked(api.scenario).mockResolvedValue(details({ stepNumber: 3 }))
  open()

  expect(await screen.findByRole('link', { name: 'Continue: Lost money' })).toBeInTheDocument()
  expect(screen.getByText('Question 3 of 6')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')[1]).toHaveTextContent('Lost money, Started')
})

test('opens on the scenario that was started, even when another module comes first', async () => {
  vi.mocked(api.track).mockResolvedValue({
    scenarios: [...scenarios, scenario('d1', 'Unpaid charges', 'open', 'beginner', 'databases')],
  })
  vi.mocked(api.scenario).mockImplementation((id) => Promise.resolve(details({ id, stepNumber: id === 'd1' ? 2 : 1 })))
  open()

  expect(await screen.findByRole('link', { name: 'Continue: Unpaid charges' })).toHaveAttribute('href', '/scenarios/d1')
  expect(screen.getByText('Help with Unpaid charges')).toBeInTheDocument()
  expect(screen.queryByText('Help with Lost money')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Lost money' })).toHaveAttribute('href', '/scenarios/s2')
})

test('one scenario that fails to load does not hide that another was started', async () => {
  vi.mocked(api.track).mockResolvedValue({
    scenarios: [...scenarios, scenario('d1', 'Unpaid charges', 'open', 'beginner', 'databases')],
  })
  vi.mocked(api.scenario).mockImplementation((id) =>
    id === 'd1' ? Promise.resolve(details({ id, stepNumber: 2 })) : Promise.reject(new ApiError(500, 'INTERNAL_ERROR', 'Broken.')),
  )
  open()

  expect(await screen.findByRole('link', { name: 'Continue: Unpaid charges' })).toBeInTheDocument()
})

test('works without knowing how far the scenario is', async () => {
  vi.mocked(api.scenario).mockRejectedValue(new ApiError(500, 'INTERNAL_ERROR', 'Broken.'))
  open()

  expect(await screen.findByRole('link', { name: 'Start: Lost money' })).toBeInTheDocument()
  expect(screen.getByText('Up to 100 XP')).toBeInTheDocument()
})

test('a slow answer about how far a scenario is does not hold up the page', async () => {
  vi.mocked(api.track).mockResolvedValue({
    scenarios: [...scenarios, scenario('d1', 'Unpaid charges', 'open', 'beginner', 'databases')],
  })
  const never = new Promise<Scenario>(() => {})
  vi.mocked(api.scenario).mockImplementation((id) => (id === 'd1' ? Promise.resolve(details({ id, stepNumber: 2 })) : never))
  open()

  // What did arrive in time still counts.
  expect(await screen.findByRole('link', { name: 'Continue: Unpaid charges' }, { timeout: 3000 })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Lost money' })).toHaveAttribute('href', '/scenarios/s2')
})

test('says so when every scenario is done', async () => {
  vi.mocked(api.track).mockResolvedValue({ scenarios: [scenarios[0]!] })
  open()

  expect(await screen.findByRole('heading', { name: 'You finished every scenario' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'See your progress' })).toHaveAttribute('href', '/progress')
  expect(api.scenario).not.toHaveBeenCalled()
})

test('shows that it is loading, and offers to try again after an error', async () => {
  vi.mocked(api.track).mockRejectedValueOnce(new ApiError(0, 'OFFLINE', 'Pagtuon cannot be reached.'))
  open()

  expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  // The shape of the page that is coming, so that nothing jumps.
  expect(screen.getByRole('status').querySelector('.book')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  expect(await screen.findByRole('alert')).toHaveTextContent('Pagtuon cannot be reached.')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('link', { name: 'Start: Lost money' })).toBeInTheDocument()
})
