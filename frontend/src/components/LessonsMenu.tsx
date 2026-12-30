import { ChevronDown, CircleCheck } from 'lucide-react'
import { type FocusEvent, type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useMatch } from 'react-router'
import type { LessonModule } from '../api/types'
import { useLoad } from '../api/useLoad'
import './LessonsMenu.css'
import { loadLessons } from './loadLessons'
import { moduleName } from './moduleName'
import { nextLesson, type Places } from './nextLesson'
import { BookSprite, LessonSprite } from './ProgressSprites'
import { LoadState } from './ui/LoadState'

/** Where the lessons open below their topic instead of beside it. The same as in LessonsMenu.css. */
const NARROW = '(max-width: 50rem)'

/** The lessons in the header: a button that opens the topics, each of which opens its lessons. */
export function LessonsMenu() {
  const { pathname, key } = useLocation()
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  // Following a link, or going back, closes the menu.
  useEffect(() => setOpen(false), [key])

  useEffect(() => {
    if (!open) return
    function closeOutside(event: PointerEvent) {
      if (!menu.current!.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  function closeWithEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return
    toggle.current!.focus()
    setOpen(false)
  }

  function closeWhenLeft({ relatedTarget }: FocusEvent) {
    // Nothing gets the focus when a button goes away or the window does. That is no reason to close.
    if (relatedTarget && !menu.current!.contains(relatedTarget)) setOpen(false)
  }

  /** The link goes away with the menu, and would take the focus with it. */
  function keepFocus({ target }: MouseEvent) {
    if ((target as Element).closest('a')) toggle.current!.focus()
  }

  const inLessons = pathname.startsWith('/lessons')
  return (
    <div className="lessons-menu" ref={menu} onKeyDown={closeWithEscape} onBlur={closeWhenLeft}>
      <button
        type="button"
        ref={toggle}
        className={inLessons ? 'active' : undefined}
        aria-current={inLessons ? 'true' : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Lessons
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="lessons-menu-book" onClick={keepFocus}>
          <div className="lessons-menu-sheet">
            <Menu />
          </div>
        </div>
      )}
    </div>
  )
}

function Menu() {
  const { data, error, reload } = useLoad('lessons', loadLessons)
  const current = useMatch('/lessons/:id')?.params.id
  const next = data && nextLesson(data.modules, data.places)
  return (
    <>
      <div className="lessons-menu-top">
        {next && next.lesson.id !== current && (
          <Link className="lessons-menu-next" to={`/lessons/${next.lesson.id}`} state={{ resume: next.place !== undefined }}>
            <LessonSprite number={next.number} status={next.place ? 'started' : 'new'} />
            <span>
              <small>{next.place ? 'Continue reading' : 'Start lesson'}</small> {next.lesson.title}
            </span>
          </Link>
        )}
        {data && !next && <p>{data.modules.length > 0 ? 'You passed every lesson.' : 'There are no lessons yet.'}</p>}
        <Link className="lessons-menu-all" to="/lessons">
          All lessons
        </Link>
      </div>
      {data ? (
        data.modules.length > 0 && <Topics {...data} current={current} first={next?.module} />
      ) : (
        <div className="lessons-menu-state">
          <LoadState error={error} onRetry={reload} />
        </div>
      )}
    </>
  )
}

type TopicsProps = { modules: LessonModule[]; places: Places; current: string | undefined; first: string | undefined }

function Topics({ modules, places, current, first }: TopicsProps) {
  const [chosen, setChosen] = useState<string | null>(
    () => modules.find(({ lessons }) => lessons.some(({ id }) => id === current))?.module ?? first ?? modules[0]!.module,
  )

  function choose(module: string, button: HTMLButtonElement) {
    // Beside the topics there is always room for one of them, so there it stays open.
    if (module === chosen && !window.matchMedia(NARROW).matches) return
    flushSync(() => setChosen(module === chosen ? null : module))
    // On a phone, closing a long topic above this one would move it out of sight.
    button.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="lessons-menu-pages">
      <ul ref={showMarked}>
        {modules.map(({ module, lessons }) => {
          const passed = lessons.filter((lesson) => lesson.passed).length
          const open = module === chosen
          return (
            <li key={module}>
              <button
                type="button"
                className="lessons-menu-topic"
                aria-expanded={open}
                data-marked={open || undefined}
                onClick={(event) => choose(module, event.currentTarget)}
              >
                <BookSprite done={passed === lessons.length} />
                <span>
                  {moduleName(module)}{' '}
                  <small>
                    {passed} of {lessons.length} passed
                  </small>
                </span>
                <ChevronDown aria-hidden="true" />
              </button>
              {open && (
                <ol ref={showMarked} aria-label={`${moduleName(module)} lessons`}>
                  {lessons.map(({ id, title, passed }, index) => {
                    const status = passed ? 'passed' : places[id] ? 'started' : 'new'
                    return (
                      <li key={id}>
                        <Link
                          to={`/lessons/${id}`}
                          aria-current={id === current ? 'page' : undefined}
                          data-marked={id === current || undefined}
                        >
                          <LessonSprite number={index + 1} status={status} />
                          <span>{title}</span>
                          {status === 'passed' && (
                            <>
                              <CircleCheck aria-hidden="true" />
                              <span className="visually-hidden">Passed</span>
                            </>
                          )}
                          {status === 'started' && <small>Started</small>}
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Scrolls a list that has just appeared to its marked row. Only the list, not the page. */
function showMarked(list: HTMLElement | null) {
  const row = list?.querySelector('[data-marked]')
  if (!list || !row) return
  const { top, bottom } = list.getBoundingClientRect()
  const place = row.getBoundingClientRect()
  if (place.bottom > bottom) list.scrollTop += (place.top + place.bottom - top - bottom) / 2
}
