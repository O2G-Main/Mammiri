import { type CSSProperties, memo, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { ArrowUpRightIcon } from '@/components/icons/line-icons'
import { RiskChip } from '@/components/risk-chip'
import { CountUp } from '@/components/ui/count-up'
import { shortDate } from '@/lib/dates'
import { dragScroll } from '@/lib/drag-scroll'
import { compare, neighborSide } from '@/lib/fields'
import { isCalm, reveal } from '@/lib/reveal'
import type { Field } from '@/lib/types'

/**
 * Kartu petak di bawah peta. Kartu yang berhenti di tengah jadi petak yang dipilih, begitu juga sebaliknya.
 * Memencet kartunya membuka panel petak itu.
 */
export const PlotList = memo(function PlotList({
  fields,
  selected,
  onSelect,
  onOpen,
  onOpenGraph,
}: {
  fields: Field[]
  selected: string
  onSelect: (name: string) => void
  onOpen: (name: string) => void
  onOpenGraph: (name: string) => void
}) {
  const ref = useRef<HTMLUListElement>(null)
  const settle = useRef(0)
  const index = fields.findIndex((f) => f.name === selected)

  const bring = (behavior: ScrollBehavior) => {
    const list = ref.current!
    if (middleCard(list) === index) return
    const [first, card] = [list.children[0] as HTMLElement, list.children[index] as HTMLElement]
    list.scrollTo({ left: card.offsetLeft - first.offsetLeft, behavior })
  }
  // Dipilih lewat peta: kartunya menyusul ke tengah.
  useLayoutEffect(() => bring(isCalm() ? 'instant' : 'smooth'), [index])
  // HP diputar menggeser daftarnya sendiri. Itu bukan pilihan pengguna, jadi kartunya dikembalikan.
  const resized = useEffectEvent(() => {
    clearTimeout(settle.current)
    bring('instant')
  })
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => resized())
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <ul
      ref={ref}
      aria-label="Daftar petak"
      onMouseDown={dragScroll}
      onScroll={() => {
        // Ditunggu sampai berhenti, jadi kartu yang hanya dilewati tidak ikut terpilih.
        clearTimeout(settle.current)
        settle.current = window.setTimeout(() => {
          const middle = ref.current ? middleCard(ref.current) : index
          if (middle !== index) onSelect(fields[middle].name)
        }, 120)
      }}
      className="plot-list swipe-row swipe-snap"
    >
      {fields.map((field, i) => (
        <PlotCard key={field.name} field={field} active={i === index} order={i} onOpen={onOpen} onOpenGraph={onOpenGraph} />
      ))}
    </ul>
  )
})

/** Nomor kartu yang paling dekat ke tengah daftar. */
function middleCard(list: HTMLElement) {
  const cards = [...list.children] as HTMLElement[]
  const gaps = cards.map((card) => Math.abs(card.offsetLeft - cards[0].offsetLeft - list.scrollLeft))
  return gaps.indexOf(Math.min(...gaps))
}

function PlotCard({
  field,
  active,
  order,
  onOpen,
  onOpenGraph,
}: {
  field: Field
  active: boolean
  order: number
  onOpen: (name: string) => void
  onOpenGraph: (name: string) => void
}) {
  const [{ neighbor, days, meters }] = compare(field)
  const count = field.neighbors.length
  const facts = [
    ['Berbunga', shortDate(field.flowering)],
    ['Selisih bunga', `${days} hari`],
    ['Jarak', `${meters} m`],
  ]
  return (
    <li
      ref={reveal}
      data-active={active || undefined}
      style={{ '--in-delay': `${200 + order * 90}ms` } as CSSProperties}
      className="plot-card glass-night reveal"
    >
      <div className="flex items-start gap-[8px]">
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-[8px] gap-y-[4px]">
          <h2 className="map-title font-semibold tracking-[-0.015em]">
            {/* Seluruh kartu bisa dipencet lewat lapisan ::after tombol ini. */}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-current={active}
              onClick={() => onOpen(field.name)}
              className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-white"
            >
              {field.name}
            </button>
          </h2>
          <RiskChip risk={field.risk} className="shrink-0" />
        </div>
        <button
          type="button"
          aria-label={`Lihat relasi ${field.name}`}
          onClick={() => onOpenGraph(field.name)}
          className="relative z-1 -my-[9px] -mr-[10px] grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ArrowUpRightIcon />
        </button>
      </div>
      <p className="map-text text-white/90">
        {count > 1
          ? `${count} tetangga, paling rawan di ${neighborSide(neighbor).toLowerCase()}`
          : `${neighbor.name}, ${neighbor.confirmed ? 'sudah dipastikan' : 'masih perkiraan'}`}
      </p>
      <dl className="mt-[10px] grid grid-cols-3 items-end gap-x-[10px] border-t border-white/15 pt-[10px]">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="map-label text-white/90">{label}</dt>
            <dd className="map-value font-medium tabular-nums">
              <CountUp text={value} />
            </dd>
          </div>
        ))}
      </dl>
    </li>
  )
}
