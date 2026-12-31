import '../components/Book.css'
import { NameOrigin } from '../components/NameOrigin'
import { SOURCE_CODE } from '../components/pitch'
import { PublicHeader } from '../components/PublicHeader'
import { ButtonLink } from '../components/ui/Button'
import './AboutPage.css'

/** Only text and links. It never asks the server who is visiting, so it has to be right with and without an account. */
export function AboutPage() {
  return (
    <div className="on-ground">
      <title>About | Pagtuon</title>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <PublicHeader account={false} />
      <main id="main" tabIndex={-1} className="container about">
        <div className="book">
          <div className="book-left">
            <h1>Pagtuon means study</h1>
            <p>
              <NameOrigin /> The goal here is to get you ready for the job, not just the exam.
            </p>
            <p>
              So you learn by fixing problems like the ones at work: read what happened, find the cause, and choose a fix
              you can explain.
            </p>
            {/* Someone who is logged in goes on to the dashboard from there. */}
            <ButtonLink to="/register">Start learning</ButtonLink>
          </div>
          <section className="book-right" aria-labelledby="credits-title">
            <h2 id="credits-title">Who makes it</h2>
            <dl className="credits">
              <div>
                <dt>Owner and developer</dt>
                <dd>
                  <a href="https://github.com/kyledelfin2006">Kyle</a>
                </dd>
              </div>
              <div>
                <dt>Source code</dt>
                <dd>
                  <a href={SOURCE_CODE}>GitHub</a>
                </dd>
              </div>
              <div>
                <dt>License</dt>
                <dd>
                  <a href={`${SOURCE_CODE}/blob/main/LICENSE`}>MIT</a>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  )
}
