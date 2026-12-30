import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import { LessonPage } from './LessonPage'
import { LessonsPage } from './LessonsPage'

const ana = { displayName: 'Ana', email: 'ana@pagtuon.test', role: 'USER' as const, createdAt: '2026-12-01T08:00:00Z' }

beforeEach(() => {
  vi.spyOn(api, 'profile').mockResolvedValue(ana)
})
afterEach(() => localStorage.clear())

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/lessons" element={<LessonsPage />} />
        <Route path="/lessons/:id" element={<LessonPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const modules = [
  {
    module: 'rest-apis',
    lessons: [
      { id: 'l1', title: 'Resources', goal: 'Name things well.', passed: true },
      { id: 'l2', title: 'Codes', goal: 'Choose a code.', passed: false },
    ],
  },
]

test('lists the lessons and shows which are passed', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  open('/lessons')

  expect(await screen.findByText('1 of 2 passed')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Codes' })).toHaveAttribute('href', '/lessons/l2')
  const rows = screen.getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent('Passed')
  expect(rows[1]).not.toHaveTextContent('Passed')
  expect(rows[0]).toHaveTextContent('Name things well.')
})

const savePlace = (lessonId: string, place: object) =>
  localStorage.setItem(`lesson-place:${ana.createdAt}:${lessonId}`, JSON.stringify(place))

test('offers the first lesson that is not passed, and marks nothing as started', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  open('/lessons')

  expect(await screen.findByRole('link', { name: 'Start lesson: Codes' })).toHaveAttribute('href', '/lessons/l2')
  expect(screen.getByRole('region', { name: 'Codes' })).toHaveTextContent('REST APIs, lesson 2')
  expect(screen.getByRole('region', { name: 'Codes' })).toHaveTextContent('Choose a code.')
  expect(screen.queryByText('Started')).not.toBeInTheDocument()
})

test('offers to go on with a started lesson, and says where the reader stopped', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  savePlace('l2', { section: 's', block: 0, details: { at: 1, title: 'The five classes', number: 2, count: 14 } })
  open('/lessons')

  expect(await screen.findByRole('link', { name: 'Continue reading: Codes' })).toHaveAttribute('href', '/lessons/l2')
  expect(screen.getByText('You stopped at “The five classes”, section 2 of 14.')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')[1]).toHaveTextContent('Started')
})

test('going on with a lesson opens it where the reader stopped, and its row opens it at the top', async () => {
  window.scrollBy = vi.fn()
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  vi.spyOn(api, 'lesson').mockResolvedValue({
    id: 'l2', module: 'rest-apis', title: 'Codes', markdown: '# Codes\n\n## The essentials\n\nRead.\n\n## History\n\nLong ago.',
    quickCheck: [], passed: false,
  })
  savePlace('l2', { section: 'section-history', block: 1 })
  open('/lessons')
  await userEvent.click(await screen.findByRole('link', { name: 'Continue reading: Codes' }))
  await waitFor(() => expect(screen.getByText('Long ago.')).toHaveFocus())

  await userEvent.click(screen.getByRole('link', { name: 'All lessons' }))
  await userEvent.click(await screen.findByRole('link', { name: 'Codes' }))
  await screen.findByText('You stopped at “History”.')
  expect(screen.getByText('Long ago.')).not.toHaveFocus()
})

test('a place saved before it had details still counts as started', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  savePlace('l2', { section: 's', block: 0 })
  open('/lessons')

  expect(await screen.findByRole('link', { name: 'Continue reading: Codes' })).toBeInTheDocument()
  expect(screen.queryByText(/You stopped at/)).not.toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Codes' })).toHaveTextContent('Choose a code.')
})

test('a passed lesson says so, also when its reader stopped halfway', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  savePlace('l1', { section: 's', block: 0 })
  open('/lessons')

  const row = (await screen.findAllByRole('listitem'))[0]
  expect(row).toHaveTextContent('Passed')
  expect(row).not.toHaveTextContent('Started')
})

test('offers to go on with the rest of a lesson whose quick check is passed', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  savePlace('l1', { section: 's', block: 0, details: { at: 1, title: 'Naming', number: 3, count: 14 } })
  open('/lessons')

  expect(await screen.findByRole('link', { name: 'Continue reading: Resources' })).toHaveAttribute('href', '/lessons/l1')
  expect(screen.getByText('You stopped at “Naming”, section 3 of 14.')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Passed')
})

test('leads to the scenarios when every lesson is passed', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue([{ module: 'databases', lessons: [{ id: 'l1', title: 'Rows', goal: 'Get rows.', passed: true }] }])
  open('/lessons')

  expect(await screen.findByRole('heading', { name: 'You passed every lesson' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to scenarios' })).toHaveAttribute('href', '/scenarios')
})

test('the list works when the profile fails or takes too long', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  vi.mocked(api.profile).mockRejectedValueOnce(new ApiError(0, 'OFFLINE', 'Pagtuon cannot be reached.'))
  open('/lessons')
  expect(await screen.findByRole('link', { name: 'Codes' })).toBeInTheDocument()
  cleanup()

  vi.mocked(api.profile).mockReturnValue(new Promise(() => {}))
  open('/lessons')
  expect(await screen.findByRole('link', { name: 'Codes' }, { timeout: 3_000 })).toBeInTheDocument()
})

test('the list says when there are no lessons, and can try again after an error', async () => {
  vi.spyOn(api, 'lessons').mockRejectedValueOnce(new ApiError(0, 'OFFLINE', 'Pagtuon cannot be reached.')).mockResolvedValue([])
  open('/lessons')

  expect(await screen.findByRole('alert')).toHaveTextContent('Pagtuon cannot be reached.')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText(/There are no lessons yet/)).toBeInTheDocument()
})

test('the quick check comes right after the essentials and leads back to the list', async () => {
  vi.spyOn(api, 'lessons').mockResolvedValue(modules)
  vi.spyOn(api, 'lesson').mockResolvedValue({
    id: 'l2',
    module: 'rest-apis',
    title: 'Codes',
    markdown: '# Codes\n\n## The essentials\n\nRead this.\n\n## History\n\nLong ago.',
    quickCheck: [{ id: 'q1', question: 'Which?', choices: ['A', 'B'] }],
    passed: false,
  })
  vi.spyOn(api, 'quiz').mockResolvedValue({ passed: true, wrongQuestionIds: [], explanations: { q1: 'B is right.' } })
  open('/lessons/l2')

  await screen.findByText('Read this.')
  expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
    'Codes',
    'The essentials',
    'Quick check',
    'The rest of the lesson',
    'History',
    'Your highlights',
  ])

  await userEvent.click(screen.getByRole('radio', { name: 'B' }))
  await userEvent.click(screen.getByRole('button', { name: 'Check answers' }))
  expect(await screen.findByText('B is right.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Back to all lessons' }))
  expect(await screen.findByRole('heading', { name: 'Lessons' })).toBeInTheDocument()
})
