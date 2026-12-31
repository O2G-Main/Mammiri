import { Card } from '@/components/ui/card'
import { TextButton } from '@/components/ui/text-button'
import { shortDate } from '@/lib/dates'
import { riskColor, shortName } from '@/lib/fields'
import type { HistoryEntry } from '@/lib/types'

/** Empat catatan terbaru. Selengkapnya di halaman Riwayat. */
export function HistoryTable({ entries, onSeeAll }: { entries: HistoryEntry[]; onSeeAll: () => void }) {
  const newest = [...entries].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 4)
  return (
    <Card
      title="Riwayat"
      className="px-[16px] pt-[4px] pb-[8px]"
      aside={
        <TextButton onClick={onSeeAll} className="-mr-[8px] px-[8px]">
          Lihat semua
        </TextButton>
      }
    >
      <table aria-label="Riwayat" className="history w-full text-left text-[min(0.8125rem,6cqi)] leading-snug">
        <thead className="text-[min(0.75rem,5.4cqi)] text-(--ink-soft)">
          <tr>
            <th scope="col">Tanggal</th>
            <th scope="col">Petak</th>
            <th scope="col">Kejadian</th>
          </tr>
        </thead>
        <tbody className="stagger">
          {newest.map(({ date, plot, event, risk }) => (
            <tr key={plot + event + +date}>
              <td className="whitespace-nowrap text-(--ink-soft) tabular-nums">{shortDate(date)}</td>
              <td className="font-medium">{shortName(plot)}</td>
              <td style={risk && { color: riskColor[risk], fontWeight: 600 }}>{event}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
