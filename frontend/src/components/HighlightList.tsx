import { type Highlight } from './lessonNotes'
import { Button } from './ui/Button'

type Props = {
  highlights: Highlight[]
  /** Highlights that have no text on the page to point at. */
  hidden: string[]
  onOpen: (id: string) => void
  onRemove: (id: string) => void
}

const shorten = (text: string) => (text.length > 200 ? `${text.slice(0, 200).trimEnd()}…` : text)

/** Everything the reader marked, in the order of the lesson. Also the way to a highlight without a mouse. */
export function HighlightList({ highlights, hidden, onOpen, onRemove }: Props) {
  if (highlights.length === 0) return <p>None yet. Select text in the lesson to highlight it or to add a note.</p>
  return (
    <>
      <ul>
        {highlights.map(({ id, quote, colour, note }) => (
          <li key={id}>
            {hidden.includes(id) ? (
              <>
                <p>
                  <mark className={`highlight highlight-${colour}`}>{shorten(quote)}</mark>
                </p>
                <p className="highlight-hidden">
                  This is no longer marked in the lesson. Its text has changed, or a newer highlight covers it.
                </p>
              </>
            ) : (
              <button type="button" className="highlight-open" onClick={() => onOpen(id)}>
                <mark className={`highlight highlight-${colour}`}>{shorten(quote)}</mark>
              </button>
            )}
            {note && <p className="highlight-note">{note}</p>}
            <Button variant="quiet" aria-label={`Remove highlight: ${shorten(quote)}`} onClick={() => onRemove(id)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <p>Highlights and notes are saved in this browser only.</p>
    </>
  )
}
