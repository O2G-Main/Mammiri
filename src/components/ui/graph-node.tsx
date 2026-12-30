import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Titik context graph yang bisa dipencet. Tulisannya lewat `children`, ukurannya lewat `className`. */
export function GraphNode({
  x,
  y,
  icon: Icon,
  pressed,
  lit,
  litDelay,
  inDelay,
  bloom = false,
  color,
  label,
  className,
  onSelect,
  children,
}: {
  /** Letak titik dalam persen dari bidang graf. */
  x: number
  y: number
  icon: ComponentType
  pressed: boolean
  /** Hijau karena dilewati jalur, setelah `litDelay` ms. */
  lit: boolean
  litDelay: number
  /** Jeda kemunculan pertama, dalam ms. */
  inDelay: number
  /** Selalu hijau, untuk titik utama. */
  bloom?: boolean
  /** Warna tetap (`--risk`), untuk titik peringatan. */
  color?: string
  /** Nama untuk pembaca layar kalau tulisannya kurang jelas. */
  label?: string
  className?: string
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-lit={lit || undefined}
      onClick={onSelect}
      style={
        {
          left: `${x}%`,
          top: `${y}%`,
          '--in-delay': `${inDelay}ms`,
          '--lit-delay': `${litDelay}ms`,
          '--risk': color,
        } as CSSProperties
      }
      className={cn('reason-node pop-in', className)}
    >
      <span className={cn('reason-disc', bloom && 'glass-bloom')}>
        {!bloom && !color && <span className="reason-fill glass-bloom" />}
        <span className="relative">
          <Icon />
        </span>
      </span>
      {children}
    </button>
  )
}
