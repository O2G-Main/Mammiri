// Diringkas dari github.com/deepraj21/opaline (MIT, lihat LICENSE-opaline).
import { type ComponentProps, type RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { GlassFilter } from '@/components/ui/glass-filter'
import { createGlassMap, type GlassMap, preloadImage, supportsLiquidGlass } from '@/lib/glass-refraction'
import { cn } from '@/lib/utils'

/** Tombol dari kaca cair: latar di belakangnya membias di tepi. Harus punya `position` sendiri (relative, fixed, ...). */
export function LiquidGlass({ saturation = 1.6, className, children, ...props }: ComponentProps<'button'> & { saturation?: number }) {
  const host = useRef<HTMLButtonElement>(null)
  const id = useId()
  const size = useSize(host)
  const [current, next] = useGlassMap(size)

  const filterId = (map: GlassMap) => `${id}${map.key}`
  // Safari dan Firefox tidak bisa membiaskan latar, jadi memakai buram dengan warna sedikit lebih kuat.
  const backdrop = current
    ? `url(#${filterId(current)})`
    : `blur(5px) saturate(${saturation + 0.2}) brightness(1.04)`

  return (
    <button ref={host} className={cn('isolate', className)} {...props}>
      <span
        aria-hidden
        data-slot="liquid-glass-backdrop"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
        style={{ backdropFilter: backdrop, WebkitBackdropFilter: backdrop }}
      />
      <span
        aria-hidden
        data-slot="liquid-glass-tint"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-(--glass-tint)"
      />
      <span
        aria-hidden
        data-slot="liquid-glass-rim"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] shadow-(--glass-rim)"
      />
      {current && (
        <svg aria-hidden width="0" height="0" className="pointer-events-none absolute size-0">
          {[current, next].map(
            (map) =>
              map && (
                <GlassFilter
                  key={map.key}
                  id={filterId(map)}
                  map={map}
                  width={size.width}
                  height={size.height}
                  saturation={saturation}
                />
              ),
          )}
        </svg>
      )}
      {children}
    </button>
  )
}

function useSize(host: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0, radius: 0 })
  useLayoutEffect(() => {
    const element = host.current!
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = element
      const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2)
      setSize((s) => (s.width === width && s.height === height && s.radius === radius ? s : { width, height, radius }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [host])
  return size
}

/**
 * Peta yang sedang dipakai dan peta berikutnya. Yang pertama dibuat sebelum layar digambar, jadi kaca
 * membias sejak frame pertama. Saat ukuran berubah, peta baru disiapkan dulu dan baru dipakai setelah
 * siap, sementara yang lama direntangkan: kacanya tidak pernah berkedip kosong.
 */
function useGlassMap(size: { width: number; height: number; radius: number }) {
  const [current, setCurrent] = useState<GlassMap | null>(null)
  const [next, setNext] = useState<GlassMap | null>(null)
  const paintable = size.width > 0 && size.height > 0 && supportsLiquidGlass()

  useLayoutEffect(() => {
    if (paintable && !current) setCurrent(createGlassMap(size))
  }, [paintable, current, size])

  const shown = current?.key
  useEffect(() => {
    if (!paintable || !shown) return
    let cancelled = false
    const timer = setTimeout(async () => {
      const map = createGlassMap(size)
      if (!map || map.key === shown) return setNext(null)
      setNext(map)
      await preloadImage(map.url)
      if (cancelled) return
      setCurrent(map)
      setNext(null)
    }, 140)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [paintable, shown, size])

  return [current, next]
}
