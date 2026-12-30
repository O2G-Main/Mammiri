import { useCallback, useRef, useState } from 'react'
import { FarmMap } from '@/components/peta/farm-map'
import { LayerMenu } from '@/components/peta/layer-menu'
import { MapLegend } from '@/components/peta/map-legend'
import { MapTopBar } from '@/components/peta/map-top-bar'
import { PlotList } from '@/components/peta/plot-list'
import { StatusBarColor } from '@/components/ui/status-bar-color'
import { pickField } from '@/lib/fields'
import { project } from '@/lib/geo'
import { mapLayers } from '@/lib/map-layers'
import { fields } from '@/lib/sample'
import type { WindReport } from '@/lib/types'
import type { WindField } from '@/lib/wind'

/** Peta satu layar penuh, sampai ke balik jam HP dan bottom bar. Bar dan kartunya melayang di atasnya. */
export function Peta({
  wind,
  windField,
  windFailed,
  onRetryWind,
  onOpen,
}: {
  wind: WindReport
  /** Kosong selama data anginnya belum pernah termuat. */
  windField?: WindField
  windFailed: boolean
  onRetryWind: () => void
  onOpen: (page: string, plot?: string) => void
}) {
  const [layer, setLayer] = useState(mapLayers[0])
  // Objek baru setiap kali dipilih, jadi memilih petak yang sama mengembalikan peta ke petak itu.
  const [selected, setSelected] = useState(() => ({ name: pickField(fields).name }))
  const select = useCallback((name: string) => setSelected({ name }), [])
  const openGraph = useCallback((plot: string) => onOpen('relasi', plot), [onOpen])
  const windowRef = useRef<HTMLDivElement>(null)

  return (
    <main className="fixed inset-0 text-white">
      <StatusBarColor tone="night" />
      <div className="map-overlay">
        <MapTopBar location={wind.location} wind={windField && wind}>
          <LayerMenu value={layer} at={project(fields[0].outline[0])} onChange={setLayer} />
        </MapTopBar>
        <div ref={windowRef} className="map-window flex min-h-0 flex-1 items-end justify-center">
          <MapLegend layer={layer} wind={windField} failed={windFailed} onRetry={onRetryWind} />
        </div>
        <PlotList fields={fields} selected={selected.name} onSelect={select} onOpenGraph={openGraph} />
      </div>
      <FarmMap
        fields={fields}
        layer={layer}
        wind={windField}
        selected={selected}
        windowRef={windowRef}
        onSelect={select}
      />
    </main>
  )
}
