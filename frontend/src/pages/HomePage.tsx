import { ChevronDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { api } from '../api/client'
import type { Difficulty, Scenario, ScenarioStatus, ScenarioSummary } from '../api/types'
import { useLoad } from '../api/useLoad'
import '../components/Book.css'
import { ChatMessage } from '../components/ChatMessage'
import '../components/Contents.css'
import { greeting } from '../components/greeting'
import { LevelBook } from '../components/LevelBar'
import { loadLessons } from '../components/loadLessons'
import { moduleName } from '../components/moduleName'
import { nextLesson } from '../components/nextLesson'
import { BookSprite, LessonSprite, PageSprite, QuestionSprites } from '../components/ProgressSprites'
import { ButtonLink } from '../components/ui/Button'
import { LoadState } from '../components/ui/LoadState'
import './HomePage.css'

const DIFFICULTY: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

const STATUS: Record<ScenarioStatus, string> = { done: 'Done', open: 'Open', locked: 'Locked' }

/**
 * How long the page waits for how far the learner is, for the name and for the lessons. A later answer is left out, so
 * nothing changes under a click.
 */
const DETAILS_WAIT_MS = 1_000

/** How many scenarios of a module the page shows at first. */
const ROWS = 4

function isStarted(details: Scenario) {
  return details.stepNumber > 1 || details.requiredLessonId !== null || details.revealedHints.length > 0
}

/** The dashboard: an open book with the problem to work on now, and below it the contents with every scenario. */
export function HomePage() {
  const earned = useJustEarned()
  const { data, error, reload } = useLoad('home', async () => {
    // Only for the greeting and the lesson to continue. The page also works without them.
    const loadedProfile = api.profile().catch(() => null)
    const loadedLesson = loadLessons(loadedProfile)
      .then(({ modules, places }) => nextLesson(modules, places))
      .catch(() => null)
    const [track, progress] = await Promise.all([api.track(), api.progress()])
    const open = track.scenarios.filter((scenario) => scenario.status === 'open')
    // Usually one for each module. Only shows how far the learner is, so the dashboard also works without it.
    const timeUp = new Promise<null>((resolve) => setTimeout(resolve, DETAILS_WAIT_MS, null))
    const loaded = await Promise.all(
      open.map((scenario) => Promise.race([api.scenario(scenario.id).catch(() => null), timeUp])),
    )
    const profile = await Promise.race([loadedProfile, timeUp])
    const lesson = await Promise.race([loadedLesson, timeUp])
    const details = loaded.filter((scenario) => scenario !== null)
    const started = details.filter(isStarted).map((scenario) => scenario.id)
    const next = open.find((scenario) => started.includes(scenario.id)) ?? open[0]
    const nextDetails = details.find((scenario) => scenario.id === next?.id)
    const position = nextDetails && isStarted(nextDetails) ? nextDetails : undefined
    const { headline, line } = greeting({ name: profile?.displayName, scenarios: track.scenarios, progress, next, position, earned })
    return { scenarios: track.scenarios, progress, started, next, details: nextDetails, lesson, headline, line }
  })

  if (!data && !error) return <Loading />
  return (
    <div className="on-ground container dashboard">
      <title>Dashboard | Pagtuon</title>
      <div className="dashboard-top">
        {data && data.scenarios.length > 0 ? (
          <div>
            <h1>{data.headline}</h1>
            <p>{data.line}</p>
          </div>
        ) : (
          <h1>Dashboard</h1>
        )}
        {data && <LevelBook totalXp={data.progress.totalXp} level={data.progress.level} earned={earned} />}
      </div>
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.scenarios.length === 0 ? (
        <p>There are no scenarios yet. Come back soon.</p>
      ) : (
        <>
          {data.next ? <NextScenario scenario={data.next} details={data.details} /> : <AllDone />}
          {data.lesson?.place && <ContinueReading {...data.lesson} />}
          <Contents scenarios={data.scenarios} started={data.started} />
        </>
      )}
    </div>
  )
}

/** The shape of the page before its data arrives: the headline, the book and the first two modules. */
function Loading() {
  return (
    <div className="on-ground container dashboard loading" role="status">
      <title>Dashboard | Pagtuon</title>
      <h1 className="visually-hidden">Dashboard</h1>
      <span className="visually-hidden">Loading…</span>
      <div className="loading-headline" />
      <div className="book">
        <div className="book-left" />
        <div className="book-right" />
      </div>
      <div className="contents">
        <div className="contents-module" />
        <div className="contents-module" />
      </div>
    </div>
  )
}

/** The XP of a scenario that was finished just before, which the link here brings along. A reload doesn't celebrate again. */
function useJustEarned() {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const xp: unknown = state?.xpEarned
  const [earned] = useState(typeof xp === 'number' && xp > 0 ? xp : undefined)
  useEffect(() => {
    if (xp !== undefined) navigate(pathname, { replace: true, state: null })
  }, [xp, navigate, pathname])
  return earned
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

/** The lesson that was read last. */
function ContinueReading({ number, lesson, place }: NonNullable<ReturnType<typeof nextLesson>>) {
  return (
    <section className="reading" aria-labelledby="reading-title">
      <LessonSprite number={number} status="started" />
      <div>
        <h2 id="reading-title">{lesson.title}</h2>
        <p>
          {place?.details
            ? `You stopped at “${place.details.title}”, section ${place.details.number} of ${place.details.count}.`
            : lesson.goal}
        </p>
      </div>
      <Link to={`/lessons/${lesson.id}`} state={{ resume: true }}>
        Continue reading
        <span className="visually-hidden">: {lesson.title}</span>
      </Link>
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

/** A long module shows the scenario that was finished last, the open one and what comes next, until someone asks for all. */
function ModuleContents({ module, scenarios, started }: { module: string; scenarios: ScenarioSummary[]; started: string[] }) {
  const [all, setAll] = useState(false)
  const done = scenarios.filter((scenario) => scenario.status === 'done').length
  // A button that shows only one more row would take the place of that row.
  const long = scenarios.length > ROWS + 1
  const open = scenarios.findIndex((scenario) => scenario.status !== 'done')
  const last = scenarios.length - ROWS
  const first = open === -1 ? last : Math.min(Math.max(open - 1, 0), last)
  const shown = long && !all ? scenarios.slice(first, first + ROWS) : scenarios
  return (
    <section className="contents-module" aria-labelledby={`module-${module}`}>
      <div className="contents-title">
        <BookSprite done={done === scenarios.length} />
        <h3 id={`module-${module}`}>{moduleName(module)}</h3>
        <p>
          {done} of {scenarios.length} done
        </p>
      </div>
      <ol>
        {shown.map(({ id, title, difficulty, status }) => (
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
      {long && (
        <button type="button" className={all ? 'contents-toggle all' : 'contents-toggle'} onClick={() => setAll(!all)}>
          <span>
            {all ? 'Show fewer' : `Show all ${scenarios.length}`}{' '}
            <span className="visually-hidden">{moduleName(module)} scenarios</span>
          </span>
          <ChevronDown aria-hidden="true" />
        </button>
      )}
    </section>
  )
}
