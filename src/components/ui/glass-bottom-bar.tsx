import { type ComponentType, memo } from 'react'
import { cn } from '@/lib/utils'
import GlassSurface from '@/components/ui/glass-surface'

export type BottomBarItem = {
  value: string
  label: string
  icon: ComponentType
  /** Tombol bulat hijau tanpa tulisan, untuk menu utama di tengah. */
  featured?: boolean
}

/** Menu utama di atas kaca gelap GlassSurface. */
export const GlassBottomBar = memo(function GlassBottomBar({
  items,
  value,
  onValueChange,
}: {
  items: BottomBarItem[]
  value: string
  onValueChange: (value: string) => void
}) {
  return (
    <nav aria-label="Navigasi utama" className="nav-bar fixed z-10 mx-auto">
      <GlassSurface
        width="100%"
        height="var(--nav-height)"
        borderRadius={34}
        tint="#0b1c13"
        tintOpacity={0.84}
        frost={5.5}
        refraction={1.55}
        depth={45}
        zoom={1.3}
        dispersion={0.2}
        lightAngle={142}
        saturation={0.75}
        adaptive={false}
        intro={false}
      >
        <div
          className="nav-items grid w-full items-center"
          style={{ gridTemplateColumns: items.map((i) => (i.featured ? '60px' : 'minmax(0, 1fr)')).join(' ') }}
        >
          {items.map(({ value: page, label, icon: Icon, featured }) => (
            <button
              key={page}
              type="button"
              aria-label={featured ? label : undefined}
              aria-current={page === value ? 'page' : undefined}
              onClick={(e) => {
                onValueChange(page)
                // Menu yang sudah terpilih dipencet lagi: putar ulang gerakan ikonnya.
                if (page === value)
                  for (const a of e.currentTarget.getAnimations({ subtree: true })) {
                    a.currentTime = 0
                    a.play()
                  }
              }}
              className={cn(
                'nav-item flex cursor-pointer flex-col items-center justify-center gap-[2px] outline-none focus-visible:ring-2 focus-visible:ring-(--nav-active)',
                featured
                  ? 'nav-featured size-[48px] justify-self-center rounded-full bg-(image:--nav-featured) text-white'
                  : 'nav-label rounded-[24px] leading-tight font-medium tracking-[-0.01em] whitespace-nowrap text-(--nav-inactive) transition-colors duration-400 hover:text-(--nav-active) aria-[current=page]:text-(--nav-active)',
              )}
            >
              <Icon />
              {!featured && label}
            </button>
          ))}
        </div>
      </GlassSurface>
    </nav>
  )
})
