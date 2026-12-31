import { useCallback, useRef, useState } from 'react'
import { AddPlotButton } from '@/components/peta/add-plot-button'
import { DraftPanel } from '@/components/peta/draft-panel'
import { DrawBar } from '@/components/peta/draw-bar'
import { FarmMap } from '@/components/peta/farm-map'
import { LayerMenu } from '@/components/peta/layer-menu'
import { MapLegend } from '@/components/peta/map-legend'
import { MapTopBar } from '@/components/peta/map-top-bar'
import { PlotPanel } from '@/components/peta/plot-panel'
import { PlotList } from '@/components/peta/plot-list'
import { useDraft } from '@/components/peta/use-draft'
import { StatusBarColor } from '@/components/ui/status-bar-color'
import { pickField } from '@/lib/fields'
import { project } from '@/lib/geo'
import { mapLayers } from '@/lib/map-layers'
import type { Field, HistoryEntry, WindReport } from '@/lib/types'
import type { WindField } from '@/lib/wind'

/** Peta satu layar penuh, sampai ke balik jam HP dan bottom bar. Bar dan kartunya melayang di atasnya. */
export function Peta({
  fields,
  wind,
  windField,
  windFailed,
  onRetryWind,
  onConfirmNeighbor,
  onUpdateFields,
  onOpen,
}: {
  fields: Field[]
  wind: WindReport
  /** Kosong selama data anginnya belum pernah termuat. */
  windField?: WindField
  windFailed: boolean
  onRetryWind: () => void
  onConfirmNeighbor: (plot: string, neighbor: string, planting: Date) => void
  /** Petak atau tetangga baru sudah ditambahkan. `news` masuk ke riwayat. */
  onUpdateFields: (fields: Field[], news: Omit<HistoryEntry, 'date'>[]) => void
  onOpen: (page: string, plot?: string) => void
}) {
  const [layer, setLayer] = useState(mapLayers[0])
  // Objek baru setiap kali dipilih, jadi memilih petak yang sama mengembalikan peta ke petak itu.
  const [selected, setSelected] = useState(() => ({ name: pickField(fields).name }))
  const select = useCallback((name: string) => setSelected({ name }), [])
  const [panel, setPanel] = useState<'open' | 'closing'>()
  const openPanel = useCallback(
    (name: string) => {
      select(name)
      setPanel('open')
    },
    [select],
  )
  const openGraph = useCallback((plot: string) => onOpen('relasi', plot), [onOpen])
  const windowRef = useRef<HTMLDivElement>(null)
  const drawing = useDraft(fields, (added) => {
    onUpdateFields(added.fields, added.news)
    select(added.name)
  })

  const { draft } = drawing
  const field = fields.find((f) => f.name === selected.name)!
  const temps = { min: wind.tempMin, max: wind.tempMax }
  const reading = panel === 'open' || drawing.panel === 'open'

  return (
    <main className="fixed inset-0 text-white">
      <StatusBarColor tone="night" />
      <div className="map-overlay" data-reading={reading || undefined} data-drawing={draft ? true : undefined}>
        <MapTopBar location={wind.location} wind={windField && wind}>
          {!draft && !panel && <AddPlotButton onClick={drawing.start} />}
          <LayerMenu value={layer} at={project(fields[0].outline[0])} onChange={setLayer} />
        </MapTopBar>
        <div ref={windowRef} className="map-window flex min-h-0 flex-1 items-end justify-center">
          {!reading && !draft && <MapLegend layer={layer} wind={windField} failed={windFailed} onRetry={onRetryWind} />}
        </div>
        {draft ? (
          <DrawBar
            draft={draft}
            tool={drawing.tool}
            onKind={drawing.pickKind}
            today={drawing.today}
            onTool={drawing.pickTool}
            onPlanting={drawing.pickPlanting}
            onUndo={drawing.undo}
            onFinish={drawing.finish}
            onSimulate={drawing.simulate}
            onCancel={drawing.cancel}
          />
        ) : (
          <PlotList fields={fields} selected={selected.name} onSelect={select} onOpen={openPanel} onOpenGraph={openGraph} />
        )}
        {panel && (
          <PlotPanel
            field={field}
            temps={temps}
            from={selectedCard}
            onClose={() => setPanel('closing')}
            onClosed={() => setPanel(undefined)}
            onConfirm={onConfirmNeighbor}
            onOpenGraph={openGraph}
          />
        )}
        {draft && drawing.field && drawing.panel && (
          <DraftPanel
            draft={draft}
            field={drawing.field}
            before={fields.find((f) => f.name === drawing.field!.name)?.risk}
            temps={temps}
            today={drawing.today}
            from={drawBar}
            onChange={drawing.change}
            onDrawNeighbor={drawing.drawNeighbor}
            onAdd={drawing.add}
            onClose={drawing.closing}
            onClosed={drawing.closed}
          />
        )}
      </div>
      <FarmMap
        fields={fields}
        layer={layer}
        wind={windField}
        selected={selected}
        measuring={panel === 'open'}
        draft={draft}
        draftField={drawing.field}
        adding={!!draft?.drawing && drawing.tool === 'Tambah titik'}
        frame={drawing.frame}
        windowRef={windowRef}
        // Selama panelnya terbuka, petaknya tidak ikut berganti.
        onSelect={(name) => panel || draft || select(name)}
        onHold={drawing.hold}
      />
    </main>
  )
}

const selectedCard = () => document.querySelector('.plot-card[data-active]')
const drawBar = () => document.querySelector('.draw-bar')
