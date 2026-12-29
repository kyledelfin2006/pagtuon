import { Link } from 'react-router'
import { api } from '../api/client'
import type { Progress, ScenarioSummary } from '../api/types'
import { useLoad } from '../api/useLoad'
import { LevelBar } from '../components/LevelBar'
import { moduleName } from '../components/moduleName'
import { BookSprite, LevelSprite, PageSprite } from '../components/ProgressSprites'
import { LoadState } from '../components/ui/LoadState'
import './ProgressPage.css'

type Completed = Progress['completedScenarios'][number]

/** Every scenario as a page on the shelf of its module: finished, open or still locked. */
export function ProgressPage() {
  const { data, error, reload } = useLoad('progress', async () => {
    const [progress, track] = await Promise.all([api.progress(), api.track()])
    return { progress, scenarios: track.scenarios }
  })
  const modules = [...new Set(data?.scenarios.map((scenario) => scenario.module))]
  return (
    <div className="on-ground container progress-page">
      <title>Progress | Pagtuon</title>
      <div className="progress-top">
        <h1>Your progress</h1>
        {data && (
          <div className="progress-level">
            <LevelSprite level={data.progress.level} />
            <LevelBar totalXp={data.progress.totalXp} level={data.progress.level} />
          </div>
        )}
      </div>
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.scenarios.length === 0 ? (
        <p>There are no scenarios yet. Come back soon.</p>
      ) : (
        modules.map((module) => (
          <Shelf
            key={module}
            module={module}
            scenarios={data.scenarios.filter((scenario) => scenario.module === module)}
            completed={data.progress.completedScenarios}
          />
        ))
      )}
    </div>
  )
}

function Shelf({ module, scenarios, completed }: { module: string; scenarios: ScenarioSummary[]; completed: Completed[] }) {
  const done = scenarios.filter((scenario) => scenario.status === 'done').length
  return (
    <section className="shelf" aria-labelledby={`shelf-${module}`}>
      <div className="shelf-top">
        <BookSprite done={done === scenarios.length} />
        <h2 id={`shelf-${module}`}>{moduleName(module)}</h2>
        <p>
          {done} of {scenarios.length} done
        </p>
      </div>
      <ol>
        {scenarios.map((scenario) => (
          <ShelfPage key={scenario.id} scenario={scenario} completed={completed.find(({ id }) => id === scenario.id)} />
        ))}
      </ol>
    </section>
  )
}

/** `completed` can be missing for a finished scenario, when it was finished between the two requests. */
function ShelfPage({ scenario, completed }: { scenario: ScenarioSummary; completed: Completed | undefined }) {
  const { id, title, skill, status, xp } = scenario
  // Every hint costs XP.
  const noHints = completed?.xpEarned === xp
  return (
    <li className={status}>
      <div className="shelf-board">
        <PageSprite status={status} ribbon={noHints} />
      </div>
      <h3>{status === 'done' ? <Link to={`/scenarios/${id}`}>{title}</Link> : title}</h3>
      {status === 'done' && <p>{skill}</p>}
      {completed && (
        <>
          <p>{noHints ? `${completed.xpEarned} XP, no hints` : `${completed.xpEarned} XP`}</p>
          <p>{new Date(completed.completedAt).toLocaleDateString()}</p>
        </>
      )}
      {status === 'open' && (
        <Link className="shelf-play" to={`/scenarios/${id}`}>
          Play<span className="visually-hidden">: {title}</span>
        </Link>
      )}
      {status === 'locked' && <p>Locked</p>}
    </li>
  )
}
