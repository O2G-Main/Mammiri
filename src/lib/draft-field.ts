import { compassName } from '@/lib/compass'
import { addDays, daysBetween } from '@/lib/dates'
import type { Draft, Ring } from '@/lib/draw'
import { compare, ISOLATION } from '@/lib/fields'
import { center, type Point, type Polygon, project, relate, unproject } from '@/lib/geo'
import type { Field, HistoryEntry, Neighbor } from '@/lib/types'
import { bearing, windShareFrom } from '@/lib/wind-climate'

const middle = (outline: Polygon) => center(outline.map(project))
const outlineOf = (ring: Ring): Polygon => ring.points.map(unproject)

/** "Petak Timur", lalu "Petak Timur 2" kalau namanya sudah dipakai. */
const unused = (name: string, taken: { name: string }[]) => {
  let free = name
  for (let i = 2; taken.some((t) => t.name === free); i++) free = `${name} ${i}`
  return free
}

/** Yang jaraknya belum memenuhi syarat kebun benih. Kalau tidak ada, yang terdekat. */
function closest<T extends { outline: Polygon }>(outline: Polygon, items: T[]) {
  const near = items
    .map((item) => ({ item, meters: relate(outline, item.outline).meters }))
    .sort((a, b) => a.meters - b.meters)
  const inside = near.filter(({ meters }) => meters < ISOLATION.meters)
  return (inside.length ? inside : near.slice(0, 1)).map(({ item }) => item)
}

type Planted = Pick<Neighbor, 'planting' | 'flowering' | 'outline' | 'confirmed'>

/** Petak dengan tetangga tambahan. Nama dan porsi anginnya mengikuti arahnya dari petak ini. */
function attach(field: Field, added: Planted[]): Field {
  const from = middle(field.outline)
  const neighbors = [...field.neighbors]
  for (const { planting, flowering, outline, confirmed } of added) {
    const deg = bearing(from, middle(outline))
    const name = unused(`Tetangga ${compassName(deg)}`, neighbors)
    neighbors.push({ name, planting, confirmed, flowering, windShare: windShareFrom(deg, flowering), outline })
  }
  const next = { ...field, neighbors }
  return { ...next, risk: compare(next)[0].risk }
}

/** `days` = lama dari tanam sampai berbunga. */
const plant = (ring: Ring, today: Date, days: number): Planted => {
  const planting = addDays(today, ring.shift)
  return { planting, flowering: addDays(planting, days), outline: outlineOf(ring) }
}

/**
 * Petak hasil gambar, dengan aturan yang sama seperti petak lain. Tetangga yang digambar ada di urutan terakhir.
 * Tanpa petak sendiri di gambarnya, yang dipakai petak terdekat dari tetangga itu.
 * ponytail: lama berbunganya sama dengan petak terdekat. Ganti dengan ramalan model begitu servernya ada.
 */
export function draftField({ own, neighbors }: Draft, fields: Field[], today: Date): Field {
  const [near] = closest(outlineOf(own ?? neighbors[0]), fields)
  const days = daysBetween(near.planting, near.flowering)
  const drawn = neighbors.map((ring) => plant(ring, today, days))
  if (!own) return attach(near, drawn)

  const planted = plant(own, today, days)
  const farm = center(fields.map((f) => middle(f.outline)))
  const side = compassName(bearing(farm, center(own.points))).replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
  const alone: Field = { name: unused(`Petak ${side}`, fields), risk: 'rendah', ...planted, neighbors: [] }
  // Kebun tetangga yang sudah tercatat ikut dihitung. Satu kebun bisa tercatat di dua petak.
  const known = [...new Map(fields.flatMap((f) => f.neighbors).map((n) => [n.outline, n])).values()]
  const beside = closest(planted.outline, [...known, ...drawn])
  return attach(alone, [...beside.filter((n) => !drawn.includes(n)), ...drawn])
}

/** Semua petak setelah gambarnya disimpan, dan kejadiannya untuk riwayat. `name` = petak yang ditampilkan sesudahnya. */
export function addDraft(draft: Draft, fields: Field[], today: Date) {
  const main = draftField(draft, fields, today)
  const drawn = draft.neighbors.length ? main.neighbors.slice(-draft.neighbors.length) : []
  const news: Omit<HistoryEntry, 'date'>[] = draft.own ? [{ plot: main.name, event: 'Petak ditambahkan' }] : []
  const next = fields.map((field) => {
    // Tetangga yang dekat dengan petak lain ikut dicatat di petak itu.
    const added = drawn.filter((n) => field.name === main.name || relate(field.outline, n.outline).meters < ISOLATION.meters)
    if (!added.length) return field
    const updated = attach(field, added)
    for (const { name } of updated.neighbors.slice(-added.length)) news.push({ plot: field.name, event: `${name} ditambahkan` })
    return updated
  })
  return { fields: draft.own ? [...next, main] : next, news, name: main.name }
}

/** Batas semua kebun yang sudah tercatat. */
export const takenBy = (fields: Field[]): Point[][] =>
  fields.flatMap((f) => [f.outline, ...f.neighbors.map((n) => n.outline)]).map((outline) => outline.map(project))
