import { useState } from 'react'
import { Mark } from '../../app/Mark'
import { primaryButton, StepFooter, StepHeading } from './ui'

const STEPS = {
  ios: ['Tap Share in Safari', 'Choose “Add to Home Screen”', 'Open No Reds from the icon'],
  android: ['Tap ⋮ in Chrome', 'Choose “Install app”', 'Open No Reds from the icon'],
}
type Platform = keyof typeof STEPS

const tab = (on: boolean) =>
  `min-h-11 flex-1 rounded-[8px] border-[1.5px] text-[13px] font-semibold ${on ? 'border-ink bg-ink text-paper' : 'border-rule-2 text-ink'}`

function list(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Shown only in the browser; the flow leaves it out when the app already runs from the home screen. */
export function InstallStep({ names, onNext }: { names: string[]; onNext(): void }) {
  const [platform, setPlatform] = useState<Platform>(() => (/android/i.test(navigator.userAgent) ? 'android' : 'ios'))
  return (
    <>
      <p className="flex items-center gap-2.5 py-1 text-[14px] text-ink">
        <Mark kind="GREEN" size={18} />
        {names.length ? <span>{list(names)} {names.length > 1 ? 'are' : 'is'} on your Today.</span> : <span>You’re all set.</span>}
      </p>
      <div className="mt-3">
        <StepHeading label="Install the app" small>Put it on your home screen.</StepHeading>
      </div>
      <img src="/icon-192.png" alt="" width={76} height={76}
        className="mt-5 size-[76px] rounded-[18px] shadow-[0_8px_18px_rgb(29_27_24/0.22),0_0_0_1px_var(--color-rule-2)]" />
      <div className="mt-5 flex gap-1.5">
        <button type="button" aria-pressed={platform === 'ios'} className={tab(platform === 'ios')} onClick={() => setPlatform('ios')}>iPhone</button>
        <button type="button" aria-pressed={platform === 'android'} className={tab(platform === 'android')} onClick={() => setPlatform('android')}>Android</button>
      </div>
      <ol className="mt-4">
        {STEPS[platform].map((step, i) => (
          <li key={step} className="flex items-center gap-3.5 border-t border-rule py-3 text-[14.5px] text-ink last:border-b">
            <span aria-hidden="true" className="w-5 font-mono text-[12px] font-medium text-accent">0{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <StepFooter><button type="button" className={primaryButton} onClick={onNext}>Next</button></StepFooter>
    </>
  )
}
