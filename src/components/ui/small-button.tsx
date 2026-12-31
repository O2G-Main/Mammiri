import type { ReactNode } from 'react'

/** Lingkaran kaca 32px berisi ikon, dengan area sentuh 44px. */
export function SmallButton({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string
  icon: ReactNode
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="sheet-icon">
      <span>{icon}</span>
    </button>
  )
}
