import { type CSSProperties, memo, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { GlassSelect } from '@/components/ui/glass-select'
import { MonthGrid } from '@/components/ui/month-grid'
import { fullDate, sameDay, shortDate, startOfMonth } from '@/lib/dates'
import { neighborName } from '@/lib/fields'
import type { Field } from '@/lib/types'
import { cn } from '@/lib/utils'

const ALL = 'Semua petak'

const firstFlowering = (fields: Field[]) => new Date(Math.min(...fields.map((f) => +f.flowering)))
const floweringOn = (fields: Field[], date: Date) =>
  fields.flatMap((f) => [
    ...(sameDay(f.flowering, date) ? [f.name] : []),
    ...f.neighbors.filter((n) => sameDay(n.flowering, date)).map((n) => neighborName(f, n)),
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
      <MonthGrid month={month} onMonth={setMonth}>
        {(date) => <CalendarDay date={date} fields={fields} selected={sameDay(date, selected)} onSelect={setSelected} />}
      </MonthGrid>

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
  const neighbor = fields.some((f) => f.neighbors.some((n) => sameDay(n.flowering, date)))
  const mark = own || neighbor
  const day = date.getDate()
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={fullDate(date) + (mark ? `, ${floweringOn(fields, date).join(', ')} berbunga` : '')}
      onClick={() => onSelect(date)}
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
