import { useState, type FormEvent } from 'react'
import { messageFor } from '../../api/errors'
import type { HabitTexts } from '../../api/types'
import { useHabits } from '../habits/api'
import { useFinishIntro } from './useFinishIntro'
import { STARTERS } from './starters'
import { lede, primaryButton, StepFooter, StepHeading } from './ui'

export const MAX_PICKS = 3

interface GoalsStepProps {
  replay: boolean
  picks: HabitTexts[]
  onPicks(picks: HabitTexts[]): void
  onNext(): void
  /** The account already has habits: practise with these names and skip the levels. */
  onExisting(names: string[]): void
}

const card = (on: boolean) =>
  `relative min-h-[58px] rounded-[12px] border-[1.5px] px-3 py-2.5 text-left disabled:opacity-40 ${
    on ? 'border-ink bg-ink text-paper' : 'border-rule-2 text-ink'}`

/** Up to three starters or habits of your own. No Skip: everyone leaves the intro with a habit. */
export function GoalsStep({ replay, picks, onPicks, onNext, onExisting }: GoalsStepProps) {
  const habits = useHabits()
  const finishIntro = useFinishIntro(replay)
  const [own, setOwn] = useState<string[]>(() => picks.filter((p) => !STARTERS.some((s) => s.name === p.name)).map((p) => p.name))
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const full = picks.length >= MAX_PICKS
  const picked = (name: string) => picks.some((p) => p.name === name)

  if (habits.data && habits.data.length > 0) {
    const names = habits.data.filter((h) => h.status === 'ACTIVE').slice(0, MAX_PICKS).map((h) => h.name)
    return (
      <>
        <StepHeading label="Your habits">You already have habits.</StepHeading>
        <p className={lede}>They’re waiting on Today. Add more any time from Me.</p>
        {error && <p role="alert" className="mt-3 text-sm text-cell-red">{error}</p>}
        <StepFooter>
          <button type="button" disabled={busy} className={primaryButton} onClick={() => {
            setError(null)
            setBusy(true)
            finishIntro(true).then(() => onExisting(names.length ? names : [habits.data[0].name]), (err: unknown) => {
              setError(messageFor(err))
              setBusy(false)
            })
          }}>Next</button>
        </StepFooter>
      </>
    )
  }

  function toggle(texts: HabitTexts): void {
    onPicks(picked(texts.name) ? picks.filter((p) => p.name !== texts.name) : [...picks, texts])
  }

  function add(event: FormEvent): void {
    event.preventDefault()
    const name = draft.trim()
    if (!name || full) return
    const starter = STARTERS.find((s) => s.name.toLowerCase() === name.toLowerCase())
    const existing = starter?.name ?? own.find((o) => o.toLowerCase() === name.toLowerCase())
    if (existing) {
      if (!picked(existing)) toggle(starter ?? { name: existing, minText: '', targetText: '' })
    } else {
      setOwn([...own, name])
      onPicks([...picks, { name, minText: '', targetText: '' }])
    }
    setDraft('')
  }

  const cards: { texts: HabitTexts; hint: string }[] = [
    ...STARTERS.map((s) => ({ texts: s, hint: `from ${s.minText}` })),
    ...own.map((name) => ({ texts: picks.find((p) => p.name === name) ?? { name, minText: '', targetText: '' }, hint: 'your own' })),
  ]

  return (
    <>
      <StepHeading label="Your habits" small>What do you want to get better at?</StepHeading>
      <p className="mt-2 text-[14px] text-muted">Pick up to {MAX_PICKS}. Start small. You can add more later.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {cards.map(({ texts, hint }) => {
          const on = picked(texts.name)
          return (
            <button key={texts.name} type="button" aria-pressed={on} disabled={full && !on} className={card(on)} onClick={() => toggle(texts)}>
              <b className="block font-display text-[17px] leading-tight font-semibold break-words">{texts.name}</b>
              <small className={`mt-0.5 block font-mono text-[11px] leading-snug ${on ? 'text-paper/75' : 'text-muted'}`}>{hint}</small>
              {on && <span aria-hidden="true" className="absolute top-2 right-2.5 text-[13px] font-bold">✓</span>}
            </button>
          )
        })}
        <form onSubmit={add} className={`col-span-2 flex min-h-[52px] items-center gap-2 rounded-[12px] border-[1.5px] border-dashed border-rule-2 px-3 focus-within:border-solid focus-within:border-ink ${full ? 'opacity-40' : ''}`}>
          <span aria-hidden="true" className="font-bold text-accent">+</span>
          <input aria-label="Add your own" placeholder="Add your own" maxLength={80} value={draft} disabled={full}
            onChange={(e) => setDraft(e.target.value)}
            className="min-w-0 flex-1 bg-transparent font-display text-[17px] text-ink outline-none! placeholder:text-faint" />
          <button type="submit" disabled={full || !draft.trim()} className="min-h-11 px-1 text-[13px] font-semibold text-accent disabled:text-faint">Add</button>
        </form>
      </div>
      <p className="mt-3 font-mono text-[12px] text-muted" aria-live="polite">{picks.length} of {MAX_PICKS} picked</p>
      <StepFooter><button type="button" disabled={!picks.length} className={primaryButton} onClick={onNext}>Next</button></StepFooter>
    </>
  )
}
