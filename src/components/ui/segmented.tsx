import type { CSSProperties } from 'react'

/** Pilihan berdampingan di atas kaca gelap. Alas pilihannya meluncur ke tombol yang dipencet. */
export function Segmented<Value extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly Value[]
  value: Value
  onChange: (value: Value) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{ '--count': options.length, '--index': options.indexOf(value) } as CSSProperties}
      className="segmented"
    >
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  )
}
