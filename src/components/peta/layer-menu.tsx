import { useState } from 'react'
import { CheckIcon, MenuIcon, WindIcon } from '@/components/icons/line-icons'
import { MorphDialog } from '@/components/ui/morph-dialog'
import { type Point, ROADS, TILE, tileUrl, ZOOM } from '@/lib/geo'
import { type MapLayer, mapLayers } from '@/lib/map-layers'
import { cn } from '@/lib/utils'

/** Tombol garis tiga yang berubah bentuk jadi pilihan tampilan peta. `at` = titik yang tampil di gambar kecilnya. */
export function LayerMenu({ value, at, onChange }: { value: MapLayer; at: Point; onChange: (layer: MapLayer) => void }) {
  // Tombol yang dipencet, selama pilihannya terbuka.
  const [button, setButton] = useState<HTMLElement | null>(null)

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Tampilan peta, sekarang ${value.name}`}
        onClick={(e) => setButton(e.currentTarget)}
        className="glass-night grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full transition-transform outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.94] motion-reduce:transition-none"
      >
        <MenuIcon />
      </button>
      {button && (
        <MorphDialog corner from={button} title="Tampilan peta" icon={<MenuIcon />} onClose={() => setButton(null)}>
          {(close) => (
            <>
              <ul className="stagger grid gap-[4px]">
                {mapLayers.map((layer) => (
                  <li key={layer.name}>
                    <button
                      type="button"
                      aria-pressed={layer === value}
                      onClick={() => {
                        onChange(layer)
                        close()
                      }}
                      className={cn(
                        'flex w-full cursor-pointer touch-manipulation items-center gap-[12px] rounded-[18px] p-[8px] text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white',
                        layer === value ? 'bg-white/14' : 'hover:bg-white/8',
                      )}
                    >
                      <Thumbnail layer={layer} at={at} />
                      <span className="min-w-0 flex-1 leading-snug wrap-anywhere">
                        <span className="block text-[0.875rem] font-medium">{layer.name}</span>
                        <span className="block text-xs text-white/90">{layer.detail}</span>
                      </span>
                      {layer === value && (
                        <span className="shrink-0 pr-[4px] text-(--plot-own)">
                          <CheckIcon />
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="px-[8px] pt-[10px] text-[min(0.625rem,14px)] leading-snug text-white/75">{value.credit}</p>
            </>
          )}
        </MorphDialog>
      )}
    </>
  )
}

/** Potongan asli dari peta itu, di sekitar kebun. */
function Thumbnail({ layer, at }: { layer: MapLayer; at: Point }) {
  const level = 16
  const [x, y] = [at.x, at.y].map((v) => Math.floor(v / (TILE * 2 ** (ZOOM - level))))
  return (
    <span className="relative size-[40px] shrink-0 overflow-hidden rounded-full bg-(--map-empty) ring-1 ring-white/30">
      <img src={tileUrl(level, x, y)} alt="" width={40} height={40} style={{ filter: layer.filter }} />
      {layer.wind && (
        <span className="wind-thumbnail">
          <WindIcon />
        </span>
      )}
      {layer.roads && <img src={tileUrl(level, x, y, ROADS)} alt="" width={40} height={40} className="absolute inset-0" />}
    </span>
  )
}
