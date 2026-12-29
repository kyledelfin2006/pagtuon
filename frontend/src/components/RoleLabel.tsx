import { BookOpen, Briefcase, CircleCheck, CircleQuestionMark, CircleX, Footprints, Lightbulb, TriangleAlert } from 'lucide-react'

const ICONS = {
  Definition: BookOpen,
  Example: Briefcase,
  Caution: TriangleAlert,
  'Key idea': Lightbulb,
  Check: CircleQuestionMark,
  'Step by step': Footprints,
  Avoid: CircleX,
  Better: CircleCheck,
}

/** What a block of a lesson is for, in a word, a shape and a colour, so that nobody depends on the colour. */
export function RoleLabel({ children }: { children: string }) {
  const Icon = ICONS[children as keyof typeof ICONS]
  return (
    <span className="role-label" data-skip>
      <Icon aria-hidden="true" />
      {children}
    </span>
  )
}
