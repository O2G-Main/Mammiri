import type { MouseEvent } from 'react'

/**
 * Geser baris dengan mouse. Sentuhan jari sudah ditangani browser, jadi ini hanya
 * untuk laptop. Pasang sebagai onMouseDown di elemen .swipe-row.
 */
export function dragScroll(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0) return
  const row = event.currentTarget
  const startX = event.clientX
  const startLeft = row.scrollLeft
  const listeners = new AbortController()
  const { signal } = listeners
  let dragging = false

  const move = (e: globalThis.MouseEvent) => {
    // Tombol dilepas di luar jendela: mouseup tidak pernah sampai ke sini.
    if (!(e.buttons & 1)) return end()
    if (!dragging && Math.abs(e.clientX - startX) < 6) return
    dragging = true
    row.style.scrollSnapType = 'none'
    row.scrollLeft = startLeft - (e.clientX - startX)
  }

  const end = () => {
    listeners.abort()
    if (!dragging) return
    // Lepas geseran di atas tombol tidak boleh dihitung sebagai klik.
    const cancelClick = (e: Event) => {
      e.preventDefault()
      e.stopPropagation()
    }
    row.addEventListener('click', cancelClick, { capture: true, once: true })
    setTimeout(() => row.removeEventListener('click', cancelClick, true))

    const restore = () => row.style.removeProperty('scroll-snap-type')
    if (!row.classList.contains('swipe-snap')) return restore()

    // Berhenti di kartu terdekat, sedikit condong ke arah geseran.
    const edge = row.getBoundingClientRect().left + parseFloat(getComputedStyle(row).scrollPaddingLeft)
    const aim = Math.sign(row.scrollLeft - startLeft) * 80
    const offsets = [...row.children].map((card) => card.getBoundingClientRect().left - edge)
    const nearest = offsets.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a))
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollBy({ left: nearest, behavior: calm ? 'instant' : 'smooth' })
    setTimeout(restore, calm ? 0 : 500)
  }

  window.addEventListener('mousemove', move, { signal })
  window.addEventListener('mouseup', end, { signal })
}
