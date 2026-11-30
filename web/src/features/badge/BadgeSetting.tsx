import { useId, useState } from 'react'
import { Switch } from '../../app/Switch'
import { allowBadge, badgeSupport, setBadgeOn, useBadgeOn, type BadgeSupport } from '../../lib/badge'
import { useTodayLeft } from './useTodayLeft'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const REASON: Partial<Record<BadgeSupport, string>> = {
  android: 'Android doesn’t show badges for web apps.',
  install: 'On iPhone, add No Reds to your Home Screen first, then turn this on there.',
  unsupported: 'This browser doesn’t show app badges. Install No Reds as an app to use it.',
  blocked: 'Notifications are off for No Reds. Turn them on in Settings › Notifications › No Reds.',
}

function CountLine() {
  const left = useTodayLeft()
  if (!left) return null
  return (
    <p className="mt-1 font-mono text-[12px] text-muted">
      {left.habits + left.tasks} now · {plural(left.habits, 'habit')}, {plural(left.tasks, 'task')}
    </p>
  )
}

/** The Me row for the app icon badge: off by default, disabled with the reason where it can't work. */
export function BadgeSetting() {
  const id = useId()
  const saved = useBadgeOn()
  const [refused, setRefused] = useState(false)
  const support: BadgeSupport = refused ? 'blocked' : badgeSupport()
  const on = saved && support === 'ok'
  const reason = REASON[support]

  async function toggle(next: boolean) {
    if (next && !(await allowBadge())) {
      setRefused(true)
      return
    }
    setBadgeOn(next)
  }

  return (
    <div className="mt-5 border-t border-rule pt-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p id={id} className="text-[15px] font-semibold text-ink">Badge on app icon</p>
          <p id={`${id}-hint`} className="mt-0.5 text-[12px] leading-snug text-muted">Shows what’s left today: unmarked habits and open tasks.</p>
        </div>
        <Switch checked={on} disabled={support !== 'ok'} onChange={(next) => void toggle(next)} labelledBy={id} describedBy={`${id}-hint`} />
      </div>
      {on && <CountLine />}
      {reason && <p className={`mt-2 text-[13px] leading-normal ${support === 'blocked' ? 'text-accent' : 'text-muted'}`}>{reason}</p>}
    </div>
  )
}
