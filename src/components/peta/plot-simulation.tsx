import { RefreshIcon } from '@/components/icons/line-icons'
import { PlantingSlider, riskBar } from '@/components/peta/planting-slider'
import { SafetyNote } from '@/components/peta/safety-note'
import { NumberField } from '@/components/ui/number-field'
import { Segmented } from '@/components/ui/segmented'
import { SmallButton } from '@/components/ui/small-button'
import { StepSlider } from '@/components/ui/step-slider'
import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { neighborSide, windFrequency } from '@/lib/fields'
import { REACH, saferPlanting, type NeighborScenario, type Scenario, simulate } from '@/lib/simulate'
import type { Field } from '@/lib/types'

const windSize = { sering: 1, kadang: 0.62, jarang: 0.28 }
/** Batas suhu yang bisa diketik. Di bawah 15 derajat jagung hampir tidak mengumpulkan panas. */
const COLDEST = 15
const HOTTEST = 45

/** Pengandaian yang bisa digeser, dipilih, atau diketik. Batang di tiap slider menunjukkan akibat semua nilainya. */
export function PlotSimulation({
  field,
  recorded,
  scenario,
  chosen,
  changed,
  onChoose,
  onChange,
  onReset,
}: {
  field: Field
  /** Keadaan yang tercatat sekarang. */
  recorded: Scenario
  scenario: Scenario
  /** Nomor tetangga yang diandaikan. */
  chosen: number
  changed: boolean
  onChoose: (index: number) => void
  onChange: (change: Partial<Scenario>) => void
  onReset: () => void
}) {
  const untilPlanting = daysBetween(new Date(), field.planting)
  const planted = untilPlanting <= 0
  // Yang belum ditanam tidak bisa dimajukan ke tanggal yang sudah lewat.
  const earliest = planted ? -REACH : -untilPlanting
  const riskIf = (change: Partial<Scenario>) => simulate(field, { ...scenario, ...change }, recorded).risk
  const { risk, safe, pairs } = simulate(field, scenario, recorded)
  const safer = safe ? undefined : saferPlanting(field, scenario, recorded, earliest)

  const neighbor = field.neighbors[chosen]
  const { meters, wind, planting: neighborShift } = scenario.neighbors[chosen]
  const withNeighbor = (change: Partial<NeighborScenario>): Partial<Scenario> => ({
    neighbors: scenario.neighbors.map((n, i) => (i === chosen ? { ...n, ...change } : n)),
  })
  // Tetangga lain yang menahan risikonya, apa pun yang diubah pada tetangga ini.
  const held = risk !== 'rendah' && pairs.find((pair, i) => i !== chosen && pair.risk === risk)

  /** Slider yang tiap nilainya menghasilkan perubahan `change`. */
  const slider = (value: number, change: (value: number) => Partial<Scenario>, min: number, count: number, step = 1) => ({
    min,
    step,
    value,
    bars: Array.from({ length: count }, (_, i) => riskBar(riskIf(change(min + i * step)))),
    onChange: (value: number) => onChange(change(value)),
  })
  // Slider suhu menggeser suhu terendah dan tertinggi bersama-sama.
  const { min, max } = scenario
  const warm = (shift: number) => {
    const by = Math.max(COLDEST, recorded.min + shift) - min
    return { min: min + by, max: Math.min(HOTTEST, max + by) }
  }
  const often = windFrequency(wind)

  return (
    <div className="grid gap-[14px]">
      <SafetyNote
        safe={safe}
        safer={safer === undefined ? undefined : addDays(field.planting, safer)}
        planted={planted}
        idle={changed ? undefined : 'Geser slider, atau pencet angkanya untuk mengisi sendiri.'}
        onTry={() => onChange({ planting: safer })}
      >
        {changed && <SmallButton label="Ulangi dari awal" icon={<RefreshIcon />} onClick={onReset} />}
      </SafetyNote>
      <PlantingSlider
        label="Tanam petakmu"
        from={field.planting}
        shift={scenario.planting}
        earliest={earliest}
        note={planted && `Sudah ditanam ${shortDate(field.planting)}. Ini untuk melihat andai tanggalnya lain.`}
        riskIf={(planting) => riskIf({ planting })}
        onChange={(planting) => onChange({ planting })}
      />
      <StepSlider
        label="Suhu harian"
        field={
          <span className="flex items-center gap-[6px]">
            <NumberField label="Suhu terendah" unit="°C" value={min} min={COLDEST} max={max} onChange={(min) => onChange({ min })} />
            <span aria-hidden>-</span>
            <NumberField label="Suhu tertinggi" unit="°C" value={max} min={min} max={HOTTEST} onChange={(max) => onChange({ max })} />
          </span>
        }
        spoken={`${min} sampai ${max} derajat, risiko ${risk}`}
        {...slider(min - recorded.min, warm, -3, 7)}
      />
      {field.neighbors.length > 1 && (
        <div>
          <Segmented
            label="Tetangga yang diandaikan"
            options={field.neighbors.map(neighborSide)}
            value={neighborSide(neighbor)}
            onChange={(side) => onChoose(field.neighbors.findIndex((n) => neighborSide(n) === side))}
          />
          {held && (
            <p className="map-label mt-[8px] text-pretty text-white/80">
              Mengubah tetangga ini saja tidak menurunkan risiko, karena {held.neighbor.name.toLowerCase()} juga berisiko {risk}.
            </p>
          )}
        </div>
      )}
      <PlantingSlider
        label="Tanam tetangga"
        from={neighbor.planting}
        shift={neighborShift}
        earliest={-REACH}
        note={!neighbor.confirmed && 'Tanggalnya masih perkiraan. Pastikan di tab Detail.'}
        riskIf={(planting) => riskIf(withNeighbor({ planting }))}
        onChange={(planting) => onChange(withNeighbor({ planting }))}
      />
      <StepSlider
        label="Jarak ke tetangga"
        field={
          <NumberField label="Jarak ke tetangga" unit="m" value={meters} min={0} max={2000} onChange={(meters) => onChange(withNeighbor({ meters }))} />
        }
        spoken={`${meters} meter, risiko ${risk}`}
        {...slider(meters, (meters) => withNeighbor({ meters }), 0, 41, 10)}
      />
      <StepSlider
        label="Angin dari arah tetangga"
        field={<NumberField label="Angin dari arah tetangga" unit="%" value={wind} min={0} max={100} onChange={(wind) => onChange(withNeighbor({ wind }))} />}
        note={`Angin ${often} datang dari sana. ${
          often === 'sering' && risk !== 'rendah' ? 'Dahulukan petak ini.' : 'Petak ini tidak perlu didahulukan.'
        } Tingkat risikonya tidak berubah karena angin.`}
        spoken={`${wind} persen waktu, ${often}`}
        min={0}
        step={10}
        value={wind}
        bars={Array.from({ length: 11 }, (_, i) => ({ size: windSize[windFrequency(i * 10)], color: 'var(--wind-bar)' }))}
        onChange={(wind) => onChange(withNeighbor({ wind }))}
      />
      <p className="map-label text-pretty text-white/80">
        Batang berwarna makin tinggi, risikonya makin tinggi. Batang biru makin tinggi, anginnya makin sering. Suhu dianggap sama setiap
        hari, jadi tanggal aslinya bisa bergeser.
      </p>
    </div>
  )
}
