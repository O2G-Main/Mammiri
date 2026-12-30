import { useState } from 'react'
import { CalendarIcon } from '@/components/icons/line-icons'
import { MonthGrid } from '@/components/ui/month-grid'
import { MorphDialog } from '@/components/ui/morph-dialog'
import { fullDate, sameDay, shortDate, startOfMonth } from '@/lib/dates'

/** Tanggal di atas kaca gelap. Saat dipencet, tombolnya berubah bentuk jadi kalender. */
export function DateField({
  label,
  value,
  min,
  max,
  legend,
  mark,
  onChange,
}: {
  label: string
  value: Date
  min: Date
  max: Date
  /** Arti titik di bawah tiap tanggal. */
  legend: string
  /** Warna dan arti titik untuk satu tanggal. */
  mark: (date: Date) => { color: string; text: string }
  onChange: (date: Date) => void
}) {
  // Tombol yang dipencet, selama kalendernya terbuka.
  const [button, setButton] = useState<HTMLElement | null>(null)
  const [month, setMonth] = useState(value)

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${label} ${fullDate(value)}, ganti tanggal`}
        onClick={(e) => {
          setMonth(startOfMonth(value))
          setButton(e.currentTarget.firstElementChild as HTMLElement)
        }}
        className="sheet-field"
      >
        <span>
          <CalendarIcon />
          {shortDate(value)}
        </span>
      </button>
      {button && (
        <MorphDialog night from={button} title={label} icon={<CalendarIcon />} onClose={() => setButton(null)}>
          {(close) => (
            <>
              <MonthGrid month={month} onMonth={setMonth}>
                {(date) => {
                  const { color, text } = mark(date)
                  const selected = sameDay(date, value)
                  return (
                    <button
                      type="button"
                      // Kalender dibuka dengan fokus di tanggal terpilih.
                      ref={(day) => void (selected && day?.setAttribute('autofocus', ''))}
                      disabled={date < min || date > max}
                      aria-pressed={selected}
                      aria-label={`${fullDate(date)}, ${text}`}
                      onClick={() => {
                        onChange(date)
                        close()
                      }}
                      className="date-day"
                    >
                      <span>{date.getDate()}</span>
                      <i style={{ background: color }} />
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
