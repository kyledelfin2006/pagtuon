import { readFileSync } from 'node:fs'
import { runInThisContext } from 'node:vm'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { CursorSetting } from './CursorSetting'

/** What the page does before the app starts. */
const startPage = () => runInThisContext(readFileSync('public/theme.js', 'utf8'))
const cursor = () => document.documentElement.dataset.cursor

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.cursor
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

test('the system cursor can be chosen, is remembered, and can be given up again', async () => {
  startPage()
  expect(cursor()).toBeUndefined()
  const page = render(<CursorSetting />)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Use my system cursor' }))
  expect(cursor()).toBe('system')

  page.unmount()
  delete document.documentElement.dataset.cursor
  startPage()
  expect(cursor()).toBe('system')
  render(<CursorSetting />)
  const box = screen.getByRole('checkbox', { name: 'Use my system cursor' })
  expect(box).toBeChecked()

  await userEvent.click(box)
  expect(cursor()).toBeUndefined()
  startPage()
  expect(cursor()).toBeUndefined()
})

test('the choice works until a reload when storage is blocked', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError')
  })
  render(<CursorSetting />)
  await userEvent.click(screen.getByRole('checkbox'))
  expect(screen.getByRole('checkbox')).toBeChecked()
  expect(cursor()).toBe('system')
})
