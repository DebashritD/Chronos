import { useState, type FormEvent } from 'react'
import { messageFor } from '../../api/errors'
import type { HabitTexts } from '../../api/types'
import { Mark } from '../../app/Mark'
import { useCreateHabit } from '../habits/api'
import { useFinishIntro } from './useFinishIntro'
import { fieldLabel, primaryButton, StepFooter, StepHeading } from './ui'

interface LevelsStepProps {
  replay: boolean
  picks: HabitTexts[]
  onPicks(picks: HabitTexts[]): void
  onDone(names: string[]): void
}

const input = 'min-w-0 flex-1 border-b-[1.5px] border-rule-2 bg-transparent py-1.5 text-[16px] text-ink outline-none! focus:border-ink disabled:text-muted'

/** Minimum and Target for each pick, then creates them. A retry after a failure creates only the ones still missing. */
export function LevelsStep({ replay, picks, onPicks, onDone }: LevelsStepProps) {
  const createHabit = useCreateHabit()
  const finishIntro = useFinishIntro(replay)
  const [created, setCreated] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const filled = picks.every((p) => p.minText.trim() && p.targetText.trim())

  function edit(i: number, field: 'minText' | 'targetText', value: string): void {
    onPicks(picks.map((p, j) => (j === i ? { ...p, [field]: value } : p)))
  }

  async function create(event: FormEvent): Promise<void> {
    event.preventDefault()
    setError(null)
    setBusy(true)
    const done = [...created]
    try {
      for (const p of picks) {
        if (done.includes(p.name)) continue
        await createHabit.mutateAsync({
          name: p.name.trim(), minText: p.minText.trim(), targetText: p.targetText.trim(), frequency: 'DAILY', yellowCap: true,
        })
        done.push(p.name)
      }
      await finishIntro(false)
      onDone(picks.map((p) => p.name))
    } catch (err) {
      setError(messageFor(err))
      setBusy(false)
    } finally {
      setCreated(done)
    }
  }

  const n = picks.length
  return (
    <form onSubmit={(e) => void create(e)} className="flex flex-1 flex-col">
      <StepHeading label="Two levels" small>Every habit has a small and a full version.</StepHeading>
      <div className="mt-3">
        {picks.map((p, i) => {
          const saved = created.includes(p.name)
          return (
            <fieldset key={p.name} className="border-t border-rule pt-3 pb-1">
              <legend className="float-left w-full font-display text-[21px] leading-tight text-ink">
                {p.name}{saved && <span className="ml-2 font-mono text-[11px] tracking-[0.14em] text-muted">SAVED</span>}
              </legend>
              {(['minText', 'targetText'] as const).map((field) => {
                const minimum = field === 'minText'
                return (
                  <div key={field} className="mt-2 clear-left flex items-center gap-2.5">
                    <Mark kind={minimum ? 'YELLOW' : 'GREEN'} size={14} />
                    <span aria-hidden="true" className={`${fieldLabel} w-[76px]`}>{minimum ? 'Minimum' : 'Target'}</span>
                    <input aria-label={`${p.name} ${minimum ? 'minimum' : 'target'}`} maxLength={200} value={p[field]} disabled={saved}
                      placeholder={minimum ? 'e.g. 5 min' : 'e.g. 30 min'} onChange={(e) => edit(i, field, e.target.value)} className={input} />
                  </div>
                )
              })}
            </fieldset>
          )
        })}
      </div>
      <p className="mt-3 flex items-start gap-2.5 text-[13px] leading-snug text-muted">
        <span className="mt-0.5"><Mark kind="YELLOW" size={14} /></span>
        Make the Minimum small enough for your worst day.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-cell-red">{error}</p>}
      <StepFooter note="change these any time in Me → Habits">
        <button type="submit" disabled={!filled || busy} className={primaryButton}>Create {n} habit{n === 1 ? '' : 's'}</button>
      </StepFooter>
    </form>
  )
}
