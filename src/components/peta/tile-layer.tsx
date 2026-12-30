import { memo } from 'react'
import { TILE, tileUrl, ZOOM } from '@/lib/geo'
import { type MapView, scaleOf, type Size } from '@/lib/map-view'

/**
 * Potongan citra satu tingkat zoom yang terlihat di layar. Saat digeser hanya wadahnya yang
 * berpindah, jadi gambarnya tidak dilukis ulang.
 */
export function TileLayer({
  service,
  filter,
  level,
  view,
  size,
}: {
  service?: string
  filter?: string
  level: number
  view: MapView
  size: Size
}) {
  // Ukuran satu potongan dalam piksel dunia.
  const unit = TILE * 2 ** (ZOOM - level)
  const [halfWidth, halfHeight] = [size.width / 2 / scaleOf(view), size.height / 2 / scaleOf(view)]
  const [left, right] = [view.x - halfWidth, view.x + halfWidth].map((x) => Math.floor(x / unit))
  const [top, bottom] = [view.y - halfHeight, view.y + halfHeight].map((y) => Math.floor(y / unit))

  // Diukur dari potongan yang nomornya kelipatan 64: nomor aslinya terlalu besar untuk presisi CSS,
  // sedangkan titik acuan yang ikut bergerak membuat semua potongan digambar ulang.
  const [baseX, baseY] = [view.x, view.y].map((v) => Math.floor(v / unit / 64) * 64)
  const x = (view.x / unit - baseX) * TILE
  const y = (view.y / unit - baseY) * TILE

  const tiles = []
  for (let ty = top; ty <= bottom; ty++)
    for (let tx = left; tx <= right; tx++)
      tiles.push(
        <Tile
          key={`${tx}/${ty}`}
          src={tileUrl(level, tx, ty, service)}
          x={(tx - baseX) * TILE}
          y={(ty - baseY) * TILE}
          filter={filter}
        />,
      )

  return (
    <div
      className="absolute top-1/2 left-1/2 origin-top-left will-change-transform"
      style={{ transform: `scale(${2 ** (view.zoom - level)}) translate(${-x}px, ${-y}px)` }}
    >
      {tiles}
    </div>
  )
}

const Tile = memo(function Tile({
  src,
  x,
  y,
  filter,
}: {
  src: string
  x: number
  y: number
  /** Dipasang per potongan, jadi hasilnya ikut tersimpan dan tidak dihitung ulang saat peta digeser. */
  filter?: string
}) {
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      decoding="async"
      className="map-tile"
      style={{ left: x, top: y, filter }}
      // Selama belum termuat, atau tanpa sinyal, yang terlihat tingkat di bawahnya atau warna dasar.
      onLoad={(e) => e.currentTarget.setAttribute('data-loaded', '')}
    />
  )
})
