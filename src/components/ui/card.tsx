import { type ComponentProps, type ReactNode, useId } from 'react'
import { reveal } from '@/lib/reveal'
import { cn } from '@/lib/utils'

type CardProps = Omit<ComponentProps<'section'>, 'id' | 'title'> & {
  title?: string
  /** Isi kecil di kanan judul. */
  aside?: ReactNode
  /** Sejajarkan `aside` dengan garis dasar judul, untuk teks biasa. */
  baseline?: boolean
}

/** Kartu kaca putih yang muncul saat pertama terlihat. Padding diatur lewat `className`. Tanpa judul, beri `aria-label`. */
export function Card({ title, aside, baseline = false, className, children, ...props }: CardProps) {
  const id = useId()
  return (
    <section
      ref={reveal}
      aria-labelledby={title && id}
      className={cn('reveal glass-card @container rounded-[22px] text-(--ink)', className)}
      {...props}
    >
      {title && (
        <div className={cn('flex flex-wrap justify-between gap-x-[12px]', baseline ? 'items-baseline' : 'items-center')}>
          <h2 id={id} className="text-[0.9375rem] font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}
