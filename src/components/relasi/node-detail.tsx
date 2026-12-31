import type { ReactNode, Ref } from 'react'
import type { GraphNode } from '@/lib/context-graph'

/** Penjelasan titik yang dipencet dan asal datanya. */
export function NodeDetail({
  ref,
  node: { title, text, sources },
  children,
}: {
  ref: Ref<HTMLDivElement>
  node: GraphNode
  children?: ReactNode
}) {
  return (
    <div ref={ref} className="node-detail">
      <div aria-live="polite">
        <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em]">{title}</h2>
        <p className="mt-[2px] text-[0.8125rem] leading-snug text-pretty">{text}</p>
      </div>
      <h3 className="mt-[10px] text-xs font-medium">Asal data</h3>
      <ul className="mt-[4px] flex flex-wrap gap-[6px] text-xs text-(--ink-soft)">
        {sources.map((source) => (
          <li key={source} className="rounded-[8px] bg-black/4 px-[8px] py-[4px] leading-snug">
            {source}
          </li>
        ))}
      </ul>
      {children}
    </div>
  )
}
