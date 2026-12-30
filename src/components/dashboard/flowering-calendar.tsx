import { type CSSProperties, memo, useMemo, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons/line-icons'
import { Card } from '@/components/ui/card'
import { GlassSelect } from '@/components/ui/glass-select'
import { fullDate, monthName, sameDay, shortDate } from '@/lib/dates'
import { neighborName } from '@/lib/fields'
import type { Field } from '@/lib/types'
import { cn } from '@/lib/utils'

const ALL = 'Semua petak'
const WEEKDAYS = ['S', 'S', 'R', 'K', 'J', 'S', 'M']

const firstFlowering = (fields: Field[]) => new Date(Math.min(...fields.map((f) => +f.flowering)))
const startOfMonth = (date: Date, step = 0) => new Date(date.getFullYear(), date.getMonth() + step, 1)
const daysIn = (month: Date) =>
  Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) =>
    new Date(month.getFullYear(), month.getMonth(), i + 1),
  )
const floweringOn = (fields: Field[], date: Date) =>
  fields.flatMap((f) => [
    ...(sameDay(f.flowering, date) ? [f.name] : []),
    ...(sameDay(f.neighborFlowering, date) ? [neighborName(f)] : []),
  ])

/**
 * Kalender perkiraan berbunga. Gaya dari 21st.dev "Glass Calendar" (ravikatiyar162),
 * tanpa date-fns, lucide, atau framer-motion.
 * Seperti di peta: petak sendiri penuh (hijau), tetangga putus-putus (merah).
 */
export const FloweringCalendar = memo(function FloweringCalendar({ fields: allFields }: { fields: Field[] }) {
  const [plot, setPlot] = useState(ALL)
  const [selected, setSelected] = useState(() => firstFlowering(allFields))
  const [month, setMonth] = useState(() => startOfMonth(selected))
  const fields = useMemo(() => allFields.filter((f) => plot === ALL || f.name === plot), [allFields, plot])
  const days = useMemo(() => daysIn(month), [month])
  const events = floweringOn(fields, selected)

  // Langsung lompat ke tanggal berbunga petak yang dipilih.
  const choosePlot = (name: string) => {
    const date = firstFlowering(allFields.filter((f) => name === ALL || f.name === name))
    setPlot(name)
    setSelected(date)
    setMonth(startOfMonth(date))
  }

  return (
    <Card
      title="Kalender berbunga"
      className="p-[16px]"
      aside={
        <GlassSelect label="Pilih petak" value={plot} options={[ALL, ...allFields.map((f) => f.name)]} onChange={choosePlot} />
      }
    >
      <div className="mt-[4px] flex items-center justify-between">
        <p
          key={+month}
          aria-live="polite"
          className="month-in text-[min(1.5rem,10cqi)] leading-tight font-semibold tracking-[-0.02em]"
        >
          {monthName(month)} <span className="text-[0.55em] font-normal tracking-normal text-(--ink-soft)">{month.getFullYear()}</span>
        </p>
        <div className="-mr-[10px] flex shrink-0">
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              aria-label={step < 0 ? 'Bulan sebelumnya' : 'Bulan berikutnya'}
              onClick={() => setMonth((m) => startOfMonth(m, step))}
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
        {days.map((date) => (
          <CalendarDay key={+date} date={date} fields={fields} selected={sameDay(date, selected)} onSelect={setSelected} />
        ))}
      </div>

      <div className="mt-[10px] border-t border-black/10 pt-[12px]">
        <p aria-live="polite" className="text-[0.8125rem] leading-snug text-pretty">
          <span className="mr-[8px] text-(--ink-soft)">{shortDate(selected)}</span>
          <span className="font-medium">{events.length ? `${events.join(', ')} berbunga` : 'Tidak ada yang berbunga'}</span>
        </p>
      </div>
    </Card>
  )
})

/** Satu tanggal. Hanya digambar ulang kalau tanda atau pilihannya sendiri berubah. */
const CalendarDay = memo(function CalendarDay({
  date,
  fields,
  selected,
  onSelect,
}: {
  date: Date
  fields: Field[]
  selected: boolean
  onSelect: (date: Date) => void
}) {
  const own = fields.some((f) => sameDay(f.flowering, date))
  const neighbor = fields.some((f) => sameDay(f.neighborFlowering, date))
  const mark = own || neighbor
  const day = date.getDate()
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={fullDate(date) + (mark ? `, ${floweringOn(fields, date).join(', ')} berbunga` : '')}
      onClick={() => onSelect(date)}
      // Minggu dimulai hari Senin.
      style={{ gridColumnStart: day > 1 ? undefined : ((date.getDay() + 6) % 7) + 1 }}
      className="group grid cursor-pointer touch-manipulation place-items-center py-[2px] outline-none"
    >
      <span
        style={{ '--in-delay': `${132 + day * 18}ms` } as CSSProperties}
        className={cn(
          'grid aspect-square w-[min(94%,max(34px,2.1rem))] place-items-center rounded-full border leading-none group-focus-visible:ring-2 group-focus-visible:ring-(--ink)',
          mark && 'pop-in',
          (mark || selected) && 'font-semibold',
          own && 'glass-bloom text-white',
          !neighbor && 'border-transparent',
          neighbor && (own ? 'border-dashed border-white' : 'border-dashed border-(--risk-high) text-(--risk-high)'),
          selected && (mark ? 'day-picked' : 'day-picked glass-day'),
        )}
      >
        {day}
      </span>
    </button>
  )
})
