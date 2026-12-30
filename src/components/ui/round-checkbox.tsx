/** Centang bulat: hijaunya tumbuh dari tengah, lalu centangnya tergambar. Taruh di dalam <label>. */
export function RoundCheckbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <span className="todo-check">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="reason-fill glass-bloom" />
      <svg aria-hidden viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 14L8.5 17.5L19 6.5" pathLength={1} />
      </svg>
    </span>
  )
}
