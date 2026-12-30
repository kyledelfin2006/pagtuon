import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Markdown } from './Markdown'

test('renders headings, lists and code', () => {
  render(<Markdown text={'# Title\n\n- one\n\n```json\n{ "code": "X" }\n```'} />)

  expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument()
  expect(screen.getByRole('listitem')).toHaveTextContent('one')
  expect(screen.getByText('{ "code": "X" }')).toBeInTheDocument()
})

test('renders tables', () => {
  render(<Markdown text={'| Code | Meaning |\n|---|---|\n| 404 | Not found |'} />)

  expect(screen.getByRole('columnheader', { name: 'Code' })).toBeInTheDocument()
  expect(screen.getByRole('cell', { name: 'Not found' })).toBeInTheDocument()
})

const lesson = '# Title\n\n## The essentials\n\nSee [the rule][rule].\n\n## More\n\n```\n## not a title\n```\n\n## Last\n\nEnd\n\n[rule]: https://example.com/rule'

test('the essentials end before the second section and keep their links', () => {
  render(<Markdown text={lesson} part="essentials" />)

  expect(screen.getAllByRole('heading').map((title) => title.textContent)).toEqual(['Title', 'The essentials'])
  expect(screen.getByRole('link', { name: 'the rule' })).toHaveAttribute('href', 'https://example.com/rule')
})

test('the other sections are closed until someone opens them', () => {
  const { container } = render(<Markdown text={lesson} part="details" />)

  const sections = [...container.querySelectorAll('details')]
  expect(sections.map((section) => section.querySelector('summary')?.textContent)).toEqual(['More', 'Last'])
  expect(sections.every((section) => !section.open)).toBe(true)
  expect(sections[0]).toHaveTextContent('## not a title')
  expect(container).not.toHaveTextContent('The essentials')
})

test.each([
  '<script>window.hacked = true</script>',
  '<img src=x onerror="window.hacked = true">',
  '<svg onload="window.hacked = true"></svg>',
  '<iframe src="https://example.com"></iframe>',
  '[click](javascript:window.hacked=true)',
  '![x](javascript:window.hacked=true)',
  '[click](data:text/html,<script>window.hacked=true</script>)',
])('makes %s harmless', (attack) => {
  const { container } = render(<Markdown text={`before\n\n${attack}\n\nafter`} />)

  expect(container.querySelector('script, svg, iframe, [onerror], [onload]')).toBeNull()
  expect(container.innerHTML).not.toMatch(/javascript:|data:/)
  expect(window).not.toHaveProperty('hacked')
  expect(container).toHaveTextContent('after')
})

test('a comparison names both sides, whether or not the list has blank lines', () => {
  const side = (text: string) => `> - ${text} \`it\` here:\n>\n>   \`\`\`sql\n>   SELECT ${text}\n>   \`\`\``
  const { container } = render(<Markdown text={`> [!compare]\n> Look first.\n>\n${side('one')}\n${side('two')}`} />)

  const [avoid, better, ...others] = [...container.querySelectorAll('.role-compare li')]
  expect(avoid).toHaveTextContent('Avoidone it here: SELECT one')
  expect(better).toHaveTextContent('Bettertwo it here: SELECT two')
  expect(others).toEqual([])
  expect(screen.getByText('Look first.')).toBeInTheDocument()
})

test('steps keep their order, with the evidence apart from the words', () => {
  const { container } = render(
    <Markdown text={'> [!steps]\n> 1. **Read** the `log`.\n>\n>    ```text\n>    401\n>    ```\n>\n> 2. Fix it.'} />,
  )

  const steps = [...container.querySelectorAll('.role-steps ol > li > .step')]
  expect(steps.map((step) => step.querySelector('.step-text')!.textContent!.trim())).toEqual(['Read the log.', 'Fix it.'])
  expect(steps.map((step) => step.querySelector(':scope > pre')?.textContent?.trim())).toEqual(['401', undefined])
})

const exercises = (answers: string) => `# T\n\n## Exercises\n\n1. First?\n2. Second?\n\n### Answers\n\n${answers}`

test('every answer waits, closed, below its own question', () => {
  const { container } = render(<Markdown text={exercises('1. **Yes.**\n2. No.')} />)

  expect(screen.queryByRole('heading', { name: 'Answers' })).not.toBeInTheDocument()
  const answers = [...container.querySelectorAll<HTMLDetailsElement>('ol > li > details')]
  expect(answers.map((answer) => answer.open)).toEqual([false, false])
  expect(answers.map((answer) => answer.parentElement!.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
    'First?AnswerYes.',
    'Second?AnswerNo.',
  ])
})

test('answers that do not match the questions stay in sight', () => {
  const { container } = render(<Markdown text={exercises('1. Only one.')} />)

  expect(screen.getByRole('heading', { name: 'Answers' })).toBeInTheDocument()
  expect(container.querySelector('details')).toBeNull()
})

test('only a table too wide for its place is a stop for the Tab key', async () => {
  let resized = () => {}
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized = callback
      }
      observe() {}
      disconnect() {}
    },
  )
  // jsdom has no layout, so the test says how wide the table is. Its place is 300 pixels.
  const width = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(300)
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300)
  render(<Markdown text={'| Code | Meaning |\n|---|---|\n| 404 | Not found |'} />)
  act(() => resized())
  await userEvent.tab()
  expect(document.body).toHaveFocus()

  width.mockReturnValue(301)
  act(() => resized())
  await userEvent.tab()
  const box = screen.getByRole('group', { name: 'Table that scrolls sideways' })
  expect(box).toHaveFocus()
  expect(box).toContainElement(screen.getByRole('table'))
})
