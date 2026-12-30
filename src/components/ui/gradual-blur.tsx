import { type CSSProperties, memo, useLayoutEffect, useMemo, useRef } from 'react'
import { cn } from '@/lib/utils'

// ponytail: 5 lapisan, bukan 8 seperti aslinya, supaya ringan di HP murah.
const LAYERS = 5

/**
 * Buram bertahap di tepi layar. Dari React Bits (GradualBlur, Ansh Dhanani),
 * diringkas ke yang dipakai: menempel di tepi layar (atau di induknya dengan `attached`), hilang saat halaman mentok
 * di tepi itu. Tiap lapisan menambah buram, jadi makin ke tepi makin kuat.
 */
export const GradualBlur = memo(function GradualBlur({
  position,
  height,
  strength = 1,
  exponential = true,
  attached = false,
}: {
  position: 'top' | 'bottom'
  height: string
  /** Buram di ujung tepi, 1 = sekitar 12px. */
  strength?: number
  /** Mulai halus lalu menguat cepat di tepi. `false` = menguat rata, lebih buram di tengah. */
  exponential?: boolean
  /** Ikut induknya, bukan tepi layar. Induknya harus menempel di tepi itu juga. */
  attached?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)

  const steps = useMemo(() => {
    const level = (t: number) => strength * 12 * (exponential ? (2 ** (4 * t) - 1) / 15 : t)
    return Array.from({ length: LAYERS }, (_, i): CSSProperties => {
      const radius = Math.sqrt(level((i + 1) / LAYERS) ** 2 - level(i / LAYERS) ** 2)
      const filter = `blur(calc(${radius.toFixed(2)}px * var(--reveal)))`
      const mask = `linear-gradient(to ${position}, transparent ${(i / LAYERS) * 100}%, #000 ${((i + 1) / LAYERS) * 100}%)`
      return { backdropFilter: filter, WebkitBackdropFilter: filter, maskImage: mask, WebkitMaskImage: mask }
    })
  }, [exponential, position, strength])

  useLayoutEffect(() => {
    const root = rootRef.current!
    const update = () => {
      const page = document.documentElement
      const room = position === 'top' ? window.scrollY : page.scrollHeight - page.clientHeight - window.scrollY
      const reveal = Math.max(0, Math.min(1, room / root.offsetHeight))
      root.style.setProperty('--reveal', reveal.toFixed(3))
      // Lapisan blur(0) tetap dihitung GPU, jadi disembunyikan sekalian.
      root.style.visibility = reveal ? 'visible' : 'hidden'
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    // Tinggi halaman berubah saat pindah menu atau huruf HP dibesarkan.
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      observer.disconnect()
    }
  }, [position])

  return (
    <div
      ref={rootRef}
      aria-hidden
      className={cn('pointer-events-none inset-x-0', attached ? 'absolute' : 'fixed z-5')}
      style={{ [position]: 0, height, '--reveal': 0 } as CSSProperties}
    >
      {steps.map((style, i) => (
        <div key={i} className="absolute inset-0" style={style} />
      ))}
    </div>
  )
})
