import { CloseIcon, PlusIcon } from '@/components/icons/line-icons'
import { PlantingField, PlantingSlider } from '@/components/peta/planting-slider'
import { PlotSummary } from '@/components/peta/plot-summary'
import { SafetyNote } from '@/components/peta/safety-note'
import { RiskChip } from '@/components/risk-chip'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { SmallButton } from '@/components/ui/small-button'
import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { type Draft, EARLIEST } from '@/lib/draw'
import { byUrgency, neighborSide, riskLight } from '@/lib/fields'
import { asRecorded, REACH, saferPlanting, type Scenario, simulate, type Temps } from '@/lib/simulate'
import type { Field, Risk } from '@/lib/types'

/** Panel petak yang baru digambar: coba tanggal dan tetangganya, lalu simpan. */
export function DraftPanel({
  draft,
  field,
  before,
  temps,
  today,
  from,
  onChange,
  onDrawNeighbor,
  onAdd,
  onClose,
  onClosed,
}: {
  draft: Draft
  /** Petak hasil gambarnya. Tetangga yang digambar ada di urutan terakhir. */
  field: Field
  /** Risiko petak ini sebelum tetangganya ditambah. Kosong untuk petak baru. */
  before?: Risk
  temps: Temps
  today: Date
  from: () => Element | null
  onChange: (draft: Draft) => void
  onDrawNeighbor: () => void
  onAdd: () => void
  onClose: () => void
  onClosed: () => void
}) {
  const { own, neighbors } = draft
  const recorded = asRecorded(field, temps)
  const { pairs, risk, safe } = simulate(field, recorded, recorded)
  const riskIf = (change: Partial<Scenario>) => simulate(field, { ...recorded, ...change }, recorded).risk
  // Nomor tetangga pertama yang digambar.
  const drawn = field.neighbors.length - neighbors.length
  const setShift = (index: number, shift: number) =>
    onChange({ ...draft, neighbors: neighbors.map((ring, i) => (i === index ? { ...ring, shift } : ring)) })

  return (
    <BottomSheet
      from={from}
      title={field.name}
      aside={<RiskChip risk={risk} className="shrink-0" />}
      onClose={onClose}
      onClosed={onClosed}
      summary={
        <PlotSummary
          caption="Perkiraan berbunga"
          date={shortDate(field.flowering)}
          detail={own ? 'Belum disimpan' : before === risk ? `Risiko tetap ${risk}` : `Risiko ${before} jadi ${risk}`}
          pair={[...pairs].sort(byUrgency)[0]}
          named={pairs.length > 1}
        />
      }
      footer={(close) => (
        <button
          type="button"
          onClick={() => {
            onAdd()
            close()
          }}
          className="sheet-button sheet-button-main w-full"
        >
          {own ? 'Tambah petak' : 'Tambah petak tetangga'}
        </button>
      )}
    >
      {(close) => (
        <div className="grid gap-[14px]">
          {own && (
            <OwnPlanting
              field={field}
              safe={safe}
              safer={saferPlanting(field, recorded, recorded, -own.shift)}
              shift={own.shift}
              today={today}
              riskIf={(planting) => riskIf({ planting })}
              onChange={(shift) => onChange({ ...draft, own: { ...own, shift } })}
            />
          )}
          <section>
            <h3 className="map-title font-semibold tracking-[-0.015em]">Tetangga</h3>
            <ul className="mt-[4px] divide-y divide-white/12">
              {pairs.map(({ neighbor, meters, risk }, i) => (
                <li key={neighbor.name} className="flex min-h-[56px] flex-wrap items-center gap-x-[10px] py-[6px]">
                  <p className="map-text min-w-0 flex-1">
                    <span className="block font-medium">{neighborSide(neighbor)}</span>
                    <span className="block text-white/80">
                      {meters} m, <span style={{ color: riskLight[risk] }}>risiko {risk}</span>
                    </span>
                  </p>
                  {i < drawn ? (
                    <p className="map-text text-white/80">Tanam {shortDate(neighbor.planting)}</p>
                  ) : (
                    <div className="flex items-center has-[.sheet-icon]:-mr-[6px]">
                      <PlantingField
                        label={`Tanam ${neighbor.name.toLowerCase()}`}
                        value={neighbor.planting}
                        text={`Tanam ${shortDate(neighbor.planting)}`}
                        min={addDays(today, EARLIEST.neighbor)}
                        max={addDays(today, REACH)}
                        riskIf={(date) =>
                          riskIf({
                            neighbors: recorded.neighbors.map((n, j) =>
                              j === i ? { ...n, planting: daysBetween(neighbor.planting, date) } : n,
                            ),
                          })
                        }
                        onChange={(date) => setShift(i - drawn, daysBetween(today, date))}
                      />
                      {/* Tanpa petak sendiri, tetangga ini satu-satunya yang digambar. */}
                      {(own || neighbors.length > 1) && (
                        <SmallButton
                          label={`Hapus ${neighbor.name.toLowerCase()}`}
                          icon={<CloseIcon />}
                          onClick={() => onChange({ ...draft, neighbors: neighbors.filter((_, j) => j !== i - drawn) })}
                        />
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                close()
                onDrawNeighbor()
              }}
              className="sheet-button mt-[8px] flex w-full items-center justify-center gap-[6px]"
            >
              <PlusIcon />
              Gambar tetangga lagi
            </button>
          </section>
          <p className="map-label text-pretty text-white/80">
            Geser petak atau titiknya di peta untuk mencoba letak dan jarak lain. Tanggal tanam tetangga masih perkiraan sampai kamu
            pastikan.
          </p>
        </div>
      )}
    </BottomSheet>
  )
}

/** Tanggal tanam petak baru dan saran tanggalnya. */
function OwnPlanting({
  field,
  safe,
  safer,
  shift,
  today,
  riskIf,
  onChange,
}: {
  field: Field
  safe: boolean
  /** Geseran dari tanggal sekarang ke tanggal aman terdekat. */
  safer?: number
  shift: number
  today: Date
  riskIf: (planting: number) => Risk
  onChange: (shift: number) => void
}) {
  return (
    <>
      <SafetyNote
        safe={safe}
        safer={safer === undefined ? undefined : addDays(field.planting, safer)}
        onTry={() => onChange(shift + safer!)}
      />
      <PlantingSlider
        label="Tanam petakmu"
        from={today}
        shift={shift}
        earliest={EARLIEST.own}
        riskIf={(next) => riskIf(next - shift)}
        onChange={onChange}
      />
    </>
  )
}
