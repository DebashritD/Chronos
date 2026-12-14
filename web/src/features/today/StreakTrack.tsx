import { lastMilestone, nextMilestone } from './milestone'

const TONES = {
  open: { ink: 'text-faint', ground: 'bg-rule', fill: 'bg-cell-green' },
  GREEN: { ink: 'text-wash-green-ink/60', ground: 'bg-wash-green-ink/16', fill: 'bg-cell-green' },
  YELLOW: { ink: 'text-wash-yellow-ink/60', ground: 'bg-wash-yellow-ink/16', fill: 'bg-yellow-ink' },
} as const

/** A thin bar from the last milestone to the next. `refill` replays the fill from empty (a milestone was just reached). */
export function StreakTrack({ streak, tone, refill = false }: { streak: number; tone: keyof typeof TONES; refill?: boolean }) {
  const lo = lastMilestone(streak)
  const hi = nextMilestone(streak)
  const { ink, ground, fill } = TONES[tone]
  return (
    <>
      <div aria-hidden="true" data-track={`${lo}-${hi}`} className={`mt-1.5 flex items-center gap-1.5 font-mono text-[10px] ${ink}`}>
        <span className="min-w-2 flex-none text-right">{lo}</span>
        <span className={`relative h-1 flex-none basis-[62%] overflow-hidden rounded-full ${ground}`}>
          <i key={lo} data-refill={refill ? '' : undefined} style={{ width: `${((streak - lo) / (hi - lo)) * 100}%` }}
            className={`track-fill absolute inset-y-0 left-0 rounded-full ${fill}`} />
        </span>
        <span className="flex-none">{hi}</span>
      </div>
      <p className="sr-only">Next milestone {hi}, {hi - streak} to go</p>
    </>
  )
}

export default StreakTrack
