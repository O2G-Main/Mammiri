import { PlusIcon } from '@/components/icons/line-icons'

/** Mulai menggambar petak baru di peta. */
export function AddPlotButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Tambah petak"
      onClick={onClick}
      className="glass-night flex h-[44px] shrink-0 cursor-pointer touch-manipulation items-center gap-[4px] rounded-full pr-[16px] pl-[12px] text-[min(0.8125rem,18px)] font-semibold transition-transform outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.94] motion-reduce:transition-none"
    >
      <PlusIcon />
      Petak
    </button>
  )
}
