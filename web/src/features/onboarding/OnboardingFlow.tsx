import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { HabitTexts } from '../../api/types'
import { isInstalled } from '../../lib/badge'
import { useSession } from '../auth/session'
import { GoalsStep } from './GoalsStep'
import { InstallStep } from './InstallStep'
import { LevelsStep } from './LevelsStep'
import { MarkStep } from './MarkStep'
import { ProgressStep } from './ProgressStep'
import { TasksStep } from './TasksStep'
import { WelcomeStep } from './WelcomeStep'
import { WhyStep } from './WhyStep'

type Screen = 'welcome' | 'why' | 'goals' | 'levels' | 'mark' | 'progress' | 'install' | 'tasks'
const SKIPPABLE: Screen[] = ['welcome', 'why']

/**
 * The first-run intro on one sheet. Skip jumps to the goals screen; from there on everyone leaves with habits.
 * Install is left out when the app already runs from the home screen.
 */
export function OnboardingFlow({ replay }: { replay: boolean }) {
  const { me } = useSession()
  const navigate = useNavigate()
  const [order] = useState<Screen[]>(() =>
    ['welcome', 'why', 'goals', 'levels', 'mark', 'progress', 'install', 'tasks'].filter((s) => s !== 'install' || !isInstalled()) as Screen[])
  const [step, setStep] = useState(0)
  const [picks, setPicks] = useState<HabitTexts[]>([])
  const [names, setNames] = useState<string[]>([])
  const bodyRef = useRef<HTMLDivElement>(null)
  const screen = order[step]
  const next = () => setStep((s) => s + 1)
  const go = (to: Screen) => setStep(order.indexOf(to))

  useEffect(() => {
    document.documentElement.scrollTop = 0
    bodyRef.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [step])

  const practise = (list: string[]) => {
    setNames(list)
    go('mark')
  }

  const body = {
    welcome: <WelcomeStep username={me?.username ?? ''} onNext={next} />,
    why: <WhyStep onNext={next} />,
    goals: <GoalsStep replay={replay} picks={picks} onPicks={setPicks} onNext={next} onExisting={practise} />,
    levels: <LevelsStep replay={replay} picks={picks} onPicks={setPicks} onDone={practise} />,
    mark: <MarkStep names={names} onNext={next} />,
    progress: <ProgressStep names={names} onNext={next} />,
    install: <InstallStep names={names} onNext={next} />,
    tasks: <TasksStep onFinish={() => navigate('/', { replace: true })} />,
  }[screen]

  return (
    <div className="flex min-h-dvh flex-col bg-paper-2 text-ink">
      <div aria-hidden="true" className="binding h-[calc(2.25rem+env(safe-area-inset-top))] md:h-14" />
      <main className="perforated sheet-edges mx-auto flex w-full max-w-md flex-1 flex-col bg-paper px-6 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:mb-10 md:flex-none md:min-h-[44rem]">
        <div className="flex h-11 items-center justify-between">
          <p className="sr-only">Step {step + 1} of {order.length}</p>
          <div aria-hidden="true" className="flex gap-1.5">
            {order.map((s, i) => (
              <i key={s} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-[18px] bg-ink' : 'w-1.5 bg-rule-2'}`} />
            ))}
          </div>
          {SKIPPABLE.includes(screen) && (
            <button type="button" onClick={() => go('goals')} className="min-h-11 text-[14px] font-semibold text-muted">Skip</button>
          )}
        </div>
        <div key={screen} ref={bodyRef} className="mt-2 flex flex-1 flex-col">{body}</div>
      </main>
    </div>
  )
}
