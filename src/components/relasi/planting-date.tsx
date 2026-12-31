import { DateField } from '@/components/ui/date-field'
import { addDays, shortDate } from '@/lib/dates'
import type { Neighbor } from '@/lib/types'

/** Tombol untuk mengisi tanggal tanam yang disebut tetangga. */
export function PlantingDate({
  neighbor: { name, planting, confirmed },
  today,
  onConfirm,
}: {
  neighbor: Neighbor
  today: Date
  onConfirm: (neighbor: string, planting: Date) => void
}) {
  return (
    <DateField
      light
      label={`Tanam ${name.toLowerCase()}`}
      text={confirmed ? 'Ganti tanggal' : 'Isi tanggal'}
      value={planting}
      min={addDays(today, -120)}
      max={addDays(today, 60)}
      legend={`Pencet tanggal tanam yang disebut tetangga. ${confirmed ? 'Yang tercatat' : 'Perkiraan'} sekarang ${shortDate(planting)}.`}
      onChange={(date) => onConfirm(name, date)}
    />
  )
}
