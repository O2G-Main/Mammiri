import { addDays } from '@/lib/dates'
import { asRecorded, DATE_ERROR, simulate, type Temps } from '@/lib/simulate'
import type { Field, Neighbor, Risk } from '@/lib/types'

/** Kelas risikonya, atau `aman` kalau syarat benihnya juga terpenuhi. */
export type Outcome = Risk | 'aman'
/** Kalau tetangga ternyata tanam antara `from` dan `to`, petaknya jadi `outcome`. */
export type Flip = { from: Date; to: Date; outcome: Outcome }

const outcomeOf = ({ risk, safe }: ReturnType<typeof simulate>): Outcome => (safe ? 'aman' : risk)

/** Tetangga yang tanggal tanamnya bisa mengubah risiko atau syarat benih petak, paling menentukan di atas. */
export function askFirst(field: Field, temps: Temps): { neighbor: Neighbor; flips: Flip[] }[] {
  const recorded = asRecorded(field, temps)
  const now = outcomeOf(simulate(field, recorded, temps))
  return field.neighbors
    .map((neighbor, i) => {
      const flips: Flip[] = []
      let days = 0
      let last = now
      for (let miss = -DATE_ERROR; !neighbor.confirmed && miss <= DATE_ERROR; miss++) {
        const neighbors = recorded.neighbors.map((n, k) => (k === i ? { ...n, planting: miss } : n))
        const outcome = outcomeOf(simulate(field, { ...recorded, neighbors }, temps))
        const date = addDays(neighbor.planting, miss)
        if (outcome !== now) {
          days++
          if (outcome === last) flips[flips.length - 1].to = date
          else flips.push({ from: date, to: date, outcome })
        }
        last = outcome
      }
      return { neighbor, flips, days }
    })
    .filter(({ days }) => days > 0)
    .sort((a, b) => b.days - a.days)
}
