import type { Color } from '../../api/types'
import { Mark } from '../../app/Mark'
import { primaryButton, StepFooter, StepHeading } from './ui'

const DAYS = ['M', 'T', 'W', 'BUSY', 'F', 'S', 'S']
const BUSY = 3

function Strip({ label, busy, days }: { label: string; busy: Color; days: string }) {
  return (
    <div className="border-b border-rule py-3.5">
      <p className="flex items-baseline justify-between text-[13px] font-semibold text-muted">
        {label}
        <b className={`font-display text-[22px] font-bold tracking-[-0.03em] text-ink ${busy === 'RED' ? 'opacity-40' : ''}`}>{days}</b>
      </p>
      <div aria-hidden="true" className="mt-2.5 grid grid-cols-7">
        {DAYS.map((day, i) => (
          <span key={i} className="flex flex-col items-center gap-1.5">
            <i className={`text-[11px] font-semibold tracking-[0.12em] not-italic ${i === BUSY ? 'text-accent' : 'text-faint'}`}>{day}</i>
            <Mark kind={i < BUSY ? 'GREEN' : i === BUSY ? busy : 'FUTURE'} size={16} />
          </span>
        ))}
      </div>
    </div>
  )
}

const BEATS: { mark: Color; text: string }[] = [
  { mark: 'GREEN', text: 'Good day? Hit your Target.' },
  { mark: 'YELLOW', text: 'Busy day? Do the Minimum.' },
  { mark: 'RED', text: 'Only skipping is red.' },
]

export function WhyStep({ onNext }: { onNext(): void }) {
  return (
    <>
      <StepHeading label="Why it works" small>Streaks don’t die on busy days. They die on lazy days.</StepHeading>
      <div className="mt-5 border-t border-rule">
        <p className="sr-only">With all or nothing, a busy Thursday is a miss and the streak is 0 days. With No Reds, it’s a Minimum and the streak is 4 days.</p>
        <Strip label="All or nothing" busy="RED" days="0 days" />
        <Strip label="No Reds" busy="YELLOW" days="4 days" />
      </div>
      <ul className="mt-5 flex flex-col gap-2.5">
        {BEATS.map(({ mark, text }) => (
          <li key={mark} className="flex items-center gap-3 font-display text-[17px] leading-tight text-ink">
            <Mark kind={mark} size={18} />{text}
          </li>
        ))}
      </ul>
      <StepFooter><button type="button" className={primaryButton} onClick={onNext}>Next</button></StepFooter>
    </>
  )
}
