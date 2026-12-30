import type { ReactNode } from 'react'
import { RefreshIcon, WandIcon } from '@/components/icons/line-icons'
import { DateField } from '@/components/ui/date-field'
import { NumberField } from '@/components/ui/number-field'
import { type Bar, StepSlider } from '@/components/ui/step-slider'
import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { riskLight, windFrequency } from '@/lib/fields'
import { saferPlanting, type Scenario, simulate } from '@/lib/simulate'
import type { Field, Risk } from '@/lib/types'

/** Tinggi batang ikut membedakan risiko, jadi tidak bergantung pada warnanya saja. */
const barSize: Record<Risk, number> = { tinggi: 1, sedang: 0.62, rendah: 0.28 }
const windSize = { sering: 1, kadang: 0.62, jarang: 0.28 }
/** Sejauh mana tanggal tanam bisa dipilih di kalender, hari. Slidernya cukup dua sampai tiga minggu. */
const REACH = 60
/** Batas suhu yang bisa diketik. Di bawah 15 derajat jagung hampir tidak mengumpulkan panas. */
const COLDEST = 15
const HOTTEST = 45

/** Pengandaian yang bisa digeser, dipilih, atau diketik. Batang di tiap slider menunjukkan akibat semua nilainya. */
export function PlotSimulation({
  field,
  recorded,
  scenario,
  changed,
  onChange,
  onReset,
}: {
  field: Field
  /** Keadaan yang tercatat sekarang. */
  recorded: Scenario
  scenario: Scenario
  changed: boolean
  onChange: (change: Partial<Scenario>) => void
  onReset: () => void
}) {
  const untilPlanting = daysBetween(new Date(), field.planting)
  const planted = untilPlanting <= 0
  // Yang belum ditanam tidak bisa dimajukan ke tanggal yang sudah lewat.
  const earliest = planted ? -REACH : -untilPlanting
  const riskIf = (change: Partial<Scenario>) => simulate(field, { ...scenario, ...change }, recorded).risk
  const risk = riskIf({})
  const safer = risk === 'rendah' ? undefined : saferPlanting(field, scenario, recorded, earliest)

  /** Slider yang tiap nilainya menghasilkan perubahan `change`. */
  const slider = (value: number, change: (value: number) => Partial<Scenario>, min: number, count: number, step = 1) => ({
    min,
    step,
    value,
    bars: Array.from({ length: count }, (_, i): Bar => {
      const risk = riskIf(change(min + i * step))
      return { size: barSize[risk], color: riskLight[risk] }
    }),
    onChange: (value: number) => onChange(change(value)),
  })
  const plantingSlider = (key: 'planting' | 'neighborPlanting', label: string, from: Date, earliest: number) => {
    const date = addDays(from, scenario[key])
    const min = Math.max(-14, earliest)
    return {
      label,
      spoken: `${shortDate(date)}, risiko ${risk}`,
      field: (
        <DateField
          label={label}
          value={date}
          min={addDays(from, earliest)}
          max={addDays(from, REACH)}
          legend="Warna titik: risiko kalau ditanam hari itu. Hijau rendah, kuning sedang, merah tinggi."
          mark={(date) => {
            const risk = riskIf({ [key]: daysBetween(from, date) })
            return { color: riskLight[risk], text: `risiko ${risk}` }
          }}
          onChange={(date) => onChange({ [key]: daysBetween(from, date) })}
        />
      ),
      ...slider(scenario[key], (value) => ({ [key]: value }), min, 22 - min),
    }
  }
  // Slider suhu menggeser suhu terendah dan tertinggi bersama-sama.
  const { min, max, meters, wind } = scenario
  const warm = (shift: number) => {
    const by = Math.max(COLDEST, recorded.min + shift) - min
    return { min: min + by, max: Math.min(HOTTEST, max + by) }
  }
  const often = windFrequency(wind)

  return (
    <div className="grid gap-[14px]">
      <div className="flex min-h-[44px] items-center gap-[12px]">
        <p role="status" className="map-text min-w-0 flex-1 text-pretty text-white/85">
          {risk === 'rendah'
            ? changed
              ? 'Risikonya rendah dengan pengandaian ini.'
              : 'Geser slider, atau pencet angkanya untuk mengisi sendiri.'
            : safer === undefined
              ? 'Tidak ada tanggal tanam di sini yang membuat risikonya rendah.'
              : `${planted ? 'Andai ditanam' : 'Tanam'} ${shortDate(addDays(field.planting, safer))}, risikonya rendah.`}
        </p>
        <div className="-mr-[6px] flex shrink-0">
          {safer !== undefined && (
            <SmallButton label="Coba tanggal ini" icon={<WandIcon />} onClick={() => onChange({ planting: safer })} />
          )}
          {changed && <SmallButton label="Ulangi dari awal" icon={<RefreshIcon />} onClick={onReset} />}
        </div>
      </div>
      <StepSlider
        {...plantingSlider('planting', 'Tanam petakmu', field.planting, earliest)}
        note={planted && `Sudah ditanam ${shortDate(field.planting)}. Ini untuk melihat andai tanggalnya lain.`}
      />
      <StepSlider {...plantingSlider('neighborPlanting', 'Tanam tetangga', field.neighborPlanting, -REACH)} />
      <StepSlider
        label="Jarak ke tetangga"
        field={
          <NumberField label="Jarak ke tetangga" unit="m" value={meters} min={0} max={2000} onChange={(meters) => onChange({ meters })} />
        }
        spoken={`${meters} meter, risiko ${risk}`}
        {...slider(meters, (meters) => ({ meters }), 0, 41, 10)}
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
      <StepSlider
        label="Angin dari arah tetangga"
        field={<NumberField label="Angin dari arah tetangga" unit="%" value={wind} min={0} max={100} onChange={(wind) => onChange({ wind })} />}
        note={`Angin ${often} datang dari sana. ${
          often === 'sering' && risk !== 'rendah' ? 'Dahulukan petak ini.' : 'Petak ini tidak perlu didahulukan.'
        } Tingkat risikonya tidak berubah karena angin.`}
        spoken={`${wind} persen waktu, ${often}`}
        min={0}
        step={10}
        value={wind}
        bars={Array.from({ length: 11 }, (_, i) => ({ size: windSize[windFrequency(i * 10)], color: 'var(--wind-bar)' }))}
        onChange={(wind) => onChange({ wind })}
      />
      <p className="map-label text-pretty text-white/80">
        Batang berwarna makin tinggi, risikonya makin tinggi. Batang biru makin tinggi, anginnya makin sering. Suhu dianggap sama setiap
        hari, jadi tanggal aslinya bisa bergeser.
      </p>
    </div>
  )
}

/** Lingkaran kaca 32px dengan area sentuh 44px. */
const SmallButton = ({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="sheet-icon">
    <span>{icon}</span>
  </button>
)
