import { useId, useState, type FormEvent } from 'react'
import { FeedbackLine, type Feedback } from '../../app/FeedbackLine'
import { Stepper } from '../../app/Stepper'
import { Switch } from '../../app/Switch'
import { api } from '../../api/client'
import { messageFor } from '../../api/errors'
import type { Me, Profile } from '../../api/types'
import { eyebrow, inkButton, outlineButton, section, textButton, underlineInput } from '../../lib/ui'
import { useSession } from '../auth/session'
import { useProfileActions } from './api'
import { useProfile } from './useProfile'

/** Me → Streak rule, for the active profile (named on the right while Work is on). */
export function StreakRuleSection() {
  const { setMe } = useSession()
  const { active, workOn, maxYellows } = useProfile()
  const { update } = useProfileActions()
  // The page remounts on a switch, so this starts from the newly active profile.
  const [rule, setRule] = useState(maxYellows)
  const [feedback, setFeedback] = useState<Feedback>(null)

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFeedback(null)
    try {
      // A Me saved before profiles has no ids yet; the account endpoint still sets Personal's rule.
      if (active) await update(active.id, { maxYellows: rule })
      else setMe(await api.put<Me>('/api/auth/me', { maxYellows: rule }))
      setFeedback({ kind: 'ok', text: 'Streak rule saved' })
    } catch (err) {
      setFeedback({ kind: 'error', text: messageFor(err) })
    }
  }

  return (
    <form className={section} onSubmit={(event) => void save(event)}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={eyebrow}>Streak rule</h2>
        {workOn && active && <span className="truncate font-mono text-[12px] text-muted">{active.name}</span>}
      </div>
      <p id="max-yellows-label" className="mt-3 font-display text-[19px] text-ink">Minimums allowed in a row</p>
      <div className="mt-3"><Stepper value={rule} min={1} max={7} labelledBy="max-yellows-label" onChange={setRule} /></div>
      <p className="mt-2 text-[12px] text-muted">For habits with the limit on, one more minimum starts the streak over.</p>
      <button type="submit" className={`${inkButton} mt-4`}>Save streak rule</button>
      <FeedbackLine feedback={feedback} />
    </form>
  )
}

function ProfileRow({ profile }: { profile: Profile }) {
  const { update } = useProfileActions()
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(profile.name)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const inputId = useId()

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFeedback(null)
    try {
      await update(profile.id, { name: name.trim() })
      setRenaming(false)
    } catch (err) {
      setFeedback({ kind: 'error', text: messageFor(err) })
    }
  }

  if (renaming) {
    return (
      <form className="border-b border-rule py-3" onSubmit={(event) => void save(event)}>
        <label htmlFor={inputId} className="block text-[13px] font-medium text-muted">Name for {profile.name}</label>
        <input id={inputId} required maxLength={24} autoFocus value={name}
          onChange={(e) => setName(e.target.value)} className={underlineInput} />
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => { setRenaming(false); setFeedback(null) }} className={`${outlineButton} flex-1`}>Cancel</button>
          <button type="submit" disabled={!name.trim()} className={`${inkButton} flex-1`}>Save name</button>
        </div>
        <FeedbackLine feedback={feedback} />
      </form>
    )
  }
  return (
    <div className="flex min-h-13 items-center justify-between gap-4 border-b border-rule">
      <p className="min-w-0 truncate font-display text-[19px] text-ink">{profile.name}</p>
      <button type="button" aria-label={`Rename ${profile.name}`} onClick={() => { setName(profile.name); setRenaming(true) }}
        className={textButton}>Rename</button>
    </div>
  )
}

/** Me → Profiles: names (while Work is on) and the Work on/off switch. */
export function ProfilesSection() {
  const { active, personal, work, workOn } = useProfile()
  const { setWork } = useProfileActions()
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const workId = useId()

  async function toggle(enabled: boolean): Promise<void> {
    setFeedback(null)
    setBusy(true)
    try {
      await setWork(enabled)
    } catch (err) {
      setFeedback({ kind: 'error', text: messageFor(err) })
    } finally {
      setBusy(false)
    }
  }

  // A Me saved before profiles can't toggle anything until it refreshes.
  if (!active) return null
  return (
    <section className={section} aria-labelledby="profiles-heading">
      <h2 id="profiles-heading" className={eyebrow}>Profiles</h2>
      {workOn && personal && work && (
        <div className="mt-2">
          <ProfileRow profile={personal} />
          <ProfileRow profile={work} />
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-4">
        <div>
          <p id={workId} className="text-[15px] font-semibold text-ink">Work profile</p>
          <p id={`${workId}-hint`} className="mt-0.5 text-[12px] leading-snug text-muted">
            A separate set of habits and tasks. Turning it off hides them until you turn it back on.
          </p>
        </div>
        <Switch checked={workOn} disabled={busy} onChange={(on) => void toggle(on)} labelledBy={workId} describedBy={`${workId}-hint`} />
      </div>
      <FeedbackLine feedback={feedback} />
    </section>
  )
}
