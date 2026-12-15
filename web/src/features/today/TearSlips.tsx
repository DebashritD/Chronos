import type { CSSProperties } from 'react'
import { PLAIN_HOLD, SEAL_HOLD, type MilestoneTier } from './milestone'
import { Seal } from './Seal'
import { Stamp } from './Stamp'

/** A Today tap on Target or Minimum, as HabitCard reports it. */
export interface TodayMark {
  habitId: number
  name: string
  color: 'GREEN' | 'YELLOW'
  /** The row's box before the mark (viewport coordinates). */
  rect: { top: number; left: number; right: number; height: number }
  /** The predicted streak after the mark, when known. */
  streak: number | null
  /** "15 days unbroken", when the streak is known. */
  streakLine: string | null
  /** The ring words for a seal: "days unbroken", "weeks unbroken" or "in a row". */
  unit: string
  milestone: MilestoneTier | null
}

/** A mark's slip, placed within the habit list's wrapper. */
export interface Slip extends TodayMark {
  id: number
  top: number
  left: number
  right: number
}

const SEAL_SIZE: Record<MilestoneTier, string> = { 3: 'size-[54px]', 7: 'size-[66px]', 15: 'size-[74px]', 30: 'size-[112px]' }
const BIT_COLORS = ['bg-cell-green', 'bg-wash-green', 'bg-cell-yellow', 'bg-wash-yellow', 'bg-binding', 'bg-paper-2']

/** 26 paper bits with fixed (pseudo-random) throws, so renders stay pure. */
const BITS = Array.from({ length: 26 }, (_, i) => {
  const rand = (salt: number) => {
    const x = Math.sin((i + 1) * salt) * 10000
    return x - Math.floor(x)
  }
  const angle = ((-90 + (rand(12.9) - 0.5) * 150) * Math.PI) / 180
  const speed = 150 * (0.5 + rand(78.2) * 0.6)
  return {
    color: BIT_COLORS[i % BIT_COLORS.length],
    style: {
      width: `${5 + rand(3.1) * 5}px`,
      height: `${3 + rand(4.7) * 6}px`,
      '--dx': `${Math.cos(angle) * speed}px`,
      '--dy': `${Math.sin(angle) * speed}px`,
      '--fall': `${160 + rand(9.3) * 140}px`,
      '--rot': `${(rand(5.5) - 0.5) * 720}deg`,
      '--dur': `${1000 + rand(6.6) * 500}ms`,
    } as CSSProperties,
  }
})

function Confetti() {
  // Thrown from the 112px seal's centre (6px + 56px from the slip's right edge).
  return (
    <span className="absolute top-1/2 right-[62px]">
      {BITS.map((bit, i) => <i key={i} style={bit.style} className={`confetti absolute rounded-[1px] ${bit.color}`} />)}
    </span>
  )
}

function TearSlip({ slip, onDone }: { slip: Slip; onDone(): void }) {
  const hold = slip.milestone ? SEAL_HOLD[slip.milestone] : PLAIN_HOLD
  const green = slip.color === 'GREEN'
  return (
    <div data-slip={slip.habitId} aria-hidden="true"
      onAnimationEnd={(event) => { if (event.animationName === 'slip-peel') onDone() }}
      style={{ top: slip.top, left: slip.left, right: slip.right, height: slip.rect.height, '--hold': `${hold}ms` } as CSSProperties}
      className={`slip absolute -mx-5 flex items-start gap-4 px-5 py-2.5 md:-mx-3 md:rounded-[6px] md:px-3 ${green ? 'bg-wash-green' : 'bg-wash-yellow'}`}>
      <div className="slip-dip min-w-0 flex-1">
        <p className="font-display text-[20px] leading-tight break-words text-ink">{slip.name}</p>
        {slip.streakLine && <p className="mt-0.5 font-mono text-[12px] text-ink/75">{slip.streakLine}</p>}
      </div>
      {slip.milestone && slip.streak !== null ? (
        <span data-seal={slip.streak}
          className={`slip-seal absolute top-1/2 ${slip.milestone === 30 ? 'right-1.5' : 'right-3.5'} ${SEAL_SIZE[slip.milestone]} ${green ? 'text-cell-green' : 'text-yellow-ink'}`}>
          <Seal variant="slip" n={slip.streak} unit={slip.unit} className="size-full" />
        </span>
      ) : (
        <span className={`relative flex-none self-center ${green ? 'slip-thud' : 'animate-stamp'}`}>
          <Stamp color={slip.color} pressed={false} onDone={() => {}} />
        </span>
      )}
      {slip.milestone === 30 && <Confetti />}
    </div>
  )
}

/** Over the habit list: one slip per Today tap, each stamped (or sealed) and then torn off. Never interactive. */
export function TearSlips({ slips, onDone }: { slips: Slip[]; onDone(id: number): void }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {slips.map((slip) => <TearSlip key={slip.id} slip={slip} onDone={() => onDone(slip.id)} />)}
    </div>
  )
}

export default TearSlips
