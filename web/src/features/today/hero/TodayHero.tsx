import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link } from 'react-router'
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../../lib/useMediaQuery'
import { Seal } from '../Seal'
import { StreakTrack } from '../StreakTrack'
import { HeroRing } from './HeroRing'
import { KICKERS, type ComebackPanel, type HeroPanel, type Kind, type StreakPanel, type TasksPanel, type TodayPanel } from './heroPanels'

export const DWELL_MS = 6000
export const PAUSE_MS = 12000
const GAP = 10

const FILL: Record<string, string> = { GREEN: 'bg-cell-green', YELLOW: 'bg-cell-yellow', RED: 'bg-cell-red', GREY: 'bg-rule-2' }

/** Keyboard focus holds the carousel; a tapped dot only pauses it. */
function focusVisible(el: Element): boolean {
  try {
    return el.matches(':focus-visible')
  } catch {
    return true
  }
}

function useVisible(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      document.addEventListener('visibilitychange', onChange)
      return () => document.removeEventListener('visibilitychange', onChange)
    },
    () => document.visibilityState !== 'hidden',
  )
}

/**
 * Today's hero: swipeable panels (comeback, streak, the day, tasks) that advance every 6 s and loop. A swipe or dot tap
 * pauses it for 12 s; hovering, focus inside, a hidden tab or reduced motion hold it.
 */
export function TodayHero({ panels }: { panels: HeroPanel[] }) {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const visible = useVisible()
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeKind, setActiveKind] = useState<Kind | null>(null)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const resume = useRef<number | undefined>(undefined)
  const auto = useRef<number | undefined>(undefined)

  const found = panels.findIndex((p) => p.kind === activeKind)
  const index = found === -1 ? 0 : found
  const running = panels.length > 1 && !reduced && !paused && !held && visible

  function scrollTo(i: number, smooth: boolean): void {
    const track = trackRef.current
    const panel = track?.children[i] as HTMLElement | undefined
    const first = track?.children[0] as HTMLElement | undefined
    if (!track || !panel || !first) return
    // Ignore the scroll events this causes, so they don't count as a swipe.
    window.clearTimeout(auto.current)
    auto.current = window.setTimeout(() => { auto.current = undefined }, smooth ? 700 : 50)
    track.scrollTo?.({ left: panel.offsetLeft - first.offsetLeft, behavior: smooth ? 'smooth' : 'auto' })
  }

  function show(i: number, smooth: boolean): void {
    const next = (i + panels.length) % panels.length
    setActiveKind(panels[next].kind)
    scrollTo(next, smooth)
  }

  function pause(): void {
    setPaused(true)
    window.clearTimeout(resume.current)
    resume.current = window.setTimeout(() => setPaused(false), PAUSE_MS)
  }

  useEffect(() => () => {
    window.clearTimeout(resume.current)
    window.clearTimeout(auto.current)
  }, [])

  const kinds = panels.map((p) => p.kind).join()
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => show(index + 1, true), DWELL_MS)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, index, kinds])

  // A panel that came or went shifts the others; keep the active one in view.
  useEffect(() => {
    scrollTo(index, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kinds])

  function onScroll(): void {
    const track = trackRef.current
    const first = track?.children[0] as HTMLElement | undefined
    if (auto.current !== undefined || !track || !first) return
    const i = Math.min(panels.length - 1, Math.max(0, Math.round(track.scrollLeft / (first.offsetWidth + GAP))))
    if (i !== index) setActiveKind(panels[i].kind)
    pause()
  }

  if (panels.length === 0) return null

  return (
    <section aria-roledescription="carousel" aria-label="Today at a glance" className="-mx-5 mt-3.5 mb-1.5 md:mx-0"
      onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}
      onFocus={(e) => { if (focusVisible(e.target)) setHeld(true) }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false) }}>
      <div ref={trackRef} aria-live="off" data-no-tab-swipe="" onScroll={onScroll}
        className="flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 [scrollbar-width:none] md:scroll-px-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        {panels.map((panel, i) => (
          <div key={panel.kind} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${panels.length}: ${KICKERS[panel.kind]}`}
            className={`relative h-24 flex-none basis-full snap-start overflow-hidden rounded-[10px] ${GROUND[panel.kind]}`}>
            <PanelView panel={panel} />
          </div>
        ))}
      </div>
      {panels.length > 1 && (
        <div className="-mb-2 flex justify-center">
          {panels.map((panel, i) => (
            <button key={panel.kind} type="button" aria-label={`Show ${KICKERS[panel.kind]}`} aria-current={i === index ? 'true' : undefined}
              onClick={() => { show(i, !reduced); pause() }} className="flex h-11 items-center px-[3px]">
              <span className={`relative block h-1.5 overflow-hidden rounded-full bg-rule-2 transition-[width] duration-300 ${i === index ? 'w-[26px]' : 'w-1.5'}`}>
                {i === index && (
                  <i key={`${index}-${running}`} data-fill={running ? 'running' : 'held'}
                    style={running ? { animation: `hero-fill ${DWELL_MS}ms linear both` } : undefined}
                    className="absolute inset-0 origin-left bg-ink" />
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

const GROUND: Record<Kind, string> = {
  comeback: 'bg-wash-yellow',
  streak: 'bg-wash-green',
  today: 'border border-rule-2 bg-paper',
  tasks: 'border border-rule-2 bg-paper',
}

function PanelView({ panel }: { panel: HeroPanel }) {
  switch (panel.kind) {
    case 'comeback': return <Comeback panel={panel} />
    case 'streak': return <StreakView panel={panel} />
    case 'today': return <TodayView panel={panel} />
    case 'tasks': return <TasksView panel={panel} />
  }
}

function Body({ kicker, kickerClass, headline, headlineClass = 'text-ink', line, lineClass, children }: {
  kicker: string; kickerClass: string; headline: string; headlineClass?: string; line: string; lineClass: string; children: ReactNode
}) {
  return (
    <div className="flex h-full flex-col px-3.5 pt-[11px] pb-2.5">
      <p className={`text-[9.5px] font-semibold tracking-[0.18em] uppercase ${kickerClass}`}>{kicker}</p>
      <h2 className={`mt-px max-w-[74%] truncate font-display text-[17px] leading-[1.25] font-semibold tracking-[-0.03em] ${headlineClass}`}>
        {headline}
      </h2>
      <p className={`max-w-[74%] truncate text-[13px] leading-[1.35] ${lineClass}`}>{line}</p>
      <div className="mt-auto *:mt-0">{children}</div>
    </div>
  )
}

function Comeback({ panel }: { panel: ComebackPanel }) {
  return (
    <>
      <Body kicker="Comeback" kickerClass="text-wash-yellow-ink" headline={panel.headline} line={panel.line} lineClass="text-wash-yellow-ink">
        <div aria-hidden="true" className="flex items-center gap-1 font-mono text-[10px] text-wash-yellow-ink">
          {panel.dots.map((state, i) => <i key={i} data-dot={state} className={`size-2.5 rounded-full ${FILL[state]}`} />)}
          <i className="size-2.5 rounded-full border-[1.5px] border-dashed border-wash-yellow-ink" />
          <span className="ml-1">today</span>
        </div>
      </Body>
      <div aria-hidden="true" className="absolute top-1/2 right-3.5 -mt-[29px] grid size-[58px] place-items-center rounded-full border-[2.5px] border-dashed border-wash-yellow-ink text-center text-wash-yellow-ink">
        <span className="font-display text-[21px] leading-none font-bold">1<small className="mt-0.5 block font-mono text-[7px] font-medium tracking-[0.12em]">{panel.unit}</small></span>
      </div>
    </>
  )
}

function StreakView({ panel }: { panel: StreakPanel }) {
  return (
    <>
      <Body kicker="Streak" kickerClass="text-wash-green-ink" headline={panel.headline} line={panel.line} lineClass="text-wash-green-ink/80">
        <StreakTrack streak={panel.track} tone="GREEN" />
      </Body>
      <Seal n={panel.seal} variant="row" className="absolute top-1/2 right-3.5 -mt-[29px] size-[58px] -rotate-10 text-cell-green" />
    </>
  )
}

function TodayView({ panel }: { panel: TodayPanel }) {
  const { summary, green, yellow, red, total } = panel
  return (
    <>
      <Body kicker="Today" kickerClass="text-accent" headline={summary.headline}
        headlineClass={summary.tone === 'green' ? 'text-cell-green' : 'text-ink'} line={summary.line} lineClass="text-muted">
        <span role="img" aria-label={summary.label} className="flex max-w-[150px] gap-[3px]">
          {summary.segments.map((state, i) => <i key={i} className={`h-[5px] flex-1 rounded-[2px] ${state === 'GREY' ? 'bg-paper-2' : FILL[state] ?? 'bg-paper-2'}`} />)}
        </span>
      </Body>
      <HeroRing total={total} label={`${green + yellow + red}/${total}`}
        arcs={[{ className: 'stroke-cell-green', value: green }, { className: 'stroke-cell-yellow', value: yellow }, { className: 'stroke-cell-red', value: red }]} />
    </>
  )
}

function TasksView({ panel }: { panel: TasksPanel }) {
  const shown = Math.min(panel.total, 8)
  const doneShown = Math.min(panel.done, shown)
  return (
    <Link to="/tasks" className="block h-full">
      <Body kicker="Tasks" kickerClass="text-accent" headline={panel.headline} line={panel.line} lineClass="text-muted">
        <div aria-hidden="true" className="flex items-center gap-1 font-mono text-[10px] text-muted">
          {Array.from({ length: shown }, (_, i) => (
            <i key={i} className={`size-[11px] rounded-full border-[1.5px] ${i < doneShown ? 'border-cell-green bg-cell-green' : 'border-ring'}`} />
          ))}
          <span className="ml-1">Tasks →</span>
        </div>
      </Body>
      <HeroRing total={panel.total} label={`${panel.done}/${panel.total}`} arcs={[{ className: 'stroke-cell-green', value: panel.done }]} />
    </Link>
  )
}

export default TodayHero
