import { CloseIcon } from '@/components/icons/line-icons'
import { DrawTools } from '@/components/peta/draw-tools'
import { DateField } from '@/components/ui/date-field'
import { Segmented } from '@/components/ui/segmented'
import { addDays, daysBetween, shortDate } from '@/lib/dates'
import { type Draft, EARLIEST, ringsOf, type Tool } from '@/lib/draw'
import { REACH } from '@/lib/simulate'

const kinds = ['Petak saya', 'Petak tetangga'] as const

const steps = [
  'Sentuh satu sudut lahan, tarik garisnya, lalu lepas di sudut berikutnya.',
  'Tarik garis ke sudut berikutnya, lalu lepas.',
  'Tarik garis ke sudut berikutnya, lalu lepas.',
  'Lanjutkan ke sudut lain, atau sambungkan ke titik pertama.',
]

function hintOf({ drawing }: Draft, tool: Tool) {
  if (tool === 'Geser peta') return `Geser peta dengan satu jari. Pencet ikon ${drawing ? 'pena' : 'panah'} untuk lanjut.`
  if (!drawing) return 'Geser titik atau petaknya di peta.'
  if (tool === 'Tambah titik') return steps[Math.min(drawing.points.length, 3)]
  return drawing.points.length ? 'Tarik titik yang mau dipindah.' : 'Belum ada titik. Pencet ikon pena untuk menaruhnya.'
}

/** Kartu petunjuk selama menggambar petak di peta. Alatnya muncul di atas kartu setelah jenis petaknya dipilih. */
export function DrawBar({
  draft,
  tool,
  today,
  onKind,
  onPlanting,
  onTool,
  onUndo,
  onFinish,
  onSimulate,
  onCancel,
}: {
  draft: Draft
  tool: Tool
  today: Date
  onKind: (neighbor: boolean) => void
  /** Tanggal tanam petak yang sedang digambar, dalam hari dari hari ini. */
  onPlanting: (shift: number) => void
  onTool: (tool: Tool) => void
  onUndo: () => void
  /** Sambungkan titik terakhir ke titik pertama. */
  onFinish: () => void
  onSimulate: () => void
  onCancel: () => void
}) {
  const { drawing, problem } = draft
  const closed = ringsOf(draft).length > 0
  const choosing = !drawing && !closed
  const planting = drawing && addDays(today, drawing.shift)
  return (
    <div className="draw-dock">
      {!choosing && <DrawTools tool={tool} points={drawing?.points.length} onTool={onTool} onUndo={onUndo} onCancel={onCancel} />}
      <section aria-label="Gambar petak" className="draw-bar glass-night">
        <div className="flex flex-wrap items-center gap-x-[8px]">
          <h2 className="map-title min-w-0 flex-auto font-semibold tracking-[-0.015em]">
            {choosing ? 'Gambar petak siapa?' : !drawing ? 'Atur letaknya' : drawing.neighbor ? 'Gambar tetangga' : 'Gambar petakmu'}
          </h2>
          {planting && (
            <DateField
              label={drawing.neighbor ? 'Kapan tetangga menanam?' : 'Kapan petakmu ditanam?'}
              value={planting}
              text={`Tanam ${shortDate(planting)}`}
              min={addDays(today, drawing.neighbor ? EARLIEST.neighbor : EARLIEST.own)}
              max={addDays(today, REACH)}
              legend="Kira-kira juga boleh. Tanggalnya masih bisa diganti di simulasi."
              onChange={(date) => onPlanting(daysBetween(today, date))}
            />
          )}
          {choosing && (
            <button
              type="button"
              aria-label="Batal"
              onClick={onCancel}
              className="-my-[10px] -mr-[8px] grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
            >
              <CloseIcon />
            </button>
          )}
        </div>
        {!closed && (
          <Segmented
            label="Petak yang digambar"
            options={kinds}
            value={drawing && kinds[drawing.neighbor ? 1 : 0]}
            onChange={(kind) => onKind(kind === kinds[1])}
          />
        )}
        {/* Huruf besar: tombolnya turun ke bawah petunjuk. */}
        <div className="flex flex-wrap items-center gap-x-[10px] gap-y-[6px]">
          <p role="status" className="draw-hint map-text text-pretty" data-problem={problem ? true : undefined}>
            {problem ?? (choosing ? 'Pilih dulu, lalu gambar batasnya di peta.' : hintOf(draft, tool))}
          </p>
          {!choosing && (
            <button
              type="button"
              disabled={drawing && drawing.points.length < 3}
              onClick={drawing ? onFinish : onSimulate}
              className="sheet-button sheet-button-main ml-auto"
            >
              {drawing ? 'Selesai' : 'Simulasi'}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
