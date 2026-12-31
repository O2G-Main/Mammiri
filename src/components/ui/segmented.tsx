import type { CSSProperties, ReactNode } from 'react'

/** Pilihan berdampingan di atas kaca gelap. Alas pilihannya meluncur ke tombol yang dipencet. */
export function Segmented<Value extends string>({
  label,
  options,
  value,
  icon,
  onChange,
}: {
  label: string
  options: readonly Value[]
  /** Kosong selama belum ada yang dipilih. */
  value?: Value
  /** Tampil menggantikan tulisannya. Tulisannya tetap dibacakan pembaca layar. */
  icon?: (option: Value) => ReactNode
  onChange: (value: Value) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{ '--count': options.length, '--index': options.findIndex((option) => option === value) } as CSSProperties}
      className="segmented"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-label={icon && option}
          title={icon && option}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {icon ? icon(option) : option}
        </button>
      ))}
    </div>
  )
}
