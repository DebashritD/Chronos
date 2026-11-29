import { useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Me, Profile } from '../../api/types'
import { useSession } from '../auth/session'

/** Folds a saved profile into Me; Personal's streak rule is mirrored on `me.maxYellows`. */
export function withSavedProfile(me: Me, saved: Profile): Me {
  const others = (me.profiles ?? []).filter((p) => p.id !== saved.id)
  return {
    ...me,
    profiles: [...others, saved].sort((a, b) => a.position - b.position),
    maxYellows: saved.position === 1 ? saved.maxYellows : me.maxYellows,
  }
}

export function useProfileActions() {
  const { me, setMe } = useSession()
  const queryClient = useQueryClient()
  const save = (saved: Profile) => {
    if (me) setMe(withSavedProfile(me, saved))
  }
  return {
    async setWork(enabled: boolean): Promise<void> {
      save(await api.put<Profile>('/api/profiles/work', { enabled }))
    },
    async update(id: number, changes: { name?: string; maxYellows?: number }): Promise<void> {
      save(await api.patch<Profile>(`/api/profiles/${id}`, changes))
      // Streaks depend on the rule.
      if (changes.maxYellows !== undefined) await queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  }
}
