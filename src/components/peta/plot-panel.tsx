import { useState } from 'react'
import { PlotDetail } from '@/components/peta/plot-detail'
import { PlotSimulation } from '@/components/peta/plot-simulation'
import { RiskChip } from '@/components/risk-chip'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { CountUp } from '@/components/ui/count-up'
import { Segmented } from '@/components/ui/segmented'
import { daysBetween, shortDate } from '@/lib/dates'
import { compare } from '@/lib/fields'
import { asRecorded, type Scenario, simulate, type Temps } from '@/lib/simulate'
import type { Field } from '@/lib/types'

const tabs = ['Detail', 'Simulasi'] as const

/** Panel satu petak: ramalan bunganya, lalu detail dan rekomendasi, atau simulasi. */
export function PlotPanel({
  field,
  temps,
  from,
  onClose,
  onClosed,
  onOpenGraph,
}: {
  field: Field
  temps: Temps
  from: () => Element | null
  onClose: () => void
  onClosed: () => void
  onOpenGraph: (name: string) => void
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Detail')
  const { meters, days } = compare(field)
  const [recorded] = useState(() => asRecorded(field, temps))
  const [scenario, setScenario] = useState(recorded)
  const simulating = tab === 'Simulasi'
  // Di tab Detail selalu ramalan yang sebenarnya.
  const shown = simulating ? simulate(field, scenario, recorded) : { ...field, days, meters }
  const changed = simulating && (Object.keys(recorded) as (keyof Scenario)[]).some((key) => scenario[key] !== recorded[key])

  return (
    <BottomSheet
      from={from}
      title={field.name}
      aside={<RiskChip risk={shown.risk} className="shrink-0" />}
      onClose={onClose}
      onClosed={onClosed}
      summary={
        <div className="px-(--sheet-pad) pb-[4px]">
          <div className="text-center">
            <p className="map-text text-white/85">{changed ? 'Andai begitu, berbunga' : 'Perkiraan berbunga'}</p>
            <p className="plot-date">
              {/* Di simulasi angkanya mengikuti jari, jadi tidak dihitung naik. */}
              {simulating ? shortDate(shown.flowering) : <CountUp text={shortDate(shown.flowering)} />}
            </p>
            <p className="map-text text-white/85 tabular-nums">
              {changed
                ? `Ramalan sekarang ${shortDate(field.flowering)}, risiko ${field.risk}`
                : simulating
                  ? 'Sama dengan ramalan sekarang'
                  : countdown(daysBetween(new Date(), field.flowering))}
            </p>
          </div>
          <dl className="mt-[10px] grid grid-cols-3 gap-x-[8px] text-center">
            {[
              ['Bunga tetangga', shortDate(shown.neighborFlowering)],
              ['Selisih bunga', `${shown.days} hari`],
              ['Jarak', `${shown.meters} m`],
            ].map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
                <dt className="map-label text-white/80">{label}</dt>
                <dd className="map-value font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      }
    >
      <Segmented label="Isi panel" options={tabs} value={tab} onChange={setTab} />
      <div key={tab} className="tab-in pt-[14px]">
        {simulating ? (
          <PlotSimulation
            field={field}
            recorded={recorded}
            scenario={scenario}
            changed={changed}
            onChange={(change) => setScenario((s) => ({ ...s, ...change }))}
            onReset={() => setScenario(recorded)}
          />
        ) : (
          <PlotDetail field={field} temps={temps} onOpenGraph={onOpenGraph} />
        )}
      </div>
    </BottomSheet>
  )
}

const countdown = (days: number) => (days > 0 ? `${days} hari lagi` : days === 0 ? 'Hari ini' : `${-days} hari yang lalu`)
