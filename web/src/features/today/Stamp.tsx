import { Mark } from '../../app/Mark'

/** The label on a done row's wash; `pressed` plays the stamp-press once (none under reduced motion). */
export function Stamp({ color, pressed, onDone }: { color: 'GREEN' | 'YELLOW'; pressed: boolean; onDone(): void }) {
  const green = color === 'GREEN'
  return (
    <span aria-hidden="true" data-stamp={pressed ? '' : undefined} onAnimationEnd={onDone}
      className={`inline-flex flex-none items-center gap-1.5 font-mono text-[12px] font-medium tracking-[0.14em] data-stamp:animate-stamp ${
        green ? 'text-wash-green-ink' : 'text-wash-yellow-ink'
      }`}>
      <Mark kind={color} size={10} />
      {green ? 'TARGET' : 'MINIMUM'}
    </span>
  )
}

export default Stamp
