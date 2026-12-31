import { useState } from 'react'
import { PlotDetail } from '@/components/peta/plot-detail'
import { PlotSimulation } from '@/components/peta/plot-simulation'
import { PlotSummary } from '@/components/peta/plot-summary'
import { RiskChip } from '@/components/risk-chip'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { CountUp } from '@/components/ui/count-up'
import { Segmented } from '@/components/ui/segmented'
import { daysBetween, shortDate } from '@/lib/dates'
import { compare } from '@/lib/fields'
import { asRecorded, simulate, type Temps } from '@/lib/simulate'
import type { Field } from '@/lib/types'

const tabs = ['Detail', 'Simulasi'] as const

/** Panel satu petak: ramalan bunganya, lalu detail dan rekomendasi, atau simulasi. */
export function PlotPanel({
  field,
  temps,
  from,
  onClose,
  onClosed,
  onConfirm,
  onOpenGraph,
}: {
  field: Field
  temps: Temps
  from: () => Element | null
  onClose: () => void
  onClosed: () => void
  /** Tanggal tanam satu tetangga petak ini sudah dipastikan. */
  onConfirm: (name: string, neighbor: string, planting: Date) => void
  onOpenGraph: (name: string) => void
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Detail')
  const [{ neighbor }] = compare(field)
  const [recorded] = useState(() => asRecorded(field, temps))
  const [scenario, setScenario] = useState(recorded)
  const simulating = tab === 'Simulasi'
  // Nomor tetangga yang sedang diandaikan. Di tab Detail selalu tetangga yang menentukan risikonya.
  const [chosen, setChosen] = useState(() => field.neighbors.indexOf(neighbor))
  const focus = simulating ? chosen : field.neighbors.indexOf(neighbor)
  // Di tab Detail selalu ramalan yang sebenarnya.
  const shown = simulate(field, simulating ? scenario : recorded, recorded)
  const pair = shown.pairs[focus]
  const changed = simulating && JSON.stringify(scenario) !== JSON.stringify(recorded)

  return (
    <BottomSheet
      from={from}
      title={field.name}
      aside={<RiskChip risk={shown.risk} className="shrink-0" />}
      onClose={onClose}
      onClosed={onClosed}
      summary={
        <PlotSummary
          caption={changed ? 'Andai begitu, berbunga' : 'Perkiraan berbunga'}
          // Di simulasi angkanya mengikuti jari, jadi tidak dihitung naik.
          date={simulating ? shortDate(shown.flowering) : <CountUp text={shortDate(shown.flowering)} />}
          detail={
            changed
              ? `Ramalan sekarang ${shortDate(field.flowering)}, risiko ${field.risk}`
              : simulating
                ? 'Sama dengan ramalan sekarang'
                : countdown(daysBetween(new Date(), field.flowering))
          }
          pair={pair}
          named={field.neighbors.length > 1}
        />
      }
    >
      {() => (
        <>
          <Segmented label="Isi panel" options={tabs} value={tab} onChange={setTab} />
          <div key={tab} className="tab-in pt-[14px]">
            {simulating ? (
              <PlotSimulation
                field={field}
                recorded={recorded}
                scenario={scenario}
                chosen={chosen}
                onChoose={setChosen}
                changed={changed}
                onChange={(change) => setScenario((s) => ({ ...s, ...change }))}
                onReset={() => setScenario(recorded)}
              />
            ) : (
              <PlotDetail
                field={field}
                temps={temps}
                onConfirm={(neighbor, planting) => {
                  onConfirm(field.name, neighbor, planting)
                  // Geserannya dihitung dari tanggal yang lama.
                  setScenario(recorded)
                }}
                onOpenGraph={onOpenGraph}
              />
            )}
          </div>
        </>
      )}
    </BottomSheet>
  )
}

const countdown = (days: number) => (days > 0 ? `${days} hari lagi` : days === 0 ? 'Hari ini' : `${-days} hari yang lalu`)
