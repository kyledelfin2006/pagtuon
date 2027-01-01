import type { Progress, Scenario, ScenarioSummary } from '../api/types'
import { XP_PER_LEVEL } from './LevelBar'
import { moduleName } from './moduleName'

type Input = {
  /** Undefined when the profile did not load. */
  name: string | undefined
  scenarios: ScenarioSummary[]
  progress: Progress
  /** The scenario the page offers. Undefined when all are done. */
  next: ScenarioSummary | undefined
  /** How far the learner is in it. Undefined when it was not started, or when that is not known. */
  position: Pick<Scenario, 'stepNumber' | 'stepCount' | 'requiredLessonId'> | undefined
  /** The XP of a scenario that was finished just before the page opened. */
  earned?: number | undefined
}

const READY = ["Let's get to work", 'Ready when you are', "Let's fix this one", 'Your turn']
const STARTED = ['Back to it', "Let's finish this one"]

/**
 * The headline of the dashboard, and a line below it with a fact about where the learner is.
 * Wordings take turns by how many scenarios are done, so the headline changes with progress and not on every visit.
 */
export function greeting({ name, ...input }: Input) {
  const { headline, line } = choose(input)
  return { headline: name ? `${headline}, ${name}` : headline, line }
}

function choose({ scenarios, progress, next, position, earned = 0 }: Omit<Input, 'name'>): { headline: string; line: string } {
  const done = scenarios.filter(({ status }) => status === 'done').length
  const won = earned > 0 ? `${whatWasWon(progress, earned)} ` : ''
  if (!next) return { headline: 'Nothing left to fix', line: `${won}You finished all ${scenarios.length} scenarios.` }
  if (position && !won) {
    const question = `question ${position.stepNumber} of ${position.stepCount}.`
    return {
      headline: STARTED[done % STARTED.length]!,
      line: position.requiredLessonId === null ? `You're on ${question}` : `Read the lesson, then answer ${question}`,
    }
  }
  const module = lastModule(scenarios, progress)
  if (module && scenarios.every((scenario) => scenario.module !== module || scenario.status === 'done')) {
    return { headline: `That's ${moduleName(module)} done`, line: `${won}Next up: ${moduleName(next.module)}.` }
  }
  const { from } = next.opening
  if (won) {
    return {
      headline: done === 1 ? 'First one fixed' : 'Another one fixed',
      line: `${won}${from} ${position ? 'still needs your help' : 'has a new problem'}.`,
    }
  }
  const help = `${from} needs your help.`
  if (done === 0) return { headline: 'Welcome aboard', line: help }
  if (XP_PER_LEVEL - (progress.totalXp % XP_PER_LEVEL) <= next.xp) {
    return { headline: `Level ${progress.level + 1} is close`, line: 'Finish this scenario without hints to reach it.' }
  }
  return { headline: READY[(done - 1) % READY.length]!, line: help }
}

function whatWasWon({ totalXp, level }: Progress, earned: number) {
  const newLevel = earned > totalXp % XP_PER_LEVEL
  return `You earned ${earned} XP${newLevel ? ` and reached level ${level}` : ''}.`
}

/** The module of the scenario that was finished last. */
function lastModule(scenarios: ScenarioSummary[], { completedScenarios }: Progress) {
  const [last] = [...completedScenarios].sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
  return scenarios.find(({ id }) => id === last?.id)?.module
}
