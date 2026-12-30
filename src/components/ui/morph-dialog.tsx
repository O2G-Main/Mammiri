import { type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import { CloseIcon } from '@/components/icons/line-icons'
import { isCalm } from '@/lib/reveal'
import { cn } from '@/lib/utils'

/** Letak, ukuran, dan warna elemen kaca saat ini, sebagai satu keyframe. */
function shapeOf(element: HTMLElement): Keyframe {
  const { left, top, width, height } = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  // Warna dan kilau LiquidGlass ada di lapisan dalamnya, jadi diambil dari variabelnya.
  const isCard = element instanceof HTMLDialogElement
  return {
    margin: '0',
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    // rounded-full terbaca jutaan px. Tanpa batas ini kartunya jadi bulatan besar di tengah jalan.
    borderRadius: `${Math.min(parseFloat(style.borderTopLeftRadius), width / 2, height / 2)}px`,
    color: style.color,
    backgroundColor: isCard ? style.backgroundColor : style.getPropertyValue('--glass-tint'),
    boxShadow: isCard ? style.boxShadow : style.getPropertyValue('--glass-rim'),
  }
}

/**
 * Kartu kaca putih di tengah layar dengan latar buram. Tombol yang dipencet (`from`) berubah bentuk
 * jadi kartunya, dan kembali jadi tombol saat ditutup. `icon` harus sama dengan ikon tombolnya.
 * Dengan `corner` kartunya gelap dan tumbuh dari tombol di pojok kanan atas, latarnya tetap terlihat,
 * dan ikon tombolnya sendiri yang jadi tombol tutup.
 * Pasang hanya selama terbuka; `onClose` dipanggil setelah animasi tutup selesai.
 */
export function MorphDialog({
  from,
  title,
  icon,
  corner = false,
  night = corner,
  onClose,
  children,
}: {
  from: HTMLElement
  title: string
  icon: ReactNode
  corner?: boolean
  /** Kaca gelap, untuk di atas peta. */
  night?: boolean
  onClose: () => void
  /** Bentuk fungsi menerima `close`, untuk isi yang menutup kartunya sendiri. */
  children: ReactNode | ((close: () => void) => ReactNode)
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    if (isCalm()) return
    dialog.animate([shapeOf(from), shapeOf(dialog)], { duration: 480, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' })
    // Tombolnya sudah jadi kartu, jadi tidak boleh terlihat dua.
    from.style.opacity = '0'
    return () => {
      from.style.opacity = ''
    }
  }, [from])

  const close = async () => {
    const dialog = ref.current!
    if ('closing' in dialog.dataset) return
    // Dibaca sebelum animasi buka dihentikan, jadi menutup di tengah jalan tidak meloncat.
    const now = shapeOf(dialog)
    dialog.getAnimations().forEach((animation) => animation.cancel())
    dialog.dataset.closing = ''
    const frames = isCalm() ? [{ opacity: 1 }, { opacity: 0 }] : [now, shapeOf(from)]
    await dialog.animate(frames, {
      duration: isCalm() ? 120 : 360,
      easing: 'cubic-bezier(0.4, 0, 0.1, 1)',
      fill: 'forwards',
    }).finished
    dialog.close()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={cn('morph-dialog', night && 'morph-dialog-night glass-night', corner && 'morph-dialog-corner')}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      // Isi kartu menutup seluruh dialog, jadi yang kena langsung hanya latarnya.
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="morph-dialog-body">
        <header className="flex shrink-0 items-center p-[6px]">
          {!corner && <span className="morph-dialog-icon grid size-[44px] shrink-0 place-items-center">{icon}</span>}
          <h2
            id={id}
            className={cn('morph-dialog-fade min-w-0 flex-1 text-[0.9375rem] font-semibold tracking-[-0.01em]', corner && 'pl-[10px]')}
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="Tutup"
            onClick={close}
            className={cn(
              'grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-current',
              corner ? 'morph-dialog-icon' : 'morph-dialog-fade text-(--ink-soft)',
            )}
          >
            {corner ? icon : <CloseIcon />}
          </button>
        </header>
        <div
          className={cn(
            'morph-dialog-fade min-h-0 overflow-y-auto overscroll-contain pb-[8px] [scrollbar-width:none]',
            corner ? 'px-[8px]' : 'px-[16px]',
          )}
        >
          {typeof children === 'function' ? children(close) : children}
        </div>
      </div>
    </dialog>
  )
}
