import { Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Color } from '../../api/types'
import { Mark } from '../../app/Mark'
import { STATE_LABEL } from '../../lib/cells'
import { hapticMark } from '../../lib/haptics'
import { Stamp } from '../today/Stamp'
import { washRow } from '../today/washRow'
import { primaryButton, StepFooter, StepHeading } from './ui'

const BUTTONS: { color: Color; label: string }[] = [
  { color: 'GREEN', label: 'Target' },
  { color: 'YELLOW', label: 'Minimum' },
  { color: 'RED', label: 'Missed' },
]
const LISTEN_MS = 1400

function PracticeRow({ name, mark, pressed, onMark, onStamped }: {
  name: string; mark: Color | null; pressed: boolean; onMark(color: Color): void; onStamped(): void
}) {
  const stamped = mark === 'GREEN' || mark === 'YELLOW'
  const title = <h2 className="font-display text-[22px] leading-tight break-words text-ink">{name}</h2>
  if (stamped) {
    return (
      <article aria-label={name} className={`flex items-center gap-4 py-2.5 ${washRow(mark)}`}>
        <div className="min-w-0 flex-1">
          {title}
          <p className="sr-only">{STATE_LABEL[mark]}</p>
          <p className="mt-0.5 font-mono text-[12px] text-ink/75"><b className="font-medium text-ink">1</b> day unbroken</p>
        </div>
        <Stamp color={mark} pressed={pressed} onDone={onStamped} />
      </article>
    )
  }
  return (
    <article aria-label={name} className="border-b border-rule py-3">
      {title}
      <p className="mt-0.5 font-mono text-[12px] text-muted">{mark === 'RED' ? 'That’s honest. Tomorrow is a fresh start.' : 'Fresh start'}</p>
      <div className="mt-1.5 grid grid-cols-3">
        {BUTTONS.map(({ color, label }, i) => (
          <button key={color} type="button" aria-pressed={mark === color} onClick={() => mark !== color && onMark(color)}
            className={`flex min-h-11 items-center justify-center gap-2 px-1 py-1.5 text-[14px] font-medium text-ink transition-colors active:bg-paper-2 ${
              i > 0 ? 'border-l border-dashed border-faint' : ''} ${mark === color ? 'bg-paper-2' : ''}`}>
            <Mark kind={color} size={12} />
            {label}
          </button>
        ))}
      </div>
    </article>
  )
}

/** Today's rows for the user's own habits, with local state only, and a played-back voice sample. */
export function MarkStep({ names, onNext }: { names: string[]; onNext(): void }) {
  const [marks, setMarks] = useState<(Color | null)[]>(() => names.map(() => null))
  const [pressed, setPressed] = useState<number | null>(null)
  const [listening, setListening] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function mark(i: number, color: Color): void {
    hapticMark(color)
    setMarks((m) => m.map((c, j) => (j === i ? color : c)))
    setPressed(color === 'RED' ? null : i)
  }

  const [first, second] = names
  const sample = second ? `“${first} done, ${second.toLowerCase()} minimum.”` : `“${first} done.”`

  function listen(): void {
    setListening(true)
    timer.current = window.setTimeout(() => {
      setListening(false)
      setMarks((m) => m.map((c, j) => (j === 0 ? 'GREEN' : j === 1 ? 'YELLOW' : c)))
    }, LISTEN_MS)
  }

  return (
    <>
      <StepHeading label="Try it" small>Marking is one tap.</StepHeading>
      <div className="mt-4 border-t border-rule">
        {names.map((name, i) => (
          <PracticeRow key={name} name={name} mark={marks[i]} pressed={pressed === i}
            onMark={(color) => mark(i, color)} onStamped={() => setPressed(null)} />
        ))}
      </div>
      <p className="mt-5 mb-3 flex items-center gap-3 text-[12.5px] font-semibold text-muted before:flex-1 before:border-t before:border-rule-2 after:flex-1 after:border-t after:border-rule-2">
        or just say it
      </p>
      <div className="flex items-center gap-3.5">
        <button type="button" aria-label="Try the mic" disabled={listening} onClick={listen}
          className={`relative grid size-14 flex-none place-items-center rounded-full text-paper ${listening ? 'bg-accent motion-safe:animate-pulse' : 'bg-ink'}`}>
          <Mic size={22} aria-hidden="true" />
        </button>
        <div>
          <p className="font-display text-[16px] leading-snug text-ink">{sample}</p>
          <p role="status" className="mt-0.5 text-[12px] text-muted">
            {listening ? 'Listening…' : 'Tap the mic on Today and say it in your own words.'}
          </p>
        </div>
      </div>
      <StepFooter note="practice only · nothing is saved">
        <button type="button" className={primaryButton} onClick={onNext}>Next</button>
      </StepFooter>
    </>
  )
}
