import type { ScenarioStatus } from '../api/types'
import './ProgressSprites.css'

/*
 * Pictures of progress, drawn like the logo: a scenario is a page, a lesson is a page with its number, a module is a book,
 * and a level adds pages to one.
 * All of them are decoration. The text beside them has to say the same.
 */

/** Slants a drawing like the page it is on. */
const ON_PAGE = 'matrix(1 -.3235 0 1 0 6.47)'

type PageProps = {
  status: ScenarioStatus
  /** For finishing without hints. It hangs below the page. */
  ribbon?: boolean
  /** An open scenario with an answer or a hint in it. Half of its page is full. */
  started?: boolean
}

/** One scenario. */
export function PageSprite({ status, ribbon = false, started = false }: PageProps) {
  return (
    <svg className={`sprite page-sprite ${status}`} viewBox="0 0 40 54" aria-hidden="true">
      {ribbon && <path className="sprite-fill" d="M26 40H33V60L29.5 57L26 60Z" />}
      {status === 'open' ? (
        <path className="sprite-outline" strokeWidth="3" d="M4.5 15.1L35.5 5.1V41.9L4.5 51.9Z" />
      ) : (
        <path className="sprite-fill" d="M3 14L37 3V43L3 54Z" />
      )}
      {started && <path className="sprite-fill" d="M3 34L37 23V43L3 54Z" />}
      <g transform={ON_PAGE}>
        {status === 'done' && <path className="sprite-mark" strokeWidth="4.5" d="M12 29L18 35L28.5 22" />}
        {status === 'open' && !started && <path className="sprite-line" strokeWidth="4.5" d="M15.5 20.5L24 28.5L15.5 36.5" />}
        {status === 'locked' && (
          <>
            <path className="sprite-lock" d="M12.5 27H27.5V38H12.5Z" />
            <path className="sprite-shackle" strokeWidth="2.6" d="M15.5 28V24.5a4.5 4.5 0 0 1 9 0V28" />
          </>
        )}
      </g>
    </svg>
  )
}

type LessonStatus = 'new' | 'started' | 'passed'

/** One lesson. Its page is empty at first, filled at the bottom once it was started, and full when it is passed. */
export function LessonSprite({ number, status }: { number: number; status: LessonStatus }) {
  return (
    <svg className={`sprite lesson-sprite ${status}`} viewBox="0 0 40 54" aria-hidden="true">
      {status === 'passed' ? (
        <path className="sprite-fill" d="M3 14L37 3V43L3 54Z" />
      ) : (
        <path className="sprite-outline" strokeWidth="3" d="M4.5 15.1L35.5 5.1V41.9L4.5 51.9Z" />
      )}
      {status === 'started' && <path className="sprite-fill" d="M3 41L37 30V43L3 54Z" />}
      <text x="20" y={status === 'started' ? 29 : 35} fontSize="20" textAnchor="middle" transform={ON_PAGE}>
        {number}
      </text>
    </svg>
  )
}

/** One module. The cover is empty until every scenario is done. */
export function BookSprite({ done }: { done: boolean }) {
  return (
    <svg className="sprite book-sprite" viewBox="4 0 52 62" aria-hidden="true">
      <path className="sprite-fill" d="M6 5L18 9.5V61L6 56.5Z" />
      {done ? (
        <>
          <path className="sprite-fill" d="M21 9.5L54 1V52.5L21 61Z" />
          <path className="sprite-mark" strokeWidth="5" d="M29 32L35.5 38L47 24" transform="matrix(1 -.2576 0 1 0 9.7)" />
        </>
      ) : (
        <path className="sprite-outline" strokeWidth="3" d="M22.5 10.7L52.5 2.9V51.3L22.5 59.1Z" />
      )}
    </svg>
  )
}

/** The scenarios there are lead to level 4. Past that the number goes on, but the book has no room to grow. */
const MOST_LAYERS = 3

export function LevelSprite({ level }: { level: number }) {
  return (
    <svg className="sprite level-sprite" viewBox="4 6 56 68" aria-hidden="true">
      <path className="sprite-fill" d="M6 8L31 16V52L6 44ZM33 16L58 8V44L33 52Z" />
      <path className="sprite-mark" strokeWidth="2.4" d="M11.5 18.5L25.5 23M11.5 25.5L25.5 30M11.5 32.5L20 35.2" />
      <text x="45.5" y="38" fontSize="22" textAnchor="middle" transform="matrix(1 -.32 0 1 0 14.56)">
        {level}
      </text>
      {Array.from({ length: Math.min(level - 1, MOST_LAYERS) }, (_, layer) => (
        <path
          key={layer}
          className="sprite-line"
          strokeWidth="2.6"
          d="M6 48.7L32 57L58 48.7"
          transform={`translate(0 ${layer * 5})`}
        />
      ))}
    </svg>
  )
}

/** The questions of a scenario: answered, the one to answer now, and those to come. In the colour of the text around it. */
export function QuestionSprites({ answered, count }: { answered: number; count: number }) {
  return (
    <span className="question-sprites" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <svg key={index} className={index < answered ? 'answered' : index === answered ? 'current' : 'to-come'} viewBox="0 0 22 24">
          <path strokeWidth="2" d="M2 2H10L20 12L10 22H2L12 12Z" />
        </svg>
      ))}
    </span>
  )
}
