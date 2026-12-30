import { useState } from 'react'
import './CursorSetting.css'

/** For people who made the cursor of their device larger or clearer, which a page can't find out. See public/theme.js. */
export function CursorSetting() {
  const [system, setSystem] = useState(() => document.documentElement.dataset.cursor === 'system')

  function change(wanted: boolean) {
    if (wanted) document.documentElement.dataset.cursor = 'system'
    else delete document.documentElement.dataset.cursor
    try {
      if (wanted) localStorage.setItem('cursor', 'system')
      else localStorage.removeItem('cursor')
    } catch {
      // Storage is blocked, so the choice lasts until the page is reloaded.
    }
    setSystem(wanted)
  }

  return (
    <section className="cursor-setting">
      <h2>Cursor</h2>
      <label>
        <input type="checkbox" checked={system} onChange={(event) => change(event.target.checked)} />
        Use my system cursor
      </label>
      <p>Choose this if you made the cursor of your device larger or changed its colour.</p>
    </section>
  )
}
