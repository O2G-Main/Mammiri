import { useMemo, useState } from 'react'
import { describeNode } from '@/components/relasi/describe-node'
import { GraphCanvas } from '@/components/relasi/graph-canvas'
import { NodeDetail } from '@/components/relasi/node-detail'
import { Card } from '@/components/ui/card'
import { CountUp } from '@/components/ui/count-up'
import { Page } from '@/components/ui/page'
import { buildGraph, trace, warningId } from '@/lib/context-graph'
import { pickField } from '@/lib/fields'
import type { Field } from '@/lib/types'

/** Context graph lengkap: tiap peringatan bisa ditelusuri sampai data dan aturannya. */
export function Relasi({ fields, plot }: { fields: Field[]; plot?: string }) {
  const graph = useMemo(() => buildGraph(fields), [fields])
  const views = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, describeNode(n, fields.indexOf(n.field!), fields.length)])),
    [graph, fields],
  )
  const [active, setActive] = useState(() => warningId(pickField(fields, plot)))
  const traced = useMemo(() => trace(graph, active), [graph, active])

  return (
    <Page
      title="Relasi"
      aside={
        <p className="text-xs text-(--ink-soft) tabular-nums">
          <CountUp text={`${graph.nodes.length} titik, ${graph.edges.length} sambungan`} />
        </p>
      }
    >
      <div className="graph-layout">
        <Card aria-label="Context graph" className="px-[8px] py-[12px]">
          <GraphCanvas graph={graph} views={views} active={active} trace={traced} onSelect={setActive} />
        </Card>
        <NodeDetail view={views.get(active)!} trace={traced} />
      </div>
    </Page>
  )
}
