import type { ComponentType } from 'react'
import { ChatIcon, EyeIcon, PackageIcon, PlantIcon, RulerIcon, ScissorsIcon } from '@/components/icons/line-icons'
import { ISOLATION, problemOf, type Step, stepsFor } from '@/lib/advice'
import { compare } from '@/lib/fields'
import type { Temps } from '@/lib/simulate'
import type { Field } from '@/lib/types'

const icons: Record<Step['kind'], ComponentType> = {
  ask: ChatIcon,
  shift: PlantIcon,
  watch: EyeIcon,
  detassel: ScissorsIcon,
  harvest: PackageIcon,
}

/** Masalahnya dalam satu kalimat, lalu langkahnya menurut waktu. Langkah terdekat menyala hijau. */
export function PlotSteps({ field, temps }: { field: Field; temps: Temps }) {
  const { meters } = compare(field)
  return (
    <>
      <p className="map-value text-pretty text-white/90">{problemOf[field.risk]}</p>
      <ol className="plot-steps">
        {stepsFor(field, temps, new Date()).map(({ kind, when, title, detail }) => {
          const Icon = icons[kind]
          return (
            <li key={kind}>
              <span className="plot-step-icon">
                <Icon />
              </span>
              <div className="min-w-0 flex-1 text-pretty">
                <p className="plot-step-when map-text font-semibold">{when}</p>
                <p className="map-title font-semibold tracking-[-0.015em]">{title}</p>
                <p className="map-text mt-[1px] text-white/80">{detail}</p>
              </div>
            </li>
          )
        })}
      </ol>
      {meters < ISOLATION && (
        <div className="mt-[16px] flex gap-[10px] rounded-[16px] bg-white/8 p-[12px] text-pretty">
          <span className="shrink-0 text-(--risk-medium-light)">
            <RulerIcon />
          </span>
          <p className="map-text text-white/80">
            <strong className="block font-semibold text-white">Jagungnya untuk benih?</strong>
            Tanya pengawas benih dulu. Jarak ke tetangga {meters} m, aturannya minimal {ISOLATION} m.
          </p>
        </div>
      )}
    </>
  )
}
