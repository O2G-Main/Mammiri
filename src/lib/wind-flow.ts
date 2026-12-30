import type { Point } from '@/lib/geo'
import { type MapView, scaleOf, type Size } from '@/lib/map-view'
import type { WindField } from '@/lib/wind'

type Line = {
  head: Point
  /** Jejak di piksel dunia, terbaru di depan, jadi garisnya ikut saat peta digeser atau dizoom. */
  trail: Point[]
  /** Milidetik sampai kepalanya berhenti. */
  life: number
  /** Skala peta saat garisnya lahir. */
  scale: number
}

const POINTS = 14
/** Jarak waktu antar titik jejak, milidetik. */
const EVERY = 80
/** Satu garis untuk setiap petak layar seluas ini (piksel persegi). */
const ROOM = 520
const MOST = 1400

/** Piksel layar per detik. Dilandaikan supaya angin pelan tetap terlihat bergerak dan angin kencang tetap terikuti. */
const pace = (metersPerSecond: number) => 16 + 18 * metersPerSecond ** 0.7

/** Garis-garis putih yang hanyut mengikuti angin. Panjang dan lajunya mengikuti kecepatan di tempat itu. */
export function createFlow() {
  let lines: Line[] = []
  let sinceTrail = 0

  const born = (view: MapView, size: Size): Line => {
    const scale = scaleOf(view)
    const head = {
      x: view.x + ((Math.random() - 0.5) * size.width) / scale,
      y: view.y + ((Math.random() - 0.5) * size.height) / scale,
    }
    return { head, trail: [head], life: 800 + Math.random() * 3200, scale }
  }

  const step = (elapsed: number, field: WindField, view: MapView, size: Size) => {
    const scale = scaleOf(view)
    const [halfWidth, halfHeight] = [size.width / 2 / scale + 40 / scale, size.height / 2 / scale + 40 / scale]
    const count = Math.min(MOST, Math.round((size.width * size.height) / ROOM))
    lines.length = Math.min(lines.length, count)
    while (lines.length < count) lines.push(born(view, size))

    sinceTrail += elapsed
    const mark = sinceTrail >= EVERY
    if (mark) sinceTrail %= EVERY

    lines = lines.map((line) => {
      const { head, trail } = line
      const gone = Math.abs(head.x - view.x) > halfWidth || Math.abs(head.y - view.y) > halfHeight
      // Tanpa ini garisnya menggerombol di tengah setiap kali peta dijauhkan.
      const zoomed = Math.abs(Math.log2(scale / line.scale)) > 0.3
      // Setelah umurnya habis kepalanya diam dan jejaknya menyusul, jadi garisnya memendek dulu sebelum hilang.
      if (gone || zoomed || line.life < -POINTS * EVERY) return born(view, size)
      line.life -= elapsed
      if (line.life > 0) {
        const wind = field.at(head)
        const speed = Math.hypot(wind.x, wind.y)
        const distance = speed && (pace(speed) * elapsed) / 1000 / scale / speed
        line.head = { x: head.x + wind.x * distance, y: head.y + wind.y * distance }
      }
      if (mark) {
        trail.unshift(line.head)
        trail.length = Math.min(trail.length, POINTS)
      }
      return line
    })
  }

  const draw = (canvas: HTMLCanvasElement, view: MapView, size: Size) => {
    const context = canvas.getContext('2d')!
    const scale = scaleOf(view)
    const density = canvas.width / size.width
    const place = (p: Point) =>
      [size.width / 2 + (p.x - view.x) * scale, size.height / 2 + (p.y - view.y) * scale] as const

    context.setTransform(density, 0, 0, density, 0, 0)
    context.clearRect(0, 0, size.width, size.height)
    context.strokeStyle = 'white'
    context.lineWidth = 1.5
    // Ruas yang sama tuanya digambar sekali jalan: hanya 14 goresan per frame, berapa pun garisnya.
    for (let i = 0; i < POINTS; i++) {
      context.globalAlpha = 0.95 * (1 - i / POINTS) ** 1.3
      context.beginPath()
      for (const { head, trail } of lines) {
        if (i >= trail.length) continue
        context.moveTo(...place(i ? trail[i - 1] : head))
        context.lineTo(...place(trail[i]))
      }
      context.stroke()
    }
  }

  return { step, draw }
}
