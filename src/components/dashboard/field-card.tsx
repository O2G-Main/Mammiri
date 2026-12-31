import { type CSSProperties, memo } from 'react'
import { FieldMap } from '@/components/field-map'
import { RiskChip } from '@/components/risk-chip'
import { CountUp } from '@/components/ui/count-up'
import { shortDate } from '@/lib/dates'
import { compare, neighborSide } from '@/lib/fields'
import { reveal } from '@/lib/reveal'
import type { Field } from '@/lib/types'

/** Peta satu petak dengan label risiko dan perkiraan berbunganya. `order` menunda kemunculannya. */
export const FieldCard = memo(function FieldCard({ field, order }: { field: Field; order: number }) {
  const pairs = compare(field)
  const { neighbor, days, meters } = pairs[0]
  return (
    <li
      ref={reveal}
      data-dark
      style={{ '--in-delay': `${order * 90}ms` } as CSSProperties}
      className="reveal relative isolate flex flex-col w-[clamp(15rem,68vw,18rem)] max-w-full shrink-0 overflow-hidden rounded-[22px] bg-(--map-empty) shadow-(--shadow-card)"
    >
      <FieldMap pairs={pairs} />
      <RiskChip risk={field.risk} className="absolute top-[10px] right-[10px] z-2" />
      <div className="map-caption grow px-[14px] pt-[9px] pb-[14px] text-white">
        <h3 className="text-[0.9375rem] leading-snug font-semibold tracking-[-0.01em]">{field.name}</h3>
        <p className="mt-[3px] text-[0.8125rem] leading-snug text-pretty text-white/85">
          <span className="sr-only">Jarak ke {neighbor.name.toLowerCase()} {meters} meter. </span>
          Berbunga <CountUp text={shortDate(field.flowering)} />, selisih <CountUp text={`${days} hari`} /> dengan tetangga{' '}
          {pairs.length > 1 && 'paling berisiko '}di {neighborSide(neighbor).toLowerCase()}.
        </p>
      </div>
    </li>
  )
})
