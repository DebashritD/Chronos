import { useQueryClient } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { BottomSheet } from '../../app/BottomSheet'
import type { Task } from '../../api/types'
import { SyncStatus } from '../../app/SyncStatus'
import { addDays, formatDay } from '../../lib/dates'
import { eyebrow, pageTitle } from '../../lib/ui'
import { ProfileSwitch } from '../profile/ProfileSwitch'
import { useProfileId } from '../profile/useProfile'
import { doneKey, useDoneTasks, useTasks } from './api'
import { useTaskChange } from './queue'
import { carriedText, todayPosition, useTaskToday } from './taskDates'
import { UndoBar } from './UndoBar'
import { useHold } from './useHold'
import { PageLoading } from '../../app/PageLoading'

const newestFirst = (a: Task, b: Task) =>
  (b.doneOn ?? '').localeCompare(a.doneOn ?? '') || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)

function byDay(tasks: Task[]): [string, Task[]][] {
  const days = new Map<string, Task[]>()
  for (const task of [...tasks].sort(newestFirst)) {
    const day = task.doneOn ?? ''
    days.set(day, [...(days.get(day) ?? []), task])
  }
  return [...days]
}

interface Undo { id: string; text: string; undo(): void }

/** Tasks done in the last 30 days, before today. Un-ticking one puts it back on today. */
export function DonePage() {
  const today = useTaskToday()
  const profileId = useProfileId()
  const done = useDoneTasks()
  const tasks = useTasks()
  const change = useTaskChange()
  const queryClient = useQueryClient()
  const [menu, setMenu] = useState<Task | null>(null)
  const [undo, setUndo] = useState<Undo | null>(null)
  const clearUndo = useCallback(() => setUndo(null), [])
  const yesterday = addDays(today, -1)

  // A queued put only patches the open list, so the history cache is kept here.
  const patchHistory = (f: (list: Task[]) => Task[]) => queryClient.setQueryData<Task[]>(doneKey(profileId), (list) => list && f(list))
  const restore = (task: Task) => {
    change({ op: 'put', task })
    patchHistory((list) => [...list.filter((t) => t.id !== task.id), task])
  }
  const position = () => todayPosition(tasks.data ?? [], today)

  function notDone(task: Task): void {
    change({ op: 'put', task: { ...task, doneOn: null, scheduledOn: today, position: position() } })
    patchHistory((list) => list.filter((t) => t.id !== task.id))
    setUndo({ id: crypto.randomUUID(), text: 'Moved to today', undo: () => restore(task) })
  }
  function again(task: Task): void {
    const copy: Task = { id: crypto.randomUUID(), text: task.text, scheduledOn: today, doneOn: null, createdAt: new Date().toISOString(), profileId, position: position() }
    change({ op: 'put', task: copy })
    setUndo({ id: crypto.randomUUID(), text: 'Added to today', undo: () => change({ op: 'delete', id: copy.id }) })
  }
  function remove(task: Task): void {
    change({ op: 'delete', id: task.id })
    setUndo({ id: crypto.randomUUID(), text: 'Task deleted', undo: () => restore(task) })
  }

  const list = done.data ?? []
  return (
    <section className="relative max-w-xl">
      <Link to="/tasks" className="-ml-1 inline-flex min-h-11 items-center gap-1 text-[14px] font-semibold text-muted">
        <ChevronLeft size={18} aria-hidden="true" />Tasks
      </Link>
      <div className="flex items-center justify-between gap-4">
        <p className={eyebrow}>Last 30 days</p>
        <ProfileSwitch />
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className={pageTitle}>Done</h1>
        {list.length > 0 && <p className="font-mono text-[12px] text-muted">{list.length === 1 ? '1 task' : `${list.length} tasks`}</p>}
      </div>
      <SyncStatus />
      {done.isPending && <PageLoading />}
      {done.data && list.length === 0 && <p className="mt-4 text-[15px] text-muted">Nothing done in the last 30 days.</p>}
      {byDay(list).map(([day, items]) => {
        const label = day === yesterday ? 'Yesterday' : formatDay(day)
        return (
          <section key={day} aria-label={label} className="mt-5">
            <div className="flex items-baseline justify-between border-b border-rule-2 pb-1.5">
              <h2 className="font-display text-[17px] text-ink">{label}</h2>
              <span className="font-mono text-[12px] text-muted">{items.length}</span>
            </div>
            <ul>
              {items.map((task) => <DoneRow key={task.id} task={task} onUntick={() => notDone(task)} onHold={() => setMenu(task)} />)}
            </ul>
          </section>
        )
      })}
      {done.data && list.length > 0 && <p className="mt-5 text-center font-mono text-[12px] text-muted">Done tasks older than 30 days are cleared.</p>}
      {menu && <DoneMenu task={menu} onClose={() => setMenu(null)} onNotDone={() => notDone(menu)} onAgain={() => again(menu)} onDelete={() => remove(menu)} />}
      {undo && <UndoBar key={undo.id} text={undo.text} onUndo={() => { undo.undo(); setUndo(null) }} onDone={clearUndo} />}
    </section>
  )
}

function DoneRow({ task, onUntick, onHold }: { task: Task; onUntick(): void; onHold(): void }) {
  const hold = useHold(onHold)
  const note = task.scheduledOn && task.doneOn ? carriedText(task.scheduledOn, task.doneOn) : null
  return (
    <li aria-label={task.text} {...hold}
      className="flex min-h-14 touch-pan-y items-start gap-3 border-b border-rule py-2.5 select-none [-webkit-touch-callout:none]">
      <label className="-m-2.5 flex h-11 w-11 flex-none cursor-pointer items-center justify-center">
        <input type="checkbox" checked aria-label={`Done: ${task.text}`} onChange={onUntick} className="peer sr-only" />
        <span aria-hidden="true" data-mark="GREEN"
          className="block h-[18px] w-[18px] rounded-full border-[1.5px] border-cell-green bg-cell-green peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink" />
      </label>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[15px] break-words text-ink">{task.text}</p>
        {note && <p className="mt-0.5 font-mono text-[12px] text-muted">{note}</p>}
      </div>
    </li>
  )
}

const item = 'flex min-h-13 w-full items-center border-b border-rule text-left text-[16px] font-medium'

function DoneMenu({ task, onClose, onNotDone, onAgain, onDelete }: { task: Task; onClose(): void; onNotDone(): void; onAgain(): void; onDelete(): void }) {
  const pick = (action: () => void) => () => { onClose(); action() }
  return (
    <BottomSheet title={task.text} onClose={onClose}>
      <div className="-mt-1 flex flex-col">
        <button type="button" onClick={pick(onNotDone)} className={`${item} text-ink`}>Not done, back to today</button>
        <button type="button" onClick={pick(onAgain)} className={`${item} text-ink`}>Do again today</button>
        <button type="button" onClick={pick(onDelete)} className={`${item} text-accent`}>Delete</button>
      </div>
    </BottomSheet>
  )
}

export default DonePage
