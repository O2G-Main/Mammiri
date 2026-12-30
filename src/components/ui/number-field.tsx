import { useState } from 'react'

/** Angka bulat yang bisa diketik, di atas kaca gelap. Selama di luar batas belum dipakai, lalu ditarik ke batasnya saat selesai. */
export function NumberField({
  label,
  unit,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  unit: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  // Yang sedang diketik, boleh kosong.
  const [draft, setDraft] = useState<string>()
  const text = draft ?? String(value)

  return (
    <label className="sheet-field">
      <span>
        <input
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          aria-label={`${label}, ${min} sampai ${max} ${unit}`}
          maxLength={String(max).length}
          value={text}
          style={{ width: `${Math.max(text.length, 1)}ch` }}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, '')
            setDraft(typed)
            if (typed && Number(typed) >= min && Number(typed) <= max) onChange(Number(typed))
          }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={() => {
            if (draft) onChange(Math.min(max, Math.max(min, Number(draft))))
            setDraft(undefined)
          }}
        />
        {unit}
      </span>
    </label>
  )
}
