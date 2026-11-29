import { useState } from 'react'
import { messageFor } from '../../api/errors'
import type { Habit } from '../../api/types'
import { BottomSheet } from '../../app/BottomSheet'
import { outlineButton } from '../../lib/ui'
import { useDeleteHabit } from './api'

export function DeleteHabitSheet({ habit, onClose }: { habit: Habit; onClose(): void }) {
  const deleteHabit = useDeleteHabit()
  const [error, setError] = useState<string | null>(null)

  async function confirm(): Promise<void> {
    setError(null)
    try {
      await deleteHabit.mutateAsync(habit.id)
      onClose()
    } catch (err) {
      setError(messageFor(err))
    }
  }

  return (
    <BottomSheet title={`Delete ${habit.name}?`} onClose={onClose}>
      <p className="text-[15px] text-ink">
        This deletes the habit and all its history. Past days lose its marks, and streaks are recounted without it.
        This can't be undone.
      </p>
      <p className="mt-2 text-[13px] text-muted">Want to keep the history? Leave it archived.</p>
      {error && <p role="alert" className="mt-3 text-sm text-cell-red">{error}</p>}
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={onClose} className={outlineButton}>Cancel</button>
        <button type="button" disabled={deleteHabit.isPending} onClick={() => void confirm()}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[8px] bg-accent px-5 text-[15px] font-semibold whitespace-nowrap text-paper transition-opacity hover:opacity-90 disabled:opacity-50">
          Delete forever
        </button>
      </div>
    </BottomSheet>
  )
}
