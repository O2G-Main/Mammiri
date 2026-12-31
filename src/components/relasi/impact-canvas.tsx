import { type ComponentType, memo } from 'react'
import { AlertIcon, CheckIcon, EyeIcon, FlowerIcon, RulerIcon } from '@/components/icons/line-icons'
import { KebunIcon, TetanggaIcon } from '@/components/icons/morph-icons'
import { GraphNode } from '@/components/ui/graph-node'
import type { GraphEdge, GraphNode as Node, ImpactGraph } from '@/lib/context-graph'
import { riskColor } from '@/lib/fields'
import type { Risk } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Tinggi tiap baris dalam persen dari bidang graf: petak, tanam, berbunga, panen. */
const ROWS = [6.5, 32, 57.5, 83]
const BANDS = ['Tanam', 'Berbunga', 'Panen']
/** Garis berangkat dari bawah tulisan titiknya dan berhenti di atas titik berikutnya. */
const BELOW_LABEL = 14.8
const ABOVE_NODE = 6

/** Baris melengkung seperti riak dari petak: makin ke pinggir makin naik. */
const onArc = (x: number, row: number) => ROWS[0] + (ROWS[row] - ROWS[0]) * Math.sqrt(1 - ((x - 50) / 105) ** 2)
/** Titik petak lebih besar, jadi tulisannya lebih ke bawah. */
const MAIN_EXTRA = 2.4
const spread = (i: number, count: number) => 8 + ((i + 0.5) / count) * 84

type Point = { x: number; y: number }

/** Letak semua titik dalam persen. Syarat benih di tengah baris bunga, di antara para tetangga. */
function place(nodes: Node[]) {
  const places = new Map<string, Point>()
  for (const row of [0, 1, 2, 3] as const) {
    const line = nodes.filter((node) => node.row === row && node.kind !== 'syarat')
    if (row === 2) line.splice(Math.ceil(line.length / 2), 0, nodes.find((node) => node.kind === 'syarat')!)
    line.forEach(({ id }, i) => {
      const x = spread(i, line.length)
      places.set(id, { x, y: onArc(x, row) })
    })
  }
  return places
}

function curve(from: Point, to: Point) {
  const [top, bottom] = [from.y + BELOW_LABEL + (from.y === ROWS[0] ? MAIN_EXTRA : 0), to.y - ABOVE_NODE]
  const middle = (top + bottom) / 2
  return `M${from.x} ${top}C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${bottom}`
}

/** Riak dampak dari petak ke panen. Warna dan tebal garis mengikuti tingkat risiko. */
export function ImpactCanvas({
  graph: { nodes, edges },
  risk,
  safe,
  scenario,
  active,
  changed,
  onSelect,
}: {
  graph: ImpactGraph
  risk: Risk
  safe: boolean
  /** Berganti berarti pilihannya berganti, dan garisnya mengalir lagi dari atas. */
  scenario: string
  active: string
  /** Titik yang baru saja ikut berubah. */
  changed: string[]
  onSelect: (id: string) => void
}) {
  const places = place(nodes)
  const columns = nodes.filter((node) => node.row === 2).length
  return (
    <div
      role="group"
      aria-label="Alur dampak dari tanam sampai panen"
      className="impact @container"
      // Tetangga banyak: grafnya lebih lebar dari kartunya dan bisa digeser ke samping.
      style={{ minWidth: columns > 4 ? columns * 72 : undefined }}
    >
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="impact-lines">
        {BANDS.map((name, i) => (
          <ellipse key={name} className="impact-band" cx={50} cy={ROWS[0]} rx={105} ry={ROWS[i + 1] - ROWS[0]} />
        ))}
        <g key={scenario} className="impact-flow">
          {edges.map((edge) => (
            <Line key={edge.from + edge.to} edge={edge} d={curve(places.get(edge.from)!, places.get(edge.to)!)} />
          ))}
        </g>
      </svg>
      {BANDS.map((name, i) => (
        <span key={name} aria-hidden className="impact-time" style={{ top: `${onArc(3, i + 1)}%` }}>
          {name}
        </span>
      ))}
      {nodes.map((node) => (
        <ImpactNode
          key={node.id}
          {...places.get(node.id)!}
          node={node}
          icon={node.kind !== 'panen' ? icons[node.kind] : safe ? CheckIcon : risk === 'rendah' ? EyeIcon : AlertIcon}
          risk={node.kind === 'panen' ? risk : undefined}
          pressed={active === node.id}
          changed={changed.includes(node.id)}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}

const Line = ({ edge: { risk, met }, d }: { edge: GraphEdge; d: string }) => (
  <path d={d} className="impact-line" data-risk={risk} data-unmet={met === false || undefined} />
)

const icons: Record<Exclude<Node['kind'], 'panen'>, ComponentType> = {
  petak: KebunIcon,
  tetangga: TetanggaIcon,
  bunga: FlowerIcon,
  syarat: RulerIcon,
}

/** Satu titik. Panen (`risk` diisi) berwarna risikonya, petak sendiri hijau. */
const ImpactNode = memo(function ImpactNode({
  node: { id, kind, row, label, value, title },
  x,
  y,
  icon,
  risk,
  pressed,
  changed,
  onSelect,
}: Point & {
  node: Node
  icon: ComponentType
  risk?: Risk
  pressed: boolean
  changed: boolean
  onSelect: (id: string) => void
}) {
  const color = risk && riskColor[risk]
  return (
    <GraphNode
      x={x}
      y={y}
      icon={icon}
      pressed={pressed}
      lit={pressed}
      litDelay={0}
      inDelay={row * 140}
      bloom={kind === 'petak'}
      color={color}
      label={`${title}. ${label}, ${value}${changed ? '. Baru berubah' : ''}`}
      className={cn('impact-node', risk && 'risk-node', kind === 'petak' && 'icon-filled')}
      onSelect={() => onSelect(id)}
    >
      {changed && <i className="impact-changed" />}
      <span className="impact-label">
        {label}
        <b style={{ color }}>{value}</b>
      </span>
    </GraphNode>
  )
})
