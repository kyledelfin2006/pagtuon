import { Link } from 'react-router'
import { Brand } from './Brand'
import './PublicHeader.css'
import { ThemeToggle } from './ThemeToggle'
import { ButtonLink } from './ui/Button'

/** The header for visitors who are not logged in. A page that is for everyone leaves out the account links. */
export function PublicHeader({ account = true }: { account?: boolean }) {
  return (
    <header className="public-header">
      <div className="container">
        <Link to="/" className="public-header-brand">
          <Brand />
        </Link>
        <div className="public-header-controls">
          <ThemeToggle />
          {account && (
            <nav aria-label="Account">
              <ButtonLink variant="quiet" to="/login">
                Log in
              </ButtonLink>
              <ButtonLink variant="secondary" to="/register">
                Create account
              </ButtonLink>
            </nav>
          )}
        </div>
      </div>
    </header>
  )
}
