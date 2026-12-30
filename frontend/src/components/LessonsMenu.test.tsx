import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import { AppHeader } from './AppHeader'

const ana = { displayName: 'Ana', email: 'ana@pagtuon.test', role: 'USER' as const, createdAt: '2026-12-01T08:00:00Z' }
const lesson = (id: string, title: string, passed = false) => ({ id, title, goal: 'Goal.', passed })
const modules = [
  { module: 'databases', lessons: [lesson('rows', 'Rows', true), lesson('joins', 'Joins')] },
  { module: 'rest-apis', lessons: [lesson('codes', 'Codes'), lesson('lists', 'Lists')] },
  { module: 'testing', lessons: [lesson('first-test', 'A first test')] },
]

const setNarrow = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }))

beforeEach(() => {
  vi.spyOn(api, 'profile').mockResolvedValue(ana)
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  // jsdom has no layout, so it leaves this out.
  Element.prototype.scrollIntoView = vi.fn()
  setNarrow(false)
})
afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

function Address() {
  const { pathname, state } = useLocation()
  return <p data-testid="address">{pathname + JSON.stringify(state)}</p>
}

function open(path = '/scenarios') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppHeader onLogOut={() => {}} />
      <main>
        <button type="button">Something on the page</button>
        <Address />
      </main>
    </MemoryRouter>,
  )
}

const toggle = () => screen.getByRole('button', { name: 'Lessons' })
const topic = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}`) })
const lessonsOf = (name: string) => screen.queryByRole('list', { name: `${name} lessons` })

test('loads the lessons only once the menu is opened', async () => {
  open()
  expect(toggle()).toHaveAttribute('aria-expanded', 'false')
  expect(api.lessons).not.toHaveBeenCalled()

  await userEvent.click(toggle())
  expect(toggle()).toHaveAttribute('aria-expanded', 'true')
  expect(await topic('Databases')).toHaveTextContent('1 of 2 passed')
  expect(await topic('REST APIs')).toHaveTextContent('0 of 2 passed')
  expect(screen.getByRole('link', { name: 'All lessons' })).toHaveAttribute('href', '/lessons')
})

test('opens the topic of the next lesson, and another one instead when it is chosen', async () => {
  open()
  await userEvent.click(toggle())
  expect(await topic('Databases')).toHaveAttribute('aria-expanded', 'true')
  expect(within(lessonsOf('Databases')!).getByRole('link', { name: /Rows.*Passed/ })).toHaveAttribute('href', '/lessons/rows')

  await userEvent.click(await topic('Testing'))
  expect(lessonsOf('Databases')).not.toBeInTheDocument()
  expect(within(lessonsOf('Testing')!).getByRole('link', { name: 'A first test' })).toBeInTheDocument()
})

test('opens the topic of the lesson being read, and marks that lesson', async () => {
  open('/lessons/lists')
  await userEvent.click(toggle())
  expect(await topic('REST APIs')).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('link', { name: 'Lists' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Codes' })).not.toHaveAttribute('aria-current')
})

test('an open topic closes on a phone, but stays beside the topics on a wide screen', async () => {
  open()
  await userEvent.click(toggle())
  await userEvent.click(await topic('Databases'))
  expect(lessonsOf('Databases')).toBeInTheDocument()

  setNarrow(true)
  await userEvent.click(await topic('Databases'))
  expect(lessonsOf('Databases')).not.toBeInTheDocument()
})

test('goes on with a started lesson at the saved place, and closes', async () => {
  localStorage.setItem(`lesson-place:${ana.createdAt}:codes`, JSON.stringify({ section: 's', block: 0 }))
  open()
  await userEvent.click(toggle())
  expect(await topic('REST APIs')).toHaveAttribute('aria-expanded', 'true')
  expect(within(lessonsOf('REST APIs')!).getByRole('link', { name: /Codes.*Started/ })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('link', { name: /Continue reading.*Codes/ }))
  expect(screen.getByTestId('address')).toHaveTextContent('/lessons/codes{"resume":true}')
  expect(toggle()).toHaveAttribute('aria-expanded', 'false')
  expect(toggle()).toHaveFocus()
})

test('goes on with the rest of a lesson whose quick check is passed', async () => {
  const details = { at: 1, title: 'Later', number: 2, count: 3 }
  localStorage.setItem(`lesson-place:${ana.createdAt}:rows`, JSON.stringify({ section: 's', block: 0, details }))
  open()
  await userEvent.click(toggle())
  await userEvent.click(await screen.findByRole('link', { name: /Continue reading.*Rows/ }))
  expect(screen.getByTestId('address')).toHaveTextContent('/lessons/rows{"resume":true}')
})

test('does not offer the lesson that is already open', async () => {
  open('/lessons/joins')
  await userEvent.click(toggle())
  await topic('Databases')
  expect(screen.queryByRole('link', { name: /Start lesson|Continue reading/ })).not.toBeInTheDocument()
})

test('closes with Escape, a click elsewhere, or when the focus moves on', async () => {
  open()
  await userEvent.click(toggle())
  await userEvent.click(await topic('Testing'))
  await userEvent.keyboard('{Escape}')
  expect(toggle()).toHaveAttribute('aria-expanded', 'false')
  expect(toggle()).toHaveFocus()

  await userEvent.click(toggle())
  await userEvent.click(screen.getByTestId('address'))
  expect(toggle()).toHaveAttribute('aria-expanded', 'false')

  await userEvent.click(toggle())
  await topic('Databases')
  await userEvent.tab({ shift: true })
  expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveFocus()
  expect(toggle()).toHaveAttribute('aria-expanded', 'false')
})

test('explains a failure, tries again, and still leads to all lessons', async () => {
  vi.spyOn(api, 'lessons').mockRejectedValueOnce(new ApiError(500, 'INTERNAL', 'Something broke.'))
  open()
  await userEvent.click(toggle())
  expect(await screen.findByRole('alert')).toHaveTextContent('Something broke.')
  expect(screen.getByRole('link', { name: 'All lessons' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await topic('Databases')).toBeInTheDocument()
})

test('says so when there are no lessons, or when all are passed', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValueOnce([])
  open()
  await userEvent.click(toggle())
  expect(await screen.findByText('There are no lessons yet.')).toBeInTheDocument()
  await userEvent.click(toggle())

  vi.spyOn(api, 'lessons').mockResolvedValueOnce([{ module: 'databases', lessons: [lesson('rows', 'Rows', true)] }])
  await userEvent.click(toggle())
  expect(await screen.findByText('You passed every lesson.')).toBeInTheDocument()
  expect(await topic('Databases')).toHaveAttribute('aria-expanded', 'true')
})
