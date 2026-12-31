import { PlantingDate } from '@/components/relasi/planting-date'
import { Card } from '@/components/ui/card'
import { askFirst, type Flip, type Outcome } from '@/lib/ask-first'
import { dateRange, shortDate } from '@/lib/dates'
import { DATE_ERROR, type Temps } from '@/lib/simulate'
import type { Field } from '@/lib/types'

/** Tetangga yang jawabannya bisa mengubah risiko atau syarat benih petak, jadi layak ditanya lebih dulu. */
export function AskFirstCard({
  field,
  temps,
  today,
  onConfirm,
}: {
  field: Field
  temps: Temps
  today: Date
  onConfirm: (neighbor: string, planting: Date) => void
}) {
  const questions = askFirst(field, temps)
  return (
    <Card title="Tanya ini dulu" className="p-[16px]">
      {questions.length ? (
        <ul className="divide-y divide-black/8">
          {questions.map(({ neighbor, flips }) => (
            <li key={neighbor.name} className="py-[8px] text-[0.8125rem] leading-snug last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-x-[12px]">
                <h3 className="font-semibold">{neighbor.name}</h3>
                <PlantingDate neighbor={neighbor} today={today} onConfirm={onConfirm} />
              </div>
              <p className="mt-[2px] text-pretty text-(--ink-soft)">
                Perkiraan tanam {shortDate(neighbor.planting)}. {consequence(flips)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-[4px] text-[0.8125rem] leading-snug text-pretty text-(--ink-soft)">
          {field.neighbors.every((n) => n.confirmed)
            ? 'Semua tanggal tetangga sudah dipastikan.'
            : `Tidak mendesak. Hasilnya tetap sama, walau tanggal tetangga meleset ${DATE_ERROR} hari.`}
        </p>
      )}
    </Card>
  )
}

const results: Record<Outcome, string> = {
  tinggi: 'risikonya jadi tinggi',
  sedang: 'risikonya jadi sedang',
  rendah: 'risikonya rendah, tapi syarat benih tidak terpenuhi',
  aman: 'petakmu aman untuk benih',
}

/** "Kalau ternyata 8-15 Des atau 23-28 Des, risikonya jadi sedang." */
function consequence(flips: Flip[]) {
  const dates = new Map<Outcome, string[]>()
  // Penyambung kata, supaya "8-15 Des" tidak terpotong di tanda hubungnya.
  for (const { from, to, outcome } of flips) dates.set(outcome, [...(dates.get(outcome) ?? []), dateRange(from, to).replace('-', '\u2060-\u2060')])
  return [...dates].map(([outcome, ranges]) => `Kalau ternyata ${ranges.join(' atau ')}, ${results[outcome]}.`).join(' ')
}
