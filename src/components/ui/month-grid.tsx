import type { ReactNode } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons/line-icons'
import { monthName, startOfMonth } from '@/lib/dates'

const WEEKDAYS = ['S', 'S', 'R', 'K', 'J', 'S', 'M']

/** Satu bulan dengan tombol ganti bulan. `children` menggambar tiap tanggalnya. Warnanya dari --ink dan --ink-soft. */
export function MonthGrid({
  month,
  onMonth,
  children,
}: {
  /** Tanggal 1 bulan yang tampil. */
  month: Date
  onMonth: (month: Date) => void
  children: (date: Date) => ReactNode
}) {
  const [year, index] = [month.getFullYear(), month.getMonth()]
  const days = Array.from({ length: new Date(year, index + 1, 0).getDate() }, (_, i) => new Date(year, index, i + 1))
  return (
    <>
      <div className="mt-[4px] flex items-center justify-between">
        <p
          key={+month}
          aria-live="polite"
          className="month-in text-[min(1.5rem,10cqi)] leading-tight font-semibold tracking-[-0.02em]"
        >
          {monthName(month)} <span className="text-[0.55em] font-normal tracking-normal text-(--ink-soft)">{year}</span>
        </p>
        <div className="-mr-[10px] flex shrink-0">
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              aria-label={step < 0 ? 'Bulan sebelumnya' : 'Bulan berikutnya'}
              onClick={() => onMonth(startOfMonth(month, step))}
              className="grid size-[44px] cursor-pointer touch-manipulation place-items-center rounded-full text-(--ink-soft) outline-none focus-visible:ring-2 focus-visible:ring-(--ink) active:bg-black/6"
            >
              {step < 0 ? <ChevronLeftIcon /> : <ChevronRightIcon />}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-[4px] grid grid-cols-7 text-center text-[min(0.8125rem,6cqi)] tabular-nums">
        {WEEKDAYS.map((name, i) => (
          <span key={i} aria-hidden className="pb-[4px] text-[0.85em] font-medium text-(--ink-soft)">
            {name}
          </span>
        ))}
        {days.map((date, i) => (
          // Minggu dimulai hari Senin.
          <div key={+date} className="grid" style={{ gridColumnStart: i ? undefined : ((date.getDay() + 6) % 7) + 1 }}>
            {children(date)}
          </div>
        ))}
      </div>
    </>
  )
}
