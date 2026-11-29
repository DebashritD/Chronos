import { useProfile } from './useProfile'

/**
 * Personal | Work as two small labels in the tab-bar style: the active one is ink and underlined.
 * Each label has a 44px tap target; negative margins keep it from making its row taller.
 * Renders nothing while Work is off.
 */
export function ProfileSwitch({ className = '' }: { className?: string }) {
  const { active, personal, work, workOn, setActive } = useProfile()
  if (!workOn || !personal || !work) return null
  return (
    <div role="group" aria-label="Profile" className={`-my-3 flex gap-3 ${className}`}>
      {[personal, work].map((p) => {
        const on = p.id === active?.id
        return (
          <button key={p.id} type="button" aria-pressed={on} onClick={() => setActive(p.id)}
            className="flex min-h-11 items-center text-[11px] font-semibold tracking-[0.2em] uppercase">
            <span className={`border-b-2 pb-0.5 ${on ? 'border-accent text-ink' : 'border-transparent text-faint hover:text-muted'}`}>
              {p.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
