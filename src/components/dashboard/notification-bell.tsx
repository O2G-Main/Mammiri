import { useState } from 'react'
import { AlertIcon, BellIcon, FlowerIcon } from '@/components/icons/line-icons'
import { LiquidGlass } from '@/components/ui/liquid-glass'
import { MorphDialog } from '@/components/ui/morph-dialog'
import { shortDate } from '@/lib/dates'
import { riskColor } from '@/lib/fields'
import type { Notice } from '@/lib/types'

/** Lonceng kaca yang berubah jadi kartu notifikasi. Semuanya dianggap terbaca begitu kartunya ditutup. */
export function NotificationBell({ notices, read, onRead }: { notices: Notice[]; read: boolean; onRead: () => void }) {
  // Tombol yang dipencet, selama kartunya terbuka.
  const [bell, setBell] = useState<HTMLElement | null>(null)
  const unread = !read && notices.some((n) => n.unread)
  const close = () => {
    setBell(null)
    onRead()
  }

  return (
    <>
      <LiquidGlass
        as="button"
        shadow={false}
        specular={0}
        saturation={1.15}
        data-adapt
        type="button"
        aria-haspopup="dialog"
        aria-label={unread ? 'Notifikasi, ada yang baru' : 'Notifikasi'}
        onClick={(e) => setBell(e.currentTarget)}
        className="glass-adapt relative grid size-[44px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-current active:scale-[0.94] motion-reduce:transition-none"
      >
        <BellIcon unread={unread} />
      </LiquidGlass>
      {bell && (
        <MorphDialog from={bell} title="Notifikasi" icon={<BellIcon unread={unread} />} onClose={close}>
          <ul className="stagger divide-y divide-black/8">
            {notices.map((notice) => (
              <NoticeItem key={notice.title} notice={notice} unread={notice.unread && !read} />
            ))}
          </ul>
        </MorphDialog>
      )}
    </>
  )
}

function NoticeItem({ notice: { date, title, detail, risk }, unread }: { notice: Notice; unread: boolean }) {
  return (
    <li className="flex gap-[12px] py-[12px]">
      <span
        className="glass-pill grid size-[36px] shrink-0 place-items-center rounded-full"
        style={{ color: risk ? riskColor[risk] : 'var(--risk-low)' }}
      >
        {risk ? <AlertIcon /> : <FlowerIcon />}
      </span>
      <div className="min-w-0 flex-1 text-[0.8125rem] leading-snug wrap-anywhere">
        <div className="flex flex-wrap items-baseline justify-between gap-x-[8px]">
          <h3 className="font-semibold">
            {title}
            {unread && (
              <span className="ml-[6px] inline-block rounded-full bg-(--risk-low) px-[6px] py-[1px] text-[0.6875rem] font-medium text-white">
                Baru
              </span>
            )}
          </h3>
          <time dateTime={date.toISOString()} className="text-xs text-(--ink-soft) tabular-nums">
            {shortDate(date)}
          </time>
        </div>
        <p className="mt-[2px] text-(--ink-soft)">{detail}</p>
      </div>
    </li>
  )
}
