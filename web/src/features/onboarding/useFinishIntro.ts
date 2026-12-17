import { api } from '../../api/client'
import { useSession } from '../auth/session'

/**
 * Marks the account onboarded (never on a replay). `strict` surfaces a failure; once habits exist the flow carries on
 * and the next app load retries.
 */
export function useFinishIntro(replay: boolean): (strict: boolean) => Promise<void> {
  const { me, setMe } = useSession()
  return async (strict) => {
    if (replay) return
    try {
      await api.post('/api/auth/me/onboarded')
    } catch (err) {
      if (strict) throw err
    }
    if (me) setMe({ ...me, onboarded: true })
  }
}
