import { type CSSProperties, memo } from 'react'
import { CheckIcon } from '@/components/icons/line-icons'
import { KebunIcon, TetanggaIcon } from '@/components/icons/morph-icons'
import type { Point } from '@/lib/geo'
import { cn } from '@/lib/utils'

/** Garis tertutup dengan sudut dibulatkan, hanya untuk tampilan. Jarak tetap dihitung dari titik aslinya. */
function roundedPath(points: Point[], radius: number) {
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

/** Batas petak sendiri (garis penuh) dan kebun-kebun tetangganya (putus-putus). Taruh di dalam <svg>. `active` = petak menyala hijau. */
export const PlotShapes = memo(function PlotShapes({
  own,
  neighbors,
  active = false,
  radius = 16,
}: {
  /** Kosong kalau hanya tetangganya yang digambar. */
  own?: Point[]
  neighbors: Point[][]
  active?: boolean
  /** Bulatan sudutnya. */
  radius?: number
}) {
  const ownShape = own && roundedPath(own, radius)
  const neighborShape = neighbors.map((ring) => roundedPath(ring, radius)).join('')
  return (
    <g fill="none" strokeLinejoin="round">
      {/* Bayangan tipis supaya garis putihnya terbaca di tanah terang. */}
      <path d={ownShape} stroke="rgb(0 0 0 / 30%)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
      <path d={neighborShape} stroke="rgb(0 0 0 / 35%)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      {active && (
        <g className="plot-glow stroke-(--plot-own)">
          {/* Pendar dari beberapa garis tipis bertumpuk, jauh lebih ringan daripada filter blur. */}
          {[20, 15, 10, 6].map((width) => (
            <path key={width} d={ownShape} strokeWidth={width} strokeOpacity={0.13} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      )}
      <path
        d={neighborShape}
        className="fill-white/10"
        stroke="white"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={ownShape}
        className={cn('plot-line', active ? 'fill-(--plot-own)/35 stroke-(--plot-own)' : 'fill-(--plot-own)/25 stroke-white')}
        strokeWidth={active ? 2.5 : 1.5}
        vectorEffect="non-scaling-stroke"
      />
    </g>
  )
})

/** Penanda kaca di tengah petak: jagung untuk petak sendiri, orang untuk tetangga. `active` = lebih besar dan bercincin. */
export function PlotMark({
  neighbor = false,
  active = false,
  confirmed,
  style,
}: {
  neighbor?: boolean
  active?: boolean
  /** Lencana kecil: centang kalau tanggal tanamnya sudah dipastikan, tanda tanya kalau masih perkiraan. */
  confirmed?: boolean
  style: CSSProperties
}) {
  return (
    <i
      data-active={active || undefined}
      className={cn('map-mark icon-filled', neighbor ? '[--glass-color:#0a2a1c]' : '[--glass-color:#2f7d2a]')}
      style={style}
    >
      {neighbor ? <TetanggaIcon /> : <KebunIcon />}
      {confirmed !== undefined && (
        <b className="map-mark-badge" data-confirmed={confirmed || undefined}>
          {confirmed ? <CheckIcon /> : '?'}
        </b>
      )}
    </i>
  )
}
