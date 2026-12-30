import { globSync, readFileSync } from 'node:fs'
import { render, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Markdown } from './Markdown'

/** The real lessons. A mistake in their markup would otherwise only show as an odd quote on the page. */
const lessons = globSync('../content/backend/lessons/*.md').map((file) => ({
  name: file.split(/[\\/]/).at(-1)!,
  text: readFileSync(file, 'utf8'),
}))

/** The quick check covers the essentials. The others go over the whole lesson again. */
const WITHOUT_CHECK = ['Common mistakes', 'Summary', 'Exercises', 'References']

test('there are lessons to test', () => expect(lessons.length).toBeGreaterThan(0))

test.each(lessons)('$name has one check in every section, with one right answer', ({ text }) => {
  const { container } = render(<Markdown text={text} part="details" highlights={[]} />)
  const sections = [...container.querySelectorAll<HTMLElement>('[data-section]')]
  expect(sections.length).toBeGreaterThan(0)

  for (const section of sections) {
    const title = section.querySelector('h2')!.textContent!
    const checks = [...section.querySelectorAll<HTMLElement>('.role-check')]
    expect(checks, title).toHaveLength(WITHOUT_CHECK.includes(title) ? 0 : 1)
    for (const check of checks) {
      expect(check.querySelector('.check-question')!.textContent, title).toMatch(/\?/)
      const right = within(check)
        .getAllByRole('radio')
        .filter((choice) => {
          choice.click()
          return check.querySelector('[role=status]')!.textContent!.startsWith('Right.')
        })
      expect(right, title).toHaveLength(1)
    }
  }
})

test.each(lessons)('$name uses only roles that exist', ({ text }) => {
  const { container } = render(<Markdown text={text} />)
  expect(container.querySelectorAll('.role').length).toBeGreaterThan(5)
  expect(container.querySelector('blockquote')).toBeNull()
  expect(container.textContent).not.toMatch(/\[!/)
})

test.each(lessons)('$name hides an answer below every exercise', ({ text }) => {
  const { container } = render(<Markdown text={text} part="details" highlights={[]} />)
  const questions = [...container.querySelectorAll('[data-section="section-exercises"] > ol > li')]
  expect(questions.length).toBeGreaterThan(0)
  for (const question of questions) expect(question.querySelectorAll(':scope > details')).toHaveLength(1)
})

test.each(lessons)('$name compares exactly two things at a time', ({ text }) => {
  const { container } = render(<Markdown text={text} />)
  for (const comparison of container.querySelectorAll('.role-compare')) {
    expect(comparison.querySelectorAll('.compare > li')).toHaveLength(2)
  }
})
