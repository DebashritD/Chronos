import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import type { Task } from '../../api/types'
import { formatDayMonth } from '../../lib/dates'
import { textButton } from '../../lib/ui'
import { todayIn } from '../../lib/zonedTime'
import { carriedText, useTaskTimezone } from './taskDates'
import { TaskMenu } from './TaskMenu'
import { useRowSwipe } from './useRowSwipe'

interface Props {
  task: Task
  today: string
  inLater?: boolean
  aside?: ReactNode
  onChange(next: Task): void
  onDelete(task: Task): void
  onLater?(task: Task): void
  /** Later rows: put it on Today. */
  onToday?(task: Task): void
  onTop?(task: Task): void
  first?: boolean
  menuOpen?: boolean
  onMenu?(open: boolean): void
  /** Set while a hold-drag is on: lifted for the dragged row, a slide for the others. */
  drag?: { lifted: boolean; dy: number } | null
}

export function TaskRow({ task, today, inLater = false, aside, onChange, onDelete, onLater, onToday, onTop, first = false, menuOpen = false, onMenu, drag }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(task.text)
  const zone = useTaskTimezone()
  const done = task.doneOn !== null
  const note = inLater ? `added ${formatDayMonth(todayIn(zone, new Date(task.createdAt)))}` : task.scheduledOn && !done ? carriedText(task.scheduledOn, today) : null

  function commit(): void {
    const text = draft.trim()
    setEditing(false)
    if (text === '' || text === task.text) return setDraft(task.text)
    onChange({ ...task, text: text.slice(0, 200) })
  }
  function edited(): Task {
    const text = draft.trim()
    return text === '' ? task : { ...task, text: text.slice(0, 200) }
  }
  function onKey(event: KeyboardEvent<HTMLElement>): void {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) commit()
    if (event.key === 'Escape') { setDraft(task.text); setEditing(false) }
  }
  const swipeable = !editing && (inLater || !done)
  const { dx, outcome, handlers } = useRowSwipe(inLater, (o) => (o === 'later' ? onLater?.(task) : onDelete(task)))

  const holdable = swipeable && onMenu !== undefined
  const lifted = drag?.lifted ?? false
  const style: CSSProperties | undefined = drag ? { transform: `translateY(${drag.dy}px)${lifted ? ' scale(1.02)' : ''}` } : undefined

  return (
    <>
      <li aria-label={task.text} data-row-swipe={swipeable ? '' : undefined} {...(swipeable ? handlers : {})}
        data-task-id={task.id} data-drag={holdable ? '' : undefined} data-lifted={lifted ? '' : undefined} style={style}
        // A touch hold is handled by the drag hook; Android also fires contextmenu for it.
        onContextMenu={holdable ? (e) => { e.preventDefault(); if ((e.nativeEvent as PointerEvent).pointerType !== 'touch') onMenu(true) } : undefined}
        className={`relative -ml-2.5 touch-pan-y overflow-hidden ${editing ? '' : 'select-none [-webkit-touch-callout:none]'} after:absolute after:right-0 after:bottom-0 after:left-2.5 after:h-px after:bg-rule ${
          lifted ? 'z-10 rounded-[8px] shadow-[0_14px_30px_rgb(29_27_24/0.22)] after:hidden' : drag ? 'transition-transform duration-150' : ''}`}>
        {/* Widened by the checkbox's -m-2.5 so overflow-hidden keeps its 44px tap target; the rule stays aligned. */}
        {swipeable && (
          <div aria-hidden="true" className="absolute inset-0 flex items-center justify-end bg-ink px-5 text-[14px] font-semibold text-paper">
            {outcome === 'delete' || inLater ? 'Delete' : 'Move to Later'}
          </div>
        )}
        <div style={{ transform: `translateX(${dx}px)` }}
          className={`relative flex min-h-14 items-start gap-3 bg-paper py-2.5 pl-2.5 ${dx === 0 ? 'transition-transform' : ''}`}>
          <label className="-m-2.5 flex h-11 w-11 flex-none cursor-pointer items-center justify-center">
            <input type="checkbox" checked={done} aria-label={`Done: ${task.text}`}
              onChange={() => onChange({ ...task, doneOn: done ? null : today })} className="peer sr-only" />
            <span aria-hidden="true" data-mark={done ? 'GREEN' : 'OPEN'} className={`block h-[18px] w-[18px] rounded-full border-[1.5px] ${
              done ? 'border-cell-green bg-cell-green' : inLater ? 'border-dashed border-ring' : 'border-ring'} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink`} />
          </label>
          <div className="min-w-0 flex-1 pt-0.5">
            {editing ? (
              // Blur saves only when focus leaves the input and its buttons; mousedown is prevented so a click (Safari) keeps focus.
              <div className="flex items-center gap-4" onKeyDown={onKey}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) commit() }}>
                <input autoFocus aria-label="Edit task" value={draft} maxLength={200} onChange={(e) => setDraft(e.target.value)}
                  className="min-w-0 flex-1 border-0 border-b border-ink bg-transparent p-0 text-[16px] text-ink focus:outline-none!" />
                {!inLater && !done && onLater && (
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onLater(edited())}
                    className={`${textButton} -my-2.5 flex-none`}>Later</button>
                )}
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onDelete(task)}
                  className={`${textButton} -my-2.5 flex-none`}>Delete</button>
              </div>
            ) : (
              <button type="button" aria-label={`Edit ${task.text}`} onClick={() => { setDraft(task.text); setEditing(true) }}
                className={`w-full text-left text-[15px] break-words transition-colors ${done ? 'text-muted' : 'text-ink'}`}>
                <span className="strike" data-struck={done ? '' : undefined}>{task.text}</span>
              </button>
            )}
            {note && <p className="mt-0.5 font-mono text-[12px] text-muted">{note}</p>}
          </div>
          {aside}
        </div>
      </li>
      {/* Outside the row: the sheet is portalled, but its touches would still bubble to the row's swipe. */}
      {menuOpen && onMenu && (
        <TaskMenu task={task} inLater={inLater} first={first} onClose={() => onMenu(false)}
          onEdit={() => { setDraft(task.text); setEditing(true) }}
          onMove={() => (inLater ? onToday?.(task) : onLater?.(task))}
          onTop={() => onTop?.(task)} onDelete={() => onDelete(task)} />
      )}
    </>
  )
}
