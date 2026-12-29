import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import type { ScenarioStatus, ScenarioSummary } from '../api/types'
import { ProgressPage } from './ProgressPage'

const scenario = (id: string, title: string, module: string, skill: string, status: ScenarioStatus): ScenarioSummary => ({
  id,
  title,
  module,
  skill,
  status,
  difficulty: 'beginner',
  xp: 100,
  opening: { from: 'Aling Nena', role: 'Customer', text: 'Help', channel: 'group' },
})

beforeEach(() => {
  vi.spyOn(api, 'track').mockResolvedValue({
    scenarios: [
      scenario('s1', 'Bad errors', 'rest-apis', 'Can return useful API errors', 'done'),
      scenario('s2', 'Lost payees', 'rest-apis', 'Can design URLs', 'done'),
      scenario('s3', 'Lost money', 'rest-apis', 'Can find money', 'open'),
      scenario('s4', 'Spent twice', 'rest-apis', 'Can protect a balance', 'locked'),
      scenario('s5', 'Empty list', 'databases', 'Can find missing values', 'open'),
    ],
  })
  vi.spyOn(api, 'progress').mockResolvedValue({
    totalXp: 190,
    level: 1,
    completedScenarios: [
      { id: 's1', title: 'Bad errors', xpEarned: 100, completedAt: '2026-12-24T10:00:00Z' },
      { id: 's2', title: 'Lost payees', xpEarned: 90, completedAt: '2026-12-26T10:00:00Z' },
    ],
    skills: ['Can return useful API errors', 'Can design URLs'],
  })
})

const open = () => render(<ProgressPage />, { wrapper: MemoryRouter })

/** The page of one scenario on its shelf. */
const page = (title: string) => within(screen.getByRole('heading', { level: 3, name: title }).closest('li')!)

test('each module is a shelf with its scenarios and how many are done', async () => {
  open()

  const rest = within(await screen.findByRole('region', { name: 'REST APIs' }))
  expect(rest.getByText('2 of 4 done')).toBeInTheDocument()
  expect(rest.getAllByRole('listitem')).toHaveLength(4)
  const databases = within(screen.getByRole('region', { name: 'Databases' }))
  expect(databases.getByText('0 of 1 done')).toBeInTheDocument()
  expect(databases.getAllByRole('listitem')).toHaveLength(1)
})

test('a finished scenario shows its skill, XP and date, and can be opened again', async () => {
  open()

  await screen.findByRole('region', { name: 'REST APIs' })
  const lostPayees = page('Lost payees')
  expect(lostPayees.getByRole('link', { name: 'Lost payees' })).toHaveAttribute('href', '/scenarios/s2')
  expect(lostPayees.getByText('Can design URLs')).toBeInTheDocument()
  expect(lostPayees.getByText('90 XP')).toBeInTheDocument()
  expect(lostPayees.getByText(new Date('2026-12-26T10:00:00Z').toLocaleDateString())).toBeInTheDocument()
})

test('only a scenario with all of its XP was finished without hints', async () => {
  open()

  await screen.findByRole('region', { name: 'REST APIs' })
  expect(page('Bad errors').getByText('100 XP, no hints')).toBeInTheDocument()
  expect(page('Lost payees').queryByText(/no hints/)).not.toBeInTheDocument()
})

test('an open scenario can be played, and a locked one only says so', async () => {
  open()

  await screen.findByRole('region', { name: 'REST APIs' })
  expect(page('Lost money').getByRole('link', { name: 'Play: Lost money' })).toHaveAttribute('href', '/scenarios/s3')
  const locked = page('Spent twice')
  expect(locked.getByText('Locked')).toBeInTheDocument()
  expect(locked.queryByRole('link')).not.toBeInTheDocument()
})

test('a scenario finished between the two requests shows without its XP', async () => {
  vi.mocked(api.progress).mockResolvedValue({ totalXp: 0, level: 1, completedScenarios: [], skills: [] })
  open()

  await screen.findByRole('region', { name: 'REST APIs' })
  expect(page('Bad errors').getByText('Can return useful API errors')).toBeInTheDocument()
  expect(page('Bad errors').queryByText(/XP/)).not.toBeInTheDocument()
})

test('says so when there are no scenarios', async () => {
  vi.mocked(api.track).mockResolvedValue({ scenarios: [] })
  open()

  expect(await screen.findByText('There are no scenarios yet. Come back soon.')).toBeInTheDocument()
})

test('offers to try again after an error', async () => {
  vi.mocked(api.progress).mockRejectedValueOnce(new ApiError(0, 'OFFLINE', 'Pagtuon cannot be reached.'))
  open()

  expect(await screen.findByRole('alert')).toHaveTextContent('Pagtuon cannot be reached.')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('region', { name: 'REST APIs' })).toBeInTheDocument()
})
