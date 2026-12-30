import type { ElementContent, Root, RootContent } from 'hast'
import { memo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import { InlineCheck } from './InlineCheck'
import { hideAnswers, markHighlights, markRoles } from './lessonMarkup'
import type { Highlight } from './lessonNotes'
import './Markdown.css'
import { RoleLabel } from './RoleLabel'
import { ScrollTable } from './ScrollTable'
import { sectionId } from './sections'

/**
 * Everything, only the title and what comes before the first section, only what comes before the second section, or only
 * the sections from there on, each one closed. With highlights, the essentials leave the introduction out.
 */
type Part = 'all' | 'introduction' | 'essentials' | 'details'

type Props = { text: string; part?: Part; highlights?: Highlight[] }

// The last two are not HTML elements, so the type doesn't know them. markRoles makes them, and nothing in a text can.
const components = { table: ScrollTable, 'inline-check': InlineCheck, 'role-label': RoleLabel } as Components

/**
 * Raw HTML in the text is ignored, because the plugin that would allow it is not installed. The sanitizer is
 * a second barrier that keeps only known-safe elements, attributes and link protocols. GitHub-flavoured Markdown adds
 * tables and task lists. With highlights, even an empty list, the sections are open and can be marked by the reader.
 */
export const Markdown = memo(function Markdown({ text, part = 'all', highlights }: Props) {
  return (
    <div className="markdown">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize, markRoles, hideAnswers, [keepPart, part, highlights]]}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
})

const isSectionTitle = (node: RootContent) => node.type === 'element' && node.tagName === 'h2'

const textOf = (node: ElementContent): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map(textOf).join('') : ''

/** What stands between the lesson title and the first section (goals, what to know first) gets one box. */
function boxIntroduction(nodes: RootContent[]): RootContent[] {
  const start = nodes.findIndex((node) => node.type === 'element' && node.tagName === 'h1') + 1
  const end = nodes.findIndex(isSectionTitle)
  if (start === 0 || end === -1) return nodes
  const content = nodes.slice(start, end) as ElementContent[]
  if (!content.some((node) => node.type === 'element')) return nodes
  const box: ElementContent = { type: 'element', tagName: 'div', properties: { className: ['lesson-intro'] }, children: content }
  return [...nodes.slice(0, start), box, ...nodes.slice(end)]
}

/** A section that is read in place. Its name lets highlights and the reading position find it again. */
function openSection(nodes: RootContent[], highlights: Highlight[]): ElementContent {
  const [title] = nodes as ElementContent[]
  const id = title?.type === 'element' ? title.properties.id : undefined
  const section = {
    type: 'element' as const,
    tagName: 'section',
    properties: { dataSection: id },
    children: nodes as ElementContent[],
  }
  markHighlights(section, highlights)
  return section
}

/** Works on the parsed text, not the Markdown, because links in one section can be defined at the end of another. */
function keepPart(part: Part, highlights?: Highlight[]) {
  return (tree: Root) => {
    if (part === 'all') return
    for (const node of tree.children) {
      if (node.type === 'element' && node.tagName === 'h2') node.properties.id = sectionId(textOf(node))
    }
    const titles = tree.children.flatMap((node, index) => (isSectionTitle(node) ? [index] : []))
    const split = titles[1] ?? tree.children.length
    const start = titles[0] ?? split
    if (part === 'introduction') {
      // The title of the first section tells boxIntroduction where to stop.
      tree.children = boxIntroduction(tree.children.slice(0, start + 1)).filter((node) => !isSectionTitle(node))
      return
    }
    if (part === 'essentials') {
      const essentials = tree.children.slice(start, split)
      if (!highlights) tree.children = boxIntroduction(tree.children.slice(0, split))
      else tree.children = essentials.length > 0 ? [openSection(essentials, highlights)] : []
      return
    }
    if (highlights) {
      tree.children = titles
        .slice(1)
        .map((start, index) => openSection(tree.children.slice(start, titles[index + 2]), highlights))
      return
    }
    tree.children = titles.slice(1).map((start, index) => {
      const [title, ...content] = tree.children.slice(start, titles[index + 2]) as ElementContent[]
      const summary: ElementContent = { type: 'element', tagName: 'summary', properties: {}, children: [title!] }
      return { type: 'element', tagName: 'details', properties: {}, children: [summary, ...content] }
    })
  }
}
