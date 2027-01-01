import '../components/Book.css'
import { ChatMessage } from '../components/ChatMessage'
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
            <h2 id="credits-title">Why I built it</h2>
            <ChatMessage
              from="Kyle Delfin"
              role="Owner and developer"
              text="I built Pagtuon as a free tool for my fellow students. There’s nothing to pay before you can learn."
            />
            <p>
              The code is open source, under the <a href={`${SOURCE_CODE}/blob/main/LICENSE`}>MIT License</a>. Found a
              mistake? Report it on GitHub, where everyone can see it.
            </p>
            <div className="about-actions">
              <ButtonLink variant="secondary" to={`${SOURCE_CODE}/issues/new`}>
                Report a problem
              </ButtonLink>
              <ButtonLink variant="secondary" to={SOURCE_CODE}>
                Read the code
              </ButtonLink>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
