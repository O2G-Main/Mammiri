import type { ReactNode } from 'react'
import { DateField } from '@/components/ui/date-field'
import { type Bar, StepSlider } from '@/components/ui/step-slider'
import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { riskLight } from '@/lib/fields'
import { REACH } from '@/lib/simulate'
import type { Risk } from '@/lib/types'

/** Tinggi batang ikut membedakan risiko, jadi tidak bergantung pada warnanya saja. */
const barSize: Record<Risk, number> = { tinggi: 1, sedang: 0.62, rendah: 0.28 }
export const riskBar = (risk: Risk): Bar => ({ size: barSize[risk], color: riskLight[risk] })

/** Tanggal tanam yang digeser atau dipilih di kalender. Batang dan titiknya menunjukkan risiko tiap tanggal. */
export function PlantingSlider({
  label,
  from,
  shift,
  earliest,
  note,
  riskIf,
  onChange,
}: {
  label: string
  /** Tanggal di geseran 0. */
  from: Date
  /** Geseran sekarang, dalam hari. */
  shift: number
  /** Geseran paling awal yang boleh dipilih. */
  earliest: number
  note?: ReactNode
  riskIf: (shift: number) => Risk
  onChange: (shift: number) => void
}) {
  const date = addDays(from, shift)
  const min = Math.max(-14, earliest)
  return (
    <StepSlider
      label={label}
      note={note}
      spoken={`${shortDate(date)}, risiko ${riskIf(shift)}`}
      field={
        <PlantingField
          label={label}
          value={date}
          min={addDays(from, earliest)}
          max={addDays(from, REACH)}
          riskIf={(date) => riskIf(daysBetween(from, date))}
          onChange={(date) => onChange(daysBetween(from, date))}
        />
      }
      min={min}
      value={shift}
      bars={Array.from({ length: 22 - min }, (_, i) => riskBar(riskIf(min + i)))}
      onChange={onChange}
    />
  )
}

/** Kalender tanggal tanam dengan titik warna risiko di tiap tanggal. */
export function PlantingField({
  label,
  value,
  text,
  min,
  max,
  riskIf,
  onChange,
}: {
  label: string
  value: Date
  /** Tulisan di tombolnya, kalau bukan tanggalnya saja. */
  text?: string
  min: Date
  max: Date
  riskIf: (date: Date) => Risk
  onChange: (date: Date) => void
}) {
  return (
    <DateField
      label={label}
      value={value}
      text={text}
      min={min}
      max={max}
      legend="Warna titik: risiko kalau ditanam hari itu. Hijau rendah, kuning sedang, merah tinggi."
      mark={(date) => {
        const risk = riskIf(date)
        return { color: riskLight[risk], text: `risiko ${risk}` }
      }}
      onChange={onChange}
    />
  )
}
