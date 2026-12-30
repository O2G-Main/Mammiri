import { ChevronRightIcon } from '@/components/icons/line-icons'

/**
 * Select asli, transparan di atas label: hurufnya 16px supaya iPhone tidak memperbesar
 * halaman, area sentuhnya 44px. Panel kaca dan morph-nya di .glass-select (styles/controls.css).
 */
export function GlassSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <div className="relative ml-auto flex min-h-[44px] max-w-full items-center">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="glass-select absolute inset-0 z-1 size-full cursor-pointer touch-manipulation text-base text-(--ink) opacity-0 peer"
      >
        {options.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <span
        aria-hidden
        className="glass-pill flex min-h-[32px] items-center gap-[4px] rounded-[16px] py-[4px] pr-[8px] pl-[13px] text-xs font-medium outline-offset-2 peer-focus-visible:outline-2 peer-focus-visible:outline-(--ink)"
      >
        {value}
        <span className="rotate-90 text-(--ink-soft)">
          <ChevronRightIcon />
        </span>
      </span>
    </div>
  )
}
