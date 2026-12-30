import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Tombol teks abu-abu dengan area sentuh 44px, misalnya "Lihat semua". */
export function TextButton({ onClick, className, children }: { onClick: () => void; className: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'min-h-[44px] cursor-pointer touch-manipulation rounded-[12px] text-[0.8125rem] font-medium text-(--ink-soft) outline-none focus-visible:ring-2 focus-visible:ring-(--ink)',
        className,
      )}
    >
      {children}
    </button>
  )
}
