import { Check, Mic } from 'lucide-react'
import { useCallback, useState } from 'react'
import type { Color, Task } from '../../api/types'
import { BottomSheet } from '../../app/BottomSheet'
import { Mark } from '../../app/Mark'
import { isColor } from '../../lib/cells'
import { inkButton, outlineButton, underlineInput } from '../../lib/ui'
import { useProfileId } from '../profile/useProfile'
import { useClearCheckIn, useSaveCheckIn } from '../stats/api'
import { useTaskChange } from '../tasks/queue'
import { todayPosition } from '../tasks/taskDates'
import { UndoBar } from '../tasks/UndoBar'
import { parseSpeech, type Heard } from './parse'
import { useSpeech } from './useSpeech'
import { useVoiceTargets, type VoiceTargets } from './useVoiceTargets'

const MARK_NAME: Record<Color, string> = { GREEN: 'Target', YELLOW: 'Minimum', RED: 'Missed' }
const NEXT: Record<Color, Color> = { GREEN: 'YELLOW', YELLOW: 'RED', RED: 'GREEN' }

/** A heard item and what Save will do with it; `on` false means Save skips it. */
type Row = Heard & { color?: Color; on: boolean }

const toRows = (heard: Heard[]): Row[] => heard.map((h) => ({ ...h, on: h.kind !== 'unmatched' }))

type Step = { kind: 'closed' } | { kind: 'listen' } | { kind: 'type'; text: string } | { kind: 'review'; said: string }

const pill = 'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-[13px] font-semibold'
const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function RowView({ row, onChange }: { row: Row; onChange(row: Row): void }) {
  let name = ''
  let kind = ''
  let control = null
  if (row.kind === 'habit') {
    const color = row.color
    name = row.name
    kind = 'habit'
    const tone = color === 'GREEN' ? 'border-cell-green text-cell-green' : color === 'YELLOW' ? 'border-cell-yellow text-yellow-ink' : 'border-cell-red text-cell-red'
    control = (
      <button type="button" aria-label={`${row.name}: ${MARK_NAME[color]}`} onClick={() => onChange({ ...row, color: NEXT[color] })}
        className={`${pill} ${tone}`}>
        <Mark kind={color} size={12} />{MARK_NAME[color]}
      </button>
    )
  } else if (row.kind === 'task') {
    name = row.text
    kind = 'task'
    control = (
      <button type="button" aria-label={`${row.text}: ${row.on ? 'Done' : 'Skip'}`} onClick={() => onChange({ ...row, on: !row.on })}
        className={`${pill} ${row.on ? 'border-cell-green text-cell-green' : 'border-dashed border-rule-2 text-muted'}`}>
        {row.on && <Check size={14} strokeWidth={3} aria-hidden="true" />}{row.on ? 'Done' : 'Skip'}
      </button>
    )
  } else {
    const unmatched = row.kind === 'unmatched'
    name = unmatched ? `“${row.text}”` : row.text
    kind = unmatched ? (row.on ? 'new task' : 'no match') : 'new task'
    control = (
      <button type="button" aria-pressed={row.on} aria-label={`Add “${row.text}” as a task`} onClick={() => onChange({ ...row, on: !row.on })}
        className={`${pill} ${row.on ? 'border-ink bg-ink text-paper' : 'border-rule-2 text-ink'}`}>
        {row.on ? 'Adding' : 'Add as task'}
      </button>
    )
  }
  return (
    <li className="flex min-h-14 items-center gap-3 border-b border-rule py-1.5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className={`truncate font-display text-[17px] font-semibold ${row.kind === 'unmatched' && !row.on ? 'text-muted' : 'text-ink'}`}>{name}</p>
        <p className="font-mono text-[11px] text-muted">{kind}</p>
      </div>
      {control}
    </li>
  )
}

function Review({ said, targets, onSave, onRetry }: { said: string; targets: VoiceTargets; onSave(rows: Row[]): void; onRetry(): void }) {
  const [rows, setRows] = useState(() => toRows(parseSpeech(said, targets.habits, targets.tasks)))
  const count = rows.filter((r) => r.on).length
  return (
    <>
      <p className="-mt-2 mb-2 font-mono text-[12px] break-words text-muted">“{said}”</p>
      {rows.length === 0 ? (
        <p className="py-4 text-[15px] text-muted">Nothing matched today’s habits or tasks.</p>
      ) : (
        <ul className="border-t border-rule">
          {rows.map((row, i) => (
            <RowView key={i} row={row} onChange={(next) => setRows(rows.map((r, j) => (j === i ? next : r)))} />
          ))}
        </ul>
      )}
      {rows.length > 0 && <p className="mt-3 text-[13px] leading-normal text-muted">Tap a mark to change it. Unmatched words are skipped unless you add them.</p>}
      <div className="mt-5 flex gap-2">
        <button type="button" disabled={count === 0} onClick={() => onSave(rows.filter((r) => r.on))} className={`${inkButton} flex-1`}>
          Save {count}
        </button>
        <button type="button" onClick={onRetry} className={outlineButton}>Try again</button>
      </div>
    </>
  )
}

function TypeIt({ text, blocked, onCheck, onCancel }: { text: string; blocked: boolean; onCheck(text: string): void; onCancel(): void }) {
  const [value, setValue] = useState(text)
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (value.trim()) onCheck(value.trim()) }}>
      {blocked && <p className="mb-3 text-[14px] text-ink">Voice isn’t available here. Use your keyboard’s mic instead.</p>}
      <textarea aria-label="What happened today" rows={2} value={value} onChange={(e) => setValue(e.target.value)} maxLength={500}
        placeholder="read done, meditate half" className={`${underlineInput} resize-none`} />
      <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
        Tap the <Mic size={14} aria-label="mic" className="text-ink" /> on your keyboard and speak, or just type.
      </p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-[10px] bg-paper-2 px-4 py-3 text-[13px] text-ink">
        <dt className="font-mono text-[12px]">read done</dt><dd>Target</dd>
        <dt className="font-mono text-[12px]">meditate half</dt><dd>Minimum</dd>
        <dt className="font-mono text-[12px]">stretch skip</dt><dd>Missed</dd>
        <dt className="font-mono text-[12px]">add call mum</dt><dd>New task</dd>
      </dl>
      <div className="mt-5 flex gap-2">
        <button type="submit" disabled={!value.trim()} className={`${inkButton} flex-1`}>Check</button>
        <button type="button" onClick={onCancel} className={outlineButton}>Cancel</button>
      </div>
    </form>
  )
}

function Listening({ heard, guess, onDone, onCancel }: { heard: string; guess: string; onDone(): void; onCancel(): void }) {
  return (
    <>
      <div aria-hidden="true" className="mx-auto my-4 flex h-20 w-20 items-center justify-center rounded-full bg-accent text-paper shadow-[0_0_0_12px_color-mix(in_srgb,var(--color-accent)_15%,transparent)] motion-safe:animate-pulse">
        <Mic size={32} strokeWidth={2.2} />
      </div>
      <p aria-live="polite" className="min-h-16 text-center font-display text-[21px] leading-snug text-ink">
        {heard}{heard && guess ? ' ' : ''}<span className="text-muted">{guess}</span>
      </p>
      <p className="text-center text-[13px] leading-normal text-muted">Say a habit or task and how it went.<br />It stops when you pause.</p>
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={onDone} className={`${inkButton} flex-1`}>Done talking</button>
        <button type="button" onClick={onCancel} className={outlineButton}>Cancel</button>
      </div>
    </>
  )
}

/**
 * "Speak" on Today and Tasks: say (or type, with the keyboard's mic) a few habits and tasks, check what was heard,
 * then save it all at once through the offline queues, with Undo.
 */
export function SpeakButton() {
  const targets = useVoiceTargets()
  const speech = useSpeech()
  const saveCheckIn = useSaveCheckIn()
  const clearCheckIn = useClearCheckIn()
  const change = useTaskChange()
  const profileId = useProfileId()
  const [step, setStep] = useState<Step>({ kind: 'closed' })
  const [undo, setUndo] = useState<{ id: number; count: number; run(): void } | null>(null)
  const clearUndo = useCallback(() => setUndo(null), [])

  function listen(fallbackText = ''): void {
    setStep(speech.start() ? { kind: 'listen' } : { kind: 'type', text: fallbackText })
  }
  function close(): void {
    speech.cancel()
    setStep({ kind: 'closed' })
  }

  function save(rows: Row[]): void {
    const reverts: (() => void)[] = []
    let tasks: Task[] = targets.allTasks
    for (const row of rows) {
      if (row.kind === 'habit') {
        const item = targets.items.find((i) => i.habit.id === row.habitId)
        if (!item) continue
        const key = { habitId: row.habitId, periodStart: item.cell.periodStart ?? item.cell.date }
        const before = item.cell.state
        void saveCheckIn.mutateAsync({ ...key, color: row.color, note: item.cell.note })
        reverts.push(() => void (isColor(before) ? saveCheckIn.mutateAsync({ ...key, color: before, note: item.cell.note }) : clearCheckIn.mutateAsync(key)))
      } else if (row.kind === 'task') {
        const task = tasks.find((t) => t.id === row.taskId)
        if (!task) continue
        change({ op: 'put', task: { ...task, doneOn: targets.today } })
        reverts.push(() => change({ op: 'put', task }))
      } else {
        const task: Task = { id: crypto.randomUUID(), text: capitalised(row.text).slice(0, 200), scheduledOn: targets.today, doneOn: null,
          createdAt: new Date().toISOString(), profileId, position: todayPosition(tasks, targets.today) }
        tasks = [...tasks, task]
        change({ op: 'put', task })
        reverts.push(() => change({ op: 'delete', id: task.id }))
      }
    }
    setStep({ kind: 'closed' })
    setUndo({ id: Date.now(), count: reverts.length, run: () => reverts.forEach((revert) => revert()) })
  }

  let title = ''
  let body = null
  if (step.kind === 'listen') {
    const said = speech.heard.trim()
    if (speech.status === 'blocked') {
      title = 'Say it'
      body = <TypeIt text="" blocked onCheck={(text) => setStep({ kind: 'review', said: text })} onCancel={close} />
    } else if (speech.status === 'ended' && said) {
      title = 'Is this right?'
      body = <Review said={said} targets={targets} onSave={save} onRetry={() => listen(said)} />
    } else if (speech.status === 'ended') {
      title = 'Didn’t catch that'
      body = (
        <div className="flex gap-2">
          <button type="button" onClick={() => listen()} className={`${inkButton} flex-1`}>Try again</button>
          <button type="button" onClick={() => setStep({ kind: 'type', text: '' })} className={outlineButton}>Type instead</button>
        </div>
      )
    } else {
      title = 'Listening…'
      body = <Listening heard={speech.heard} guess={speech.guess} onDone={speech.stop} onCancel={close} />
    }
  } else if (step.kind === 'type') {
    title = 'Say it'
    body = <TypeIt text={step.text} blocked={false} onCheck={(text) => setStep({ kind: 'review', said: text })} onCancel={close} />
  } else if (step.kind === 'review') {
    title = 'Is this right?'
    body = <Review said={step.said} targets={targets} onSave={save} onRetry={() => setStep({ kind: 'type', text: step.said })} />
  }

  return (
    <>
      <div aria-hidden="true" className="h-16 md:hidden" />
      {!undo && (
        <button type="button" onClick={() => listen()}
          className="fixed right-5 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 inline-flex h-12 items-center gap-2 rounded-full bg-ink pr-5 pl-4 text-[15px] font-semibold text-paper shadow-[0_6px_18px_rgb(29_27_24/0.25)] md:right-8 md:bottom-8">
          <Mic size={18} strokeWidth={2.4} aria-hidden="true" />
          Speak
        </button>
      )}
      {body && <BottomSheet key={step.kind} title={title} onClose={close}>{body}</BottomSheet>}
      {undo && (
        <UndoBar key={undo.id} text={`Saved ${undo.count}`} onUndo={() => { undo.run(); setUndo(null) }} onDone={clearUndo} />
      )}
    </>
  )
}

export default SpeakButton
