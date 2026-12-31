import { ChevronRightIcon } from '@/components/icons/line-icons'
import { Card } from '@/components/ui/card'
import type { Change } from '@/lib/changes'
import { isCalm } from '@/lib/reveal'

/** Semua yang ikut berganti setelah satu tanggal dipastikan, dari sebab ke akibat. */
export function ChangesCard({ changes, review }: { changes: Change[]; review: boolean }) {
  return (
    <div ref={focusOnMount} tabIndex={-1} className="outline-none">
      <Card title="Yang ikut berubah" className="p-[16px]">
        <dl className="mt-[2px] divide-y divide-black/8 text-[0.8125rem] leading-snug">
          {changes.map(({ node, name, from, to }) => (
            <div key={node} className="flex flex-wrap items-center justify-between gap-x-[12px] py-[8px]">
              <dt>{name}</dt>
              <dd className="flex items-center gap-[2px] tabular-nums">
                <span className="text-(--ink-soft)">{from}</span>
                <span className="sr-only"> jadi </span>
                <ChevronRightIcon />
                <span className="font-semibold">{to}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-black/8 pt-[8px] text-[0.8125rem] leading-snug text-pretty text-(--ink-soft)">
          {review
            ? 'Keputusanmu dibuat sebelum ini. Lihat lagi apakah masih cocok.'
            : changes.some(({ node }) => node === 'panen')
              ? 'Langkah di Dashboard dan Peta sudah mengikuti risiko yang baru.'
              : 'Tingkat risikonya tetap, jadi langkahmu tidak berubah.'}
        </p>
      </Card>
    </div>
  )
}

/** Tombol yang tadi dipencet bisa sudah hilang, jadi perhatian dan fokusnya dipindah ke sini. */
const focusOnMount = (element: HTMLDivElement | null) => {
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: 'nearest', behavior: isCalm() ? 'instant' : 'smooth' })
}
