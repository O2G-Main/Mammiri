import { type RefObject, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DraftLayer } from '@/components/peta/draft-layer'
import { GreennessFilter } from '@/components/peta/greenness-filter'
import { TileLayer } from '@/components/peta/tile-layer'
import { WindLayer } from '@/components/peta/wind-layer'
import { DistanceRulers } from '@/components/distance-rulers'
import { PlotMark, PlotShapes } from '@/components/plot-shapes'
import type { Draft } from '@/lib/draw'
import { center, contains, PLACES, type Point, project, relate, ROADS, ZOOM } from '@/lib/geo'
import type { MapLayer } from '@/lib/map-layers'
import { type Hold, type MapView, NEAR, scaleOf, type Size, useMapView } from '@/lib/map-view'
import type { Field } from '@/lib/types'
import { WIND_AREA, type WindField } from '@/lib/wind'

/** Batas petak dan tetangganya dalam piksel dunia. */
type Plot = { own: Point[]; neighbors: Point[][]; places: ReturnType<typeof relate>[] }

/** Di bawah zoom ini semua petak jatuh di satu titik, jadi cukup satu penanda kebun. */
const TOGETHER = 13

/**
 * Peta yang memenuhi wadahnya, dengan semua petak dan kebun tetangganya. Memencet petak memanggil
 * `onSelect`, dan setiap `selected` baru membuat peta meluncur ke petak itu.
 */
export function FarmMap({
  fields,
  layer,
  wind,
  selected,
  measuring,
  draft,
  draftField,
  adding,
  frame,
  windowRef,
  onSelect,
  onHold,
}: {
  fields: Field[]
  layer: MapLayer
  wind?: WindField
  selected: { name: string }
  /** Tampilkan jarak petak yang dipilih ke tetangganya. */
  measuring: boolean
  /** Petak yang sedang digambar. */
  draft?: Draft
  /** Hasil gambarnya, begitu ada batas yang jadi. */
  draftField?: Field
  /** Sentuhan berikutnya menaruh titik. */
  adding: boolean
  /** Titik yang ditampilkan selama menggambar. Setiap daftar baru membuat peta meluncur ke situ. */
  frame?: Point[]
  /** Bagian layar yang tidak tertutup bar dan kartu. Elemennya harus lebih dulu dari peta di halaman. */
  windowRef: RefObject<HTMLElement | null>
  onSelect: (name: string) => void
  onHold: (at: Point, scale: number) => Hold | undefined
}) {
  const ref = useRef<HTMLDivElement>(null)
  const plots = useMemo(() => fields.map(toPlot), [fields])
  // Tampilan awal. Petak yang bertambah atau berubah tidak membuat petanya mulai dari awal lagi.
  const [points] = useState(() => plots.flatMap(pointsOf))
  const drawing = !!draft
  const active = fields.findIndex((f) => f.name === selected.name)
  const target = useMemo(
    () => ({ selected, points: (drawing && frame) || pointsOf(plots[active]) }),
    [selected, plots, active, drawing, frame],
  )
  // Tombol yang memulainya hilang, jadi fokusnya pindah ke peta. Saat menaruh titik juga, supaya bisa dengan Enter.
  useLayoutEffect(() => {
    if (drawing) ref.current!.focus({ preventScroll: true })
  }, [drawing])
  useLayoutEffect(() => {
    if (adding) ref.current!.focus({ preventScroll: true })
  }, [adding])

  const { size, view } = useMapView({
    ref,
    windowRef,
    area: layer.wind && !drawing ? WIND_AREA : NEAR,
    points,
    target,
    onTap: (at, scale) => {
      // Penandanya kecil, jadi jari yang meleset sedikit tetap dihitung kena.
      const hit = plots.findIndex((p) =>
        [p.own, ...p.neighbors].some((ring) => {
          const middle = center(ring)
          return contains(ring, at) || Math.hypot(middle.x - at.x, middle.y - at.y) * scale < 24
        }),
      )
      if (hit >= 0) onSelect(fields[scale < 2 ** (TOGETHER - ZOOM) ? active : hit].name)
    },
    onHold,
  })

  return (
    <div
      ref={ref}
      role="application"
      tabIndex={0}
      aria-label={`Peta ${layer.name.toLowerCase()} ${fields.map((f) => f.name).join(', ')}. Geser dengan tombol panah, zoom dengan tombol tambah dan kurang.${adding ? ' Tekan Enter untuk menaruh titik di tengah layar.' : ''}`}
      data-drawing={adding || undefined}
      className="farm-map"
    >
      {size && view && (
        <>
          <GreennessFilter />
          <Imagery layer={layer} view={view} size={size} />
          {layer.wind && wind && <WindLayer field={wind} view={view} size={size} />}
          {layer.wind && view.zoom < TOGETHER && (
            <TileLayer service={PLACES} level={Math.floor(view.zoom)} view={view} size={size} />
          )}
          <Plots plots={plots} confirmed={fields.map((f) => f.neighbors.map((n) => !!n.confirmed))} active={active} dimmed={drawing} measuring={measuring} view={view} size={size} />
          {draft && <DraftLayer draft={draft} field={draftField} view={view} size={size} />}
        </>
      )}
    </div>
  )
}

const toPlot = ({ outline, neighbors }: Field): Plot => {
  const places = neighbors.map((n) => relate(outline, n.outline))
  return { own: outline.map(project), neighbors: places.map((place) => place.neighbor), places }
}

const pointsOf = (plot: Plot) => [plot.own, ...plot.neighbors].flat()

// Tingkat paling tajam yang gambarnya lengkap di sekitar kebun. Di atasnya gambar hanya diperbesar.
const SHARPEST = { imagery: 18, roads: 17 }

/** Dua tingkat yang lebih kasar ikut dipasang di bawahnya, jadi tidak ada petak kosong saat digeser atau dizoom. */
function Imagery({ layer, view, size }: { layer: MapLayer; view: MapView; size: Size }) {
  const level = Math.min(SHARPEST.imagery, Math.ceil(view.zoom))
  return (
    <>
      {[level - 3, level - 1, level].map((l) => (
        <TileLayer key={l} filter={layer.filter} level={l} view={view} size={size} />
      ))}
      {layer.roads && <TileLayer service={ROADS} level={Math.min(SHARPEST.roads, level)} view={view} size={size} />}
    </>
  )
}

function Plots({
  plots,
  confirmed,
  active,
  dimmed,
  measuring,
  view,
  size,
}: {
  plots: Plot[]
  /** Tanggal tanamnya sudah dipastikan, seurutan dengan tetangga di `plots`. */
  confirmed: boolean[][]
  active: number
  /** Tidak ada yang menyala, supaya petak yang digambar lebih menonjol. */
  dimmed: boolean
  measuring: boolean
  view: MapView
  size: Size
}) {
  // Koordinat dihitung dari petak pertama: angka piksel dunia terlalu besar untuk presisi SVG.
  const { origin, shapes } = useMemo(() => {
    const origin = center(plots[0].own)
    const local = (p: Point) => ({ x: p.x - origin.x, y: p.y - origin.y })
    return { origin, shapes: plots.map((p) => ({ own: p.own.map(local), neighbors: p.neighbors.map((ring) => ring.map(local)) })) }
  }, [plots])

  const scale = scaleOf(view)
  const x = size.width / 2 - (view.x - origin.x) * scale
  const y = size.height / 2 - (view.y - origin.y) * scale
  const at = (ring: Point[]) => {
    const middle = center(ring)
    return { transform: `translate(${x + middle.x * scale}px, ${y + middle.y * scale}px)` }
  }

  if (view.zoom < TOGETHER) return <PlotMark style={at(shapes[active].own)} />
  return (
    <>
      <svg className="absolute inset-0 size-full">
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
          {shapes.map((shape, i) => (
            <PlotShapes key={i} {...shape} active={i === active && !dimmed} />
          ))}
        </g>
      </svg>
      <DistanceRulers
        key={active}
        places={plots[active].places}
        at={(p) => ({ translate: `${x + (p.x - origin.x) * scale}px ${y + (p.y - origin.y) * scale}px` })}
        size={(length) => `${length * scale}px`}
        shown={measuring}
      />
      {shapes.map(({ own, neighbors }, i) => (
        <div key={i}>
          {neighbors.map((ring, n) => (
            <PlotMark key={n} neighbor confirmed={confirmed[i][n]} style={at(ring)} />
          ))}
          <PlotMark active={i === active && !dimmed} style={at(own)} />
        </div>
      ))}
    </>
  )
}
