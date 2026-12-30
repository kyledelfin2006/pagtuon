import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import { readPlace } from './lessonNotes'
import { LessonReader } from './LessonReader'

const markdown = `# Joins

## The essentials

Read this first.

> [!definition]
> A **join** pairs rows.

## Later

Count the pairs.

> [!check]
> How many rows?
>
> - [ ] One
> - [x] Two
>
> One for each \`match\`.

The end of it.

Count the pairs.`

const ana = { displayName: 'Ana', email: 'ana@pagtuon.test', role: 'USER' as const, createdAt: '2026-12-01T08:00:00Z' }

beforeEach(() => {
  // jsdom has no layout, so it leaves these out.
  Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 10, 10)
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollBy = vi.fn()
  vi.spyOn(api, 'profile').mockResolvedValue(ana)
  vi.spyOn(api, 'lesson').mockResolvedValue({
    id: 'l1', module: 'databases', title: 'Joins', markdown, quickCheck: [], passed: false,
  })
})
afterEach(() => localStorage.clear())

/** `state` is what the link that led here passed on. */
const open = (state?: object) =>
  render(<MemoryRouter initialEntries={[{ pathname: '/', state }]}><LessonReader lessonId="l1" /></MemoryRouter>)

/** Selects the whole of one paragraph and waits for the colours. */
async function select(text: string, which = 0) {
  const node = (await screen.findAllByText(text))[which]!.firstChild!
  await waitFor(() => expect(api.profile).toHaveResolved())
  act(() => {
    document.getSelection()!.selectAllChildren(node.parentElement!)
    fireEvent(document, new Event('selectionchange'))
  })
  return screen.findByRole('group', { name: 'Highlight the selected text' })
}

const marks = () => [...document.querySelectorAll('.lesson mark')]

test('highlights selected text, keeps it after a reload, and removes it', async () => {
  const page = open()
  await userEvent.click(within(await select('Read this first.')).getByRole('button', { name: 'Blue' }))
  expect(marks().map((mark) => mark.textContent)).toEqual(['Read this first.'])
  expect(marks()[0]).toHaveClass('highlight-blue')

  page.unmount()
  open()
  await waitFor(() => expect(marks()).toHaveLength(1))
  await userEvent.click(screen.getByRole('button', { name: 'Remove highlight: Read this first.' }))
  expect(marks()).toHaveLength(0)
  expect(screen.getByText(/None yet/)).toBeInTheDocument()
})

test('marks the words that were selected, not the same words before a check', async () => {
  open()
  await userEvent.click(within(await select('Count the pairs.', 1)).getByRole('button', { name: 'Yellow' }))
  expect(marks()).toHaveLength(1)
  expect(marks()[0]!.compareDocumentPosition(screen.getByText('The end of it.'))).toBe(Node.DOCUMENT_POSITION_PRECEDING)
})

test('a note can be added, is listed, and can be changed from the list', async () => {
  open()
  await userEvent.click(within(await select('The end of it.')).getByRole('button', { name: 'Add note' }))
  await userEvent.type(screen.getByRole('textbox', { name: 'Note (optional)' }), 'Ask Migs')
  await userEvent.click(screen.getByRole('button', { name: 'Done' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  const list = within(screen.getByRole('region', { name: 'Your highlights' }))
  expect(list.getByText('Ask Migs')).toBeInTheDocument()
  await userEvent.click(list.getByRole('button', { name: 'The end of it.' }))
  await userEvent.type(screen.getByRole('textbox'), ' today')
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Pink' }))
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(list.getByText('Ask Migs today')).toBeInTheDocument()
  expect(marks()[0]).toHaveClass('highlight-pink')
})

test('Tab leads from the selected text to the colours', async () => {
  open()
  await select('Read this first.')
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Yellow' })).toHaveFocus()
})

test('going on at a wide table leaves it a stop for the Tab key', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback()
      }
      disconnect() {}
    },
  )
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(500)
  vi.mocked(api.lesson).mockResolvedValue({
    id: 'l1', module: 'databases', title: 'Joins', quickCheck: [], passed: false,
    markdown: '# Joins\n\n## First\n\nText.\n\n## Later\n\n| Id |\n|---|\n| 1 |',
  })
  localStorage.setItem(`lesson-place:${ana.createdAt}:l1`, JSON.stringify({ section: 'section-later', block: 1 }))
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Continue reading' }))

  const table = screen.getByRole('group', { name: 'Table that scrolls sideways' })
  expect(table).toHaveFocus()
  expect(table).toHaveAttribute('tabindex', '0')
})

test('another account in the same browser does not see the highlights', async () => {
  const page = open()
  await userEvent.click(within(await select('Read this first.')).getByRole('button', { name: 'Yellow' }))
  page.unmount()
  vi.mocked(api.profile).mockResolvedValue({ ...ana, createdAt: '2026-12-02T08:00:00Z' })
  open()

  expect(await screen.findByText(/None yet/)).toBeInTheDocument()
  expect(marks()).toHaveLength(0)
  expect(JSON.stringify({ ...localStorage })).not.toContain(ana.email)
})

test('says so when the browser does not save, and keeps every highlight on the page', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })
  open()
  await userEvent.click(within(await select('Read this first.')).getByRole('button', { name: 'Yellow' }))
  await userEvent.click(within(await select('The end of it.')).getByRole('button', { name: 'Yellow' }))
  expect(screen.getByText(/not saving highlights/)).toBeInTheDocument()
  expect(marks()).toHaveLength(2)
})

test('keeps a highlight in the list when its text is no longer in the lesson', async () => {
  localStorage.setItem(
    `lesson-highlights:${ana.createdAt}:l1`,
    JSON.stringify([{ id: '1', section: 'section-later', start: 5, end: 9, quote: 'Gone', colour: 'pink', note: 'Mine' }]),
  )
  open()
  expect(await screen.findByText(/no longer marked in the lesson/)).toBeInTheDocument()
  expect(screen.getByText('Mine')).toBeInTheDocument()
})

test('offers to go on where the reader stopped', async () => {
  localStorage.setItem(`lesson-place:${ana.createdAt}:l1`, JSON.stringify({ section: 'section-later', block: 3 }))
  open()
  expect(await screen.findByText('You stopped at “Later”.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Continue reading' }))
  expect(screen.getByText('The end of it.')).toHaveFocus()
})

test('goes straight to where the reader stopped, when a link asks for it', async () => {
  localStorage.setItem(`lesson-place:${ana.createdAt}:l1`, JSON.stringify({ section: 'section-later', block: 3 }))
  open({ resume: true })
  await waitFor(() => expect(screen.getByText('The end of it.')).toHaveFocus())
})

test('going on puts the block where it counts as the one being read, so the place does not move by itself', async () => {
  localStorage.setItem(`lesson-place:${ana.createdAt}:l1`, JSON.stringify({ section: 'section-later', block: 3 }))
  open()
  await screen.findByText('You stopped at “Later”.')
  vi.spyOn(screen.getByText('The end of it.'), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 5000, 100, 20))
  await userEvent.click(screen.getByRole('button', { name: 'Continue reading' }))

  // One pixel above a third of the window, which is 768 pixels high in jsdom.
  expect(window.scrollBy).toHaveBeenCalledWith(0, 5000 - 256 + 1)
})

test('starts at the top without being asked, or when the section is gone', async () => {
  localStorage.setItem(`lesson-place:${ana.createdAt}:l1`, JSON.stringify({ section: 'section-later', block: 3 }))
  const page = open()
  await screen.findByText('You stopped at “Later”.')
  expect(document.body).toHaveFocus()
  page.unmount()

  localStorage.setItem(`lesson-place:${ana.createdAt}:l1`, JSON.stringify({ section: 'gone"', block: 3 }))
  open({ resume: true })
  await screen.findByRole('button', { name: 'Got it' })
  expect(document.body).toHaveFocus()
})

test('saves the section with its title and number, for the list of lessons', async () => {
  open()
  await screen.findByText('Read this first.')
  await waitFor(() => expect(api.profile).toHaveResolved())
  // jsdom has no layout: a long lesson, scrolled until its first section has passed the top.
  vi.spyOn(document.querySelector('.lesson')!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -2000, 100, 9000))
  vi.spyOn(document.querySelector('[data-section="section-later"]')!, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 5000, 100, 100),
  )
  vi.stubGlobal('scrollY', 2000)
  fireEvent.scroll(window)

  await waitFor(() =>
    expect(readPlace(ana.createdAt, 'l1')).toMatchObject({
      section: 'section-the-essentials',
      details: { title: 'The essentials', number: 1, count: 2, at: expect.any(Number) },
    }),
  )
  vi.unstubAllGlobals()
})

test('the lesson can be read when the account cannot be loaded', async () => {
  vi.mocked(api.profile).mockRejectedValue(new ApiError(0, 'OFFLINE', 'Pagtuon cannot be reached.'))
  open()
  expect(await screen.findByText(/highlights can’t be loaded/)).toBeInTheDocument()
  expect(screen.getByText('Read this first.')).toBeInTheDocument()
})

test('blocks show their role, and a check answers at once and can be tried again', async () => {
  open()
  expect(await screen.findByText('Definition')).toBeInTheDocument()
  const check = within(screen.getByRole('group', { name: /How many rows\?/ }))
  await userEvent.click(check.getByRole('radio', { name: 'One' }))
  expect(check.getByRole('status')).toHaveTextContent('Not this one.')
  expect(check.getByRole('status')).not.toHaveTextContent('match')
  await userEvent.click(check.getByRole('radio', { name: 'Two' }))
  expect(check.getByRole('status')).toHaveTextContent('Right. One for each match.')
})

const hint = () => screen.queryByRole('button', { name: 'Got it' })

test('a first visit explains highlighting, until the reader says so', async () => {
  const page = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Got it' }))
  expect(hint()).not.toBeInTheDocument()
  expect(document.querySelector('.lesson')).toHaveFocus()

  page.unmount()
  open()
  await screen.findByText(/None yet/)
  expect(hint()).not.toBeInTheDocument()
})

test('the first highlight is proof enough, also after it was removed', async () => {
  const page = open()
  await screen.findByRole('button', { name: 'Got it' })
  await userEvent.click(within(await select('Read this first.')).getByRole('button', { name: 'Yellow' }))
  expect(hint()).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Remove highlight: Read this first.' }))

  page.unmount()
  open()
  await screen.findByText(/None yet/)
  expect(hint()).not.toBeInTheDocument()
})

test('someone with highlights in another lesson is not told again, but another account is', async () => {
  localStorage.setItem(`lesson-highlights:${ana.createdAt}:l2`, '[]')
  const page = open()
  await screen.findByText(/None yet/)
  expect(hint()).not.toBeInTheDocument()

  page.unmount()
  vi.mocked(api.profile).mockResolvedValue({ ...ana, createdAt: '2026-12-02T08:00:00Z' })
  open()
  expect(await screen.findByRole('button', { name: 'Got it' })).toBeInTheDocument()
})

test('the hint can be closed when the browser does not save', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError')
  })
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Got it' }))
  expect(hint()).not.toBeInTheDocument()
})

test('the list of sections counts the highlights', async () => {
  open()
  expect(await screen.findByRole('link', { name: 'Your highlights' })).toBeInTheDocument()
  await userEvent.click(within(await select('Read this first.')).getByRole('button', { name: 'Yellow' }))
  expect(screen.getByRole('link', { name: 'Your highlights (1)' })).toBeInTheDocument()
})

test('a highlight in a closed answer opens the answer', async () => {
  const lesson = await api.lesson('l1')
  vi.mocked(api.lesson).mockResolvedValue({
    ...lesson,
    markdown: `${markdown}\n\n## Exercises\n\n1. Why?\n\n### Answers\n\n1. Because it is.`,
  })
  open()
  const answer = (await screen.findByText('Because it is.')).closest('details')!
  answer.open = true
  await userEvent.click(within(await select('Because it is.')).getByRole('button', { name: 'Yellow' }))
  answer.open = false

  const list = within(screen.getByRole('region', { name: 'Your highlights' }))
  await userEvent.click(list.getByRole('button', { name: 'Because it is.' }))
  expect(document.querySelector<HTMLDetailsElement>('.lesson details')!.open).toBe(true)
})
