import { useRef, useState } from 'react'
import { AskFirstCard } from '@/components/relasi/ask-first-card'
import { ChangesCard } from '@/components/relasi/changes-card'
import { DecisionCard } from '@/components/relasi/decision-card'
import { ImpactCanvas } from '@/components/relasi/impact-canvas'
import { NodeDetail } from '@/components/relasi/node-detail'
import { PlantingDate } from '@/components/relasi/planting-date'
import { PlantingPicker } from '@/components/relasi/planting-picker'
import { Card } from '@/components/ui/card'
import { GlassSelect } from '@/components/ui/glass-select'
import { Page } from '@/components/ui/page'
import { changesBetween } from '@/lib/changes'
import { impactGraph } from '@/lib/context-graph'
import { needsReview } from '@/lib/decisions'
import { dragScroll } from '@/lib/drag-scroll'
import { pickField } from '@/lib/fields'
import { plantingOptions } from '@/lib/planting-options'
import { isCalm } from '@/lib/reveal'
import type { Temps } from '@/lib/simulate'
import type { Decision, Field } from '@/lib/types'

/** Context graph satu petak: kalau tanam tanggal ini, apa akibatnya sampai panen. */
export function Relasi({
  fields,
  plot,
  temps,
  decisions,
  onConfirmNeighbor,
  onDecide,
  onHarvest,
}: {
  fields: Field[]
  plot?: string
  temps: Temps
  /** Terbaru di atas. */
  decisions: Decision[]
  onConfirmNeighbor: (plot: string, neighbor: string, planting: Date) => void
  /** `planting` diisi kalau keputusannya mengganti tanggal tanam. */
  onDecide: (plot: string, choice: string, reason: string, planting?: Date) => void
  onHarvest: (plot: string, mixed?: boolean) => void
}) {
  const today = new Date()
  const [name, setName] = useState(() => pickField(fields, plot).name)
  const [kind, setKind] = useState('now')
  const [active, setActive] = useState('panen')
  // Petaknya sebelum tanggal tetangga terakhir dipastikan.
  const detail = useRef<HTMLDivElement>(null)
  const [before, setBefore] = useState<Field>()

  const field = pickField(fields, name)
  const options = plantingOptions(field, temps, today)
  const option = options.find((o) => o.kind === kind) ?? options[0]
  const graph = impactGraph(field, option)
  const node = graph.nodes.find(({ id }) => id === active) ?? graph.nodes[0]
  const changes = before ? changesBetween(before, field) : []
  const own = decisions.filter((decision) => decision.plot === name)

  const open = (next: string) => {
    setName(next)
    setKind('now')
    setActive('panen')
    setBefore(undefined)
  }
  const select = (id: string) => {
    setActive(id)
    // Penjelasannya bisa tertutup bottom bar. Digeser setelah isinya berganti.
    requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest', behavior: isCalm() ? 'instant' : 'smooth' }))
  }
  const confirm = (neighbor: string, planting: Date) => {
    setBefore(field)
    // Yang ikut berubah selalu dari tanggal yang tercatat, bukan dari pengandaian.
    setKind('now')
    onConfirmNeighbor(name, neighbor, planting)
  }

  return (
    <Page title="Relasi" aside={<GlassSelect label="Pilih petak" value={name} options={fields.map((f) => f.name)} onChange={open} />}>
      <div className="relasi-layout">
        <Card key={name} aria-label={`Alur dampak ${name}`} className="p-[16px]">
          <PlantingPicker field={field} options={options} option={option} today={today} onChoose={setKind} />
          <div className="impact-scroll" onMouseDown={dragScroll}>
            <ImpactCanvas
              graph={graph}
              risk={option.risk}
              safe={option.safe}
              scenario={`${option.kind}${option.planting}`}
              active={node.id}
              changed={kind === 'now' ? changes.map((change) => change.node) : []}
              onSelect={select}
            />
          </div>
          <NodeDetail ref={detail} node={node}>
            {node.neighbor && (
              <PlantingDate
                key={node.neighbor}
                neighbor={field.neighbors.find((n) => n.name === node.neighbor)!}
                today={today}
                onConfirm={confirm}
              />
            )}
          </NodeDetail>
        </Card>
        <div className="grid content-start gap-[16px]">
          {changes.length > 0 && <ChangesCard key={changes.map(({ to }) => to).join()} changes={changes} review={own.length > 0 && needsReview(own[0], field)} />}
          <AskFirstCard field={field} temps={temps} today={today} onConfirm={confirm} />
          <DecisionCard
            field={field}
            option={option}
            decisions={own}
            today={today}
            onDecide={(choice, reason, planting) => {
              setKind('now')
              setBefore(undefined)
              onDecide(name, choice, reason, planting)
            }}
            onHarvest={(mixed) => onHarvest(name, mixed)}
          />
        </div>
      </div>
    </Page>
  )
}
