import { memo, type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { BellIcon } from '@/components/icons/line-icons'
import { GradualBlur } from '@/components/ui/gradual-blur'
import { LiquidGlass } from '@/components/ui/liquid-glass'
import { StatusBarColor } from '@/components/ui/status-bar-color'
import { reveal } from '@/lib/reveal'
import type { User } from '@/lib/types'

/**
 * Foto, sapaan, dan lonceng yang tetap di atas saat digulir, dengan blur di belakangnya.
 * Tiap elemen `data-adapt` jadi putih selama tengahnya berada di atas elemen `data-dark`
 * (shape hijau, kartu peta), selain itu hitam. Harus tepat sebelum elemen `.hero`.
 */
export const GreetingBar = memo(function GreetingBar({ user }: { user: User }) {
  const barRef = useRef<HTMLElement>(null)
  const greenRef = useRef<HTMLDivElement>(null)
  const onGreen = useBackgroundColor(barRef, greenRef)

  return (
    <header ref={barRef} className="hero-bar">
      <StatusBarColor green={onGreen} />
      {/* Sebelum blur, jadi tepinya ikut diburamkan. */}
      <div ref={greenRef} aria-hidden className="hero-bar-fade" />
      <GradualBlur position="top" attached height="calc(100% + 36px)" strength={1.6} exponential={false} />
      <div ref={reveal} className="reveal relative flex items-center gap-[12px]">
        <img
          src={user.photo}
          alt=""
          width={44}
          height={44}
          className="size-[44px] shrink-0 rounded-full object-cover shadow-(--shadow-soft)"
        />
        <div className="min-w-0 flex-1">
          <p data-adapt className="text-xs leading-snug wrap-anywhere">Hai, {user.name}</p>
          <p data-adapt className="hero-greeting font-medium text-balance">Selamat datang kembali!</p>
        </div>
        <LiquidGlass
          as="button"
          shadow={false}
          specular={0}
          saturation={1.15}
          data-adapt
          type="button"
          aria-label={user.unread ? 'Notifikasi, ada yang baru' : 'Notifikasi'}
          className="glass-adapt relative grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-current active:scale-[0.94] motion-reduce:transition-none"
        >
          <BellIcon unread={user.unread} />
        </LiquidGlass>
      </div>
    </header>
  )
})

/** Menyesuaikan warna isi bar dengan latar yang lewat di belakangnya. Hasilnya: bar masih di atas shape hijau? */
function useBackgroundColor(barRef: RefObject<HTMLElement | null>, greenRef: RefObject<HTMLElement | null>) {
  const [onGreen, setOnGreen] = useState(true)
  useLayoutEffect(() => {
    const bar = barRef.current!
    const green = greenRef.current!
    const hero = bar.nextElementSibling!
    const parts = [...bar.querySelectorAll('[data-adapt]')]
    const update = () => {
      // Semua ukuran dibaca dulu, baru ditulis, supaya browser tidak menghitung tata letak berulang.
      const edge = hero.getBoundingClientRect().bottom - bar.getBoundingClientRect().top
      const [barHeight, fadeHeight] = [bar.offsetHeight, green.offsetHeight]
      const dark = [...document.querySelectorAll('[data-dark]')].map((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect()
        // Shape hijau menjulur ke atas sampai ke balik bar.
        return { left, right, bottom, top: el === hero ? -Infinity : top }
      })
      const onDark = parts.map((part) => {
        const box = part.getBoundingClientRect()
        const x = (box.left + box.right) / 2
        const y = (box.top + box.bottom) / 2
        return dark.some((d) => x > d.left && x < d.right && y > d.top && y < d.bottom)
      })

      // Hijau tipis penjaga kontras dipotong persis di tepi shape, jadi tidak keluar ke latar terang.
      green.style.clipPath = `inset(0 0 calc(100% - ${edge}px) 0 round 0 0 32px 32px)`
      green.style.opacity = String(Math.max(0, Math.min(1, window.scrollY / fadeHeight)))
      parts.forEach((part, i) => part.toggleAttribute('data-on-dark', onDark[i]))
      setOnGreen(edge > barHeight / 2)
    }
    // Paling banyak sekali per frame, walau halaman dan baris kartu digulir bersamaan.
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    update()
    // capture: geseran kartu ke samping juga mengubah latar di belakang bar.
    window.addEventListener('scroll', schedule, { passive: true, capture: true })
    window.addEventListener('resize', schedule)
    // Tinggi bar dan shape berubah kalau huruf HP dibesarkan.
    const observer = new ResizeObserver(update)
    observer.observe(bar)
    observer.observe(hero)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [barRef, greenRef])
  return onGreen
}
