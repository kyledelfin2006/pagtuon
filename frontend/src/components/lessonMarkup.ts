import type { Element, ElementContent, Root, RootContent, Text } from 'hast'
import { type Highlight, locate, visible } from './lessonNotes'

/** The roles a block can have. In a lesson file: a quote whose first line is [!definition], [!key idea] and so on. */
export const ROLES = ['definition', 'example', 'caution', 'key idea', 'check'] as const
const MARKER = /^\[!([a-z ]+)\]\s*/

type Parent = Root | Element
const isElement = (node: RootContent | undefined): node is Element => node?.type === 'element'
const element = (tagName: string, properties: Element['properties'], children: ElementContent[]): Element => ({
  type: 'element',
  tagName,
  properties,
  children,
})

function roleOf(quote: Element) {
  const first = quote.children.find(isElement)
  const text = first?.children[0]
  if (first?.tagName !== 'p' || text?.type !== 'text') return null
  const role = MARKER.exec(text.value)?.[1]
  return ROLES.find((known) => known === role) ?? null
}

/**
 * A check is written as a question, a task list with the right answer ticked, and an explanation.
 * InlineCheck receives them as separate elements.
 */
function checkOf(content: Element[]): Element {
  const list = content.findIndex((node) => node.tagName === 'ul')
  const choices = content[list]?.children.filter(isElement).map((item) => {
    const box = item.children.find((node) => isElement(node) && node.tagName === 'input') as Element | undefined
    const text = item.children.filter((node) => node !== box)
    return element('check-choice', { dataRight: box?.properties.checked === true }, text)
  })
  return element('inline-check', {}, [
    element('check-question', {}, content.slice(0, list).flatMap((node) => node.children)),
    ...(choices ?? []),
    element('check-explanation', {}, content.slice(list + 1).flatMap((node) => node.children)),
  ])
}

/** Turns quotes that start with a role into blocks with a label. Any other quote stays as it is. */
export function markRoles() {
  return function visit(tree: Parent) {
    tree.children = (tree.children as ElementContent[]).map((node) => {
      if (!isElement(node)) return node
      const role = node.tagName === 'blockquote' ? roleOf(node) : null
      if (!role) {
        visit(node)
        return node
      }
      const first = node.children.find(isElement)!
      const text = first.children[0] as Text
      text.value = text.value.replace(MARKER, '')
      if (role === 'check') return checkOf(node.children.filter(isElement))
      const label = element('p', { className: ['role-label'], dataSkip: true }, [
        { type: 'text', value: role[0]!.toUpperCase() + role.slice(1) },
      ])
      return element('div', { className: ['role', `role-${role.replace(' ', '-')}`] }, [label, ...node.children])
    })
  }
}

function textsOf(node: Parent): Text[] {
  return node.children.flatMap((child) => {
    if (child.type === 'text') return [child]
    if (!isElement(child) || child.properties.dataSkip || child.tagName === 'inline-check') return []
    return textsOf(child)
  })
}

/** Cuts a text where highlights start and end. Where two overlap, the newer one is on top. */
function cut(text: Text, from: number, highlights: Highlight[]): ElementContent[] {
  const pieces: { value: string; highlight: Highlight | undefined }[] = []
  let position = from
  for (const character of text.value) {
    const space = !visible(character)
    // A space belongs to a highlight only when the characters on both sides do.
    const highlight = highlights.findLast(({ start, end }) => start <= position - (space ? 1 : 0) && position < end)
    const last = pieces.at(-1)
    if (last && last.highlight === highlight) last.value += character
    else pieces.push({ value: character, highlight })
    if (!space) position += character.length
  }
  return pieces.map(({ value, highlight }) => {
    if (!highlight) return { type: 'text', value }
    const className = ['highlight', `highlight-${highlight.colour}`, ...(highlight.note ? ['highlight-noted'] : [])]
    return element('mark', { className, dataHighlight: highlight.id }, [{ type: 'text', value }])
  })
}

/** Puts the reader's highlights into a section made by keepPart. */
export function markHighlights(section: Element, highlights: Highlight[]) {
  const texts = textsOf(section)
  const all = visible(texts.map((text) => text.value).join(''))
  const placed = highlights
    .filter((highlight) => highlight.section === section.properties.dataSection)
    .flatMap((highlight) => {
      const now = locate(highlight, all)
      return now ? [{ ...highlight, ...now }] : []
    })
  if (placed.length === 0) return
  const pieces = new Map<unknown, ElementContent[]>()
  let position = 0
  for (const text of texts) {
    pieces.set(text, cut(text, position, placed))
    position += visible(text.value).length
  }
  const replace = (node: Element) => {
    node.children = node.children.flatMap((child) => pieces.get(child) ?? [child])
    for (const child of node.children) if (isElement(child) && child.tagName !== 'mark') replace(child)
  }
  replace(section)
}
