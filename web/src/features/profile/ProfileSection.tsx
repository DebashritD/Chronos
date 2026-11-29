import { useId, useState, type FormEvent } from 'react'
import { FeedbackLine, type Feedback } from '../../app/FeedbackLine'
import { Stepper } from '../../app/Stepper'
import { api } from '../../api/client'
import { messageFor } from '../../api/errors'
import type { Me } from '../../api/types'
import { eyebrow, inkButton, outlineButton, section, textButton, underlineInput } from '../../lib/ui'
import { useSession } from '../auth/session'
import { useProfileActions } from './api'
import { useProfile } from './useProfile'

/** Me → Profile: which profile is active, its name and streak rule, and whether Work exists at all. */
export function ProfileSection() {
  const { setMe } = useSession()
  const { active, personal, work, workOn, maxYellows, setActive } = useProfile()
  const { setWork, update } = useProfileActions()
  // The page remounts on a switch, so these start from the newly active profile.
  const [rule, setRule] = useState(maxYellows)
  const [ruleFeedback, setRuleFeedback] = useState<Feedback>(null)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState('')
  const [nameFeedback, setNameFeedback] = useState<Feedback>(null)
  const [workBusy, setWorkBusy] = useState(false)
  const [workFeedback, setWorkFeedback] = useState<Feedback>(null)
  const workId = useId()

  async function saveRule(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setRuleFeedback(null)
    try {
      // A Me saved before profiles has no ids yet; the account endpoint still sets Personal's rule.
      if (active) await update(active.id, { maxYellows: rule })
      else setMe(await api.put<Me>('/api/auth/me', { maxYellows: rule }))
      setRuleFeedback({ kind: 'ok', text: 'Streak rule saved' })
    } catch (err) {
      setRuleFeedback({ kind: 'error', text: messageFor(err) })
    }
  }

  async function saveName(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!active) return
    setNameFeedback(null)
    try {
      await update(active.id, { name: name.trim() })
      setRenaming(false)
      setNameFeedback({ kind: 'ok', text: 'Name saved' })
    } catch (err) {
      setNameFeedback({ kind: 'error', text: messageFor(err) })
    }
  }

  async function toggleWork(enabled: boolean): Promise<void> {
    setWorkFeedback(null)
    setWorkBusy(true)
    try {
      await setWork(enabled)
    } catch (err) {
      setWorkFeedback({ kind: 'error', text: messageFor(err) })
    } finally {
      setWorkBusy(false)
    }
  }

  return (
    <section className={section} aria-labelledby="profile-heading">
      <h2 id="profile-heading" className={eyebrow}>Profile</h2>
      {workOn && personal && work && (
        <div role="group" aria-label="Active profile" className="mt-4 flex gap-2">
          {[personal, work].map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === active?.id} onClick={() => setActive(p.id)}
              className={`${p.id === active?.id ? inkButton : outlineButton} min-w-0 flex-1`}>
              <span className="truncate">{p.name}</span>
            </button>
          ))}
        </div>
      )}
      {active && (renaming ? (
        <form className="mt-4" onSubmit={(event) => void saveName(event)}>
          <label htmlFor="profile-name" className="block text-[13px] font-medium text-muted">Profile name</label>
          <input id="profile-name" required maxLength={24} autoFocus value={name}
            onChange={(e) => setName(e.target.value)} className={underlineInput} />
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setRenaming(false)} className={`${outlineButton} flex-1`}>Cancel</button>
            <button type="submit" disabled={!name.trim()} className={`${inkButton} flex-1`}>Save name</button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="min-w-0 truncate font-display text-[23px] text-ink">{active.name}</p>
          <button type="button" onClick={() => { setName(active.name); setNameFeedback(null); setRenaming(true) }}
            className={textButton}>Rename</button>
        </div>
      ))}
      <FeedbackLine feedback={nameFeedback} />
      <form className="mt-4" onSubmit={(event) => void saveRule(event)}>
        <p id="max-yellows-label" className="font-display text-[19px] text-ink">Minimums allowed in a row</p>
        <div className="mt-3"><Stepper value={rule} min={1} max={7} labelledBy="max-yellows-label" onChange={setRule} /></div>
        <p className="mt-2 text-[12px] text-muted">For habits with the limit on, one more minimum starts the streak over.</p>
        <button type="submit" className={`${inkButton} mt-4`}>Save streak rule</button>
        <FeedbackLine feedback={ruleFeedback} />
      </form>
      {active && (
        <label className="mt-5 flex items-start gap-3 py-2">
          <input type="checkbox" aria-labelledby={workId} aria-describedby={`${workId}-hint`} checked={workOn}
            disabled={workBusy} onChange={(e) => void toggleWork(e.target.checked)} className="mt-0.5 h-5 w-5 accent-ink" />
          <span>
            <span id={workId} className="block text-[14px] font-medium text-ink">Work profile</span>
            <span id={`${workId}-hint`} className="block text-[12px] text-muted">
              A separate set of habits and tasks. Turning it off hides them until you turn it back on.
            </span>
          </span>
        </label>
      )}
      <FeedbackLine feedback={workFeedback} />
    </section>
  )
}
