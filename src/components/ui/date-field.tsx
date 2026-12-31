import { useRef, useState } from 'react'
import { CalendarIcon } from '@/components/icons/line-icons'
import { MonthGrid } from '@/components/ui/month-grid'
import { MorphDialog } from '@/components/ui/morph-dialog'
import { fullDate, sameDay, shortDate, startOfMonth } from '@/lib/dates'
import { cn } from '@/lib/utils'

/** Tanggal di atas kaca gelap, atau di kartu putih dengan `light`. Saat dipencet, tombolnya berubah bentuk jadi kalender. */
export function DateField({
  label,
  value,
  text = shortDate(value),
  min,
  max,
  legend,
  mark,
  light = false,
  onChange,
}: {
  label: string
  value: Date
  /** Tulisan di tombolnya. */
  text?: string
  min: Date
  max: Date
  /** Petunjuk di bawah kalender, misalnya arti titiknya. */
  legend: string
  /** Warna dan arti titik untuk satu tanggal. */
  mark?: (date: Date) => { color: string; text: string }
  light?: boolean
  onChange: (date: Date) => void
}) {
  // Tombol yang dipencet, selama kalendernya terbuka.
  const [button, setButton] = useState<HTMLElement | null>(null)
  // Baru dikabarkan setelah kalendernya tertutup, karena isian ini bisa ikut hilang begitu tanggalnya berganti.
  const picked = useRef<Date>(null)
  const [month, setMonth] = useState(value)

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${text}, ${label.toLowerCase()} ${fullDate(value)}`}
        onClick={(e) => {
          setMonth(startOfMonth(value))
          setButton(e.currentTarget.firstElementChild as HTMLElement)
        }}
        className={cn('sheet-field', light && 'sheet-field-light')}
      >
        <span>
          <CalendarIcon />
          {text}
        </span>
      </button>
      {button && (
        <MorphDialog night={!light} from={button} title={label} icon={<CalendarIcon />} onClose={() => {
            setButton(null)
            if (picked.current) onChange(picked.current)
            picked.current = null
          }}>
          {(close) => (
            <>
              <MonthGrid month={month} onMonth={setMonth}>
                {(date) => {
                  const dot = mark?.(date)
                  const selected = sameDay(date, value)
                  return (
                    <button
                      type="button"
                      // Kalender dibuka dengan fokus di tanggal terpilih.
                      ref={(day) => void (selected && day?.setAttribute('autofocus', ''))}
                      disabled={date < min || date > max}
                      aria-pressed={selected}
                      aria-label={dot ? `${fullDate(date)}, ${dot.text}` : fullDate(date)}
                      onClick={() => {
                        picked.current = date
                        close()
                      }}
                      className="date-day"
                    >
                      <span>{date.getDate()}</span>
                      {dot && <i style={{ background: dot.color }} />}
                    </button>
                  )
                }}
              </MonthGrid>
              <p className="map-label mt-[8px] pb-[8px] text-pretty text-(--ink-soft)">{legend}</p>
            </>
          )}
        </MorphDialog>
      )}
    </>
  )
}
