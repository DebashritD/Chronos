import { eyebrow } from '../../lib/ui'
import { lastMilestone } from '../today/milestone'
import { Seal } from '../today/Seal'
import { useStreaks } from './api'

const COL = 'flex w-13 flex-none justify-center'
const LABEL = `${COL} text-[11px] font-semibold tracking-[0.12em] text-muted uppercase`

function SealCell({ n, label, tone, landing = false }: { n: number; label: string; tone: string; landing?: boolean }) {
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
      <span key={landing ? n : undefined} data-seal={n} className={`size-[30px] [transform:rotate(-8deg)] ${tone} ${landing ? 'seal-land' : ''}`}><Seal variant="row" n={n} className="size-full" /></span>
      <span className="sr-only">{label} {n}</span>
    </span>
  )
}

export interface StreakRow {
  key: number | string
  name: string
  current: number
  best: number
}

/**
 * Per habit: the current streak, the seal it holds now and the best seal it ever reached. A broken run (current 0)
 * fades its numeral only. `landing` plays the seal-land on a newly earned current seal.
 */
export function StreakTable({ rows, landing = false }: { rows: StreakRow[] | undefined; landing?: boolean }) {
  return (
    <section aria-label="Streaks" className="mt-5 border-t border-rule-2 pt-3.5">
      <div className="flex items-baseline">
        <h2 className={`${eyebrow} flex-1`}>Streaks</h2>
        <span aria-hidden="true" className={LABEL}>Now</span>
        <span aria-hidden="true" className={LABEL}>Seal</span>
        <span aria-hidden="true" className={LABEL}>Best</span>
      </div>
      {rows?.length === 0 && <p className="mt-2 text-sm text-muted">No habits yet</p>}
      <ul className="mt-0.5">
        {rows?.map((row) => (
          <li key={row.key} aria-label={row.name} className="flex min-h-12 items-center border-b border-rule py-1">
            <span className="min-w-0 flex-1 font-display text-[18px] leading-tight break-words text-ink">{row.name}</span>
            <span className={COL}>
              <span className="sr-only">Current streak </span>
              <span className={`font-display text-[22px] leading-none font-bold text-ink ${row.current === 0 ? 'opacity-45' : ''}`}>{row.current}</span>
            </span>
            <SealCell n={lastMilestone(row.current)} label="Seal" tone="text-cell-green" landing={landing} />
            <SealCell n={lastMilestone(row.best)} label="Best seal" tone="text-muted opacity-75" />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The signed-in user's streaks. Streaks count Target/Minimum periods. */
export function StreakList() {
  const { data } = useStreaks()
  return <StreakTable rows={data?.map((s) => ({ key: s.habitId, name: s.name, current: s.current, best: s.best }))} />
}

export default StreakList
