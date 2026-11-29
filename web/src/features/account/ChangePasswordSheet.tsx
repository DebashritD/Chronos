import { useState, type FormEvent } from 'react'
import { BottomSheet } from '../../app/BottomSheet'
import { FeedbackLine, type Feedback } from '../../app/FeedbackLine'
import { api } from '../../api/client'
import { messageFor } from '../../api/errors'
import type { Me } from '../../api/types'
import { inkButton, outlineButton, underlineInput } from '../../lib/ui'
import { useSession } from '../auth/session'

const label = 'block text-[13px] font-medium text-muted'

export function ChangePasswordSheet({ onClose, onChanged }: { onClose(): void; onChanged(): void }) {
  const { setMe } = useSession()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFeedback(null)
    setBusy(true)
    try {
      setMe(await api.put<Me>('/api/auth/me', { currentPassword, newPassword }))
      onChanged()
    } catch (err) {
      setFeedback({ kind: 'error', text: messageFor(err) })
      setBusy(false)
    }
  }

  return (
    <BottomSheet title="Change password" onClose={onClose}>
      <form onSubmit={(event) => void submit(event)}>
        <label htmlFor="current-password" className={label}>Current password</label>
        <input id="current-password" type="password" autoComplete="current-password" required
          value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={underlineInput} />
        <label htmlFor="new-password" className={`${label} mt-4`}>New password</label>
        <input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72}
          aria-describedby="new-password-hint" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={underlineInput} />
        <p id="new-password-hint" className="mt-2 text-[12px] text-muted">At least 8 characters.</p>
        <FeedbackLine feedback={feedback} />
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className={`${outlineButton} whitespace-nowrap`}>Cancel</button>
          <button type="submit" disabled={busy} className={`${inkButton} flex-1 whitespace-nowrap`}>Save password</button>
        </div>
      </form>
    </BottomSheet>
  )
}
