import { Children, isValidElement, type ReactNode, useId, useState } from 'react'
import './InlineCheck.css'
import { RoleLabel } from './RoleLabel'

type Part = { children?: ReactNode; 'data-right'?: boolean }

/** A question inside a lesson. It answers at once, can be tried again, and is never sent or graded. */
export function InlineCheck({ children }: { children?: ReactNode }) {
  const name = useId()
  const [chosen, setChosen] = useState<number | null>(null)
  const parts = Children.toArray(children).filter((part) => isValidElement<Part>(part))
  const question = parts[0]
  const choices = parts.slice(1, -1)
  const explanation = parts.at(-1)
  const right = chosen !== null && choices[chosen]?.props['data-right'] === true
  return (
    <div className="role role-check" data-skip>
      <fieldset>
        <legend>
          <RoleLabel>Check</RoleLabel>
          <span className="check-question">{question?.props.children}</span>
        </legend>
        <div className="choices">
          {choices.map((choice, index) => (
            <label key={index}>
              <input type="radio" name={name} checked={chosen === index} onChange={() => setChosen(index)} />
              <span>{choice.props.children}</span>
            </label>
          ))}
        </div>
        <div role="status">
          {chosen !== null &&
            (right ? (
              <p>
                <strong>Right.</strong> {explanation?.props.children}
              </p>
            ) : (
              <p>
                <strong>Not this one.</strong> Look at the section again, or try another answer.
              </p>
            ))}
        </div>
      </fieldset>
    </div>
  )
}
