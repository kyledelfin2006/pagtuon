/**
 * Highlights, notes and the reading position. They stay in this browser, under a name that differs for each account.
 * Text is found again by counting its visible characters from the start of the section. Spaces are left out, because
 * the parsed Markdown and the page don't always have the same ones.
 */
export const COLOURS = ['yellow', 'blue', 'pink'] as const
export type Colour = (typeof COLOURS)[number]
export type Anchor = { section: string; start: number; end: number; quote: string }
export type Highlight = Anchor & { id: string; colour: Colour; note: string }
/** For the list of lessons, which doesn't load their text. `number` counts from 1, and `at` is when it was saved. */
type PlaceDetails = { at: number; title: string; number: number; count: number }
/** Places saved by an older version have no details. */
export type Place = { section: string; block: number; details?: PlaceDetails }

export const NOTE_LIMIT = 1000

export const visible = (text: string) => text.replace(/\s/g, '')

/** Text in these is not part of the lesson's own words: role labels, and checks that change while they are used. */
const SKIPPED = '[data-skip]'

/** What the reader selected, or null when it is not text of a lesson section. A selection ends with its first section. */
export function anchorOf(range: Range): Anchor | null {
  const from = range.startContainer
  const element = from instanceof Element ? (from.childNodes[range.startOffset] ?? from) : from
  const section = (element instanceof Element ? element : element.parentElement)?.closest<HTMLElement>('[data-section]')
  if (!section) return null

  const texts = document.createTreeWalker(section, NodeFilter.SHOW_TEXT)
  let count = 0
  let start = -1
  let quote = ''
  while (texts.nextNode()) {
    const node = texts.currentNode as Text
    if (node.parentElement!.closest(SKIPPED)) continue
    if (range.intersectsNode(node)) {
      const first = node === range.startContainer ? range.startOffset : 0
      const last = node === range.endContainer ? range.endOffset : node.length
      const part = node.data.slice(first, last)
      if (visible(part)) {
        if (start < 0) start = count + visible(node.data.slice(0, first)).length
        quote += part
      } else if (start >= 0) quote += part
    }
    count += visible(node.data).length
  }
  if (start < 0) return null
  return { section: section.dataset.section!, start, end: start + visible(quote).length, quote: quote.replace(/\s+/g, ' ').trim() }
}

/** Where a highlight is in the text of its section now. The lesson may have been edited since. Null when it is gone. */
export function locate({ start, end, quote }: Anchor, text: string) {
  const wanted = visible(quote)
  if (text.slice(start, end) === wanted) return { start, end }
  const found = text.indexOf(wanted)
  return found < 0 ? null : { start: found, end: found + wanted.length }
}

const highlightsKey = (owner: string, lessonId: string) => `lesson-highlights:${owner}:${lessonId}`
const hintKey = (owner: string) => `lesson-hint:${owner}`
const placeKey = (owner: string, lessonId: string) => `lesson-place:${owner}:${lessonId}`

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    // Storage is blocked, or someone edited the value. The lesson works without it.
    return null
  }
}

/** False when the browser refuses to save, because storage is blocked or full. */
function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

const isCount = (value: unknown) => Number.isInteger(value) && (value as number) >= 0

function isDetails(value: Partial<PlaceDetails> | undefined): value is PlaceDetails {
  return typeof value?.title === 'string' && isCount(value.at) && isCount(value.number) && isCount(value.count)
}

function isHighlight(value: Partial<Highlight> | null): value is Highlight {
  return (
    typeof value?.id === 'string' &&
    typeof value.section === 'string' &&
    typeof value.quote === 'string' &&
    typeof value.note === 'string' &&
    isCount(value.start) &&
    isCount(value.end) &&
    COLOURS.includes(value.colour!)
  )
}

export function readHighlights(owner: string, lessonId: string): Highlight[] {
  const saved = read(highlightsKey(owner, lessonId))
  return Array.isArray(saved) ? saved.filter(isHighlight) : []
}

export function writeHighlights(owner: string, lessonId: string, highlights: Highlight[]) {
  return write(highlightsKey(owner, lessonId), highlights.length > 0 ? highlights : null)
}

/** Whether this account was told about highlights in this browser, or found out by using them in any lesson. */
export function knowsHighlights(owner: string) {
  if (read(hintKey(owner)) === true) return true
  try {
    return Object.keys(localStorage).some((key) => key.startsWith(highlightsKey(owner, '')))
  } catch {
    // Storage is blocked. Being told again does no harm.
    return false
  }
}

/** Not saving this only means that the hint comes back, so the result is not reported. */
export function rememberHighlightsKnown(owner: string) {
  write(hintKey(owner), true)
}

export function readPlace(owner: string, lessonId: string): Place | null {
  const place = read(placeKey(owner, lessonId)) as Partial<Place> | null
  if (typeof place?.section !== 'string' || !isCount(place.block)) return null
  const { section, block, details } = place as Place
  return isDetails(details) ? { section, block, details } : { section, block }
}

/** A place that can't be saved is no reason to interrupt someone who is reading, so the result is not reported. */
export function writePlace(owner: string, lessonId: string, place: Place | null) {
  write(placeKey(owner, lessonId), place)
}
