import { useEffect, useRef, useState } from 'react'
import './LevelBar.css'
import { LevelSprite } from './ProgressSprites'
import { ProgressBar } from './ui/ProgressBar'

export const XP_PER_LEVEL = 300

type Props = {
  totalXp: number
  level: number
  /** XP that was just earned. The bar starts without it and then fills up. */
  earned?: number | undefined
}

export function LevelBar({ totalXp, level, earned = 0 }: Props) {
  const intoLevel = totalXp % XP_PER_LEVEL
  // A new level starts with an empty bar.
  const [filled, setFilled] = useState(Math.max(intoLevel - earned, 0))
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Makes the browser take in the old width first. Without that there is nothing to move from.
    bar.current?.getBoundingClientRect()
    setFilled(intoLevel)
  }, [intoLevel])
  return (
    <div className="level" ref={bar}>
      <p>
        <strong>Level {level}</strong>
        <span>
          {XP_PER_LEVEL - intoLevel} XP to level {level + 1}
        </span>
      </p>
      <ProgressBar value={filled} max={XP_PER_LEVEL} label={`Progress to level ${level + 1}`} />
    </div>
  )
}

/** The bar beside the book that gets thicker with every level. */
export function LevelBook(props: Props) {
  return (
    <div className="level-book">
      <LevelSprite level={props.level} />
      <LevelBar {...props} />
    </div>
  )
}
