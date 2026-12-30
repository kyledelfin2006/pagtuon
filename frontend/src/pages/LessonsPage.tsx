import { ChevronRight, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { api } from '../api/client'
import type { LessonModule } from '../api/types'
import { useLoad } from '../api/useLoad'
import { readPlace } from '../components/lessonNotes'
import { moduleName } from '../components/moduleName'
import { nextLesson, type Places } from '../components/nextLesson'
import { BookSprite, LessonSprite } from '../components/ProgressSprites'
import { ButtonLink } from '../components/ui/Button'
import { LoadState } from '../components/ui/LoadState'
import '../components/ui/Rows.css'
import './LessonsPage.css'

/** How long the page waits to know whose reading places to look up. Without them it only can't say what was started. */
const PROFILE_WAIT_MS = 1_000

/** What to read next, and below it every lesson by module. */
export function LessonsPage() {
  const { data, error, reload } = useLoad('lessons', async () => {
    const timeUp = new Promise<null>((resolve) => setTimeout(resolve, PROFILE_WAIT_MS, null))
    const [modules, profile] = await Promise.all([api.lessons(), Promise.race([api.profile().catch(() => null), timeUp])])
    const places: Places = {}
    for (const { id } of modules.flatMap(({ lessons }) => lessons)) {
      const place = profile && readPlace(profile.createdAt, id)
      if (place) places[id] = place
    }
    return { modules, places }
  })
  return (
    <div className="on-ground container lessons-page">
      <title>Lessons | Pagtuon</title>
      <div className="lessons-top">
        <h1>Lessons</h1>
        <p>Read the essentials, then pass the quick check. The rest of each lesson goes deeper when you need it.</p>
      </div>
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.modules.length === 0 ? (
        <p>There are no lessons yet. Come back soon.</p>
      ) : (
        <>
          <NextLesson {...data} />
          {data.modules.map((module) => (
            <Module key={module.module} {...module} places={data.places} />
          ))}
        </>
      )}
    </div>
  )
}

function NextLesson({ modules, places }: { modules: LessonModule[]; places: Places }) {
  const next = nextLesson(modules, places)
  if (!next) {
    return (
      <section className="leaf" aria-labelledby="next-title">
        <div className="leaf-page">
          <div className="leaf-text">
            <h2 id="next-title">You passed every lesson</h2>
            <p>They stay open, so you can look anything up again.</p>
          </div>
          <ButtonLink variant="inverse" to="/scenarios">
            Go to scenarios
          </ButtonLink>
        </div>
      </section>
    )
  }
  const { module, number, lesson, place } = next
  return (
    <section className="leaf" aria-labelledby="next-title">
      <div className="leaf-page">
        <LessonSprite number={number} status={place ? 'started' : 'new'} />
        <div className="leaf-text">
          <p>
            {moduleName(module)}, lesson {number}
          </p>
          <h2 id="next-title">{lesson.title}</h2>
          <p>
            {place?.details
              ? `You stopped at “${place.details.title}”, section ${place.details.number} of ${place.details.count}.`
              : lesson.goal}
          </p>
        </div>
        <ButtonLink variant="inverse" to={`/lessons/${lesson.id}`} state={{ resume: place !== undefined }}>
          {place ? 'Continue reading' : 'Start lesson'}
          <span className="visually-hidden">: {lesson.title}</span>
        </ButtonLink>
      </div>
    </section>
  )
}

function Module({ module, lessons, places }: LessonModule & { places: Places }) {
  const passed = lessons.filter((lesson) => lesson.passed).length
  return (
    <section className="lessons-module" aria-labelledby={`module-${module}`}>
      <div className="lessons-module-top">
        <BookSprite done={passed === lessons.length} />
        <h2 id={`module-${module}`}>{moduleName(module)}</h2>
        <p>
          {passed} of {lessons.length} passed
        </p>
      </div>
      <ol className="rows lesson-list">
        {lessons.map((lesson, index) => {
          const status = lesson.passed ? 'passed' : places[lesson.id] ? 'started' : 'new'
          return (
            <li key={lesson.id}>
              {/* Lessons refer to each other by number. */}
              <LessonSprite number={index + 1} status={status} />
              <div className="lesson-about">
                <Link to={`/lessons/${lesson.id}`}>{lesson.title}</Link>
                <p>{lesson.goal}</p>
              </div>
              {status === 'passed' && (
                <span className="lesson-status lesson-passed">
                  <CircleCheck aria-hidden="true" />
                  Passed
                </span>
              )}
              {status === 'started' && <span className="lesson-status">Started</span>}
              <ChevronRight className="lesson-open" aria-hidden="true" />
            </li>
          )
        })}
      </ol>
    </section>
  )
}
