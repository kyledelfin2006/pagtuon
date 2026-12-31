import './LevelBar.css'
import { LevelSprite } from './ProgressSprites'
import { ProgressBar } from './ui/ProgressBar'

export const XP_PER_LEVEL = 300

type Props = { totalXp: number; level: number }

export function LevelBar({ totalXp, level }: Props) {
  const intoLevel = totalXp % XP_PER_LEVEL
  return (
    <div className="level">
      <p>
        <strong>Level {level}</strong>
        <span>
          {XP_PER_LEVEL - intoLevel} XP to level {level + 1}
        </span>
      </p>
      <ProgressBar value={intoLevel} max={XP_PER_LEVEL} label={`Progress to level ${level + 1}`} />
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
