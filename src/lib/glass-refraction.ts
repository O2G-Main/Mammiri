// Diringkas dari github.com/deepraj21/opaline (MIT, lihat LICENSE-opaline di components/ui).
/**
 * Peta bias kaca. Cahaya ditelusuri lewat tepi kaca yang melengkung (hukum Snell), lalu hasilnya
 * disimpan sebagai gambar untuk <feDisplacementMap>, jadi isi di belakang elemen ikut membias
 * di tepinya. Hanya Chromium yang bisa memakai filter SVG di backdrop-filter.
 */
export type GlassMap = {
  key: string
  /** Gambar vektor geser: 128 = tidak bergeser. */
  url: string
  /** Nilai `scale` feDisplacementMap: 2 x geseran terjauh dalam px. */
  scale: number
  /** Gambar kilau di sepanjang tepi. */
  specular: string
}

/** Indeks bias kaca jendela. */
const IOR = 1.5
/** Tebal kaca dibanding lebar tepinya. */
const THICKNESS = 1.4
/** Arah datang cahaya untuk kilau: -60 derajat, dari kanan atas. */
const LIGHT = { x: Math.cos(-Math.PI / 3), y: Math.sin(-Math.PI / 3) }
const SAMPLES = 128
const MAX_SIZE = 480

/** Tinggi kaca di sepanjang tepi (0 = sisi luar, 1 = awal bagian datar). Bentuk squircle seperti Apple. */
const heightAt = (t: number) => Math.pow(1 - Math.pow(1 - t, 4), 0.25)
const slopeAt = (t: number) => {
  const a = Math.max(0, t - 1e-4)
  const b = Math.min(1, t + 1e-4)
  return (heightAt(b) - heightAt(a)) / (b - a)
}

/** Seberapa jauh (px) sinar bergeser di tiap titik tepi. */
function displacementProfile(bezel: number) {
  const thickness = bezel * THICKNESS
  return Array.from({ length: SAMPLES }, (_, i) => {
    const t = Math.max(i / (SAMPLES - 1), 1e-3)
    const incidence = Math.atan(slopeAt(t) * THICKNESS)
    return thickness * heightAt(t) * Math.tan(incidence - Math.asin(Math.sin(incidence) / IOR))
  })
}

type Size = { width: number; height: number; radius: number }
type Paint = (distance: number, nx: number, ny: number) => [r: number, g: number, b: number, a: number]

/** Mewarnai tiap piksel persegi bersudut bulat dari jaraknya ke tepi dan arah keluarnya. */
function paintRoundedRect({ width, height, radius }: Size, paint: Paint) {
  // Bidang besar digambar lebih kecil, feImage yang melebarkannya.
  const scale = Math.min(1, MAX_SIZE / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d')
  if (!context) return ''
  const image = context.createImageData(canvas.width, canvas.height)
  const [halfW, halfH, r] = [canvas.width / 2, canvas.height / 2, radius * scale]

  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++) {
      const px = x + 0.5 - halfW
      const py = y + 0.5 - halfH
      const qx = Math.abs(px) - (halfW - r)
      const qy = Math.abs(py) - (halfH - r)
      const corner = qx > 0 && qy > 0
      const length = corner ? Math.hypot(qx, qy) : Math.max(qx, qy)
      const nx = corner ? (qx / length) * Math.sign(px) : qx > qy ? Math.sign(px) : 0
      const ny = corner ? (qy / length) * Math.sign(py) : qx > qy ? 0 : Math.sign(py)
      image.data.set(paint((r - length) / scale, nx, ny), (y * canvas.width + x) * 4)
    }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

const cache = new Map<string, GlassMap>()

/** Peta bias dan kilau untuk satu ukuran elemen. `null` kalau kanvas tidak tersedia. */
export function createGlassMap(size: Size, shiny: boolean): GlassMap | null {
  const { width, height, radius } = size
  const key = [width, height, radius].map(Math.round).join('-') + (shiny ? '-kilau' : '')
  const cached = cache.get(key)
  if (cached) return cached

  const half = Math.min(width, height) / 2
  const bezel = Math.max(1, Math.min(half, Math.max(6, Math.min(half * 0.8, 40))))
  const profile = displacementProfile(bezel)
  const max = Math.max(...profile)

  const url = paintRoundedRect(size, (distance, nx, ny) => {
    if (distance <= 0 || distance >= bezel) return [128, 128, 128, 255]
    const x = (distance / bezel) * (SAMPLES - 1)
    const i = Math.floor(x)
    const next = Math.min(SAMPLES - 1, i + 1)
    const shift = (profile[i] + (profile[next] - profile[i]) * (x - i)) / max
    return [128 - nx * shift * 127, 128 - ny * shift * 127, 128, 255]
  })
  if (!url) return null

  // Paling terang di tepi yang menghadap cahaya dan di seberangnya.
  const specular = shiny
    ? paintRoundedRect(size, (distance, nx, ny) => {
        if (distance <= 0 || distance >= bezel) return [255, 255, 255, 0]
        const slope = slopeAt(Math.max(distance / bezel, 1e-3))
        const tilt = slope / Math.hypot(1, slope)
        const facing = Math.abs(nx * LIGHT.x + ny * LIGHT.y)
        return [255, 255, 255, Math.pow(facing, 3) * Math.pow(tilt, 0.6) * 255]
      })
    : ''

  if (cache.size > 16) cache.clear()
  const map = { key, url, scale: max * 2, specular }
  cache.set(key, map)
  return map
}

/** Selesai setelah gambar terurai dan sempat tergambar satu frame, jadi filternya tidak pernah kosong. */
export async function preloadImage(url: string) {
  const image = new Image()
  image.src = url
  await image.decode().catch(() => undefined)
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
}

let supported: boolean | undefined

/** Chromium bisa membiaskan latar. Browser lain memakai kaca buram biasa. */
export const supportsLiquidGlass = () =>
  (supported ??=
    /Chrome\/|Chromium\//.test(navigator.userAgent) &&
    !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent) &&
    !matchMedia('(prefers-reduced-transparency: reduce)').matches)
