import { memo } from 'react'
import { Card } from '@/components/ui/card'
import { RoundCheckbox } from '@/components/ui/round-checkbox'
import { actionFor, byUrgency, riskColor } from '@/lib/fields'
import type { Done, Field } from '@/lib/types'

/** Tindakan tiap petak, yang paling mendesak di atas. */
export function ActionList({ fields, done, onToggle }: { fields: Field[]; done: Done; onToggle: (plot: string) => void }) {
  return (
    <Card
      title="Yang perlu dilakukan"
      baseline
      className="px-[16px] pt-[12px] pb-[4px]"
      aside={
        <p aria-live="polite" className="text-xs text-(--ink-soft) tabular-nums">
          {fields.filter((f) => done[f.name]).length} dari {fields.length} selesai
        </p>
      }
    >
      <ul className="stagger mt-[2px] divide-y divide-black/8">
        {[...fields].sort(byUrgency).map((field) => (
          <ActionItem key={field.name} field={field} checked={field.name in done} onToggle={onToggle} />
        ))}
      </ul>
    </Card>
  )
}

const ActionItem = memo(function ActionItem({
  field,
  checked,
  onToggle,
}: {
  field: Field
  checked: boolean
  onToggle: (plot: string) => void
}) {
  return (
    <li>
      <label className="todo flex cursor-pointer touch-manipulation gap-[10px] py-[9px]">
        <RoundCheckbox checked={checked} onChange={() => onToggle(field.name)} />
        <span className="todo-text min-w-0 flex-1 text-[0.8125rem] leading-snug">
          <span className="flex flex-wrap items-baseline justify-between gap-x-[8px]">
            <span className="font-semibold">{field.name}</span>
            <span style={{ color: riskColor[field.risk] }} className="text-xs font-semibold">
              Risiko {field.risk}
            </span>
          </span>
          <span className="mt-[1px] block text-xs leading-snug text-pretty text-(--ink-soft)">{actionFor(field)}</span>
        </span>
      </label>
    </li>
  )
})
