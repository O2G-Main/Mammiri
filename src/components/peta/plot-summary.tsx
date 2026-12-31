import type { ReactNode } from 'react'
import { shortDate } from '@/lib/dates'
import type { judge } from '@/lib/fields'

/** Tanggal berbunga yang besar di atas panel, lalu perbandingannya dengan satu tetangga. */
export function PlotSummary({
  caption,
  date,
  detail,
  pair,
  named,
}: {
  caption: string
  date: ReactNode
  detail: string
  pair: ReturnType<typeof judge>
  /** Sebut nama tetangganya, untuk petak yang tetangganya lebih dari satu. */
  named: boolean
}) {
  return (
    <div className="px-(--sheet-pad) pb-[4px]">
      <div className="text-center">
        <p className="map-text text-white/85">{caption}</p>
        <p className="plot-date">{date}</p>
        <p className="map-text text-white/85 tabular-nums">{detail}</p>
      </div>
      {named && <p className="map-label mt-[8px] text-center text-white/80">Dibanding {pair.neighbor.name.toLowerCase()}</p>}
      <dl className="mt-[10px] grid grid-cols-3 gap-x-[8px] text-center">
        {[
          ['Bunga tetangga', shortDate(pair.neighbor.flowering)],
          ['Selisih bunga', `${pair.days} hari`],
          ['Jarak', `${pair.meters} m`],
        ].map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
            <dt className="map-label text-white/80">{label}</dt>
            <dd className="map-value font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
