import type { ReactNode } from 'react'
import { WandIcon } from '@/components/icons/line-icons'
import { SmallButton } from '@/components/ui/small-button'
import { shortDate } from '@/lib/dates'

/** Apakah tanggal tanamnya aman untuk kebun benih, dan tanggal lain yang bisa dicoba kalau belum. */
export function SafetyNote({
  safe,
  safer,
  planted = false,
  idle = 'Risikonya rendah dan syarat kebun benih terpenuhi.',
  onTry,
  children,
}: {
  safe: boolean
  /** Tanggal tanam terdekat yang aman. */
  safer?: Date
  /** Sudah ditanam, jadi tanggal lain hanya pengandaian. */
  planted?: boolean
  /** Tulisan selama sudah aman. */
  idle?: string
  onTry: () => void
  /** Tombol tambahan di kanan. */
  children?: ReactNode
}) {
  return (
    <div className="flex min-h-[44px] items-center gap-[12px]">
      <p role="status" className="map-text min-w-0 flex-1 text-pretty text-white/85">
        {safe
          ? idle
          : safer
            ? `${planted ? 'Andai ditanam' : 'Tanam'} ${shortDate(safer)}${planted ? ',' : ' supaya'} risikonya rendah dan syarat kebun benih terpenuhi.`
            : 'Tidak ada tanggal tanam yang memenuhi syarat kebun benih.'}
      </p>
      <div className="-mr-[6px] flex shrink-0">
        {!safe && safer && <SmallButton label="Coba tanggal ini" icon={<WandIcon />} onClick={onTry} />}
        {children}
      </div>
    </div>
  )
}
