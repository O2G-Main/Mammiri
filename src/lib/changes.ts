import { shortDate } from '@/lib/dates'
import { compare, neighborSide } from '@/lib/fields'
import type { Field } from '@/lib/types'

/** Semua yang ikut berganti saat petak `before` jadi `after`, dari sebab ke akibat. `node` = titiknya di lib/context-graph. */
export function changesBetween(before: Field, after: Field) {
  const [old, now] = [before, after].map((field) => {
    const pairs = compare(field)
    return field.neighbors.map((neighbor) => pairs.find((pair) => pair.neighbor === neighbor)!)
  })
  const safety = (pairs: typeof now) => (pairs.every((pair) => pair.isolated) ? 'terpenuhi' : 'belum terpenuhi')
  return [
    { node: 'petak', name: 'Tanam petakmu', from: shortDate(before.planting), to: shortDate(after.planting) },
    ...now.flatMap(({ neighbor, days }, i) => {
      const past = old[i]
      const side = neighborSide(neighbor).toLowerCase()
      const [from, to] = [past.neighbor, neighbor].map((n) => shortDate(n.planting))
      // Tanggalnya tetap, tapi sekarang sudah ditanyakan.
      const settled = from === to && neighbor.confirmed && !past.neighbor.confirmed
      return [
        { node: `tetangga:${neighbor.name}`, name: `Tanam ${side}`, ...(settled ? { from: 'perkiraan', to: 'dipastikan' } : { from, to }) },
        { node: `bunga:${neighbor.name}`, name: `Selisih bunga ${side}`, from: `${past.days} hari`, to: `${days} hari` },
      ]
    }),
    { node: 'syarat', name: 'Syarat benih', from: safety(old), to: safety(now) },
    { node: 'panen', name: 'Risiko petak', from: before.risk, to: after.risk },
  ].filter(({ from, to }) => from !== to)
}
export type Change = ReturnType<typeof changesBetween>[number]
