import { useQueryClient } from '@tanstack/react-query'
import { NotebookPen } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Mark } from '../../app/Mark'
import { messageFor } from '../../api/errors'
import type { Color, WeekCell, WeekHabit } from '../../api/types'
import { STATE_LABEL } from '../../lib/cells'
import { hapticMark, hapticMilestone } from '../../lib/haptics'
import { hasPendingCheckIn } from '../checkin/queue'
import { useSaveCheckIn } from '../stats/api'
import { StreakLine } from './habitBits'
import { lastMilestone, milestoneFor, predictStreak, SEAL_HOLD, type MilestoneTier } from './milestone'
import { claimSeal, predict, usePredictedStreak } from './predictedStreak'
import { Seal } from './Seal'
import { StreakTrack } from './StreakTrack'
import { streakText } from './streakText'
import type { TodayMark } from './TearSlips'
import { washRow } from './washRow'

const BUTTONS: { color: Color; label: string }[] = [
  { color: 'GREEN', label: 'Target' },
  { color: 'YELLOW', label: 'Minimum' },
  { color: 'RED', label: 'Missed' },
]

function NotePreview({ note, onWash = false }: { note: string; onWash?: boolean }) {
  return (
    <p className={`mt-1 flex items-center gap-1 text-[12px] ${onWash ? 'text-ink/75' : 'text-muted'}`}>
      <NotebookPen size={12} className="flex-none" aria-hidden="true" />
      <span className="truncate">{note}</span>
    </p>
  )
}

const SEAL_LAND_MS = 480 // keep in step with .seal-land in index.css

/** The last earned milestone at a row's right end; `landAfter` (ms) delays its landing to when the slip peels. */
function RowSeal({ n, landAfter, onLanded }: { n: number; landAfter: number | null; onLanded(): void }) {
  return (
    <span data-seal={n} onAnimationEnd={onLanded} style={landAfter === null ? undefined : { animationDelay: `${landAfter}ms` }}
      className={`flex-none [transform:rotate(-8deg)] text-cell-green opacity-92 ${n >= 30 ? 'size-11' : 'size-[38px]'} ${landAfter === null ? '' : 'seal-land'}`}>
      <Seal variant="row" n={n} className="size-full" />
    </span>
  )
}

interface HabitCardProps {
  habit: WeekHabit
  cell: WeekCell
  /** Current streak, once the streaks query has loaded. */
  streak: number | undefined
  now: Date
  /** N while this habit is at its yellow limit. */
  yellowLimit?: number
  onOpen(): void
  /** A Today tap on Target or Minimum (not the picker), with the row's box before it moves. */
  onMarked?(mark: TodayMark): void
}

/**
 * One habit on Today as a ruled row. Open: one-tap Target / Minimum / Missed. Target or Minimum: a stamped row that
 * opens the picker. Both share the <article> root so the node (and this state) survives the switch.
 */
export function HabitCard({ habit, cell, streak, now, yellowLimit, onOpen, onMarked }: HabitCardProps) {
  const saveCheckIn = useSaveCheckIn()
  const queryClient = useQueryClient()
  const titleId = useId()
  const [error, setError] = useState<string | null>(null)
  const [popped, setPopped] = useState<Color | null>(null)
  const [missedJustNow, setMissedJustNow] = useState(false)
  const articleRef = useRef<HTMLElement>(null)
  const rowButtonRef = useRef<HTMLButtonElement>(null)
  const [landAfter, setLandAfter] = useState<number | null>(null)
  const periodStart = cell.periodStart ?? cell.date
  const stamped = cell.state === 'GREEN' || cell.state === 'YELLOW'
  // At the limit, one more minimum restarts the streak (re-tapping today's own minimum changes nothing).
  const yellowResets = yellowLimit !== undefined && cell.state !== 'YELLOW'
  const shown = usePredictedStreak(habit.id, periodStart, streak, stamped)
  const earned = shown === undefined ? 0 : lastMilestone(shown)
  const collapsedJustNow = stamped && popped === cell.state

  // Collapsing unmounts the pressed button; hand focus to the row's button unless it has moved elsewhere.
  useEffect(() => {
    if (!collapsedJustNow) return
    const active = document.activeElement
    if (active === null || active === document.body || articleRef.current?.contains(active)) {
      // The row sinks under Done; preventScroll keeps the page (and the mark animation) where the user tapped.
      rowButtonRef.current?.focus({ preventScroll: true })
    }
  }, [collapsedJustNow])

  // animationend never fires under reduced motion, in jsdom or a hidden tab, so the landing state clears on a timer too.
  useEffect(() => {
    if (landAfter === null) return
    const timer = setTimeout(() => setLandAfter(null), landAfter + SEAL_LAND_MS + 300)
    return () => clearTimeout(timer)
  }, [landAfter])

  async function mark(color: Color): Promise<void> {
    if (cell.state === color) return
    setError(null)
    const predicted = predictStreak({ cellState: cell.state, color, streak, yellowResets,
      trusted: !hasPendingCheckIn(queryClient, habit.id) })
    const tier: MilestoneTier | null = predicted === null ? null : milestoneFor(predicted)
    const celebrate = tier !== null && claimSeal(habit.id, periodStart) ? tier : null
    if (celebrate) hapticMilestone()
    else hapticMark(color)
    if (predicted !== null && streak !== undefined) predict(habit.id, periodStart, predicted, streak)
    if (celebrate) setLandAfter(SEAL_HOLD[celebrate])
    const box = articleRef.current?.getBoundingClientRect()
    if (color !== 'RED' && box) {
      const words = predicted === null ? null : streakText(habit.frequency, predicted)
      onMarked?.({
        habitId: habit.id,
        name: habit.name,
        color,
        rect: { top: box.top, left: box.left, right: box.right, height: box.height },
        streak: predicted,
        streakLine: words && (words.count === null ? words.rest : `${words.count} ${words.rest}`),
        unit: streakText(habit.frequency, 2).rest,
        milestone: celebrate,
      })
    }
    try {
      await saveCheckIn.mutateAsync({ habitId: habit.id, periodStart, color, note: cell.note })
      // A miss gets a quiet word instead of the wash.
      setPopped(color === 'RED' ? null : color)
      setMissedJustNow(color === 'RED')
    } catch (err) {
      setError(messageFor(err))
      setLandAfter(null)
    }
  }

  const streakLine = <StreakLine habit={habit} cell={cell} streak={shown} now={now} className={`mt-0.5 ${stamped ? 'text-ink/75' : 'text-muted'}`} />
  const track = shown !== undefined && (
    <StreakTrack streak={shown} tone={stamped ? (cell.state as 'GREEN' | 'YELLOW') : 'open'} refill={landAfter !== null} />
  )
  // Keyed by the number, so a new milestone mounts a fresh seal and its delayed landing starts from the top.
  const seal = earned > 0 && <RowSeal key={earned} n={earned} landAfter={landAfter} onLanded={() => setLandAfter(null)} />
  const errorLine = error && <p role="alert" className="mt-2 text-sm text-cell-red">{error}</p>
  const name = 'font-display text-[20px] leading-tight break-words text-ink'

  if (stamped) {
    return (
      <article ref={articleRef} data-flip={habit.id} aria-labelledby={titleId} className={`relative flex items-center gap-4 py-2.5 ${washRow(cell.state as 'GREEN' | 'YELLOW')}`}>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className={name}>
            {/* The ::after stretches the tap target over the whole row. */}
            <button ref={rowButtonRef} type="button" aria-haspopup="dialog" onClick={onOpen}
              className="text-left after:absolute after:inset-0">
              {habit.name}
            </button>
          </h2>
          <p className="sr-only">{STATE_LABEL[cell.state]}</p>
          {streakLine}
          {track}
          {cell.note && <NotePreview note={cell.note} onWash />}
          {errorLine}
        </div>
        {seal}
      </article>
    )
  }

  return (
    <article ref={articleRef} data-flip={habit.id} aria-labelledby={titleId} className="border-b border-rule py-2.5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className={name}>
            <button type="button" aria-haspopup="dialog" onClick={onOpen}
              className="text-left decoration-rule-2 underline-offset-4 hover:underline">
              {habit.name}
            </button>
          </h2>
          {streakLine}
          {track}
        </div>
        {seal}
      </div>
      <div className="mt-1 grid grid-cols-3">
        {BUTTONS.map(({ color, label }, i) => {
          const pressed = cell.state === color
          const warn = color === 'YELLOW' && yellowResets
          return (
            <button key={color} type="button" aria-pressed={pressed} disabled={saveCheckIn.isPending}
              aria-describedby={warn ? `${titleId}-reset` : undefined}
              onClick={() => void mark(color)}
              className={`flex min-h-11 flex-col items-center justify-center px-1 py-1.5 text-[14px] font-medium text-ink transition-colors active:bg-paper-2 disabled:opacity-60 ${
                i > 0 ? 'border-l border-dashed border-faint' : ''
              } ${pressed ? 'bg-paper-2' : ''}`}>
              <span className="flex items-center gap-2">
                <Mark kind={color} size={12} />
                {label}
              </span>
              {warn && <span className="font-mono text-[11px] leading-tight text-yellow-ink" aria-hidden="true">restarts streak</span>}
            </button>
          )
        })}
      </div>
      {yellowResets && (
        <p id={`${titleId}-reset`} className="sr-only">You've used {yellowLimit} minimums in a row; another restarts the streak.</p>
      )}
      {yellowLimit !== undefined && (
        <p className="mt-1 font-mono text-[12px] text-yellow-ink">{yellowLimit}/{yellowLimit} minimums in a row</p>
      )}
      {missedJustNow && cell.state === 'RED' && (
        <p role="status" className="mt-2 font-mono text-[12px] text-muted">
          That's honest. {habit.frequency === 'DAILY' ? 'Tomorrow' : 'The next one'} is a fresh start.
        </p>
      )}
      {cell.state === 'RED' && cell.note && <NotePreview note={cell.note} />}
      {errorLine}
    </article>
  )
}

export default HabitCard
