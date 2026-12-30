import { memo, useCallback, useRef, useState } from 'react'
import { FieldCard } from '@/components/dashboard/field-card'
import { RiskFilter, type RiskChoice } from '@/components/dashboard/risk-filter'
import { TextButton } from '@/components/ui/text-button'
import { dragScroll } from '@/lib/drag-scroll'
import { reveal } from '@/lib/reveal'
import type { Field } from '@/lib/types'

/** Kartu petak yang bisa digeser dan disaring menurut risikonya. */
export const MyFields = memo(function MyFields({ fields, onSeeAll }: { fields: Field[]; onSeeAll: () => void }) {
  const [filter, setFilter] = useState<RiskChoice>('semua')
  const list = useRef<HTMLUListElement>(null)
  const shown = fields.filter((f) => filter === 'semua' || f.risk === filter)

  const choose = useCallback((next: RiskChoice) => {
    setFilter(next)
    list.current?.scrollTo({ left: 0 })
  }, [])

  return (
    <section aria-labelledby="my-fields" className="pt-[14px] text-(--ink)">
      <div ref={reveal} className="reveal flex items-center justify-between gap-[12px] pr-(--page-right) pl-(--page-left)">
        <h2 id="my-fields" className="text-lg font-semibold tracking-[-0.015em]">
          Kebun Saya
        </h2>
        <TextButton onClick={onSeeAll} className="-mr-[8px] px-[8px]">
          Lihat semua
        </TextButton>
      </div>

      <RiskFilter value={filter} onChange={choose} />

      {shown.length ? (
        <ul ref={list} tabIndex={0} aria-label="Daftar petak" onMouseDown={dragScroll} className="swipe-row swipe-snap -mt-[6px] -mb-[20px] gap-[12px] pt-[10px] pb-[32px]">
          {shown.map((field, i) => (
            <FieldCard key={field.name} field={field} order={i} />
          ))}
        </ul>
      ) : (
        <p className="px-(--page-left) py-[24px] text-[0.8125rem] text-(--ink-soft)">
          Tidak ada petak di kelas risiko ini.
        </p>
      )}
    </section>
  )
})
