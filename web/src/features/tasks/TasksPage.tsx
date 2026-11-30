import { ProfileSwitch } from '../profile/ProfileSwitch'
import { ChevronRight } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import type { Task } from '../../api/types'
import { SyncStatus } from '../../app/SyncStatus'
import { dayOfMonth, formatWeekday } from '../../lib/dates'
import { eyebrow, pageTitle, textButton } from '../../lib/ui'
import { AddTask } from './AddTask'
import { useDoneTasks, useTasks } from './api'
import { useProfileId } from '../profile/useProfile'
import { useTaskChange } from './queue'
import { laterPosition, positionAt, splitTasks, todayPosition, useTaskToday } from './taskDates'
import { TaskRow } from './TaskRow'
import { UndoBar } from './UndoBar'
import { SpeakButton } from '../voice/SpeakButton'
import { shiftFor, useDragReorder, type DragState } from './useDragReorder'
import { PageLoading } from '../../app/PageLoading'

const LATER_SHOWN = 5

export function TasksPage() {
  const tasks = useTasks()
  const history = useDoneTasks()
  const profileId = useProfileId()
  const change = useTaskChange()
  const today = useTaskToday()
  const [allLater, setAllLater] = useState(false)
  const [deleted, setDeleted] = useState<Task | null>(null)
  const clearDeleted = useCallback(() => setDeleted(null), [])
  const { open, done, later } = splitTasks(tasks.data ?? [], today)
  const put = (task: Task) => change({ op: 'put', task })
  const remove = (task: Task) => { change({ op: 'delete', id: task.id }); setDeleted(task) }
  const all = tasks.data ?? []
  const toLater = (task: Task) => put({ ...task, scheduledOn: null, position: laterPosition(all, today) })
  const toToday = (task: Task) => put({ ...task, scheduledOn: today, position: todayPosition(all, today) })
  const moveTo = (list: Task[]) => (id: string, to: number) => {
    const task = list.find((t) => t.id === id)
    if (task) put({ ...task, position: positionAt(list, id, to) })
  }
  const [menuId, setMenuId] = useState<string | null>(null)
  const { drag: todayDrag, ref: todayRef } = useDragReorder(moveTo(open), setMenuId)
  const { drag: laterDrag, ref: laterRef } = useDragReorder(moveTo(later), setMenuId)
  const rowProps = (task: Task, list: Task[], drag: DragState | null) => {
    const index = list.indexOf(task)
    return {
      first: index === 0,
      menuOpen: menuId === task.id,
      onMenu: (o: boolean) => setMenuId(o ? task.id : null),
      onTop: (t: Task) => moveTo(list)(t.id, 0),
      drag: drag && index >= 0 ? { lifted: drag.id === task.id, dy: drag.id === task.id ? drag.dy : shiftFor(index, drag) } : null,
    }
  }

  function add(text: string, toLater: boolean): void {
    put({ id: crypto.randomUUID(), text, scheduledOn: toLater ? null : today, doneOn: null, createdAt: new Date().toISOString(), profileId })
  }

  const shownLater = allLater ? later : later.slice(0, LATER_SHOWN)
  return (
    <section className="relative max-w-xl">
      <div className="flex items-center justify-between gap-4">
        <p className={eyebrow}>{formatWeekday(today)} {dayOfMonth(today)}</p>
        <ProfileSwitch />
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className={pageTitle}>Tasks</h1>
        {open.length + done.length > 0 && (
          <p className="font-mono text-[12px] text-muted">{done.length} of {open.length + done.length} done</p>
        )}
      </div>
      <SyncStatus />
      {tasks.isPending && <PageLoading />}
      {tasks.data && open.length + done.length + later.length === 0 && (
        <p className="mt-4 text-[15px] text-muted">Nothing to do. Add a task below.</p>
      )}
      <ul ref={todayRef} className="mt-3">
        {[...open, ...done].map((task) => (
          <TaskRow key={task.id} task={task} today={today} onChange={put} onDelete={remove} onLater={toLater}
            {...(task.doneOn === null ? rowProps(task, open, todayDrag) : {})} />
        ))}
      </ul>
      <AddTask onAdd={add} />
      {later.length > 0 && (
        <section aria-label="Later" className="mt-7">
          <div className="flex items-baseline justify-between">
            <h2 className={`${eyebrow} text-muted`}>Later</h2>
            <span className="font-mono text-[12px] text-muted">{later.length}</span>
          </div>
          <ul ref={laterRef} className="mt-1">
            {shownLater.map((task) => (
              <TaskRow key={task.id} task={task} today={today} inLater onChange={put} onDelete={remove} onToday={toToday}
                {...rowProps(task, later, laterDrag)}
                aside={
                  <button type="button" aria-label={`Do ${task.text} today`} onClick={() => toToday(task)}
                    className={`${textButton} -mt-2 flex-none`}>Do today</button>
                } />
            ))}
          </ul>
          {!allLater && later.length > LATER_SHOWN && (
            <button type="button" onClick={() => setAllLater(true)} className="min-h-11 font-mono text-[13px] text-muted">
              {later.length - LATER_SHOWN} more
            </button>
          )}
        </section>
      )}
      {history.data && history.data.length > 0 && (
        <Link to="/tasks/done" className="mt-7 flex min-h-13 items-center justify-between gap-4 border-t border-rule-2 text-[15px] font-semibold text-ink">
          Done
          <span className="flex items-center gap-1 font-mono text-[12px] font-normal text-muted">
            {history.data.length} in 30 days<ChevronRight size={16} aria-hidden="true" />
          </span>
        </Link>
      )}
      <SpeakButton />
      {deleted && <UndoBar key={deleted.id} text="Task deleted" onUndo={() => { put(deleted); setDeleted(null) }} onDone={clearDeleted} />}
    </section>
  )
}

export default TasksPage
