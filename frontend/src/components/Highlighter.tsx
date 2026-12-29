import { type CSSProperties, type RefObject, useEffect, useRef, useState } from 'react'
import './Highlighter.css'
import { type Anchor, anchorOf, type Colour, COLOURS, type Highlight, NOTE_LIMIT } from './lessonNotes'
import { Button } from './ui/Button'

type Spot = { x: number; y: number }
export type Editing = Spot & { id: string; writing: boolean }

const NAMES: Record<Colour, string> = { yellow: 'Yellow', blue: 'Blue', pink: 'Pink' }
/** Room for the bar with the colours below or above the selected text. */
const BAR = 64

/** Next to the text, measured from the corner of the lesson. Above it when there is no room below. */
export function spotOf(text: DOMRect, article: HTMLElement): Spot {
  const corner = article.getBoundingClientRect()
  const fitsBelow = text.bottom + BAR < window.innerHeight
  return { x: text.left - corner.left, y: (fitsBelow ? text.bottom + 8 : text.top - BAR) - corner.top }
}

/** On a phone the stylesheet puts the panel at the bottom of the window instead. */
const at = ({ x, y }: Spot): CSSProperties => ({
  left: `max(0%, min(${x}px, 100% - var(--note-width)))`,
  top: y,
})

type Props = {
  article: RefObject<HTMLElement | null>
  highlights: Highlight[]
  editing: Editing | null
  onEdit: (editing: Editing | null) => void
  /** Returns the id of the new highlight. */
  onAdd: (anchor: Anchor, colour: Colour) => string
  onChange: (id: string, change: Partial<Pick<Highlight, 'colour' | 'note'>>) => void
  onRemove: (id: string) => void
}

/** Offers the three colours for selected text, and a panel to change a highlight or write a note. */
export function Highlighter({ article, highlights, editing, onEdit, onAdd, onChange, onRemove }: Props) {
  const [selected, setSelected] = useState<(Spot & { anchor: Anchor }) | null>(null)
  const [lastColour, setLastColour] = useState<Colour>('yellow')
  const panel = useRef<HTMLDivElement>(null)
  const highlight = highlights.find(({ id }) => id === editing?.id)

  useEffect(() => {
    let settled: ReturnType<typeof setTimeout> | undefined
    function look() {
      const selection = document.getSelection()
      const range = selection && !selection.isCollapsed ? selection.getRangeAt(0) : null
      const anchor = range && article.current?.contains(range.startContainer) ? anchorOf(range) : null
      setSelected(anchor && { anchor, ...spotOf(range!.getBoundingClientRect(), article.current!) })
    }
    // The selection changes many times while someone drags over the text.
    function wait() {
      clearTimeout(settled)
      settled = setTimeout(look, 200)
    }
    document.addEventListener('selectionchange', wait)
    return () => {
      clearTimeout(settled)
      document.removeEventListener('selectionchange', wait)
    }
  }, [article])

  const isOpen = selected !== null || highlight !== undefined
  useEffect(() => {
    if (!isOpen) return
    function close() {
      setSelected(null)
      onEdit(null)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
      // Without a mouse, the first Tab after selecting text leads to the colours, not to the next link.
      if (event.key === 'Tab' && !event.shiftKey && selected && !panel.current?.contains(document.activeElement)) {
        event.preventDefault()
        panel.current?.querySelector('button')?.focus()
      }
    }
    function onPress(event: PointerEvent) {
      if (!panel.current?.contains(event.target as Node)) onEdit(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [isOpen, selected, onEdit])

  function add(colour: Colour, writing: boolean) {
    const { anchor, x, y } = selected!
    const id = onAdd(anchor, colour)
    setLastColour(colour)
    setSelected(null)
    document.getSelection()?.removeAllRanges()
    onEdit(writing ? { id, x, y, writing } : null)
  }

  if (highlight && editing) {
    return (
      <div className="note-panel" role="dialog" aria-label="Highlight" style={at(editing)} ref={panel}>
        <div className="note-colours" role="group" aria-label="Colour">
          {COLOURS.map((colour) => (
            <button
              key={colour}
              type="button"
              aria-pressed={highlight.colour === colour}
              onClick={() => onChange(highlight.id, { colour })}
            >
              <Swatch colour={colour} />
            </button>
          ))}
        </div>
        <label>
          Note (optional)
          <textarea
            // Someone who tapped a highlight may only want to read it, so the keyboard of a phone stays away.
            autoFocus={editing.writing}
            rows={3}
            maxLength={NOTE_LIMIT}
            value={highlight.note}
            onChange={(event) => onChange(highlight.id, { note: event.target.value })}
          />
        </label>
        <div className="note-actions">
          <Button onClick={() => onEdit(null)}>Done</Button>
          <Button variant="quiet" onClick={() => onRemove(highlight.id)}>
            Remove highlight
          </Button>
        </div>
      </div>
    )
  }
  if (!selected) return null
  return (
    <div
      className="note-panel note-colours"
      role="group"
      aria-label="Highlight the selected text"
      style={at(selected)}
      ref={panel}
      // Pressing a button would otherwise clear the selection first.
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
    >
      {COLOURS.map((colour) => (
        <button key={colour} type="button" onClick={() => add(colour, false)}>
          <Swatch colour={colour} />
        </button>
      ))}
      <button type="button" onClick={() => add(lastColour, true)}>
        Add note
      </button>
    </div>
  )
}

const Swatch = ({ colour }: { colour: Colour }) => (
  <>
    <span className={`swatch highlight-${colour}`} />
    {NAMES[colour]}
  </>
)
