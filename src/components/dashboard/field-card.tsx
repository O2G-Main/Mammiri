import { type CSSProperties, memo } from 'react'
import { FieldMap } from '@/components/field-map'
import { RiskChip } from '@/components/risk-chip'
import { CountUp } from '@/components/ui/count-up'
import { compassName } from '@/lib/compass'
import { shortDate } from '@/lib/dates'
import { compare } from '@/lib/fields'
import { reveal } from '@/lib/reveal'
import type { Field } from '@/lib/types'

/** Peta satu petak dengan label risiko dan perkiraan berbunganya. `order` menunda kemunculannya. */
export const FieldCard = memo(function FieldCard({ field, order }: { field: Field; order: number }) {
  const { days, ...relation } = compare(field)
  return (
    <li
      ref={reveal}
      data-dark
      style={{ '--in-delay': `${order * 90}ms` } as CSSProperties}
      className="reveal relative isolate w-[clamp(15rem,68vw,18rem)] max-w-full shrink-0 overflow-hidden rounded-[22px] bg-(--map-empty) shadow-(--shadow-card)"
    >
      <FieldMap {...relation} />
      <RiskChip risk={field.risk} className="absolute top-[10px] right-[10px] z-2" />
      <div className="map-caption px-[14px] pt-[9px] pb-[14px] text-white">
        <h3 className="text-[0.9375rem] leading-snug font-semibold tracking-[-0.01em]">{field.name}</h3>
        <p className="mt-[3px] text-[0.8125rem] leading-snug text-pretty text-white/85">
          <span className="sr-only">Jarak ke tetangga {relation.meters} meter. </span>
          Berbunga <CountUp text={shortDate(field.flowering)} />, selisih <CountUp text={`${days} hari`} /> dengan tetangga di{' '}
          {compassName(relation.bearing)}.
        </p>
      </div>
    </li>
  )
})
