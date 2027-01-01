import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../api/client'
import { App } from '../App'

const server = vi.fn<typeof fetch>()

beforeEach(() => {
  server.mockReset()
  server.mockImplementation(async () => new Response(JSON.stringify({ code: 'UNAUTHENTICATED', message: 'Log in first.' }), { status: 401 }))
  vi.stubGlobal('fetch', server)
})

afterEach(() => vi.unstubAllGlobals())

const open = () => render(<MemoryRouter initialEntries={['/about']}><App /></MemoryRouter>)

test('says what the goal is, who built it and why, without asking the server', () => {
  open()

  expect(screen.getByRole('heading', { level: 1, name: 'Pagtuon means study' })).toBeInTheDocument()
  expect(screen.getByText(/Visayan word/)).toHaveTextContent('It’s a Visayan word, from tuon, to study or learn.')
  expect(screen.getByText(/get you ready for the job, not just the exam/)).toBeInTheDocument()
  const credits = within(screen.getByRole('region', { name: 'Why I built it' }))
  expect(credits.getByText('Kyle Delfin')).toBeInTheDocument()
  expect(credits.getByText('Owner and developer')).toBeInTheDocument()
  expect(credits.getByText(/free tool for my fellow students/)).toHaveTextContent('nothing to pay')
  expect(credits.getByText(/on GitHub, where everyone can see it/)).toBeInTheDocument()
  expect(credits.getByRole('link', { name: 'Report a problem' })).toHaveAttribute('href', 'https://github.com/kyledelfin2006/Pagtuon/issues/new')
  expect(credits.getByRole('link', { name: 'Read the code' })).toHaveAttribute('href', 'https://github.com/kyledelfin2006/Pagtuon')
  expect(credits.getByRole('link', { name: 'MIT License' })).toHaveAttribute('href', 'https://github.com/kyledelfin2006/Pagtuon/blob/main/LICENSE')
  expect(screen.getByRole('link', { name: 'Start learning' })).toHaveAttribute('href', '/register')
  expect(server).not.toHaveBeenCalled()
})

test('does not offer to log in, because the visitor may be logged in already', () => {
  open()

  const header = within(screen.getByRole('banner'))
  expect(header.getByRole('link', { name: 'Pagtuon' })).toHaveAttribute('href', '/')
  expect(header.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument()
  expect(header.queryByRole('link', { name: 'Create account' })).not.toBeInTheDocument()
})

test('a late "please log in" reply to the page before does not take the visitor away', async () => {
  open()

  await act(() => api.progress().catch(() => {}))

  expect(screen.getByRole('heading', { name: 'Pagtuon means study' })).toBeInTheDocument()
})
