import type { ReactNode } from 'react'
import { ChevronRightIcon } from '@/components/icons/line-icons'
import { PlotSteps } from '@/components/peta/plot-steps'
import { shortDateYear } from '@/lib/dates'
import { compare, distanceRisk, type Pair, riskLight, syncRisk } from '@/lib/fields'
import type { Temps } from '@/lib/simulate'
import type { Field, Risk } from '@/lib/types'

/** Langkah yang perlu dilakukan, alasan kelas risikonya, dan data petak. */
export function PlotDetail({
  field,
  temps,
  onConfirm,
  onOpenGraph,
}: {
  field: Field
  temps: Temps
  onConfirm: (neighbor: string, planting: Date) => void
  onOpenGraph: (name: string) => void
}) {
  const pairs = compare(field)
  return (
    <>
      <Section title="Yang perlu dilakukan">
        <PlotSteps field={field} temps={temps} onConfirm={onConfirm} />
      </Section>
      <Section title={`Kenapa risiko ${field.risk}`}>
        {pairs.map((pair, i) => (
          <NeighborFacts key={pair.neighbor.name} pair={pair} open={i === 0} />
        ))}
        <p className="map-label mt-[6px] text-pretty text-white/75">
          Risiko tiap tetangga diambil dari yang lebih rendah antara selisih bunga dan jarak.{' '}
          {pairs.length > 1 && 'Risiko petak mengikuti tetangga yang paling berisiko. '}
          Angin hanya menentukan petak mana yang didahulukan.
        </p>
      </Section>
      <Section title="Data petak">
        <dl className="divide-y divide-white/12">
          <Row label="Tanam petakmu" value={shortDateYear(field.planting)} />
          <Row label="Syarat kebun benih" value={pairs.every((pair) => pair.isolated) ? 'Terpenuhi' : 'Belum terpenuhi'} />
          <Row label="Suhu hari ini" value={`${temps.min}-${temps.max}°C`} />
        </dl>
      </Section>
      <button type="button" onClick={() => onOpenGraph(field.name)} className="sheet-button mt-[4px] w-full">
        Lihat relasi petak ini
      </button>
    </>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-[24px]">
    <h3 className="map-title mb-[6px] font-semibold tracking-[-0.015em]">{title}</h3>
    {children}
  </section>
)

/** Hitungan terhadap satu tetangga. `open` = langsung terbuka. */
const NeighborFacts = ({ pair: { neighbor, days, meters, plantingDays, risk }, open }: { pair: Pair; open: boolean }) => (
  <details open={open} className="neighbor-facts">
    <summary>
      <span className="min-w-0 flex-1 font-semibold">{neighbor.name}</span>
      <RiskWord risk={risk} />
      <ChevronRightIcon />
    </summary>
    <dl className="divide-y divide-white/12 pb-[4px]">
      <Row label={`Selisih bunga ${days} hari`} value={<RiskWord risk={syncRisk(days)} />} />
      <Row label={`Jarak ${meters} m`} value={<RiskWord risk={distanceRisk(meters)} />} />
      <Row label="Angin dari arahnya" value={`${Math.round(neighbor.windShare * 100)}% waktu`} />
      <Row label="Tanggal tanam" value={`${shortDateYear(neighbor.planting)}${neighbor.confirmed ? '' : ' (perkiraan)'}`} />
      <Row label="Beda tanam" value={`${plantingDays} hari`} />
    </dl>
  </details>
)

const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="map-text flex flex-wrap justify-between gap-x-[12px] py-[8px]">
    <dt className="text-white/80">{label}</dt>
    <dd className="font-medium tabular-nums">{value}</dd>
  </div>
)

const RiskWord = ({ risk }: { risk: Risk }) => <span style={{ color: riskLight[risk] }}>Risiko {risk}</span>
