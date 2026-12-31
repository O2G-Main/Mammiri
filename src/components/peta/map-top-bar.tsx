import type { ComponentType, ReactNode } from 'react'
import { SunCloudIcon, WindIcon } from '@/components/icons/line-icons'
import { compassName } from '@/lib/compass'
import { reveal } from '@/lib/reveal'
import type { WindReport } from '@/lib/types'

/** Judul, lokasi, dan keadaan angin di atas peta. `children` = tombol di pojok kanan. */
export function MapTopBar({
  location,
  wind,
  children,
}: {
  location: string
  /** Kosong selama angin aslinya belum termuat. */
  wind?: WindReport
  children: ReactNode
}) {
  return (
    <header className="map-top-bar">
      <div className="min-w-0 flex-1 leading-snug wrap-anywhere">
        <h1 className="text-[min(1.25rem,28px)] font-semibold tracking-[-0.02em]">Peta kebun</h1>
        <p className="map-text text-white/90">{location}</p>
      </div>
      <div className="pointer-events-auto flex gap-[8px]">{children}</div>
      {wind && (
        <ul ref={reveal} className="map-facts reveal">
          <Fact icon={WindIcon} value={`${wind.speedKmh} km/jam`} label={`Dari ${compassName(wind.fromDeg)}`} />
          <Fact icon={SunCloudIcon} value={`${wind.tempMin}-${wind.tempMax}°C`} label="Suhu hari ini" />
        </ul>
      )}
    </header>
  )
}

function Fact({ icon: Icon, value, label }: { icon: ComponentType; value: string; label: string }) {
  return (
    <li className="glass-night flex items-center gap-[8px] rounded-[18px] py-[7px] pr-[14px] pl-[10px]">
      <span className="text-(--plot-own)">
        <Icon />
      </span>
      <span className="leading-tight">
        <span className="map-text block font-medium tabular-nums">{value}</span>
        <span className="map-label block text-white/90">{label}</span>
      </span>
    </li>
  )
}
