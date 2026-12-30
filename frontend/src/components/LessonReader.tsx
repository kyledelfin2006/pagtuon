import { type MouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { api } from '../api/client'
import type { Lesson } from '../api/types'
import { useLoad } from '../api/useLoad'
import { type Editing, Highlighter, spotOf } from './Highlighter'
import { HighlightHint } from './HighlightHint'
import { HighlightList } from './HighlightList'
import './LessonContent.css'
import {
  type Anchor,
  type Colour,
  type Highlight,
  knowsHighlights,
  type Place,
  readHighlights,
  readPlace,
  rememberHighlightsKnown,
  writeHighlights,
  writePlace,
} from './lessonNotes'
import { LessonOutline } from './LessonOutline'
import { Markdown } from './Markdown'
import { QuickCheck } from './QuickCheck'
import { sectionId, sectionTitles } from './sections'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { LoadState } from './ui/LoadState'
import { readingLine, useReadingPosition } from './useReadingPosition'

/** The lesson page's view of a lesson: one long text to read, mark and come back to. */
export function LessonReader({ lessonId }: { lessonId: string }) {
  const { data: lesson, error, reload } = useLoad(lessonId, () => api.lesson(lessonId))
  const { data: profile, error: profileError } = useLoad('profile', api.profile)
  if (!lesson) return <LoadState error={error} onRetry={reload} />
  // The moment an account was made tells accounts apart without keeping a name or an email in the browser.
  return <Reader lesson={lesson} owner={profile?.createdAt ?? null} unknownOwner={profileError !== null} />
}

function Reader({ lesson, owner, unknownOwner }: { lesson: Lesson; owner: string | null; unknownOwner: boolean }) {
  const article = useRef<HTMLElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [hidden, setHidden] = useState<string[]>([])
  const [unsaved, setUnsaved] = useState(false)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [stopped, setStopped] = useState<Place | null>(null)
  const [hinting, setHinting] = useState(false)
  // Set by the link on the list of lessons that offers to go on.
  const resuming = useLocation().state?.resume === true
  const titles = sectionTitles(lesson.markdown)
  const order = titles.map(sectionId)
  // Saved in the order they were made, because the newest one lies on top. Listed in the order of the lesson.
  const listed = highlights.toSorted(
    (a, b) => order.indexOf(a.section) - order.indexOf(b.section) || a.start - b.start,
  )
  const stoppedTitle = titles[order.indexOf(stopped?.section ?? '')]

  useEffect(() => {
    if (!owner) return
    setHighlights(readHighlights(owner, lesson.id))
    setStopped(readPlace(owner, lesson.id))
    setHinting(!knowsHighlights(owner))
  }, [owner, lesson.id])

  const savePlace = useCallback(
    (place: Place | null) => {
      if (!owner) return
      const sections = sectionTitles(lesson.markdown)
      const index = sections.findIndex((title) => sectionId(title) === place?.section)
      const title = sections[index]
      const details = title === undefined ? undefined : { at: Date.now(), title, number: index + 1, count: sections.length }
      writePlace(owner, lesson.id, place && { ...place, details })
    },
    [owner, lesson.id, lesson.markdown],
  )
  useReadingPosition(article, line, savePlace)

  useLayoutEffect(() => {
    const shown = new Set([...article.current!.querySelectorAll<HTMLElement>('mark')].map((mark) => mark.dataset.highlight))
    setHidden(highlights.filter(({ id }) => !shown.has(id)).map(({ id }) => id))
  }, [highlights])

  // Only when the place arrives, so that nothing moves the reader later.
  useEffect(() => {
    if (resuming && stoppedTitle) resume()
  }, [stopped])

  function change(update: (highlights: Highlight[]) => Highlight[]) {
    if (!owner) return
    // Another tab may have saved something since. What this tab could not save exists only here.
    const next = update(unsaved ? highlights : readHighlights(owner, lesson.id))
    setUnsaved(!writeHighlights(owner, lesson.id, next))
    setHighlights(next)
  }

  function endHint() {
    setHinting(false)
    if (owner) rememberHighlightsKnown(owner)
  }

  function add(anchor: Anchor, colour: Colour) {
    endHint()
    const id = `${Date.now()}-${anchor.start}`
    change((all) => [...all, { ...anchor, id, colour, note: '' }])
    return id
  }

  function remove(id: string) {
    setEditing(null)
    change((all) => all.filter((highlight) => highlight.id !== id))
  }

  function edit(mark: HTMLElement, writing: boolean) {
    setEditing({ id: mark.dataset.highlight!, writing, ...spotOf(mark.getBoundingClientRect(), article.current!) })
  }

  function onClick(event: MouseEvent) {
    const target = event.target as Element
    const mark = target.closest<HTMLElement>('[data-highlight]')
    if (mark && !target.closest('a') && document.getSelection()?.isCollapsed !== false) edit(mark, false)
  }

  function open(id: string) {
    const mark = article.current!.querySelector<HTMLElement>(`[data-highlight="${id}"]`)
    if (!mark) return
    const answer = mark.closest('details')
    if (answer) answer.open = true
    mark.scrollIntoView({ block: 'center', behavior: 'instant' })
    edit(mark, true)
  }

  function resume() {
    const section = article.current!.querySelector(`[data-section="${stopped!.section}"]`)
    const block = (section?.children[stopped!.block] ?? section) as HTMLElement | null
    if (!block) return
    // A wide table can have focus already, and must stay a stop for the Tab key.
    if (block.tabIndex < 0) block.tabIndex = -1
    block.focus({ preventScroll: true })
    // Just above the line, so that this block is the one saved again. Higher up, every visit would skip a few blocks.
    window.scrollBy(0, block.getBoundingClientRect().top - readingLine() + 1)
  }

  return (
    <>
      <div
        className="reading-progress"
        role="progressbar"
        aria-label="Lesson read"
        aria-valuemin={0}
        aria-valuemax={100}
        ref={line}
      />
      <LessonOutline markdown={lesson.markdown} highlights={highlights.length} />
      <article className="lesson" ref={article} tabIndex={-1} onClick={onClick}>
        {stoppedTitle && (
          <p className="lesson-resume">
            <span>You stopped at “{stoppedTitle}”.</span>
            <Button variant="secondary" onClick={resume}>
              Continue reading
            </Button>
          </p>
        )}
        <Markdown text={lesson.markdown} part="introduction" />
        {hinting && (
          <HighlightHint
            onDone={() => {
              endHint()
              // The button that had the focus is gone.
              article.current!.focus({ preventScroll: true })
            }}
          />
        )}
        <Markdown text={lesson.markdown} part="essentials" highlights={highlights} />
        {lesson.passed && <Alert tone="success">You have already passed this quick check.</Alert>}
        <QuickCheck lesson={lesson} />
        <section className="lesson-more" aria-labelledby="lesson-more">
          <h2 id="lesson-more">The rest of the lesson</h2>
          <Markdown text={lesson.markdown} part="details" highlights={highlights} />
        </section>
        {owner && (
          <Highlighter
            article={article}
            highlights={highlights}
            editing={editing}
            onEdit={setEditing}
            onAdd={add}
            onChange={(id, changes) =>
              change((all) => all.map((highlight) => (highlight.id === id ? { ...highlight, ...changes } : highlight)))
            }
            onRemove={remove}
          />
        )}
      </article>
      <section className="lesson-highlights" aria-labelledby="your-highlights">
        <h2 id="your-highlights" tabIndex={-1}>
          Your highlights
        </h2>
        <div role="alert">
          {unsaved && (
            <Alert tone="error">
              Your browser is not saving highlights, so the last change will be gone when you leave this page.
            </Alert>
          )}
        </div>
        {unknownOwner ? (
          <p>Your highlights can’t be loaded right now. Reload the page to try again.</p>
        ) : (
          <HighlightList highlights={listed} hidden={hidden} onOpen={open} onRemove={remove} />
        )}
      </section>
    </>
  )
}
