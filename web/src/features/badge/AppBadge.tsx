import { useEffect } from 'react'
import { badgeSupport, showBadge, useBadgeOn } from '../../lib/badge'
import { useTodayLeft } from './useTodayLeft'

function Count() {
  const left = useTodayLeft()
  const count = left ? left.habits + left.tasks : null
  useEffect(() => {
    if (count !== null) showBadge(count)
  }, [count])
  return null
}

/** Keeps the app icon's badge at what's left today, while the Me setting is on. */
export function AppBadge() {
  const on = useBadgeOn()
  return on && badgeSupport() === 'ok' ? <Count /> : null
}
