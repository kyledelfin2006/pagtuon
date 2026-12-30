import { expect, test } from 'vitest'
import { anchorOf, locate, readHighlights, readPlace, visible, writeHighlights } from './lessonNotes'

/** Selects from the start of one text to the end of another, as a reader would. */
function select(html: string, from: string, to: string) {
  document.body.replaceChildren(document.createRange().createContextualFragment(html))
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  while (texts.nextNode()) {
    const text = texts.currentNode as Text
    if (text.data.includes(from)) range.setStart(text, text.data.indexOf(from))
    if (text.data.includes(to)) range.setEnd(text, text.data.indexOf(to) + to.length)
  }
  return anchorOf(range)
}

test('counts the characters before the selection, without spaces', () => {
  expect(select('<section data-section="s"><h2>One two</h2>\n<p>A <b>bold</b> word</p></section>', 'bold', 'word')).toEqual({
    section: 's',
    start: 7,
    end: 15,
    quote: 'bold word',
  })
})

test('leaves out labels and checks', () => {
  const html = '<section data-section="s"><p data-skip>Caution</p><p>Read</p><fieldset data-skip>Why?</fieldset><p>this</p></section>'
  expect(select(html, 'Read', 'this')).toMatchObject({ start: 0, end: 8, quote: 'Readthis' })
})

test('ends with the section it started in, and ignores text outside of a section', () => {
  const html = '<p>Before</p><section data-section="a"><p>First end</p></section><section data-section="b"><p>Second</p></section>'
  expect(select(html, 'end', 'Second')).toMatchObject({ section: 'a', quote: 'end' })
  expect(select(html, 'Before', 'Before')).toBeNull()
})

test('finds a highlight again after the text before it was changed, and says when it is gone', () => {
  const anchor = { section: 's', start: 4, end: 8, quote: 'a row' }
  expect(locate(anchor, 'readarow')).toEqual({ start: 4, end: 8 })
  expect(locate(anchor, visible('now read a row'))).toEqual({ start: 7, end: 11 })
  expect(locate(anchor, 'readarule')).toBeNull()
})

test('keeps a place without its details when they are missing or damaged', () => {
  const place = { section: 's', block: 2 }
  const details = { at: 5, title: 'Later', number: 2, count: 3 }
  const read = (value: object) => {
    localStorage.setItem('lesson-place:ana:l1', JSON.stringify(value))
    return readPlace('ana', 'l1')
  }
  expect(read({ ...place, details })).toEqual({ ...place, details })
  expect(read(place)).toEqual(place)
  expect(read({ ...place, details: { ...details, title: 7 } })).toEqual(place)
  expect(read({ ...place, details: { ...details, at: 'now' } })).toEqual(place)
  localStorage.clear()
})

test('ignores saved values that are damaged', () => {
  localStorage.setItem('lesson-highlights:ana:l1', '{oops')
  localStorage.setItem('lesson-place:ana:l1', '{"section":"s","block":-1}')
  expect(readHighlights('ana', 'l1')).toEqual([])
  expect(readPlace('ana', 'l1')).toBeNull()

  const good = { id: '1', section: 's', start: 0, end: 1, quote: 'a', colour: 'blue' as const, note: '' }
  writeHighlights('ana', 'l1', [good, { ...good, colour: 'red' as 'blue' }])
  expect(readHighlights('ana', 'l1')).toEqual([good])
  localStorage.clear()
})
