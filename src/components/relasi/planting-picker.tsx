import { ChoiceCards } from '@/components/ui/choice-cards'
import { shortDate } from '@/lib/dates'
import { riskColor } from '@/lib/fields'
import { explainOption, type PlantingOption } from '@/lib/planting-options'
import type { Field } from '@/lib/types'

/** Pilihan tanggal tanam yang dibandingkan, dan arti pilihan yang sedang dilihat. */
export function PlantingPicker({
  field,
  options,
  option,
  today,
  onChoose,
}: {
  field: Field
  options: PlantingOption[]
  option: PlantingOption
  today: Date
  onChoose: (kind: string) => void
}) {
  const planted = field.planting <= today
  const labels = { now: planted ? 'Sekarang' : 'Rencana', week: 'Mundur 7 hari', safe: 'Cukup aman', sure: 'Paling aman' }
  return (
    <>
      {options.length > 1 && (
        <ChoiceCards
          legend={planted ? 'Kalau ditanam tanggal lain?' : 'Mau tanam tanggal berapa?'}
          value={option.kind}
          choices={options.map(({ kind, planting, risk, safe }) => ({
            value: kind,
            label: labels[kind],
            detail: shortDate(planting),
            note: safe ? 'Aman' : `Risiko ${risk}`,
            color: riskColor[risk],
          }))}
          onChange={onChoose}
        />
      )}
      <p aria-live="polite" className="mt-[10px] min-h-[2lh] text-[0.8125rem] leading-snug text-pretty text-(--ink-soft)">
        {explainOption(option, field, options, today)}
      </p>
    </>
  )
}
