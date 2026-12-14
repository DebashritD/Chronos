import { useId } from 'react'

const RING = 'M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0'

/**
 * A round rubber seal with a streak milestone. `row`: the small earned seal at a row's right end (number only).
 * `slip`: the big seal that lands on a tear-off slip, with the habit's unit around the ring. Colour is `currentColor`.
 */
export function Seal({ n, variant, unit = '', className = '' }: { n: number; variant: 'slip' | 'row'; unit?: string; className?: string }) {
  const pathId = useId()
  const double = n >= 15
  if (variant === 'row') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="6" />
        {double && <circle cx="50" cy="50" r="37" fill="none" stroke="currentColor" strokeWidth="3" />}
        <text x="50" y={n < 10 ? 65 : 63} textAnchor="middle" fontSize={n < 10 ? 46 : n < 100 ? 40 : 30} letterSpacing="-2"
          fill="currentColor" className="font-display font-bold">{n}</text>
      </svg>
    )
  }
  const word = `${unit.toUpperCase()} · `
  const ring = word.repeat(word.length < 12 ? 3 : 2).trim()
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      <defs><path id={pathId} d={RING} /></defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="3.2" />
      {double && <circle cx="50" cy="50" r="42.5" fill="none" stroke="currentColor" strokeWidth="1.4" />}
      <circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <text fontSize="9.6" letterSpacing="1.5" fill="currentColor" className="font-mono font-medium">
        <textPath href={`#${pathId}`} textLength="228" lengthAdjust="spacing">{ring}</textPath>
      </text>
      <text x="50" y="61" textAnchor="middle" fontSize={n < 100 ? 32 : 26} fill="currentColor" className="font-display font-bold">{n}</text>
    </svg>
  )
}

export default Seal
