import { useRef } from 'react'
import { CheckIcon, PackageIcon } from '@/components/icons/line-icons'
import { DecisionForm } from '@/components/relasi/decision-form'
import { Card } from '@/components/ui/card'
import { TextButton } from '@/components/ui/text-button'
import { shortDate } from '@/lib/dates'
import { choicesFor, needsReview, verdictOf } from '@/lib/decisions'
import type { PlantingOption } from '@/lib/planting-options'
import type { Decision, Field } from '@/lib/types'
import { uncapital } from '@/lib/utils'

/** Keputusan petani dan hasil panennya, sambungan dari graf di atasnya. */
export function DecisionCard({
  field,
  option,
  decisions,
  today,
  onDecide,
  onHarvest,
}: {
  field: Field
  option: PlantingOption
  /** Milik petak ini, terbaru di atas. */
  decisions: Decision[]
  today: Date
  onDecide: (choice: string, reason: string, planting?: Date) => void
  /** Kosong berarti hasilnya dihapus lagi. */
  onHarvest: (mixed?: boolean) => void
}) {
  const choices = choicesFor(field, option, today)
  const [latest, ...older] = decisions
  const trail = useRef<HTMLOListElement>(null)
  const review = !!latest && needsReview(latest, field)
  // Pilihan yang sama persis dan masih cocok tidak perlu dicatat dua kali.
  const settled = choices.length === 1 && latest?.choice === choices[0].choice && !review
  return (
    <Card title="Keputusanmu" className="p-[16px]">
      {latest ? (
        <>
          <ol ref={trail} tabIndex={-1} className="trail" data-proven={!!latest.result || undefined}>
            <li>
              <span className="trail-disc glass-bloom">
                <CheckIcon />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{latest.choice}</h3>
                <p className="text-(--ink-soft)">
                  {shortDate(latest.date)}. {latest.reason}.
                </p>
                {review && (
                  <p className="mt-[2px] font-medium text-(--risk-medium)">Cek ulang, ada tanggal tanam yang berubah.</p>
                )}
              </div>
            </li>
            <li>
              <span className={latest.result ? 'trail-disc glass-bloom' : 'trail-disc'}>
                <PackageIcon />
              </span>
              <Harvest decision={latest} ready={today >= field.flowering} onHarvest={onHarvest} />
            </li>
          </ol>
          {older.length > 0 && (
            <p className="mb-[12px] text-xs leading-snug text-(--ink-soft)">
              Sebelumnya: {older.map(({ choice, date }) => `${uncapital(choice)} (${shortDate(date)})`).join(', ')}.
            </p>
          )}
        </>
      ) : (
        <p className="mt-[4px] mb-[12px] text-[0.8125rem] leading-snug text-pretty text-(--ink-soft)">
          Catat pilihanmu dan alasannya. Setelah panen, hasilnya dibandingkan dengan dugaan di atas.
        </p>
      )}
      {!settled && (
        <DecisionForm
          choices={choices.map(({ choice }) => choice)}
          onSave={(choice, reason) => {
            onDecide(choice, reason, choices.find((c) => c.choice === choice)!.planting)
            // Tombolnya bisa sudah hilang, jadi fokusnya pindah ke catatannya.
            requestAnimationFrame(() => trail.current?.focus({ preventScroll: true }))
          }}
        />
      )}
    </Card>
  )
}

const verdicts = {
  sesuai: 'Sesuai dugaan.',
  meleset: 'Di luar dugaan. Ceritakan ke pengawas benih.',
  'lebih baik': 'Lebih baik dari dugaan.',
}

function Harvest({
  decision,
  ready,
  onHarvest,
}: {
  decision: Decision
  /** Bunganya sudah lewat, jadi hasilnya mungkin sudah ada. */
  ready: boolean
  onHarvest: (mixed?: boolean) => void
}) {
  const verdict = verdictOf(decision)
  const box = useRef<HTMLDivElement>(null)
  const record = (mixed?: boolean) => {
    onHarvest(mixed)
    box.current!.focus()
  }
  return (
    <div ref={box} tabIndex={-1} aria-live="polite" className="min-w-0 flex-1 outline-none">
      <h3 className="font-semibold">
        {verdict === 'dugaan' ? 'Hasil panen' : decision.result!.mixed ? 'Panen tercampur' : 'Panen bersih'}
      </h3>
      {verdict !== 'dugaan' ? (
        <>
          <p className="text-(--ink-soft)">{verdicts[verdict]} Satu panen belum cukup untuk memastikan sebabnya.</p>
          <TextButton onClick={() => record()} className="-ml-[8px] px-[8px]">
            Ubah hasil
          </TextButton>
        </>
      ) : ready ? (
        <div className="mt-[6px] flex flex-wrap gap-[8px]">
          {[false, true].map((mixed) => (
            <button key={`${mixed}`} type="button" onClick={() => record(mixed)} className="quiet-button">
              {mixed ? 'Tercampur' : 'Bersih'}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-(--ink-soft)">Dugaan: risiko {decision.basis.risk}. Diisi setelah panen.</p>
      )}
    </div>
  )
}
