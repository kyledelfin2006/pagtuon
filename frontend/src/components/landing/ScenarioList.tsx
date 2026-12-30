import { landingModules } from '../../pages/landingScenario'
import '../Contents.css'
import { moduleName } from '../moduleName'
import { BookSprite } from '../ProgressSprites'
import './ScenarioList.css'

/** Every scenario with the skill it teaches, in the same contents list that learners have on their dashboard. */
export function ScenarioList() {
  return (
    <div className="contents">
      {landingModules.map(({ module, scenarios }) => (
        <section key={module} className="contents-module" aria-labelledby={`module-${module}`}>
          <div className="contents-title">
            <BookSprite done={false} />
            <h3 id={`module-${module}`}>{moduleName(module)}</h3>
          </div>
          <ol>
            {scenarios.map(({ title, skill, difficulty }) => (
              <li key={title}>
                <p className="scenario-skill">
                  <strong>{title}</strong> <span>{skill}</span>
                </p>
                <span className="contents-difficulty">{difficulty}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
