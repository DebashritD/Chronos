import type { ReactNode } from 'react'
import type { WeekCell, WeekHabit } from '../../api/types'
import { isColor, STATE_LABEL } from '../../lib/cells'
import { periodLabel } from '../checkin/period'

interface WeekCellButtonProps {
  habit: WeekHabit
  cell: WeekCell
  isToday: boolean
  onPick(habit: WeekHabit, cell: WeekCell): void
  children: ReactNode
}

/** One tappable period: a transparent 44px-tall hit area over its mark. Closed periods past the edit window open read-only. */
export function WeekCellButton({ habit, cell, isToday, onPick, children }: WeekCellButtonProps) {
  const opens = cell.editable || isColor(cell.state) || cell.state === 'GREY'
  return (
    <button type="button" aria-label={`${habit.name}, ${periodLabel(habit, cell)}, ${STATE_LABEL[cell.state]}`}
      aria-current={isToday ? 'date' : undefined} disabled={!opens} onClick={() => onPick(habit, cell)}
      className={`relative z-10 flex h-11 w-full items-center justify-center rounded-full ${opens ? 'cursor-pointer active:bg-paper-2' : ''}`}>
      {children}
    </button>
  )
}

export default WeekCellButton
