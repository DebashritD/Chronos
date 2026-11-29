import type { Task } from '../../api/types'
import { useNow } from '../../lib/useNow'
import { todayIn } from '../../lib/zonedTime'
import { browserTimezone, useSession } from '../auth/session'

const byCreated = (a: Task, b: Task) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)

const GAP = 1000

/** Unranked tasks sort by when they were added: oldest first on Today, newest first in Later. */
export function orderKey(task: Task): number {
  if (task.position != null) return task.position
  const added = Date.parse(task.createdAt)
  return task.scheduledOn === null ? -added : added
}

const byKey = (a: Task, b: Task) => orderKey(a) - orderKey(b) || byCreated(a, b)

export function splitTasks(tasks: Task[], today: string) {
  const open = tasks.filter((t) => t.scheduledOn !== null && t.doneOn === null).sort(byKey)
  const done = tasks.filter((t) => t.doneOn === today).sort(byCreated)
  const later = tasks.filter((t) => t.scheduledOn === null && t.doneOn === null).sort(byKey)
  return { open, done, later }
}

/** The position that puts task {@code id} at {@code index} of {@code list} once it's taken out of its old place. */
export function positionAt(list: Task[], id: string, index: number): number {
  const rest = list.filter((t) => t.id !== id)
  const before = rest[index - 1], after = rest[index]
  if (before && after) return (orderKey(before) + orderKey(after)) / 2
  if (after) return orderKey(after) - GAP
  if (before) return orderKey(before) + GAP
  return 0
}

/** Bottom of Today, for a task coming from Later; null (added order) when Today is empty. */
export function todayPosition(tasks: Task[], today: string): number | null {
  const { open } = splitTasks(tasks, today)
  return open.length ? orderKey(open[open.length - 1]) + GAP : null
}

/** Top of Later, for a task moved off Today; null when Later is empty. */
export function laterPosition(tasks: Task[], today: string): number | null {
  const { later } = splitTasks(tasks, today)
  return later.length ? orderKey(later[0]) - GAP : null
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

export function carriedText(scheduledOn: string, today: string): string | null {
  const days = daysBetween(scheduledOn, today)
  if (days <= 0) return null
  return days === 1 ? 'carried 1 day' : `carried ${days} days`
}

export function openTodayCount(tasks: Task[] | undefined, today: string): number {
  return tasks ? splitTasks(tasks, today).open.length : 0
}

export function useTaskTimezone(): string {
  const { me } = useSession()
  return me?.timezone ?? browserTimezone()
}

export function useTaskToday(): string {
  return todayIn(useTaskTimezone(), useNow())
}
