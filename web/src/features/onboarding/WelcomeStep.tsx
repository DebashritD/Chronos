import { useEffect, useState, type CSSProperties } from 'react'
import type { Color } from '../../api/types'
import { Mark } from '../../app/Mark'
import { Seal } from '../today/Seal'
import { lede, primaryButton, StepFooter, StepHeading } from './ui'

const WEEK: { day: string; mark: Color }[] = [
  { day: 'M', mark: 'GREEN' }, { day: 'T', mark: 'GREEN' }, { day: 'W', mark: 'YELLOW' }, { day: 'T', mark: 'GREEN' },
  { day: 'F', mark: 'YELLOW' }, { day: 'S', mark: 'GREEN' }, { day: 'S', mark: 'GREEN' },
]
const STEP_MS = 300
const LOOP_MS = 4600
const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

/** A week stamping in with no reds, then its 7 seal. Loops by remounting; reduced motion shows the last frame. */
function WeekHero() {
  const [loop, setLoop] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setLoop((n) => n + 1), LOOP_MS)
    return () => window.clearInterval(id)
  }, [])
  return (
    <div aria-hidden="true" className="mt-6 rounded-[16px] bg-paper-2 px-5 pt-6 pb-5">
      <div key={loop} className="intro-out">
        <div className="grid grid-cols-7">
          {WEEK.map(({ day, mark }, i) => (
            <span key={i} className="relative flex flex-col items-center gap-2.5">
              <i className="text-[11px] font-semibold tracking-[0.14em] text-muted not-italic">{day}</i>
              {i > 0 && (
                <span style={delay(i * STEP_MS)} className="intro-link absolute right-1/2 bottom-[9px] left-[-50%] h-[2px] bg-cell-green/45" />
              )}
              <span style={delay(i * STEP_MS)} className="intro-pop relative"><Mark kind={mark} size={20} /></span>
            </span>
          ))}
        </div>
        <div className="mt-6 flex items-end justify-between">
          <p style={delay(2200)} className="intro-fade font-mono text-[12px] text-muted">
            <b className="block font-display text-[28px] leading-none font-bold tracking-[-0.04em] text-ink">7 days</b>
            no reds this week
          </p>
          <span style={{ animationDelay: '2200ms' }} className="seal-land size-16 text-cell-green">
            <Seal variant="row" n={7} className="size-full" />
          </span>
        </div>
      </div>
    </div>
  )
}

export function WelcomeStep({ username, onNext }: { username: string; onNext(): void }) {
  return (
    <>
      <StepHeading label={`Hi, ${username}`}>No reds.{" "}<br />Not perfect days.</StepHeading>
      <p className={lede}>A habit tracker that counts the busy days too.</p>
      <WeekHero />
      <StepFooter><button type="button" className={primaryButton} onClick={onNext}>Let’s begin</button></StepFooter>
    </>
  )
}
