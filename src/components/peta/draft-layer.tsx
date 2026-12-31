import { DistanceRulers } from '@/components/distance-rulers'
import { PlotMark, PlotShapes } from '@/components/plot-shapes'
import { type Draft, ringsOf } from '@/lib/draw'
import { compare } from '@/lib/fields'
import { center, type Point } from '@/lib/geo'
import { type MapView, scaleOf, type Size } from '@/lib/map-view'
import type { Field } from '@/lib/types'

/** Petak yang sedang digambar: garis yang ditarik jari, batas yang sudah jadi, dan jaraknya ke tetangga. */
export function DraftLayer({ draft, field, view, size }: { draft: Draft; field?: Field; view: MapView; size: Size }) {
  const scale = scaleOf(view)
  // Titik dunia langsung ke piksel layar, jadi angkanya tetap kecil untuk SVG.
  const at = (p: Point): Point => ({ x: size.width / 2 + (p.x - view.x) * scale, y: size.height / 2 + (p.y - view.y) * scale })
  const { drawing, own, neighbors } = draft
  const line = drawing?.points.map(at) ?? []
  const loose = drawing?.loose && at(drawing.loose)
  const path = line.map((p) => `${p.x} ${p.y}`).join('L')
  const marks = [...(own ? [own] : []), ...neighbors].map((ring) => at(center(ring.points)))

  return (
    <>
      <svg className="absolute inset-0 size-full" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <PlotShapes active own={own?.points.map(at)} neighbors={neighbors.map((ring) => ring.points.map(at))} radius={3} />
        {line.length > 0 && (
          <g className={drawing!.neighbor ? 'stroke-white' : 'stroke-(--plot-own)'}>
            {line.length > 2 && <path d={`M${path}Z`} stroke="none" className="draw-fill" />}
            <path d={`M${path}`} stroke="rgb(0 0 0 / 35%)" strokeWidth="5" />
            <path d={`M${path}`} strokeWidth="2.5" />
            {loose && <path d={`M${line.at(-1)!.x} ${line.at(-1)!.y}L${loose.x} ${loose.y}`} strokeWidth="2.5" strokeDasharray="2 6" />}
          </g>
        )}
      </svg>
      {field && !drawing && (
        <DistanceRulers
          live
          places={compare(field).map((pair) => pair.place)}
          at={(p) => ({ translate: `${at(p).x}px ${at(p).y}px` })}
          size={(length) => `${length * scale}px`}
        />
      )}
      {marks.map((p, i) => (
        <PlotMark key={i} neighbor={!own || i > 0} active={!!own && i === 0} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} />
      ))}
      {!drawing && ringsOf(draft).flatMap((ring) => ring.points).map((p, i) => <Corner key={i} at={at(p)} />)}
      {line.map((p, i) => (
        // Titik pertama berdenyut begitu garisnya bisa disambungkan.
        <Corner key={i} at={p} ready={i === 0 && line.length > 2} />
      ))}
      {loose && <Corner at={loose} />}
    </>
  )
}

const Corner = ({ at, ready }: { at: Point; ready?: boolean }) => (
  <i className="draw-corner" data-ready={ready || undefined} style={{ transform: `translate(${at.x}px, ${at.y}px)` }} />
)
