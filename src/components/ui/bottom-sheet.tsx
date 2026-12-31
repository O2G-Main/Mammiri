import { type PointerEvent, type ReactNode, useEffectEvent, useId, useLayoutEffect, useRef } from 'react'
import { CloseIcon } from '@/components/icons/line-icons'
import { isCalm } from '@/lib/reveal'

const FULL = 'inset(0px 0px 0px 0px round 28px 28px 0px 0px)'

/** Potongan panel yang menutupi persis elemen asalnya. */
function shapeOf(sheet: Element, from: Element | null) {
  if (!from) return 'inset(100% 0px 0px 0px round 28px 28px 0px 0px)'
  const [s, f] = [sheet.getBoundingClientRect(), from.getBoundingClientRect()]
  const edges = [f.top - s.top, s.right - f.right, s.bottom - f.bottom, f.left - s.left]
  const radius = getComputedStyle(from).borderTopLeftRadius
  return `inset(${edges.map((edge) => `${edge}px`).join(' ')} round ${radius} ${radius} ${radius} ${radius})`
}

/**
 * Panel gelap di bawah layar yang tumbuh dari elemen `from`. Halaman di belakangnya tetap bisa dipakai.
 * Ditutup dengan tombol silang, digeser ke bawah, Esc, atau tombol kembali HP.
 * `onClose` dipanggil saat mulai menutup, `onClosed` setelah animasinya selesai: lepas panelnya di situ.
 */
export function BottomSheet({
  from,
  title,
  aside,
  summary,
  footer,
  onClose,
  onClosed,
  children,
}: {
  /** Dibaca lagi saat menutup, karena elemen asalnya bisa sudah berpindah. */
  from: () => Element | null
  title: string
  /** Di sebelah judul. */
  aside: ReactNode
  /** Tetap terlihat selama isinya digulir. */
  summary: ReactNode
  /** Menempel di dasar panel. Seperti isinya, `close` menutup panel. */
  footer?: (close: () => void) => ReactNode
  onClose: () => void
  onClosed: () => void
  children: (close: () => void) => ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  const close = async () => {
    const sheet = ref.current!
    if ('closing' in sheet.dataset) return
    const dragged = sheet.style.translate || '0px 0px'
    // Bentuk asalnya diukur dari letak panel yang tidak sedang digeser.
    sheet.style.translate = ''
    sheet.dataset.closing = ''
    onClose()
    const frames: Keyframe[] = isCalm()
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { clipPath: FULL, translate: dragged, opacity: 1 },
          { opacity: 1, offset: 0.65 },
          { clipPath: shapeOf(sheet, from()), translate: '0px 0px', opacity: 0 },
        ]
    await sheet.animate(frames, { duration: isCalm() ? 120 : 380, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' }).finished
    // Fokus dikembalikan browser ke kartu yang tadi dipencet.
    sheet.close()
    onClosed()
  }

  const opened = useEffectEvent((sheet: HTMLDialogElement) => {
    sheet.show()
    if (!isCalm())
      sheet.animate([{ clipPath: shapeOf(sheet, from()) }, { clipPath: FULL }], { duration: 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' })
  })
  const leave = useEffectEvent(() => close())

  useLayoutEffect(() => {
    opened(ref.current!)
    // CloseWatcher mendengar Esc dan tombol kembali Android. Browser tanpa itu memakai Esc saja.
    const listeners = new AbortController()
    const watcher = 'CloseWatcher' in window ? new CloseWatcher() : undefined
    if (watcher) watcher.onclose = () => leave()
    // Esc untuk pop up di atasnya tidak ikut menutup panel.
    else
      document.addEventListener(
        'keydown',
        (e) => e.key === 'Escape' && !document.querySelector('dialog:modal') && leave(),
        { signal: listeners.signal },
      )
    return () => {
      listeners.abort()
      watcher?.destroy()
    }
  }, [])

  return (
    <dialog ref={ref} aria-labelledby={id} className="bottom-sheet glass-night">
      <div className="bottom-sheet-body">
        <div className="bottom-sheet-top" onPointerDown={(e) => dragDown(e, ref.current!, close)}>
          <span aria-hidden className="bottom-sheet-handle" />
          <header className="flex items-center gap-[8px] pr-[6px] pl-(--sheet-pad)">
            <h2 id={id} className="map-title min-w-0 flex-1 font-semibold tracking-[-0.015em]">
              {title}
            </h2>
            {aside}
            <button
              type="button"
              aria-label="Tutup"
              onClick={close}
              className="grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full text-white/85 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
            >
              <CloseIcon />
            </button>
          </header>
          {summary}
        </div>
        <div className="bottom-sheet-scroll">{children(close)}</div>
        {footer && <div className="bottom-sheet-footer">{footer(close)}</div>}
      </div>
    </dialog>
  )
}

/** Panel mengikuti jari ke bawah. Dilepas jauh atau cepat: tutup. Selain itu kembali ke tempatnya. */
function dragDown(event: PointerEvent<HTMLElement>, sheet: HTMLElement, close: () => void) {
  if (event.button !== 0 || (event.target as Element).closest('button')) return
  const handle: HTMLElement = event.currentTarget
  const listeners = new AbortController()
  const { signal } = listeners
  const startY = event.clientY
  let last = { y: startY, time: event.timeStamp, speed: 0 }

  handle.setPointerCapture(event.pointerId)
  handle.addEventListener(
    'pointermove',
    (e) => {
      const speed = (e.clientY - last.y) / Math.max(1, e.timeStamp - last.time)
      last = { y: e.clientY, time: e.timeStamp, speed }
      sheet.style.translate = `0px ${Math.max(0, e.clientY - startY)}px`
    },
    { signal },
  )
  const release = (e: globalThis.PointerEvent) => {
    listeners.abort()
    const distance = last.y - startY
    const flung = last.speed > 0.5 && e.timeStamp - last.time < 80
    if (e.type === 'pointerup' && distance > 0 && (distance > 96 || flung)) return close()
    const from = sheet.style.translate
    sheet.style.translate = ''
    if (from && !isCalm()) sheet.animate([{ translate: from }, { translate: '0px 0px' }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
  }
  handle.addEventListener('pointerup', release, { signal })
  handle.addEventListener('pointercancel', release, { signal })
}
