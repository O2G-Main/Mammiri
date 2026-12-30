import { type ComponentType, memo, useState } from 'react'
import { ChevronRightIcon, FlowerIcon, PlantIcon, SunCloudIcon, WindIcon } from '@/components/icons/line-icons'
import { KebunIcon, TetanggaIcon } from '@/components/icons/morph-icons'
import { Card } from '@/components/ui/card'
import { CountUp } from '@/components/ui/count-up'
import { GraphNode } from '@/components/ui/graph-node'
import { GlassSelect } from '@/components/ui/glass-select'
import { TextButton } from '@/components/ui/text-button'
import { pickField, riskColor } from '@/lib/fields'
import { explainRisk, type Factor } from '@/lib/risk-reason'
import type { Field } from '@/lib/types'
import { cn } from '@/lib/utils'

type NodeSpec = { id: Factor; label: string; icon: ComponentType; x: number; y: number }

/** Letak titik dalam persen dari bidang graf. Baris atas meramal bunga, baris bawah menilai risiko. */
const nodes: NodeSpec[] = [
  { id: 'tanam', label: 'Tanam', icon: PlantIcon, x: 17, y: 29 },
  { id: 'bunga', label: 'Selisih bunga', icon: FlowerIcon, x: 50, y: 29 },
  { id: 'suhu', label: 'Suhu', icon: SunCloudIcon, x: 83, y: 29 },
  { id: 'jarak', label: 'Jarak', icon: TetanggaIcon, x: 17, y: 71 },
  { id: 'petak', label: 'Risiko', icon: KebunIcon, x: 50, y: 71 },
  { id: 'angin', label: 'Angin', icon: WindIcon, x: 83, y: 71 },
]

type Edge = [from: Factor, to: Factor]
/**
 * Ringkasan sambungan di TKT 3/Model/graf.py, arah panah dari sebab ke akibat. Dasarnya:
 * - tanam, suhu -> bunga: ramalan "dihitung_dari" petak (tanggal tanam) dan cuaca. Kumudini dkk. 2014; Liu dkk. 2025.
 * - bunga -> petak: selisih 3, 4-5, 6, dan lebih dari 7 hari. Della Porta dkk. 2008, dirangkum Hu dkk. 2022.
 * - jarak -> petak: batas 90 dan 276 m. Jin dkk. 2025.
 * - angin -> petak: "memakai_angin", hanya untuk urutan petak. Singh dkk. 2024.
 * Jarak tidak memengaruhi waktu berbunga, jadi keduanya tidak disambung.
 */
const edges: Edge[] = [
  ['jarak', 'petak'],
  ['bunga', 'petak'],
  ['tanam', 'bunga'],
  ['suhu', 'bunga'],
  ['angin', 'petak'],
]
/** Jalur dari tiap titik sampai ke risiko, digambar berurutan. */
const paths: Record<Factor, Edge[]> = {
  petak: [edges[0], edges[1]],
  jarak: [edges[0]],
  bunga: [edges[1]],
  tanam: [edges[2], edges[1]],
  suhu: [edges[3], edges[1]],
  angin: [edges[4]],
}
const line = (edge: Edge) => {
  const [from, to] = edge.map((id) => nodes.find((n) => n.id === id)!)
  return { x1: `${from.x}%`, y1: `${from.y}%`, x2: `${to.x}%`, y2: `${to.y}%` }
}

/** Alasan di balik kelas risiko satu petak, digambar sebagai context graph yang bisa dipencet. */
export const RiskReason = memo(function RiskReason({
  fields,
  tempMin,
  tempMax,
  onOpenGraph,
}: {
  fields: Field[]
  tempMin: number
  tempMax: number
  onOpenGraph: (plot: string) => void
}) {
  const [plot, setPlot] = useState(() => pickField(fields).name)
  const [active, setActive] = useState<Factor>('petak')
  const field = pickField(fields, plot)
  const factors = explainRisk(field, tempMin, tempMax)
  const path = paths[active]

  const choosePlot = (name: string) => {
    setPlot(name)
    setActive('petak')
  }

  return (
    <Card
      title="Kenapa berisiko?"
      className="p-[16px]"
      aside={<GlassSelect label="Pilih petak" value={plot} options={fields.map((f) => f.name)} onChange={choosePlot} />}
    >
      <div role="group" aria-label={`Alasan risiko ${plot}`} className="relative mx-auto mt-[4px] h-[clamp(248px,15.5rem,310px)] max-w-[420px]">
        <svg aria-hidden className="absolute inset-0 size-full" strokeLinecap="round">
          {edges.map((edge) => (
            <line
              key={edge.join()}
              {...line(edge)}
              className="reason-line"
              // Angin hanya mengurutkan petak, jadi garisnya putus-putus.
              strokeDasharray={edge[0] === 'angin' ? '2 6' : undefined}
            />
          ))}
          {path.map((edge, i) => (
            <line
              key={plot + active + edge.join()}
              {...line(edge)}
              pathLength={1}
              className="reason-path"
              // Titik petak menyalakan semua jalurnya sekaligus, titik lain berurutan.
              style={{ animationDelay: active === 'petak' ? undefined : `${i * 300}ms` }}
            />
          ))}
        </svg>
        {nodes.map((node) => {
          // Titik yang dilewati jalur ikut hijau, tepat saat garisnya sampai.
          const step = path.findIndex((edge) => edge.includes(node.id))
          return (
            <FactorNode
              key={node.id}
              {...node}
              value={factors[node.id].value}
              color={node.id === 'petak' ? riskColor[field.risk] : undefined}
              pressed={active === node.id}
              lit={step >= 0}
              litDelay={node.id === active || active === 'petak' ? 0 : step * 300 + 260}
              onSelect={setActive}
            />
          )
        })}
      </div>

      <p
        aria-live="polite"
        // Tinggi tiga baris disisakan supaya kartu tidak naik turun saat titik lain dipencet.
        className="mt-[10px] min-h-[calc(3lh+13px)] border-t border-black/10 pt-[12px] text-[0.8125rem] leading-snug text-pretty"
      >
        {factors[active].reason}
      </p>
      <TextButton onClick={() => onOpenGraph(plot)} className="-mb-[8px] ml-auto flex items-center gap-[2px] pl-[8px]">
        Lihat relasi lengkap
        <ChevronRightIcon />
      </TextButton>
    </Card>
  )
})

/** Satu titik yang bisa dipencet. Titik utama (`color` diisi) lebih besar dan berlabel risiko. */
const FactorNode = memo(function FactorNode({
  id,
  label,
  icon,
  x,
  y,
  value,
  color,
  pressed,
  lit,
  litDelay,
  onSelect,
}: NodeSpec & {
  value: string
  color?: string
  pressed: boolean
  lit: boolean
  litDelay: number
  onSelect: (id: Factor) => void
}) {
  return (
    <GraphNode
      x={x}
      y={y}
      icon={icon}
      pressed={pressed}
      lit={lit}
      litDelay={litDelay}
      inDelay={(x + y) * 3}
      bloom={!!color}
      className={color && 'reason-main icon-filled'}
      onSelect={() => onSelect(id)}
    >
      {color ? (
        <span
          style={{ background: color }}
          className="absolute top-full left-1/2 mt-[8px] -translate-x-1/2 rounded-full px-[10px] py-[3px] text-[min(0.6875rem,15px,5cqi)] leading-snug font-semibold whitespace-nowrap text-white"
        >
          {label} {value}
        </span>
      ) : (
        <span
          className={cn(
            'absolute left-1/2 -translate-x-1/2 text-center leading-tight whitespace-nowrap',
            y < 50 ? 'bottom-full mb-[6px]' : 'top-full mt-[6px]',
          )}
        >
          <span className="block text-[min(0.6875rem,14px,5.1cqi)] text-(--ink-soft)">{label}</span>
          <span className="block text-[min(0.8125rem,16px,6cqi)] font-semibold tabular-nums">
            <CountUp text={value} />
          </span>
        </span>
      )}
    </GraphNode>
  )
})
