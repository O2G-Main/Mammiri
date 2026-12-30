import type { ReactNode } from 'react'
import { clock, sameDay, shortDate } from '@/lib/dates'
import type { MapLayer } from '@/lib/map-layers'
import { type WindField, windScale } from '@/lib/wind'

const windGradient = `linear-gradient(to right, ${windScale.map(([, color]) => `rgb(${color})`).join()})`

/** Arti warna peta. Di mode Angin juga keadaan datanya: sedang dimuat, gagal, atau jam berapa. */
export function MapLegend({
  layer,
  wind,
  failed,
  onRetry,
}: {
  layer: MapLayer
  wind?: WindField
  /** Data angin terbaru gagal diambil. */
  failed: boolean
  onRetry: () => void
}) {
  if (layer.wind && wind)
    return (
      <Bubble>
        <span className="grid w-[min(15rem,100vw-88px,300px)] gap-[4px] tabular-nums">
          <span className="flex flex-wrap justify-between gap-x-[12px]">
            <span>
              {sameDay(wind.time, new Date()) ? 'Pukul' : shortDate(wind.time)} {clock(wind.time)}
            </span>
            <span>km/jam</span>
          </span>
          <span className="h-[6px] rounded-[3px]" style={{ background: windGradient }} />
          <span className="wind-ticks">
            {windScale.map(([speed]) => (
              <span key={speed}>{speed}</span>
            ))}
          </span>
        </span>
      </Bubble>
    )
  if (layer.wind)
    return (
      <Bubble>
        <span role="status">{failed ? 'Data angin belum termuat. Periksa internetmu.' : 'Memuat data angin'}</span>
        {failed && (
          <button
            type="button"
            onClick={onRetry}
            className="pointer-events-auto -my-[6px] min-h-[44px] shrink-0 cursor-pointer touch-manipulation rounded-[12px] px-[8px] font-semibold text-(--plot-own) outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Coba lagi
          </button>
        )}
      </Bubble>
    )
  if (layer.legend)
    return (
      <Bubble>
        {layer.legend.from}
        <span className="greenness-scale" />
        {layer.legend.to}
      </Bubble>
    )
}

const Bubble = ({ children }: { children: ReactNode }) => <div className="map-legend glass-night">{children}</div>
