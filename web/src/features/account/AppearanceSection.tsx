import { eyebrow, section } from '../../lib/ui'
import { BadgeSetting } from '../badge/BadgeSetting'
import { setThemePref, useThemePref, type ThemePref } from '../../lib/theme'

const OPTIONS: [ThemePref, string][] = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]

export function AppearanceSection() {
  const pref = useThemePref()
  return (
    <section className={section} aria-labelledby="appearance-heading">
      <h2 id="appearance-heading" className={eyebrow}>Appearance</h2>
      <div role="group" aria-label="Appearance" className="mt-3 flex gap-1 rounded-[10px] border-[1.5px] border-rule-2 p-[3px]">
        {OPTIONS.map(([value, label]) => {
          const on = pref === value
          return (
            <button key={value} type="button" aria-pressed={on} onClick={() => setThemePref(value)}
              className={`min-h-10 flex-1 rounded-[7px] text-[14px] font-semibold transition-colors ${on ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}>
              {label}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-[12px] text-muted">System follows your phone’s dark mode. Saved on this device.</p>
      <BadgeSetting />
    </section>
  )
}
