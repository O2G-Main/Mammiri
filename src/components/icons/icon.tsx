import { type CSSProperties, type ReactNode, useId } from 'react'

/** Bingkai semua ikon: kotak 24 unit, garis 1,5 dengan ujung bulat. */
export function Icon({ size = 22, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="morph-icon overflow-visible"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

/**
 * Satu bagian ikon. Siluet penuh (children) dilihat lewat mask berisi garisnya
 * (ink). Saat menu dipilih, garis menebal ke dalam sejauh `grow` sampai siluet
 * terisi, lalu `cut` membuka celah detail. `move` memberi gerakan khasnya;
 * mask ikut bergerak.
 * Semua gerakannya ada di styles/icons.css.
 */
export function Part({
  ink,
  grow,
  cut,
  move,
  children,
}: {
  ink: ReactNode
  grow: number
  cut?: ReactNode
  move?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <g className={move}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <g className="morph-ink" fill="none" style={{ '--grow': `${grow}px` } as CSSProperties}>
          {ink}
        </g>
        <g className="morph-cut" fill="none">
          {cut}
        </g>
      </mask>
      <g mask={`url(#${id})`}>{children}</g>
    </g>
  )
}
