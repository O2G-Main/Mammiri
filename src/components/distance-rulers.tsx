import type { CSSProperties } from 'react'
import { CountUp } from '@/components/ui/count-up'
import { ISOLATION } from '@/lib/fields'
import type { Point, relate } from '@/lib/geo'

type Place = Pick<ReturnType<typeof relate>, 'gap' | 'meters'>

/**
 * Garis penggaris dari petak ke tiap tetangga yang jaraknya kurang dari syarat kebun benih.
 * `at` dan `size` mengubah titik dan panjang di `places` jadi letak dan lebar di layar.
 */
export function DistanceRulers({
  places,
  at,
  size,
  shown = true,
  live = false,
}: {
  places: Place[]
  at: (point: Point) => CSSProperties
  size: (length: number) => string
  shown?: boolean
  /** Angkanya mengikuti jari, jadi tidak dihitung naik. */
  live?: boolean
}) {
  // Yang terdekat digambar terakhir, jadi angkanya paling atas kalau bertumpuk.
  const near = places.filter((place) => place.meters < ISOLATION.meters).sort((a, b) => b.meters - a.meters)
  return near.map((place, i) => {
    const { from, to, length } = place.gap
    const angle = `${Math.atan2(to.y - from.y, to.x - from.x)}rad`
    return (
      <div
        key={i}
        aria-hidden
        data-shown={shown || undefined}
        className="ruler"
        style={
          {
            ...at(from),
            width: size(length),
            rotate: angle,
            '--angle': angle,
          } as CSSProperties
        }
      >
        <i className="ruler-line" />
        <span className="ruler-label">
          {live ? `${place.meters} m` : <CountUp text={`${place.meters} m`} />}
        </span>
      </div>
    )
  })
}
