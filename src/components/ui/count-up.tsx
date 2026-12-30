import { useLayoutEffect, useRef } from 'react'
import { whenVisible } from '@/lib/reveal'

const DURATION = 900

/**
 * Semua angka di dalam `text` menghitung naik saat pertama terlihat, misalnya "24-31°C" atau "12 Feb".
 * Kalau teksnya berganti, hitungannya mulai dari angka sebelumnya. Teks aslinya tetap di tempat
 * (tidak terlihat selama menghitung), jadi lebarnya tidak berubah-ubah.
 */
export function CountUp({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef<string>(null)

  useLayoutEffect(() => {
    const element = ref.current!
    const goals = text.match(/\d+/g)?.map(Number)
    if (!goals || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const old = previous.current?.match(/\d+/g)?.map(Number)
    const starts = old?.length === goals.length ? old : goals.map(() => 0)
    const show = (progress: number) => {
      let i = 0
      element.dataset.count = text.replace(/\d+/g, () => {
        const from = starts[i]
        return String(Math.round(from + (goals[i++] - from) * progress))
      })
    }

    let frame = 0
    show(0)
    const stopWaiting = whenVisible(element, () => {
      previous.current = text
      const begin = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, now - begin) / DURATION)
        if (t === 1) return void delete element.dataset.count
        show(1 - (1 - t) ** 3)
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    })
    return () => {
      stopWaiting()
      cancelAnimationFrame(frame)
      delete element.dataset.count
    }
  }, [text])

  return (
    <span ref={ref} className="count-up">
      <span>{text}</span>
    </span>
  )
}
