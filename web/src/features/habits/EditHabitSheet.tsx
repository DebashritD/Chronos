import type { Habit } from '../../api/types'
import { BottomSheet } from '../../app/BottomSheet'
import { useRescheduleHabit, useUpdateHabit } from './api'
import { HabitForm } from './HabitForm'

export function EditHabitSheet({ habit, run, onClose }: { habit: Habit; run?: number; onClose(): void }) {
  const updateHabit = useUpdateHabit()
  const reschedule = useRescheduleHabit()
  return (
    <BottomSheet title={`Edit ${habit.name}`} onClose={onClose}>
      <HabitForm bare habit={habit} run={run} submitLabel="Save" onCancel={onClose}
        onSubmit={async ({ name, minText, targetText, yellowCap, frequency, intervalDays }, rescheduling) => {
          // Texts first, so the new habit is copied from the edited ones.
          await updateHabit.mutateAsync({ id: habit.id, name, minText, targetText, yellowCap })
          if (rescheduling) await reschedule.mutateAsync({ id: habit.id, frequency, intervalDays })
          onClose()
        }} />
    </BottomSheet>
  )
}
