// Diringkas dari github.com/deepraj21/opaline (MIT, lihat LICENSE-opaline).
import { type ComponentProps, type ElementType, type RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { GlassFilter } from '@/components/ui/glass-filter'
import { createGlassMap, type GlassMap, preloadImage, supportsLiquidGlass } from '@/lib/glass-refraction'
import { cn } from '@/lib/utils'

type LiquidGlassProps<Tag extends 'nav' | 'button'> = ComponentProps<Tag> & {
  /** Elemen yang jadi kaca. Harus punya `position` sendiri (relative, fixed, ...). */
  as: Tag
  /** `frosted` = putih tipis dan sedikit buram supaya tulisan terbaca, `clear` = bening. */
  variant?: 'clear' | 'frosted'
  /** Bayangan lembut di luar kaca. */
  shadow?: boolean
  /** Kuat kilau tepi, 0-1. */
  specular?: number
  saturation?: number
}

/** Elemen dari kaca cair: latar di belakangnya membias di tepi. */
export function LiquidGlass<Tag extends 'nav' | 'button'>({
  as,
  variant = 'clear',
  shadow = true,
  specular = 0.2,
  saturation = 1.6,
  className,
  children,
  ...props
}: LiquidGlassProps<Tag>) {
  const Host = as as ElementType
  const host = useRef<HTMLElement>(null)
  const id = useId()
  const size = useSize(host)
  const [current, next] = useGlassMap(size, specular > 0)
  const frosted = variant === 'frosted'

  const filterId = (map: GlassMap) => `${id}${map.key}`
  // Safari dan Firefox tidak bisa membiaskan latar, jadi memakai buram dengan warna sedikit lebih kuat.
  const backdrop = current
    ? `url(#${filterId(current)})`
    : `blur(${frosted ? 10 : 5}px) saturate(${saturation + 0.2}) brightness(1.04)`

  return (
    <Host ref={host} className={cn('isolate', className)} {...props}>
      <span
        aria-hidden
        data-slot="liquid-glass-backdrop"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
        style={{ backdropFilter: backdrop, WebkitBackdropFilter: backdrop }}
      />
      <span
        aria-hidden
        data-slot="liquid-glass-tint"
        className={cn(
          'pointer-events-none absolute inset-0 -z-10 rounded-[inherit]',
          frosted ? 'bg-(--glass-tint-frosted)' : 'bg-(--glass-tint)',
        )}
      />
      <span
        aria-hidden
        data-slot="liquid-glass-rim"
        className={cn(
          'pointer-events-none absolute inset-0 -z-10 rounded-[inherit]',
          shadow ? '[box-shadow:var(--glass-rim),var(--glass-shadow)]' : 'shadow-(--glass-rim)',
        )}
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
                  blur={frosted ? 2 : 0.5}
                  saturation={saturation}
                  specular={specular}
                />
              ),
          )}
        </svg>
      )}
      {children}
    </Host>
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
function useGlassMap(size: { width: number; height: number; radius: number }, shiny: boolean) {
  const [current, setCurrent] = useState<GlassMap | null>(null)
  const [next, setNext] = useState<GlassMap | null>(null)
  const paintable = size.width > 0 && size.height > 0 && supportsLiquidGlass()

  useLayoutEffect(() => {
    if (paintable && !current) setCurrent(createGlassMap(size, shiny))
  }, [paintable, current, size, shiny])

  const shown = current?.key
  useEffect(() => {
    if (!paintable || !shown) return
    let cancelled = false
    const timer = setTimeout(async () => {
      const map = createGlassMap(size, shiny)
      if (!map || map.key === shown) return setNext(null)
      setNext(map)
      await Promise.all([map.url, map.specular].filter(Boolean).map(preloadImage))
      if (cancelled) return
      setCurrent(map)
      setNext(null)
    }, 140)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [paintable, shown, size, shiny])

  return [current, next]
}
