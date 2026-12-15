import { Archive, ArchiveRestore, ChevronDown, ChevronLeft, ChevronUp, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { messageFor } from '../../api/errors'
import type { Habit } from '../../api/types'
import { frequencyLabel } from '../../lib/cells'
import { EmptyState } from '../../app/EmptyState'
import { Mark } from '../../app/Mark'
import { useIsNeighbour } from '../../app/neighbour'
import { inkButton, eyebrow, iconButton, pageTitle } from '../../lib/ui'
import { MOBILE_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { useProfile } from '../profile/useProfile'
import { useStreaks } from '../stats/api'
import { useToday } from '../stats/localToday'
import { useHabitAction, useHabits, useMoveHabit, type HabitAction, type MoveDirection } from './api'
import { sinceText } from './upcoming'
import { DeleteHabitSheet } from './DeleteHabitSheet'
import { EditHabitSheet } from './EditHabitSheet'
import { NewHabitSheet } from './NewHabitSheet'
import { PageLoading } from '../../app/PageLoading'

const mutedIconButton = iconButton.replace('text-ink', 'text-muted')

function IconButton({ label, title, onClick, disabled = false, children }: { label: string; title: string; onClick(): void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={title} onClick={onClick} disabled={disabled}
      className={`${mutedIconButton} disabled:opacity-30`}>
      {children}
    </button>
  )
}

function Rule({ kind, term, detail, faded }: { kind: 'GREEN' | 'YELLOW'; term: string; detail: string; faded: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="sr-only">{term}</dt>
      <dd className="flex min-w-0 items-center gap-2 text-[14px] break-words text-ink"><Mark kind={kind} size={11} dim={faded} />{detail}</dd>
    </div>
  )
}

export function HabitsPage() {
  const { maxYellows } = useProfile()
  const current = useHabits()
  const today = useToday()
  const archived = useHabits('ARCHIVED')
  const habitAction = useHabitAction()
  const moveHabit = useMoveHabit()
  const streaks = useStreaks()
  const [creating, setCreating] = useState(false)
  const mobile = useMediaQuery(MOBILE_QUERY)
  const neighbour = useIsNeighbour()
  const [editing, setEditing] = useState<Habit | null>(null)
  const [deleting, setDeleting] = useState<Habit | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function act(id: number, action: HabitAction): Promise<void> {
    setError(null)
    try {
      await habitAction.mutateAsync({ id, action })
    } catch (err) {
      setError(messageFor(err))
    }
  }

  function move(id: number, direction: MoveDirection): void {
    setError(null)
    moveHabit.mutate({ id, direction }, { onError: (err) => setError(messageFor(err)) })
  }

  function row(habit: Habit, index: number, list: Habit[]) {
    const isArchived = habit.status === 'ARCHIVED'
    const isPaused = habit.status === 'PAUSED'
    const run = streaks.data?.find((s) => s.habitId === habit.id)?.current
    return (
      <li key={habit.id} aria-label={habit.name}
        className={`flex items-start gap-2 border-b border-rule py-4`}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-[23px] leading-tight break-words text-ink">{habit.name}</h2>
            {isPaused && <span className="stamp -rotate-6 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-[0.14em] text-accent uppercase">Paused</span>}
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-muted">
            {frequencyLabel(habit.frequency, habit.intervalDays).toLowerCase()} · {sinceText(habit, today)}
            {!isArchived && run !== undefined && <> · <b className={`font-medium text-ink ${isPaused ? 'opacity-50' : ''}`}>{run}</b> run</>}
            {habit.yellowCap && ` · ≤${maxYellows} minimums`}
          </p>
          <dl className="mt-2 grid gap-1">
            <Rule kind="GREEN" term="Target" detail={habit.targetText} faded={isArchived || isPaused} />
            <Rule kind="YELLOW" term="Minimum" detail={habit.minText} faded={isArchived || isPaused} />
          </dl>
        </div>
        <div className={isArchived ? 'flex flex-none' : 'grid flex-none grid-cols-3'}>
          {isArchived ? (
            <>
              <IconButton label={`Delete ${habit.name}`} title="Delete forever" onClick={() => setDeleting(habit)}>
                <Trash2 size={20} strokeWidth={1.6} aria-hidden="true" />
              </IconButton>
              <IconButton label={`Unarchive ${habit.name}`} title="Restore" onClick={() => void act(habit.id, 'unarchive')}>
                <ArchiveRestore size={20} strokeWidth={1.6} aria-hidden="true" />
              </IconButton>
            </>
          ) : (
            <>
              <IconButton label={`Edit ${habit.name}`} title="Edit" onClick={() => setEditing(habit)}>
                <Pencil size={20} strokeWidth={1.6} aria-hidden="true" />
              </IconButton>
              {isPaused ? (
                <IconButton label={`Resume ${habit.name}`} title="Resume" onClick={() => void act(habit.id, 'resume')}>
                  <Play size={20} strokeWidth={1.6} aria-hidden="true" />
                </IconButton>
              ) : (
                <IconButton label={`Pause ${habit.name}`} title="Pause" onClick={() => void act(habit.id, 'pause')}>
                  <Pause size={20} strokeWidth={1.6} aria-hidden="true" />
                </IconButton>
              )}
              <IconButton label={`Archive ${habit.name}`} title="Stop (archive)" onClick={() => void act(habit.id, 'archive')}>
                <Archive size={20} strokeWidth={1.6} aria-hidden="true" />
              </IconButton>
              <div className="col-start-3 flex flex-col">
                <IconButton label={`Move ${habit.name} up`} title="Move up" disabled={index === 0} onClick={() => move(habit.id, 'UP')}>
                  <ChevronUp size={20} strokeWidth={1.6} aria-hidden="true" />
                </IconButton>
                <IconButton label={`Move ${habit.name} down`} title="Move down" disabled={index === list.length - 1}
                  onClick={() => move(habit.id, 'DOWN')}>
                  <ChevronDown size={20} strokeWidth={1.6} aria-hidden="true" />
                </IconButton>
              </div>
            </>
          )}
        </div>
      </li>
    )
  }

  const list = 'flex flex-col'
  const newHabitButton = (
    <button type="button" aria-label="New habit" onClick={() => setCreating(true)}
      className="fixed right-5 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-paper shadow-[0_6px_18px_rgb(29_27_24/0.25)] md:static md:h-11 md:shadow-none">
      <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
      New habit
    </button>
  )
  return (
    <section className="max-w-3xl pb-20 md:pb-0">
      <div className="flex items-end justify-between border-b border-rule-2 pb-4">
        <div>
          <Link to="/settings" className="-ml-1 inline-flex min-h-11 items-center gap-1 text-[14px] font-semibold text-muted"><ChevronLeft size={18} aria-hidden="true" />Me</Link>
          <p className={eyebrow}>Manage</p>
          <h1 className={pageTitle}>Habits</h1>
        </div>
        {!mobile && newHabitButton}
      </div>
      {/* On a phone the button floats on the body: a swiping track's transform would otherwise carry it along. */}
      {mobile && !neighbour && createPortal(newHabitButton, document.body)}
      {creating && <NewHabitSheet onClose={() => setCreating(false)} />}
      {editing && <EditHabitSheet habit={editing} onClose={() => setEditing(null)}
        run={streaks.data?.find((s) => s.habitId === editing.id)?.current} />}
      {deleting && <DeleteHabitSheet habit={deleting} onClose={() => setDeleting(null)} />}
      {error && <p role="alert" className="mb-3 text-sm text-cell-red">{error}</p>}
      {current.isPending && <PageLoading className="" />}
      {current.data?.length === 0 && (
        <EmptyState title="No habits yet"
          action={<button type="button" className={inkButton} onClick={() => setCreating(true)}>Create your first habit</button>}>
          Start small: a minimum you can do on your worst day, and a target for your best.
        </EmptyState>
      )}
      {current.data && current.data.length > 0 && <ul className={list}>{current.data.map(row)}</ul>}
      {archived.data && archived.data.length > 0 && (
        <details className="mt-8">
          <summary className={`${eyebrow} flex min-h-11 cursor-pointer items-center text-muted`}>Archived ({archived.data.length})</summary>
          <ul className={`${list} mt-3`}>{archived.data.map(row)}</ul>
        </details>
      )}
    </section>
  )
}

export default HabitsPage
