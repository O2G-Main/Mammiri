import { memo, useState } from 'react'
import { dragScroll } from '@/lib/drag-scroll'
import { reveal } from '@/lib/reveal'
import type { Risk } from '@/lib/types'

export type RiskChoice = Risk | 'semua'

const choices: { value: RiskChoice; label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'tinggi', label: 'Risiko tinggi' },
  { value: 'sedang', label: 'Sedang' },
  { value: 'rendah', label: 'Rendah' },
]
const position = (value: RiskChoice) => choices.findIndex((c) => c.value === value)

/** Tombol saring. Warna hijaunya satu lapisan yang meluncur ke tombol terpilih. */
export const RiskFilter = memo(function RiskFilter({
  value,
  onChange,
}: {
  value: RiskChoice
  onChange: (value: RiskChoice) => void
}) {
  // Arah luncuran: sisi depannya bergerak lebih dulu.
  const [backward, setBackward] = useState(false)
  const choose = (next: RiskChoice) => {
    setBackward(position(next) < position(value))
    onChange(next)
  }

  return (
    <div ref={reveal} role="group" aria-label="Saring menurut risiko" onMouseDown={dragScroll} className="reveal swipe-row relative isolate gap-[8px] pb-[8px]">
      <span aria-hidden data-backward={backward || undefined} className="chip-glide" />
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={value === choice.value}
          onClick={() => choose(choice.value)}
          // Area sentuh tetap 44px, yang terlihat 34px.
          className="group flex min-h-[44px] shrink-0 cursor-pointer touch-manipulation items-center outline-none"
        >
          <span className="chip flex min-h-[34px] items-center rounded-[15px] bg-white px-[13px] text-xs font-medium whitespace-nowrap shadow-(--shadow-soft) group-focus-visible:ring-2 group-focus-visible:ring-(--ink) group-focus-visible:ring-offset-2">
            {/* Di atas lapisan hijau yang meluncur. */}
            <span className="relative z-1">{choice.label}</span>
          </span>
        </button>
      ))}
    </div>
  )
})
