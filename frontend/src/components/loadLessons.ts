import { api } from '../api/client'
import type { Profile } from '../api/types'
import { readPlace } from './lessonNotes'
import type { Places } from './nextLesson'

/** How long to wait to know whose reading places to look up. Without them we only can't say what was started. */
const PROFILE_WAIT_MS = 1_000

/** Every lesson by module, and where the reader stopped in this browser. A page that loads the profile itself passes it. */
export async function loadLessons(loadedProfile: Promise<Profile | null> = api.profile().catch(() => null)) {
  const timeUp = new Promise<null>((resolve) => setTimeout(resolve, PROFILE_WAIT_MS, null))
  const [modules, profile] = await Promise.all([api.lessons(), Promise.race([loadedProfile, timeUp])])
  const places: Places = {}
  for (const { id } of modules.flatMap(({ lessons }) => lessons)) {
    const place = profile && readPlace(profile.createdAt, id)
    if (place) places[id] = place
  }
  return { modules, places }
}
