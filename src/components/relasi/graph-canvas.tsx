import { type CSSProperties, memo, useCallback, useMemo, useState } from 'react'
import type { NodeView } from '@/components/relasi/describe-node'
import { GraphNode } from '@/components/ui/graph-node'
import type { Graph, GraphEdge, Trace } from '@/lib/context-graph'
import { riskColor } from '@/lib/fields'
import type { Risk } from '@/lib/types'

/** Garis dan titik context graph. Titik `active` beserta jalur `trace`-nya menyala. */
export function GraphCanvas({
  graph,
  views,
  active,
  trace: { toSources, steps, path },
  onSelect,
}: {
  graph: Graph
  views: Map<string, NodeView>
  active: string
  trace: Trace
  onSelect: (id: string) => void
}) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  const stage = useCallback((element: HTMLDivElement) => {
    const observer = new ResizeObserver(([{ contentRect }]) => setSize(contentRect))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  // Bentuk garis hanya dihitung ulang saat ukuran layar berubah, tidak tiap titik dipencet.
  const curves = useMemo(
    () => new Map(size.width ? graph.edges.map((edge) => [edge, curve(edge, views, size.width, size.height)]) : []),
    [graph, views, size],
  )

  return (
    <div ref={stage} role="group" aria-label="Titik di context graph" className="@container relative mx-auto h-[clamp(520px,32.5rem,620px)] max-w-[480px]">
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
        {[...curves].map(([edge, d]) => (
          <path
            key={edge.from + edge.to}
            d={d}
            className="graph-line"
            // Angin hanya mengurutkan petak, sama dengan kartu di Dashboard.
            strokeDasharray={edge.relation === 'memakai_angin' ? '2 6' : undefined}
          />
        ))}
        {curves.size > 0 &&
          path.map(({ edge, step }) => (
            <path
              key={active + edge.from + edge.to}
              d={curves.get(edge)}
              pathLength={1}
              className="reason-path graph-path"
              style={{ '--dash-from': toSources ? 1 : -1, animationDelay: `${step * 300}ms` } as CSSProperties}
            />
          ))}
      </svg>
      {graph.nodes.map(({ id, kind, field }) => (
        <GraphNodeButton
          key={id}
          id={id}
          view={views.get(id)!}
          risk={kind === 'peringatan' ? field!.risk : undefined}
          pressed={active === id}
          step={steps.get(id)}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}

/** Garis melengkung antara dua titik, dalam piksel. */
function curve({ from, to, relation }: GraphEdge, views: Map<string, NodeView>, width: number, height: number) {
  const [x1, y1, x2, y2] = [from, to].flatMap((id) => {
    const { at } = views.get(id)!
    return [(at[0] / 100) * width, (at[1] / 100) * height]
  })
  // Garis dibelokkan supaya lewat di sela titik, tidak di baliknya.
  if (from.startsWith('ramalan:') && !to.startsWith('petak:')) {
    const [top, middle, bottom] = [0.57, 0.612, 0.654].map((y) => y * height)
    return `M${x1} ${y1}V${top}C${x1} ${middle} ${x2} ${middle} ${x2} ${bottom}V${y2}`
  }
  const [early, late] = relation === 'petak_benih' || relation === 'tetangga' ? [0.85, 0.9] : [0.5, 0.5]
  return `M${x1} ${y1}C${x1} ${y1 + (y2 - y1) * early} ${x2} ${y1 + (y2 - y1) * late} ${x2} ${y2}`
}

/** Satu titik. Peringatan (`risk` diisi) lebih besar dan berwarna risikonya. */
const GraphNodeButton = memo(function GraphNodeButton({
  id,
  view: { at, label, value, title, icon },
  risk,
  pressed,
  step,
  onSelect,
}: {
  id: string
  view: NodeView
  risk?: Risk
  pressed: boolean
  /** Jarak dari titik yang dipencet, kosong kalau tidak terhubung. */
  step?: number
  onSelect: (id: string) => void
}) {
  const color = risk && riskColor[risk]
  return (
    <GraphNode
      x={at[0]}
      y={at[1]}
      icon={icon}
      pressed={pressed}
      lit={step !== undefined}
      litDelay={step ? step * 300 - 40 : 0}
      inDelay={at[1] * 6}
      color={color}
      label={value ? `${title}, risiko ${value.toLowerCase()}` : title}
      className={risk ? 'graph-node graph-warning' : 'graph-node'}
      onSelect={() => onSelect(id)}
    >
      <span className="graph-label">
        {label}
        {value && <b style={{ color }}>{value}</b>}
      </span>
    </GraphNode>
  )
})
