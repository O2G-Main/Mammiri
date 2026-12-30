import { type CSSProperties, type ReactNode, useId } from 'react'
import { MinusIcon, PlusIcon } from '@/components/icons/line-icons'

/** Satu batang di belakang slider. `size` 0-1 = tingginya. */
export type Bar = { size: number; color: string }

/**
 * Slider dengan satu batang per langkah, jadi akibat tiap nilai terlihat sebelum dipilih.
 * Tombol kurang dan tambah untuk geseran yang tepat.
 */
export function StepSlider({
  label,
  field,
  note,
  spoken,
  min,
  step = 1,
  value,
  bars,
  onChange,
}: {
  label: string
  /** Nilainya, di sebelah label. Bisa isian yang membuka kalender atau diketik. */
  field: ReactNode
  note?: ReactNode
  /** Nilai lengkap untuk pembaca layar. */
  spoken: string
  min: number
  step?: number
  value: number
  /** Dari `min`, satu per langkah. */
  bars: Bar[]
  onChange: (value: number) => void
}) {
  const id = useId()
  const max = min + (bars.length - 1) * step
  // Nilai yang diketik boleh di antara dua batang atau di luar slider.
  const index = (Math.min(max, Math.max(min, value)) - min) / step

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-[12px]">
        <label htmlFor={id} className="map-text text-white/85">
          {label}
        </label>
        {field}
      </div>
      <div className="-mx-[10px] flex items-center">
        <Nudge label={`Kurangi ${label.toLowerCase()}`} icon={<MinusIcon />} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} />
        <div className="step-slider" style={{ '--count': bars.length, '--index': index } as CSSProperties}>
          <div aria-hidden className="step-bars">
            {bars.map(({ size, color }, i) => (
              <span key={i} data-active={i === Math.round(index) || undefined} style={{ height: `${size * 100}%`, background: color }} />
            ))}
          </div>
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-valuetext={spoken}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <span aria-hidden className="step-knob" />
        </div>
        <Nudge label={`Tambah ${label.toLowerCase()}`} icon={<PlusIcon />} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} />
      </div>
      {note && <p className="map-label -mt-[2px] text-white/75">{note}</p>}
    </div>
  )
}

function Nudge({ label, icon, disabled, onClick }: { label: string; icon: ReactNode; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset active:text-white disabled:cursor-default disabled:text-white/30"
    >
      {icon}
    </button>
  )
}
