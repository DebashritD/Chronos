import { eyebrow } from '../../lib/ui'
import { lastMilestone } from '../today/milestone'
import { Seal } from '../today/Seal'
import { useStreaks } from './api'

const COL = 'flex w-13 flex-none justify-center'
const LABEL = `${COL} text-[11px] font-semibold tracking-[0.12em] text-muted uppercase`

function SealCell({ n, label, tone }: { n: number; label: string; tone: string }) {
  if (n === 0) {
    return (
      <span className={COL}>
        <span aria-hidden="true" className="size-[30px] rounded-full border-[1.5px] border-dashed border-rule-2" />
        <span className="sr-only">No {label.toLowerCase()} yet</span>
      </span>
    )
  }
  return (
    <span className={COL}>
      <span data-seal={n} className={`size-[30px] [transform:rotate(-8deg)] ${tone}`}><Seal variant="row" n={n} className="size-full" /></span>
      <span className="sr-only">{label} {n}</span>
    </span>
  )
}

/**
 * Per habit: the current streak, the seal it holds now and the best seal it ever reached. A broken run (current 0)
 * fades its numeral only. Streaks count Target/Minimum periods.
 */
export function StreakList() {
  const { data } = useStreaks()
  return (
    <section aria-label="Streaks" className="mt-5 border-t border-rule-2 pt-3.5">
      <div className="flex items-baseline">
        <h2 className={`${eyebrow} flex-1`}>Streaks</h2>
        <span aria-hidden="true" className={LABEL}>Now</span>
        <span aria-hidden="true" className={LABEL}>Seal</span>
        <span aria-hidden="true" className={LABEL}>Best</span>
      </div>
      {data?.length === 0 && <p className="mt-2 text-sm text-muted">No habits yet</p>}
      <ul className="mt-0.5">
        {data?.map((streak) => (
          <li key={streak.habitId} aria-label={streak.name} className="flex min-h-12 items-center border-b border-rule py-1">
            <span className="min-w-0 flex-1 font-display text-[18px] leading-tight break-words text-ink">{streak.name}</span>
            <span className={COL}>
              <span className="sr-only">Current streak </span>
              <span className={`font-display text-[22px] leading-none font-bold text-ink ${streak.current === 0 ? 'opacity-45' : ''}`}>{streak.current}</span>
            </span>
            <SealCell n={lastMilestone(streak.current)} label="Seal" tone="text-cell-green" />
            <SealCell n={lastMilestone(streak.best)} label="Best seal" tone="text-muted opacity-75" />
          </li>
        ))}
      </ul>
    </section>
  )
}

export default StreakList
