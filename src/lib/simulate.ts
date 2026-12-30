import { addDays, daysBetween } from '@/lib/dates'
import { compare, riskOf } from '@/lib/fields'
import type { Field } from '@/lib/types'

export type Temps = { min: number; max: number }

/** Pengandaian untuk satu petak. */
export type Scenario = {
  /** Geser tanggal tanam petak sendiri, dalam hari. */
  planting: number
  /** Geser tanggal tanam tetangga, dalam hari. */
  neighborPlanting: number
  meters: number
  /** Porsi waktu angin datang dari arah tetangga, persen. Tidak mengubah kelas risiko. */
  wind: number
} & Temps

/** Keadaan yang tercatat sekarang, titik awal semua pengandaian. */
export const asRecorded = (field: Field, { min, max }: Temps): Scenario => ({
  planting: 0,
  neighborPlanting: 0,
  meters: compare(field).meters,
  wind: Math.round(field.windShare * 100),
  min,
  max,
})

/** Panas yang terkumpul per hari. Sama dengan aturan.gdd_harian: suhu dasar 10, suhu tertinggi dihitung sampai 30. */
const heat = ({ min, max }: Temps) => Math.max((Math.min(max, 30) + min) / 2 - 10, 0)

/**
 * Hari sejak tanam sampai berbunga kalau suhunya berubah. Panas yang dibutuhkan diambil dari ramalan
 * yang ada, lalu dikumpulkan lagi dengan suhu baru.
 * ponytail: suhu dianggap sama setiap hari. Ganti dengan suhu harian dan model AI begitu servernya ada.
 */
const daysToBloom = (days: number, recorded: Temps, temps: Temps) =>
  Math.ceil((days * heat(recorded)) / heat(temps) - 1e-9)

/** Ramalan bunga dan kelas risiko dalam pengandaian itu. `recorded` = suhu yang tercatat sekarang. Aturannya sama dengan TKT 3/Model/aturan.py. */
export function simulate(field: Field, scenario: Scenario, recorded: Temps) {
  const { planting, neighborPlanting, meters } = scenario
  const bloom = (planted: Date, flowering: Date) =>
    addDays(planted, daysToBloom(daysBetween(planted, flowering), recorded, scenario))
  const flowering = addDays(bloom(field.planting, field.flowering), planting)
  const neighborFlowering = addDays(bloom(field.neighborPlanting, field.neighborFlowering), neighborPlanting)
  const days = Math.abs(daysBetween(flowering, neighborFlowering))
  return { flowering, neighborFlowering, days, meters, risk: riskOf(days, meters) }
}

/** Geseran tanam terkecil, mulai `earliest`, yang membuat risikonya rendah. */
export function saferPlanting(field: Field, scenario: Scenario, recorded: Temps, earliest: number) {
  for (let step = 1; step <= 21; step++)
    for (const planting of [step, -step])
      if (planting >= earliest && simulate(field, { ...scenario, planting }, recorded).risk === 'rendah') return planting
}
