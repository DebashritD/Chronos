import type { ReactNode } from 'react'
import { eyebrow, inkButton } from '../../lib/ui'

export const lede = 'mt-3 text-[15px] leading-normal text-muted'
export const fieldLabel = 'text-[11px] font-semibold tracking-[0.22em] text-muted uppercase'
const footNote = 'text-center font-mono text-[11px] text-muted'

/** A screen's opening: accent label and a heading that takes focus when the screen changes. */
export function StepHeading({ label, children, small = false }: { label: ReactNode; children: ReactNode; small?: boolean }) {
  return (
    <>
      <p className={eyebrow}>{label}</p>
      <h1 tabIndex={-1} className={`mt-2 font-display leading-[1.05] tracking-[-0.01em] text-ink outline-none! ${small ? 'text-[30px]' : 'text-[34px]'}`}>
        {children}
      </h1>
    </>
  )
}

/** The screen's main action, pinned to the bottom of the sheet. */
export function StepFooter({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="mt-auto flex flex-col gap-2 pt-6">
      {children}
      {note && <p className={footNote}>{note}</p>}
    </div>
  )
}

export const primaryButton = `${inkButton} min-h-12 w-full`
