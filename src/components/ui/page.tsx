import type { ReactNode } from 'react'
import { StatusBarColor } from '@/components/ui/status-bar-color'
import { cn } from '@/lib/utils'

/** Kerangka halaman selain Dashboard: jarak aman HP, warna status bar, judul, dan isi kecil di kanan judul. */
export function Page({
  title,
  aside,
  className,
  children,
}: {
  title?: string
  aside?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <main className={cn('page', className)}>
      <StatusBarColor />
      {title && (
        <div className="flex min-h-[44px] flex-wrap items-baseline justify-between gap-x-[12px] text-(--ink)">
          <h1 className="text-xl font-semibold tracking-[-0.02em]">{title}</h1>
          {aside}
        </div>
      )}
      {children}
    </main>
  )
}
