import { type ComponentProps, useEffect, useRef, useState } from 'react'
import type { ExtraProps } from 'react-markdown'

/**
 * Cells wrap, so most tables fit. One that can't scrolls in a box of its own instead of moving the whole page. Only then
 * is the box a stop for the Tab key, because the arrow keys can't scroll it without focus.
 */
export function ScrollTable({ node: _, ...table }: ComponentProps<'table'> & ExtraProps) {
  const box = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(false)

  useEffect(() => {
    const { current } = box
    const observer = new ResizeObserver(() => setScrolls(current!.scrollWidth > current!.clientWidth))
    observer.observe(current!)
    // The table also changes by itself, for example when its font arrives.
    observer.observe(current!.firstElementChild!)
    return () => observer.disconnect()
  }, [])

  const stop = scrolls ? { tabIndex: 0, role: 'group', 'aria-label': 'Table that scrolls sideways' } : {}
  return (
    <div className="table-box" ref={box} {...stop}>
      <table {...table} />
    </div>
  )
}
