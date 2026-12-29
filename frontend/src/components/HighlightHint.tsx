import './HighlightHint.css'
import { Button } from './ui/Button'

/** Says once that a lesson can be marked, with the first words marked as an example. */
export function HighlightHint({ onDone }: { onDone: () => void }) {
  return (
    <div className="highlight-hint">
      <p className="hint-mouse">
        <span className="hint-mark">Select any sentence in the lesson</span> to highlight it or add a note.
      </p>
      <p className="hint-touch">
        <span className="hint-mark">Press and hold a word in the lesson</span> to highlight it or add a note.
      </p>
      <Button variant="quiet" onClick={onDone}>
        Got it
      </Button>
    </div>
  )
}
