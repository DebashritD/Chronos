interface SwitchProps {
  checked: boolean
  onChange(checked: boolean): void
  labelledBy: string
  describedBy?: string
  disabled?: boolean
}

/** An on/off pill: ink when on, rule-2 when off, with a 44px tap target. */
export function Switch({ checked, onChange, labelledBy, describedBy, disabled }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} aria-describedby={describedBy}
      disabled={disabled} onClick={() => onChange(!checked)}
      className="flex min-h-11 flex-none items-center disabled:opacity-50">
      <span className={`relative h-7 w-[46px] rounded-full transition-colors ${checked ? 'bg-ink' : 'bg-rule-2'}`}>
        <span className={`absolute top-[3px] h-[22px] w-[22px] rounded-full bg-paper shadow-[0_1px_2px_rgb(29_27_24/0.25)] transition-[left] motion-reduce:transition-none ${checked ? 'left-[21px]' : 'left-[3px]'}`} />
      </span>
    </button>
  )
}
