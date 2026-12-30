import type { NodeView } from '@/components/relasi/describe-node'
import { Card } from '@/components/ui/card'
import type { Trace } from '@/lib/context-graph'

/** Penjelasan titik yang dipencet, dan berapa titik lain yang terhubung dengannya. */
export function NodeDetail({ view, trace: { toSources, steps } }: { view: NodeView; trace: Trace }) {
  // Yang pertama selalu titik yang dipencet sendiri.
  const others = [...steps.keys()].slice(1)
  const count = (kind: string) => others.filter((id) => id.startsWith(`${kind}:`)).length
  const uses = [
    [count('ramalan'), 'ramalan bunga'],
    [count('peringatan'), 'peringatan'],
  ].flatMap(([n, name]) => (n ? `${n} ${name}` : []))

  return (
    <Card title={view.title} aria-live="polite" className="graph-detail p-[16px]">
      <p className="mt-[4px] text-[0.8125rem] leading-snug text-pretty">{view.text}</p>
      <p className="mt-[8px] text-xs leading-snug text-(--ink-soft)">
        {toSources ? `Ditelusuri ke ${others.length} sumber.` : `Dipakai di ${uses.join(' dan ')}.`}
      </p>
    </Card>
  )
}
