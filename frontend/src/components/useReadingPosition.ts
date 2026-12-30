import { type RefObject, useEffect } from 'react'
import type { Place } from './lessonNotes'

/** How far down the window someone reads. The last block that starts above it is the one being read. */
export const readingLine = () => window.innerHeight / 3

/**
 * Follows how far the reader is. It writes to the progress line itself, so that scrolling draws nothing else again.
 * onPlace gets the block being read once the reader rests, and null at the end of the lesson.
 */
export function useReadingPosition(
  article: RefObject<HTMLElement | null>,
  line: RefObject<HTMLElement | null>,
  onPlace: (place: Place | null) => void,
) {
  useEffect(() => {
    let resting: ReturnType<typeof setTimeout> | undefined

    function progress() {
      const { top, height } = article.current!.getBoundingClientRect()
      const distance = height - window.innerHeight
      return distance <= 0 ? 1 : Math.min(1, Math.max(0, -top / distance))
    }

    function draw() {
      const done = progress()
      line.current!.style.transform = `scaleX(${done})`
      line.current!.setAttribute('aria-valuenow', String(Math.round(done * 100)))
    }

    function save() {
      if (progress() === 1) return onPlace(null)
      // Opening a lesson for a moment must not replace the place where someone really stopped.
      if (window.scrollY < window.innerHeight) return
      const passed = (elements: Iterable<Element>) =>
        [...elements].filter((element) => element.getBoundingClientRect().top < readingLine())
      const section = passed(article.current!.querySelectorAll('[data-section]')).at(-1) as HTMLElement | undefined
      if (section) onPlace({ section: section.dataset.section!, block: Math.max(0, passed(section.children).length - 1) })
    }

    function follow() {
      draw()
      clearTimeout(resting)
      resting = setTimeout(save, 300)
    }

    draw()
    window.addEventListener('scroll', follow, { passive: true })
    window.addEventListener('resize', draw)
    return () => {
      clearTimeout(resting)
      window.removeEventListener('scroll', follow)
      window.removeEventListener('resize', draw)
    }
  }, [article, line, onPlace])
}
