/** Titik sudut petak: [lintang, bujur], berurutan mengelilingi petak. */
export type Polygon = [lat: number, lng: number][]
export type Point = { x: number; y: number }

/** Tingkat zoom citra. 18 = sekitar 0,6 m per piksel, cukup untuk petak yang berjarak sampai 1 km. */
export const ZOOM = 18
/** Lebar satu potongan citra, dalam piksel. */
export const TILE = 256
const WORLD = TILE * 2 ** ZOOM

const IMAGERY = 'World_Imagery'
export const ROADS = 'Reference/World_Transportation'
export const PLACES = 'Reference/World_Boundaries_and_Places'
/** Potongan peta Esri, bawaannya citra satelit. Sumbernya wajib disebut di aplikasi, lihat lib/map-layers. */
export const tileUrl = (zoom: number, x: number, y: number, service = IMAGERY) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/${zoom}/${y}/${x}`

/** Lintang bujur ke piksel dunia (Web Mercator), sama dengan kisi petak citra. */
export const project = ([lat, lng]: Polygon[number]): Point => ({
  x: ((lng + 180) / 360) * WORLD,
  y: ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * WORLD,
})

/** Kebalikan `project`. */
export const unproject = ({ x, y }: Point): Polygon[number] => [
  (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / WORLD))) * 180) / Math.PI,
  (x / WORLD) * 360 - 180,
]

export const center = (points: Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
})

/** Apakah titik berada di dalam batas petak. */
export const contains = (ring: Point[], p: Point) =>
  ring.reduce((inside, a, i) => {
    const b = ring.at(i - 1)!
    const crosses = a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    return crosses ? !inside : inside
  }, false)

const nearestOnEdge = (p: Point, a: Point, b: Point): Point => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return { x: a.x + t * dx, y: a.y + t * dy }
}

/** Jarak tepi ke tepi dan arah dari petak sendiri ke petak tetangga. Petaknya tidak boleh tumpang tindih. */
export function relate(own: Polygon, neighbor: Polygon) {
  const a = own.map(project)
  const b = neighbor.map(project)
  let gap = { from: a[0], to: b[0], length: Infinity }
  const scan = (points: Point[], ring: Point[], flip: boolean) => {
    for (const p of points)
      ring.forEach((end, i) => {
        const q = nearestOnEdge(p, ring.at(i - 1)!, end)
        const length = Math.hypot(p.x - q.x, p.y - q.y)
        if (length < gap.length) gap = { from: flip ? q : p, to: flip ? p : q, length }
      })
  }
  scan(a, b, false)
  scan(b, a, true)

  const metersPerPixel = (40075016.686 * Math.cos((own[0][0] * Math.PI) / 180)) / WORLD
  const [from, to] = [center(a), center(b)]
  return {
    own: a,
    neighbor: b,
    gap,
    meters: Math.round(gap.length * metersPerPixel),
    bearing: ((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360,
  }
}
