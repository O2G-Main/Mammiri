import type { ReactNode } from 'react'
import { PlotSteps } from '@/components/peta/plot-steps'
import { compassName } from '@/lib/compass'
import { shortDateYear } from '@/lib/dates'
import { compare, distanceRisk, riskLight, syncRisk } from '@/lib/fields'
import type { Temps } from '@/lib/simulate'
import type { Field, Risk } from '@/lib/types'

/** Langkah yang perlu dilakukan, alasan kelas risikonya, dan data petak. */
export function PlotDetail({ field, temps, onOpenGraph }: { field: Field; temps: Temps; onOpenGraph: (name: string) => void }) {
  const { days, meters, bearing } = compare(field)
  return (
    <>
      <Section title="Yang perlu dilakukan">
        <PlotSteps field={field} temps={temps} />
      </Section>
      <Section title={`Kenapa risiko ${field.risk}`}>
        <dl className="divide-y divide-white/12">
          <Row label={`Selisih bunga ${days} hari`} value={<RiskWord risk={syncRisk(days)} />} />
          <Row label={`Jarak ${meters} m`} value={<RiskWord risk={distanceRisk(meters)} />} />
          <Row label="Angin dari arah tetangga" value={`${Math.round(field.windShare * 100)}% waktu`} />
        </dl>
        <p className="map-label mt-[6px] text-pretty text-white/75">
          Risiko diambil dari yang lebih rendah antara selisih bunga dan jarak. Angin hanya menentukan petak mana yang
          didahulukan.
        </p>
      </Section>
      <Section title="Data petak">
        <dl className="divide-y divide-white/12">
          <Row label="Tanam petakmu" value={shortDateYear(field.planting)} />
          <Row label="Tanam tetangga" value={shortDateYear(field.neighborPlanting)} />
          <Row label="Letak tetangga" value={compassName(bearing)} />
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

const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="map-text flex flex-wrap justify-between gap-x-[12px] py-[8px]">
    <dt className="text-white/80">{label}</dt>
    <dd className="font-medium tabular-nums">{value}</dd>
  </div>
)

const RiskWord = ({ risk }: { risk: Risk }) => <span style={{ color: riskLight[risk] }}>Risiko {risk}</span>
