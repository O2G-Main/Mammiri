import type { CSSProperties } from 'react'
import { KebunIcon, TetanggaIcon } from '@/components/icons/morph-icons'
import { CountUp } from '@/components/ui/count-up'
import { center, type Point, type relate, ZOOM } from '@/lib/geo'
import { cn } from '@/lib/utils'

const TILE = 256
const RATIO = 8 / 5
// Syarat Esri: sumber citra harus disebut di aplikasi. Belum ada tempatnya sejak baris di Dashboard dihapus.
const tileUrl = (x: number, y: number) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${ZOOM}/${y}/${x}`

/** Garis tertutup dengan sudut dibulatkan, hanya untuk tampilan. Jarak tetap dihitung dari titik aslinya. */
function roundedPath(points: Point[], radius = 16) {
  const toward = (p: Point, q: Point) => {
    const length = Math.hypot(q.x - p.x, q.y - p.y)
    const t = Math.min(radius, length / 2) / length
    return `${p.x + (q.x - p.x) * t} ${p.y + (q.y - p.y) * t}`
  }
  const corners = points.map((p, i) => {
    const [before, after] = [points.at(i - 1)!, points[(i + 1) % points.length]]
    return `${toward(p, before)}Q${p.x} ${p.y} ${toward(p, after)}`
  })
  return `M${corners.join('L')}Z`
}

/** Citra diteruskan ke bawah wadah sejauh ini (kali tinggi wadah), untuk alas teks di kartu. */
const BLEED = 0.75

/**
 * Citra satelit dengan batas petak sendiri dan kebun tetangga. Wadahnya harus berasio 8:5.
 * Petak selalu muat di dalam wadah, sedangkan citranya menembus ke bawah dan dipotong oleh kartu.
 * Garis petak ada di z-2, jadi overlay di z-1 menggelapkan citra tanpa menutupi petak.
 */
export function FieldMap({ own, neighbor, gap, meters }: ReturnType<typeof relate>) {
  const all = [...own, ...neighbor]
  const xs = all.map((p) => p.x)
  const ys = all.map((p) => p.y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // Ruang di sekeliling petak, lalu dilebarkan ke rasio wadah.
  const width = Math.max((right - left) * 1.3, (bottom - top) * 1.35 * RATIO)
  const height = width / RATIO
  const x0 = (left + right - width) / 2
  // Petak diturunkan sedikit dari tengah, tapi selalu menyisakan 7% di bawahnya.
  const spare = (height - (bottom - top)) / 2
  const y0 = (top + bottom - height) / 2 - Math.min(height * 0.1, spare - height * 0.07)

  // Batas area fokus dalam persen lapisan .map-focus, yang setinggi citra.
  const full = height * (1 + BLEED)
  const focus = {
    '--left': `${((left - x0) / width) * 100 - 2}%`,
    '--right': `${((right - x0) / width) * 100 + 2}%`,
    '--top': `${((top - y0) / full) * 100 - 2}%`,
    '--bottom': `${((bottom - y0) / full) * 100 + 1}%`,
    height: `${(1 + BLEED) * 100}%`,
  } as CSSProperties

  const tiles = []
  for (let ty = Math.floor(y0 / TILE); ty * TILE < y0 + height * (1 + BLEED); ty++)
    for (let tx = Math.floor(x0 / TILE); tx * TILE < x0 + width; tx++) tiles.push([tx, ty])

  // Koordinat dikurangi x0/y0: angka piksel dunia terlalu besar untuk presisi SVG.
  const local = (p: Point) => ({ x: p.x - x0, y: p.y - y0 })
  const at = (p: Point) => ({ left: `${(p.x / width) * 100}%`, top: `${(p.y / height) * 100}%` })
  const [ownShape, neighborShape] = [own, neighbor].map((ring) => roundedPath(ring.map(local)))
  const [from, to] = [local(gap.from), local(gap.to)]

  // Label jarak berdiri tegak lurus dari garisnya, selalu di sisi atas, supaya titiknya tidak tertutup.
  let side = { x: (from.y - to.y) / gap.length, y: (to.x - from.x) / gap.length }
  if (side.y > 0) side = { x: -side.x, y: -side.y }
  const shift = (unit: number) => `calc(-50% + ${unit.toFixed(3)} * (50% + 9px))`

  return (
    <div className="relative aspect-[8/5]" aria-hidden>
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full overflow-visible">
        {tiles.map(([tx, ty]) => (
          // Lebih 1 piksel supaya sambungan antar potongan citra tidak kelihatan.
          <image
            key={`${tx}/${ty}`}
            href={tileUrl(tx, ty)}
            x={tx * TILE - x0}
            y={ty * TILE - y0}
            width={TILE + 1}
            height={TILE + 1}
            // Tanpa sinyal, tampilkan warna dasar dan batas petak saja, bukan ikon gambar rusak.
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        ))}
      </svg>
      <div className="map-focus" style={focus} />
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 z-2 size-full">
        <g fill="none" strokeLinejoin="round">
          {/* Bayangan tipis supaya garis putihnya terbaca di tanah terang. */}
          <path d={ownShape} stroke="rgb(0 0 0 / 30%)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          <path d={neighborShape} stroke="rgb(0 0 0 / 35%)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          <path d={neighborShape} className="fill-white/10" stroke="white" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          <path d={ownShape} className="fill-(--plot-own)/25" stroke="white" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path
            d={`M${from.x} ${from.y}L${to.x} ${to.y}`}
            stroke="rgb(255 255 255 / 75%)"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
      <i className="map-mark icon-filled [--glass-color:#2f7d2a]" style={at(local(center(own)))}>
        <KebunIcon />
      </i>
      <i className="map-mark icon-filled [--glass-color:#0a2a1c]" style={at(local(center(neighbor)))}>
        <TetanggaIcon />
      </i>
      {/* Titik hijau di petak sendiri, titik putih di kebun tetangga. */}
      <i className="map-node bg-(--plot-own)" style={at(from)} />
      <i className="map-node bg-white" style={at(to)} />
      <span
        className={cn(
          'absolute z-2 rounded-[7px] bg-white px-[7px] py-[2px] text-[min(0.6875rem,15px)] leading-snug font-semibold whitespace-nowrap text-(--ink)',
          // Ekor kecil hanya cocok kalau labelnya tepat di atas garis.
          side.y < -0.95 && 'map-label-tail',
        )}
        style={{ ...at({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }), transform: `translate(${shift(side.x)}, ${shift(side.y)})` }}
      >
        <CountUp text={`${meters} m`} />
      </span>
    </div>
  )
}
