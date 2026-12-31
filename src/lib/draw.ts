import { contains, metersPerPixel, type Point } from '@/lib/geo'

/** Batas yang digambar di peta, dalam piksel dunia. `shift` = tanggal tanamnya, dalam hari dari hari ini. */
export type Ring = { points: Point[]; shift: number }

/** Alat yang dipakai jari di peta selama menggambar. */
export type Tool = 'Tambah titik' | 'Geser titik' | 'Geser peta'

/** Petak yang sedang dicoba di peta dan belum disimpan. */
export type Draft = {
  /** Batas yang belum tersambung. Kosong sebelum jenis petaknya dipilih, dan setelah batasnya jadi. `loose` = ujung garis yang masih ditarik jari. */
  drawing?: Ring & { neighbor: boolean; loose?: Point }
  /** Kosong kalau yang ditambah hanya tetangga. */
  own?: Ring
  neighbors: Ring[]
  /** Kenapa gambar yang terakhir tidak bisa dipakai. */
  problem?: string
}

/** Tanggal tanam paling awal yang boleh dipilih, dalam hari dari hari ini. */
export const EARLIEST = { own: -60, neighbor: -120 }

/** Lebih kecil dari ini pasti salah gambar, meter persegi. */
const SMALLEST = 50

const turn = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
const crosses = (a: Point, b: Point, c: Point, d: Point) =>
  turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0

type Edge = [Point, Point]
const edgesOf = (ring: Point[]): Edge[] => ring.map((p, i) => [p, ring[(i + 1) % ring.length]])
const anyCross = (some: Edge[], others: Edge[]) => some.some(([a, b]) => others.some(([c, d]) => crosses(a, b, c, d)))

const overlaps = (a: Point[], b: Point[]) =>
  anyCross(edgesOf(a), edgesOf(b)) || contains(a, b[0]) || contains(b, a[0])

const areaOf = (ring: Point[]) => {
  const twice = edgesOf(ring).reduce((sum, [a, b]) => sum + a.x * b.y - b.x * a.y, 0)
  return (Math.abs(twice) / 2) * metersPerPixel(ring[0]) ** 2
}

const CROSSED = 'Garisnya menyilang. Taruh titiknya di tempat lain.'

function problemOf(ring: Point[], others: Point[][]) {
  if (anyCross(edgesOf(ring), edgesOf(ring))) return CROSSED
  if (areaOf(ring) < SMALLEST) return 'Petaknya terlalu kecil. Lebarkan lagi titiknya.'
  if (others.some((other) => overlaps(ring, other))) return 'Petaknya menimpa petak lain. Gambar di lahan sebelahnya.'
}

/** Semua batas yang sudah jadi. */
export const ringsOf = ({ own, neighbors }: Draft) => (own ? [own, ...neighbors] : neighbors)

const withRing = (draft: Draft, index: number, points: Point[]): Draft => {
  const rings = ringsOf(draft).map((ring, i) => (i === index ? { ...ring, points } : ring))
  return draft.own ? { ...draft, own: rings[0], neighbors: rings.slice(1) } : { ...draft, neighbors: rings }
}

/** Sambungkan titik terakhir ke titik pertama. `taken` = batas petak yang sudah tercatat. */
export function closeRing(draft: Draft, taken: Point[][]): Draft {
  const { neighbor, points, shift } = draft.drawing!
  const problem = problemOf(points, [...taken, ...ringsOf(draft).map((ring) => ring.points)])
  if (problem) return { ...draft, drawing: { neighbor, shift, points }, problem }
  const ring = { points, shift }
  return neighbor ? { neighbors: [...draft.neighbors, ring], own: draft.own } : { own: ring, neighbors: draft.neighbors }
}

export const undoPoint = (draft: Draft): Draft => ({
  ...draft,
  problem: undefined,
  drawing: { ...draft.drawing!, points: draft.drawing!.points.slice(0, -1) },
})

/** Nomor titik terdekat dalam jangkauan jari, atau -1. */
const nearest = (points: Point[], at: Point, reach: number) => {
  const gaps = points.map((p) => Math.hypot(p.x - at.x, p.y - at.y))
  const least = Math.min(...gaps)
  return least <= reach ? gaps.indexOf(least) : -1
}

/** Gambar yang baru saat jarinya sampai di `to`. `moved` = sudah bergeser, `done` = sudah dilepas. */
export type Drag = (to: Point, moved: boolean, done: boolean) => Draft

/**
 * Jari menyentuh peta di `at`. Selama menggambar, `tool` menentukan: menarik garis dari titik terakhir, atau menggeser titik.
 * Setelah batasnya jadi: menggeser titiknya, atau seluruh petaknya. Kosong = jarinya menggeser peta.
 */
export function startDrag(current: Draft, tool: Tool, at: Point, reach: number, taken: Point[][]): Drag | undefined {
  if (tool === 'Geser peta') return
  const draft = { ...current, problem: undefined }
  const follow = (p: Point, to: Point) => ({ x: p.x + to.x - at.x, y: p.y + to.y - at.y })
  const { drawing } = draft

  if (!drawing) {
    const rings = ringsOf(draft)
    const corners = rings.map((ring) => nearest(ring.points, at, reach))
    const corner = corners.findIndex((i) => i >= 0)
    const index = corner >= 0 ? corner : rings.findIndex((ring) => contains(ring.points, at))
    if (index < 0) return
    const others = [...taken, ...rings.filter((_, i) => i !== index).map((ring) => ring.points)]
    return (to, moved, done) => {
      if (!moved) return draft
      const points = rings[index].points.map((p, i) => (corner < 0 || i === corners[corner] ? follow(p, to) : p))
      const problem = problemOf(points, others)
      // Letak yang tidak bisa dipakai dikembalikan begitu dilepas.
      return done && problem ? { ...draft, problem } : { ...withRing(draft, index, points), problem }
    }
  }

  const { neighbor, points, shift } = drawing
  const hit = nearest(points, at, reach)
  if (tool === 'Geser titik') {
    if (hit < 0) return
    return (to, moved) =>
      moved ? { ...draft, drawing: { neighbor, shift, points: points.map((p, i) => (i === hit ? follow(p, to) : p)) } } : draft
  }

  // Titik pertama langsung ditaruh saat disentuh, jadi garisnya bisa ditarik dari situ.
  const from = points.length ? points : [at]
  return (to, moved, done) => {
    const still = { ...draft, drawing: { neighbor, shift, points: from } }
    if (!moved && (hit >= 0 || !points.length)) return done && hit === 0 && from.length > 2 ? closeRing(still, taken) : still
    if (!done) return { ...draft, drawing: { neighbor, shift, points: from, loose: to } }
    const end = nearest(from, to, reach)
    if (end === 0 && from.length > 2) return closeRing(still, taken)
    // Dilepas lagi di titik yang sudah ada: batal menambah.
    if (end >= 0) return still
    const line: Edge[] = [[from.at(-1)!, to]]
    if (anyCross(line, edgesOf(from).slice(0, -1))) return { ...still, problem: CROSSED }
    return { ...draft, drawing: { neighbor, shift, points: [...from, to] } }
  }
}
