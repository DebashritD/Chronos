import { useState } from 'react'
import type { Color } from '../../api/types'
import { Mark } from '../../app/Mark'
import { STATE_LABEL } from '../../lib/cells'
import { hapticMark } from '../../lib/haptics'
import { useSession } from '../auth/session'
import { useProfile } from '../profile/useProfile'
import { StreakTable } from '../stats/StreakList'
import { Seal } from '../today/Seal'
import { sampleStreak } from './sampleStreak'
import { primaryButton, StepFooter, StepHeading } from './ui'

const TODAY = 2
const DAYS = 7
const NEXT: Record<string, Color | null> = { null: 'GREEN', GREEN: 'YELLOW', YELLOW: 'RED', RED: null }
const LADDER: [number, string][] = [[3, '3 days'], [7, 'a week'], [15, '15 days'], [30, 'a month'], [60, '+30']]
const grid = 'grid grid-cols-[4.75rem_repeat(7,minmax(0,1fr))] items-center'

function startMarks(i: number): (Color | null)[] {
  const head: (Color | null)[] = i === 0 ? ['GREEN', 'GREEN'] : ['GREEN', null]
  return [...head, ...Array<null>(DAYS - head.length).fill(null)]
}

/** A sample week (two days back to four ahead) for the user's habits, scored by the real streak rule into the Streaks table. */
export function ProgressStep({ names, onNext }: { names: string[]; onNext(): void }) {
  const { me } = useSession()
  // New accounts start in Personal, so this is Personal's rule.
  const limit = useProfile().personal?.maxYellows ?? me?.maxYellows ?? 2
  const [marks, setMarks] = useState(() => names.map((_, i) => startMarks(i)))
  const [dates] = useState(() => Array.from({ length: DAYS }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i - TODAY)
    return d
  }))
  const streaks = names.map((name, i) => {
    const { now, best } = sampleStreak(marks[i], TODAY, limit)
    return { key: name, name, current: now, best }
  })
  const first = streaks[0]
  const lead = marks[0].slice(0, TODAY).every((m) => m && m !== 'RED')
  const hint = first.current >= 3 ? 'First seal earned. Next one at 7 days.'
    : lead ? `Tap ${first.name}’s today to make it 3 days in a row.` : 'Three days in a row earns your first seal.'

  function cycle(h: number, d: number): void {
    const next = NEXT[String(marks[h][d])]
    if (next) hapticMark(next)
    setMarks(marks.map((row, i) => (i === h ? row.map((m, j) => (j === d ? next : m)) : row)))
  }

  return (
    <>
      <StepHeading label="Progress" small>Keep the chain. Earn seals.</StepHeading>
      <div aria-hidden="true" className={`${grid} mt-4 pb-1.5 text-center`}>
        <span />
        {dates.map((d, i) => (
          <span key={i} className="flex flex-col items-center">
            <i className="text-[11px] font-semibold tracking-[0.14em] text-muted not-italic">{d.toLocaleDateString('en-GB', { weekday: 'narrow' })}</i>
            <b className={`font-display text-[15px] leading-tight ${i === TODAY ? 'font-bold text-accent' : 'font-normal text-ink'}`}>{d.getDate()}</b>
          </span>
        ))}
      </div>
      <div>
      {names.map((name, h) => (
        <div key={name} className={`${grid} border-t border-rule`}>
          <p className="truncate font-display text-[16px] leading-tight text-ink">{name}</p>
          {marks[h].map((mark, d) => {
            const joined = d > 0 && d <= TODAY && mark && mark !== 'RED' && marks[h][d - 1] && marks[h][d - 1] !== 'RED'
            const day = d === TODAY ? 'today' : dates[d].toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })
            return (
              <div key={d} className="relative flex h-11 items-center">
                {joined && (
                  <span aria-hidden="true" className={`absolute top-1/2 right-1/2 left-[-50%] h-[1.5px] -translate-y-1/2 opacity-60 ${
                    mark === 'GREEN' ? 'bg-cell-green' : 'bg-cell-yellow'}`} />
                )}
                {d > TODAY ? (
                  <span aria-hidden="true" className="flex w-full justify-center"><Mark kind="FUTURE" size={13} /></span>
                ) : (
                  <button type="button" aria-label={`${name}, ${day}: ${mark ? STATE_LABEL[mark] : 'Unmarked'}`} onClick={() => cycle(h, d)}
                    className="relative z-[1] flex h-10 w-full items-center justify-center rounded-full active:bg-paper-2">
                    <Mark kind={mark ?? 'OPEN'} size={15} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ))}
      </div>
      <StreakTable rows={streaks} landing />
      <p role="status" className="mt-3 flex min-h-10 gap-2 text-[13.5px] leading-snug font-semibold text-accent">
        <span aria-hidden="true">→</span><span>{hint}</span>
      </p>
      <p className="sr-only">Seals come at 3, 7, 15 and 30 days, then every 30.</p>
      <div aria-hidden="true" className="mt-1 flex items-center justify-between rounded-[10px] bg-paper-2 px-3 py-2.5">
        {LADDER.map(([n, label]) => (
          <span key={n} className="flex flex-col items-center gap-1 font-mono text-[11px] text-muted">
            <span className="size-7 [transform:rotate(-8deg)] text-cell-green"><Seal variant="row" n={n} className="size-full" /></span>
            {label}
          </span>
        ))}
      </div>
      <StepFooter><button type="button" className={primaryButton} onClick={onNext}>Next</button></StepFooter>
    </>
  )
}
