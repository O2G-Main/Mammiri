import { addDays, daysBetween } from '@/lib/dates'
import { byUrgency, judge } from '@/lib/fields'
import { relate } from '@/lib/geo'
import type { Field } from '@/lib/types'

export type Temps = { min: number; max: number }

/** Pengandaian untuk satu petak. */
export type Scenario = {
  /** Geser tanggal tanam petak sendiri, dalam hari. */
  planting: number
  /** Seurutan dengan `field.neighbors`. */
  neighbors: NeighborScenario[]
} & Temps

export type NeighborScenario = {
  /** Geser tanggal tanam tetangga, dalam hari. */
  planting: number
  meters: number
  /** Porsi waktu angin datang dari arah tetangga, persen. Tidak mengubah kelas risiko. */
  wind: number
}

/** Keadaan yang tercatat sekarang, titik awal semua pengandaian. */
export const asRecorded = (field: Field, { min, max }: Temps): Scenario => ({
  planting: 0,
  neighbors: field.neighbors.map((neighbor) => ({
    planting: 0,
    meters: relate(field.outline, neighbor.outline).meters,
    wind: Math.round(neighbor.windShare * 100),
  })),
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
  const move = (plot: { planting: Date; flowering: Date }, shift: number) => ({
    planting: addDays(plot.planting, shift),
    flowering: addDays(plot.planting, daysToBloom(daysBetween(plot.planting, plot.flowering), recorded, scenario) + shift),
  })
  const own = move(field, scenario.planting)
  /** Seurutan dengan `field.neighbors`. */
  const pairs = field.neighbors.map((neighbor, i) => {
    const { planting, meters, wind } = scenario.neighbors[i]
    return judge(own, { ...neighbor, ...move(neighbor, planting), windShare: wind / 100 }, meters)
  })
  const [{ risk }] = [...pairs].sort(byUrgency)
  /** Aman untuk kebun benih: risikonya rendah dan syarat isolasinya terpenuhi terhadap semua tetangga. */
  const safe = risk === 'rendah' && pairs.every((pair) => pair.isolated)
  return { flowering: own.flowering, pairs, risk, safe }
}

/** Sejauh mana tanggal tanam bisa digeser, hari. */
export const REACH = 60

/** Perkiraan tanggal tanam lewat satelit bisa meleset sebanyak ini, hari (proposal [10]). */
export const DATE_ERROR = 10

/** Tetap aman untuk benih walau tanggal tetangga yang belum dipastikan meleset `error` hari ke dua arah. */
export const staysSafe = (field: Field, scenario: Scenario, recorded: Temps, error: number) =>
  // Tiap tetangga dinilai sendiri, jadi cukup digeser bersamaan.
  [...new Set([0, -error, error])].every((miss) => {
    const neighbors = scenario.neighbors.map((n, i) =>
      field.neighbors[i].confirmed ? n : { ...n, planting: n.planting + miss },
    )
    return simulate(field, { ...scenario, neighbors }, recorded).safe
  })

/** Geseran tanam terkecil, mulai `earliest`, yang membuat petaknya aman untuk benih. */
export function saferPlanting(field: Field, scenario: Scenario, recorded: Temps, earliest: number, error = 0) {
  for (let step = 1; step <= REACH; step++)
    for (const planting of [step, -step])
      if (planting >= earliest && staysSafe(field, { ...scenario, planting }, recorded, error)) return planting
}
