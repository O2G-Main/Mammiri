import type { ComponentType } from 'react'
import { ChatIcon, CheckIcon, EyeIcon, PackageIcon, PlantIcon, RulerIcon, ScissorsIcon } from '@/components/icons/line-icons'
import { DateField } from '@/components/ui/date-field'
import { problemOf, type Step, stepsFor } from '@/lib/advice'
import { addDays, shortDate } from '@/lib/dates'
import { neighborSide } from '@/lib/fields'
import type { Temps } from '@/lib/simulate'
import type { Field, Neighbor } from '@/lib/types'

const icons: Record<Step['kind'], ComponentType> = {
  ask: ChatIcon,
  shift: PlantIcon,
  supervisor: RulerIcon,
  watch: EyeIcon,
  detassel: ScissorsIcon,
  harvest: PackageIcon,
}

/** Masalahnya dalam satu kalimat, lalu langkahnya menurut waktu. Langkah terdekat yang belum selesai menyala hijau. */
export function PlotSteps({
  field,
  temps,
  onConfirm,
}: {
  field: Field
  temps: Temps
  onConfirm: (neighbor: string, planting: Date) => void
}) {
  const today = new Date()
  const steps = stepsFor(field, temps, today)
  const next = steps.find((s) => !s.done)
  return (
    <>
      <p className="map-value text-pretty text-white/90">{problemOf(field)}</p>
      <ol className="plot-steps">
        {steps.map((step) => {
          const { kind, when, title, detail, done } = step
          const Icon = done ? CheckIcon : icons[kind]
          return (
            <li key={kind} data-next={step === next || undefined}>
              <span className="plot-step-icon">
                <Icon />
              </span>
              <div aria-live="polite" className="min-w-0 flex-1 text-pretty">
                <p className="plot-step-when map-text font-semibold">{when}</p>
                <p className="map-title font-semibold tracking-[-0.015em]">{title}</p>
                <p className="map-text mt-[1px] text-white/80">{detail}</p>
                {kind === 'ask' && (
                  <ul className="mt-[4px] divide-y divide-white/12">
                    {field.neighbors.map((neighbor) => (
                      <PlantingRow key={neighbor.name} neighbor={neighbor} today={today} onConfirm={onConfirm} />
                    ))}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** Tanggal tanam satu tetangga, dengan tombol untuk mengisinya. */
function PlantingRow({
  neighbor,
  today,
  onConfirm,
}: {
  neighbor: Neighbor
  today: Date
  onConfirm: (neighbor: string, planting: Date) => void
}) {
  const { name, planting, confirmed } = neighbor
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-[10px] py-[4px]">
      <p className="map-text min-w-0">
        <span className="block font-medium">{neighborSide(neighbor)}</span>
        <span className="block text-white/80">
          {shortDate(planting)}, {confirmed ? 'dipastikan' : 'perkiraan'}
        </span>
      </p>
      <DateField
        label={`Tanam ${name.toLowerCase()}`}
        text={confirmed ? 'Ganti' : 'Isi tanggal'}
        value={planting}
        min={addDays(today, -120)}
        max={addDays(today, 60)}
        legend={`Pencet tanggal tanam yang disebut tetangga. ${confirmed ? 'Yang tercatat' : 'Perkiraan'} sekarang ${shortDate(planting)}.`}
        onChange={(date) => onConfirm(name, date)}
      />
    </li>
  )
}
