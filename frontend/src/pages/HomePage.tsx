import { Link } from 'react-router'
import { api } from '../api/client'
import type { Difficulty, Scenario, ScenarioStatus, ScenarioSummary } from '../api/types'
import { useLoad } from '../api/useLoad'
import '../components/Book.css'
import { ChatMessage } from '../components/ChatMessage'
import '../components/Contents.css'
import { LevelBar } from '../components/LevelBar'
import { moduleName } from '../components/moduleName'
import { BookSprite, PageSprite, QuestionSprites } from '../components/ProgressSprites'
import { ButtonLink } from '../components/ui/Button'
import { LoadState } from '../components/ui/LoadState'
import './HomePage.css'

const DIFFICULTY: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

const STATUS: Record<ScenarioStatus, string> = { done: 'Done', open: 'Open', locked: 'Locked' }

/** How long the page waits for how far the learner is. A later answer is left out, so the book never changes under a click. */
const DETAILS_WAIT_MS = 1_000

function isStarted(details: Scenario) {
  return details.stepNumber > 1 || details.requiredLessonId !== null || details.revealedHints.length > 0
}

/** The dashboard: an open book with the problem to work on now, and below it the contents with every scenario. */
export function HomePage() {
  const { data, error, reload } = useLoad('home', async () => {
    const [track, progress] = await Promise.all([api.track(), api.progress()])
    const open = track.scenarios.filter((scenario) => scenario.status === 'open')
    // Usually one for each module. Only shows how far the learner is, so the dashboard also works without it.
    const timeUp = new Promise<null>((resolve) => setTimeout(resolve, DETAILS_WAIT_MS, null))
    const loaded = await Promise.all(
      open.map((scenario) => Promise.race([api.scenario(scenario.id).catch(() => null), timeUp])),
    )
    const details = loaded.filter((scenario) => scenario !== null)
    const started = details.filter(isStarted).map((scenario) => scenario.id)
    const next = open.find((scenario) => started.includes(scenario.id)) ?? open[0]
    return { scenarios: track.scenarios, progress, started, next, details: details.find((scenario) => scenario.id === next?.id) }
  })

  return (
    <div className="on-ground container dashboard">
      <title>Dashboard | Pagtuon</title>
      <div className="dashboard-top">
        <h1>Dashboard</h1>
        {data && <LevelBar totalXp={data.progress.totalXp} level={data.progress.level} />}
      </div>
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.scenarios.length === 0 ? (
        <p>There are no scenarios yet. Come back soon.</p>
      ) : (
        <>
          {data.next ? <NextScenario scenario={data.next} details={data.details} /> : <AllDone />}
          <Contents scenarios={data.scenarios} started={data.started} />
        </>
      )}
    </div>
  )
}

/** The left page says who needs help, and the right page what to do about it. */
function NextScenario({ scenario, details }: { scenario: ScenarioSummary; details: Scenario | undefined }) {
  const lessonFirst = details !== undefined && details.requiredLessonId !== null
  const started = details !== undefined && isStarted(details)
  return (
    <section className="book" aria-labelledby="next-title">
      <div className="book-left">
        <ChatMessage {...scenario.opening} />
      </div>
      <div className="book-right">
        <div>
          <h2 id="next-title">{scenario.title}</h2>
          <p>{DIFFICULTY[scenario.difficulty]}</p>
        </div>
        <div className="book-questions">
          <p>
            {started
              ? `${lessonFirst ? 'Lesson, then question' : 'Question'} ${details.stepNumber} of ${details.stepCount}`
              : `${details ? `${details.stepCount} questions, up` : 'Up'} to ${scenario.xp} XP`}
          </p>
          {details && <QuestionSprites answered={details.stepNumber - 1} count={details.stepCount} />}
        </div>
        <ButtonLink variant="inverse" to={`/scenarios/${scenario.id}`}>
          {started ? 'Continue' : 'Start'}
          <span className="visually-hidden">: {scenario.title}</span>
        </ButtonLink>
      </div>
    </section>
  )
}

function AllDone() {
  return (
    <section className="book" aria-labelledby="next-title">
      <div className="book-left">
        <h2 id="next-title">You finished every scenario</h2>
        <p>You can practise any of them again.</p>
      </div>
      <div className="book-right">
        <p>Look back at the skills you earned.</p>
        <ButtonLink variant="inverse" to="/progress">See your progress</ButtonLink>
      </div>
    </section>
  )
}

function Contents({ scenarios, started }: { scenarios: ScenarioSummary[]; started: string[] }) {
  const done = scenarios.filter((scenario) => scenario.status === 'done').length
  const modules = [...new Set(scenarios.map((scenario) => scenario.module))]
  return (
    <section aria-labelledby="all-title">
      <div className="contents-top">
        <h2 id="all-title">All scenarios</h2>
        <p>
          {done} of {scenarios.length} done
        </p>
      </div>
      {scenarios.some((scenario) => scenario.status === 'locked') && (
        <p className="contents-hint">Finish a scenario to unlock the one after it. You can start with any module.</p>
      )}
      <div className="contents">
        {modules.map((module) => (
          <ModuleContents
            key={module}
            module={module}
            scenarios={scenarios.filter((scenario) => scenario.module === module)}
            started={started}
          />
        ))}
      </div>
    </section>
  )
}

function ModuleContents({ module, scenarios, started }: { module: string; scenarios: ScenarioSummary[]; started: string[] }) {
  return (
    <section className="contents-module" aria-labelledby={`module-${module}`}>
      <div className="contents-title">
        <BookSprite done={scenarios.every((scenario) => scenario.status === 'done')} />
        <h3 id={`module-${module}`}>{moduleName(module)}</h3>
      </div>
      <ol>
        {scenarios.map(({ id, title, difficulty, status }) => (
          <li key={id}>
            <PageSprite status={status} started={started.includes(id)} />
            <span>
              {status === 'locked' ? title : <Link to={`/scenarios/${id}`}>{title}</Link>}
              <span className="visually-hidden">, {started.includes(id) ? 'Started' : STATUS[status]}</span>
            </span>
            <span className="contents-difficulty">{DIFFICULTY[difficulty]}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
