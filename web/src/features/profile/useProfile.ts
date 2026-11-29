import { useSyncExternalStore } from 'react'
import type { Profile } from '../../api/types'
import { readSaved, saveActiveProfile, subscribe } from '../../lib/activeProfile'
import { useSession } from '../auth/session'

export interface ProfileState {
  /** Undefined only for a saved user from before profiles; requests then go without `?profile=` (Personal). */
  active: Profile | undefined
  personal: Profile | undefined
  work: Profile | undefined
  workOn: boolean
  /** The active profile's "Minimums allowed in a row". */
  maxYellows: number
  setActive(id: number): void
}

/**
 * The active profile: the one last picked on this device while it is still enabled, otherwise Personal.
 * Turning Work off elsewhere drops it from the refreshed Me, so this falls back by itself.
 */
export function useProfile(): ProfileState {
  const { me } = useSession()
  const saved = useSyncExternalStore(subscribe, readSaved)
  const profiles = me?.profiles ?? []
  const personal = profiles.find((p) => p.position === 1)
  const work = profiles.find((p) => p.position === 2)
  const active = profiles.find((p) => p.id === saved && p.enabled) ?? personal
  return {
    active,
    personal,
    work,
    workOn: work?.enabled === true,
    maxYellows: active?.maxYellows ?? me?.maxYellows ?? 2,
    setActive: saveActiveProfile,
  }
}

/** The active profile id for query keys (0 before profiles existed) and request params. */
export function useProfileId(): number | undefined {
  return useProfile().active?.id
}
