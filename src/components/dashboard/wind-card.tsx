import { memo } from 'react'
import { Compass } from '@/components/dashboard/compass'
import { LocationIcon } from '@/components/icons/line-icons'
import { CountUp } from '@/components/ui/count-up'
import { compassName } from '@/lib/compass'
import { clock, shortDate, shortDateYear } from '@/lib/dates'
import type { WindReport } from '@/lib/types'

/** Angin saat ini di lokasi kebun, dengan suhu, perkiraan berbunga, dan sisi yang perlu diawasi. */
export const WindCard = memo(function WindCard({ report }: { report: WindReport }) {
  const from = compassName(report.fromDeg)
  const watch = compassName(report.watchDeg)
  const facts = [
    ['Suhu', `${report.tempMin}-${report.tempMax}°C`],
    ['Berbunga', shortDate(report.flowering)],
    ['Awasi sisi', watch[0].toUpperCase() + watch.slice(1)],
  ]

  return (
    <section aria-labelledby="wind-location" className="glass-dark rounded-[24px] p-[14px] text-white">
      <div className="@container">
        <div className="flex items-start justify-between gap-[12px] @max-[13rem]:flex-col">
          <div className="min-w-0">
            <h2 id="wind-location" className="flex items-center gap-[8px] text-sm leading-snug font-normal wrap-anywhere">
              <span className="grid size-[32px] shrink-0 place-items-center rounded-full bg-black/20">
                <LocationIcon />
              </span>
              {report.location}
            </h2>
            <p className="mt-[10px] flex flex-wrap items-baseline gap-x-[6px] leading-none">
              <span className="text-[2.75rem] font-medium tracking-[-0.03em] tabular-nums">
                <CountUp text={String(report.speedKmh)} />
              </span>
              <span className="text-lg">km/jam</span>
            </p>
            <p className="mt-[6px] text-[0.8125rem] leading-snug text-white/85">Angin dari {from}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-[8px] @max-[13rem]:flex-row @max-[13rem]:items-center">
            <Compass fromDeg={report.fromDeg} />
            <p className="text-right text-[0.6875rem] @max-[13rem]:text-left leading-snug text-white/85">
              <time dateTime={report.time.toISOString()}>
                {shortDateYear(report.time)}
                <br />
                {clock(report.time)}
              </time>
            </p>
          </div>
        </div>
        <dl className="mt-[12px] grid grid-cols-3 border-t border-white/15 pt-[12px] @max-[13rem]:grid-cols-1 @max-[13rem]:gap-y-[6px]">
          {facts.map(([label, value]) => (
            <div
              key={label}
              className="border-white/15 @min-[13rem]:not-first:border-l @min-[13rem]:not-first:pl-[12px] @max-[13rem]:flex @max-[13rem]:flex-wrap @max-[13rem]:justify-between @max-[13rem]:gap-x-[8px]"
            >
              <dt className="text-[0.6875rem] leading-snug text-white/80">{label}</dt>
              <dd className="mt-[2px] text-[0.8125rem] leading-snug font-medium tabular-nums">
                <CountUp text={value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
})
