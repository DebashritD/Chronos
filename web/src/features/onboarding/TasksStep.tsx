import { Mic } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Mark } from '../../app/Mark'
import { primaryButton, StepFooter, StepHeading } from './ui'

interface Sample {
  text: string
  done: boolean
  carried?: string
}

const SAMPLES: Sample[] = [
  { text: 'Renew passport', done: false, carried: 'carried 2 days' },
  { text: 'Call the bank', done: false },
  { text: 'Book dentist', done: false },
]

/** Task rows with local state only: tick to strike and sink, type to add. */
export function TasksStep({ onFinish }: { onFinish(): void }) {
  const [tasks, setTasks] = useState(SAMPLES)
  const [draft, setDraft] = useState('')
  const [hint, setHint] = useState('Tick one off, or add your own.')
  const ordered = [...tasks.filter((t) => !t.done), ...tasks.filter((t) => t.done)]

  function toggle(text: string): void {
    const done = !tasks.find((t) => t.text === text)?.done
    setTasks(tasks.map((t) => (t.text === text ? { ...t, done } : t)))
    setHint(done ? 'Done. It sinks below the open ones.' : 'Back on the list.')
  }

  function add(event: FormEvent): void {
    event.preventDefault()
    const text = draft.trim()
    if (!text || tasks.some((t) => t.text === text)) return
    setTasks([...tasks, { text, done: false }])
    setDraft('')
    setHint('Added to today.')
  }

  return (
    <>
      <StepHeading label="Tasks" small>One-offs go in Tasks.</StepHeading>
      <p className="mt-2 text-[15px] leading-normal text-muted">Habits repeat. Tasks get done once. Unfinished ones carry over to tomorrow.</p>
      <form onSubmit={add} className="mt-4 flex items-center border-b-[1.5px] border-rule-2">
        <input aria-label="Add a task" placeholder="Add a task" maxLength={200} value={draft} onChange={(e) => setDraft(e.target.value)}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-[16px] text-ink outline-none placeholder:text-muted" />
        <button type="submit" aria-label="Add" className="grid size-11 place-items-center text-[26px] leading-none font-light text-ink">+</button>
      </form>
      <ul className="mt-1">
        {ordered.map((t) => (
          <li key={t.text} className="border-b border-rule">
            <button type="button" role="checkbox" aria-checked={t.done} aria-label={t.text} onClick={() => toggle(t.text)}
              className="flex min-h-[52px] w-full items-center gap-3 text-left">
              <Mark kind={t.done ? 'GREEN' : 'OPEN'} size={18} />
              <span className={`min-w-0 flex-1 text-[15px] ${t.done ? 'text-muted' : 'text-ink'}`}>
                <span className="strike" data-struck={t.done ? '' : undefined}>{t.text}</span>
              </span>
              {t.carried && !t.done && <span className="font-mono text-[12px] text-muted">{t.carried}</span>}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-3 flex gap-2 text-[13.5px] font-semibold text-accent">
        <span aria-hidden="true">→</span><span>{hint}</span>
      </p>
      <p className="mt-2 flex items-center gap-2 text-[13px] text-muted">
        <Mic size={15} aria-hidden="true" />Or say “add buy milk” to the mic on Tasks.
      </p>
      <StepFooter note="practice only · nothing is saved">
        <button type="button" className={primaryButton} onClick={onFinish}>Go to Today</button>
      </StepFooter>
    </>
  )
}
