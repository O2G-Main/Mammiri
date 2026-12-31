import { useId } from 'react'

type Choice = { value: string; label: string; detail?: string; note?: string; color?: string }

/** Pilihan satu dari beberapa, dua kolom. Radio asli, jadi tombol panah dan pembaca layar langsung jalan. */
export function ChoiceCards({
  legend,
  value,
  choices,
  onChange,
}: {
  legend: string
  value?: string
  choices: Choice[]
  onChange: (value: string) => void
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-[8px] text-[0.8125rem] font-medium">{legend}</legend>
      <div className="choice-grid">
        {choices.map(({ value: own, label, detail, note, color }) => (
          <label key={own} className="choice">
            <input type="radio" name={name} checked={own === value} onChange={() => onChange(own)} />
            <span className={detail ? 'text-xs text-(--ink-soft)' : 'text-[0.8125rem] font-medium'}>{label}</span>
            {detail && (
              <span className="choice-detail">
                <b className="text-[0.9375rem] tabular-nums">{detail}</b>
                <b className="text-[0.6875rem]" style={{ color }}>
                  {note}
                </b>
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
