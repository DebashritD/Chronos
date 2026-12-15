/** A 58px progress ring: arcs run clockwise from 12 o'clock, each sized as its share of `total`. */
export function HeroRing({ arcs, total, label }: { arcs: { className: string; value: number }[]; total: number; label: string }) {
  const lengths = arcs.map(({ value }) => (total > 0 ? (value / total) * 100 : 0))
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, len) => sum + len, 0))
  return (
    <div aria-hidden="true" className="absolute top-1/2 right-3.5 -mt-[29px] size-[58px]">
      <svg viewBox="0 0 40 40" className="size-full -rotate-90">
        <circle cx="20" cy="20" r="16" fill="none" strokeWidth="4" className="stroke-paper-2" />
        {arcs.map(({ className }, i) => lengths[i] > 0 && (
          <circle key={className} cx="20" cy="20" r="16" fill="none" strokeWidth="4" pathLength="100"
            strokeDasharray={`${lengths[i]} 100`} strokeDashoffset={-starts[i]} className={className} />
        ))}
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-[17px] font-bold tracking-[-0.04em] text-ink">{label}</span>
    </div>
  )
}

export default HeroRing
